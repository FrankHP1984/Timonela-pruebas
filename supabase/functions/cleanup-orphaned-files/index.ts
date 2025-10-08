/**
 * Cloud Function: Cleanup Orphaned Storage Files
 * 
 * Esta función elimina físicamente archivos huérfanos del storage de Supabase
 * después de validar que realmente son huérfanos usando las funciones SQL.
 * 
 * Seguridad:
 * - Solo accesible por superadministradores
 * - Validación doble: SQL + Storage API
 * - Logs detallados de todas las operaciones
 * - Límites de eliminación por ejecución
 * 
 * Autor: Sistema de Limpieza Automática
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Interfaces para tipos de datos
interface OrphanedFile {
  bucket_name: string
  file_path: string
  file_size: number
  created_at: string
  last_modified: string
  age_days: number
}

interface ValidationResult {
  bucket_name: string
  file_path: string
  is_orphaned: boolean
  reason: string
  can_delete: boolean
}

interface CleanupResult {
  success: boolean
  processed_files: number
  deleted_files: number
  failed_files: number
  total_size_deleted: number
  errors: string[]
  deleted_files_list: OrphanedFile[]
  failed_files_list: { file: OrphanedFile; error: string }[]
  execution_time_ms: number
}

interface CleanupOptions {
  bucket_name?: string
  min_age_days?: number
  max_files?: number
  max_size_mb?: number
  dry_run?: boolean
}

serve(async (req) => {
  // Headers CORS para todas las respuestas
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  }

  // Manejar preflight request de CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { 
      headers: corsHeaders 
    })
  }

  // Solo permitir POST para operaciones reales
  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ 
        error: 'Method not allowed. Use POST.' 
      }),
      { 
        status: 405, 
        headers: { 
          'Content-Type': 'application/json',
          ...corsHeaders
        } 
      }
    )
  }

  const startTime = Date.now()

  try {
    // Obtener configuración de environment
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase configuration')
    }

    // Crear cliente de Supabase con permisos de servicio
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Obtener el token de autorización
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing or invalid authorization header' 
        }),
        { 
          status: 401, 
          headers: { 
            'Content-Type': 'application/json',
            ...corsHeaders
          } 
        }
      )
    }

    const token = authHeader.replace('Bearer ', '')

    // Crear cliente autenticado con el token del usuario para verificaciones de rol
    const userSupabase = createClient(supabaseUrl, supabaseServiceKey, {
      global: {
        headers: {
          Authorization: authHeader
        }
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Verificar autenticación y rol de usuario con el cliente del usuario
    const { data: { user }, error: authError } = await userSupabase.auth.getUser(token)
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid authentication token' 
        }),
        { 
          status: 401, 
          headers: { 
            'Content-Type': 'application/json',
            ...corsHeaders
          } 
        }
      )
    }

    // Verificar que el usuario es superadmin usando el cliente del usuario
    const { data: isSuperadmin, error: roleError } = await userSupabase
      .rpc('check_user_role', { 
        user_uuid: user.id, 
        check_role: 'superadmin' 
      })

    if (roleError || !isSuperadmin) {
      return new Response(
        JSON.stringify({ 
          error: 'Access denied. Only superadministrators can execute this function.' 
        }),
        { 
          status: 403, 
          headers: { 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parsear opciones de la request
    const body = await req.json() as CleanupOptions
    const {
      bucket_name,
      min_age_days = 7,
      max_files = 50,
      max_size_mb = 100,
      dry_run = false
    } = body

    console.log(`🚀 Iniciando limpieza de archivos huérfanos`, {
      user_id: user.id,
      user_email: user.email,
      bucket_name,
      min_age_days,
      max_files,
      max_size_mb,
      dry_run
    })

    // 1. Obtener archivos huérfanos usando la función SQL con el cliente del usuario
    const { data: orphanedFiles, error: fetchError } = await userSupabase
      .rpc('prepare_orphaned_files_batch', {
        p_bucket_filter: bucket_name,
        p_days_old_minimum: min_age_days,
        p_max_files: max_files,
        p_max_size_mb: max_size_mb
      })

    if (fetchError) {
      throw new Error(`Error fetching orphaned files: ${fetchError.message}`)
    }

    if (!orphanedFiles || orphanedFiles.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No orphaned files found matching criteria',
          processed_files: 0,
          deleted_files: 0,
          failed_files: 0,
          total_size_deleted: 0,
          execution_time_ms: Date.now() - startTime
        }),
        { 
          status: 200, 
          headers: { 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log(`📋 Encontrados ${orphanedFiles.length} archivos huérfanos candidatos`)

    // 2. Filtrar solo archivos marcados como listos para eliminar
    const readyFiles = orphanedFiles.filter((file: any) => 
      file.validation_status === 'READY_FOR_DELETION'
    )

    if (readyFiles.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No files ready for deletion found',
          processed_files: orphanedFiles.length,
          deleted_files: 0,
          failed_files: 0,
          total_size_deleted: 0,
          validation_warnings: orphanedFiles.filter((f: any) => f.validation_status !== 'READY_FOR_DELETION'),
          execution_time_ms: Date.now() - startTime
        }),
        { 
          status: 200, 
          headers: { 'Content-Type': 'application/json' } 
        }
      )
    }

    console.log(`✅ ${readyFiles.length} archivos validados y listos para eliminación`)

    // 3. Si es dry run, solo devolver la lista sin eliminar
    if (dry_run) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Dry run completed. No files were deleted.',
          processed_files: readyFiles.length,
          files_to_delete: readyFiles,
          total_size_to_delete: readyFiles.reduce((sum: number, file: any) => sum + (file.file_size || 0), 0),
          execution_time_ms: Date.now() - startTime
        }),
        { 
          status: 200, 
          headers: { 'Content-Type': 'application/json' } 
        }
      )
    }

    // 4. Validación final usando SQL antes de eliminar
    const filesForValidation = readyFiles.map((file: any) => ({
      bucket_name: file.bucket_name,
      file_path: file.file_path
    }))

    const { data: validationResults, error: validationError } = await userSupabase
      .rpc('validate_orphaned_files', {
        p_files: filesForValidation
      })

    if (validationError) {
      throw new Error(`Error validating files: ${validationError.message}`)
    }

    // Filtrar solo archivos que pasaron la validación final
    const validatedFiles = validationResults.filter((result: ValidationResult) => 
      result.is_orphaned && result.can_delete
    )

    console.log(`🔍 Validación final: ${validatedFiles.length}/${readyFiles.length} archivos confirmados como huérfanos`)

    // 5. Proceder con la eliminación física
    const result: CleanupResult = {
      success: true,
      processed_files: readyFiles.length,
      deleted_files: 0,
      failed_files: 0,
      total_size_deleted: 0,
      errors: [],
      deleted_files_list: [],
      failed_files_list: [],
      execution_time_ms: 0
    }

    // Eliminar archivos uno por uno para mejor control de errores
    for (const validation of validatedFiles) {
      try {
        const fileToDelete = readyFiles.find((f: any) => 
          f.bucket_name === validation.bucket_name && 
          f.file_path === validation.file_path
        )

        if (!fileToDelete) {
          console.warn(`⚠️ File not found in ready list: ${validation.bucket_name}/${validation.file_path}`)
          continue
        }

        // Eliminar archivo físico del storage
        const { error: deleteError } = await supabase.storage
          .from(validation.bucket_name)
          .remove([validation.file_path])

        if (deleteError) {
          console.error(`❌ Error deleting ${validation.bucket_name}/${validation.file_path}:`, deleteError)
          result.failed_files++
          result.errors.push(`${validation.bucket_name}/${validation.file_path}: ${deleteError.message}`)
          result.failed_files_list.push({
            file: fileToDelete,
            error: deleteError.message
          })
        } else {
          console.log(`🗑️ Successfully deleted: ${validation.bucket_name}/${validation.file_path}`)
          result.deleted_files++
          result.total_size_deleted += fileToDelete.file_size || 0
          result.deleted_files_list.push(fileToDelete)
        }

        // Pequeña pausa para evitar rate limiting
        await new Promise(resolve => setTimeout(resolve, 100))

      } catch (error) {
        console.error(`💥 Unexpected error processing file:`, error)
        result.failed_files++
        result.errors.push(`Unexpected error: ${error.message}`)
      }
    }

    result.execution_time_ms = Date.now() - startTime

    // 6. Log del resultado final
    console.log(`🏁 Limpieza completada:`, {
      processed: result.processed_files,
      deleted: result.deleted_files,
      failed: result.failed_files,
      size_deleted_mb: Math.round(result.total_size_deleted / 1024 / 1024 * 100) / 100,
      execution_time_s: Math.round(result.execution_time_ms / 1000 * 100) / 100
    })

    return new Response(
      JSON.stringify(result),
      { 
        status: 200, 
        headers: { 
          'Content-Type': 'application/json',
          ...corsHeaders
        } 
      }
    )

  } catch (error) {
    console.error('💥 Critical error in cleanup function:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message,
        execution_time_ms: Date.now() - startTime
      }),
      { 
        status: 500, 
        headers: { 
          'Content-Type': 'application/json',
          ...corsHeaders
        } 
      }
    )
  }
})
