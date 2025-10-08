/**
 * Servicio para gestión y limpieza de archivos huérfanos
 * Conecta con las funciones SQL y Cloud Function implementadas
 */
import { supabase } from '@/lib/supabase/client'
import { isSystemFile } from '@/constants/system-files'
import { orphanedFilesCache } from '@/utils/api-cache'

export interface OrphanedFile {
  bucket_name: string
  file_path: string
  file_size: number
  created_at: string
  updated_at: string
  last_accessed_at: string
  days_old: number
  size_mb: number
  mime_type: string
  metadata: any
  public_url: string
  estimated_cost_mb: number
  referencing_tables: string[]
}

export interface OrphanedFilesSummary {
  bucket_name: string
  total_files: number
  total_size_mb: number
  avg_file_size_mb: number
  oldest_file_age_days: number
  newest_file_age_days: number
  estimated_monthly_cost_usd: number
}

export interface GlobalOrphanedFilesSummary {
  total_orphaned_files: number
  total_size_mb: number
  buckets_affected: number
  oldest_file_days: number
  estimated_monthly_cost_usd: number
  last_scan_at: string
}

export interface QuickOrphanedStats {
  totalFiles: number
  totalSizeMB: number
  totalCost: number
  bucketsWithOrphans: number
  summary: OrphanedFilesSummary[]
  lastScan?: string
}

export interface CleanupOptions {
  bucket_name?: string
  min_age_days?: number
  max_files?: number
  max_size_mb?: number
  dry_run?: boolean
}

export interface CleanupResult {
  success: boolean
  processed_files: number
  deleted_files: number
  failed_files: number
  total_size_deleted: number
  errors: string[]
  deleted_files_list: OrphanedFile[]
  failed_files_list: { file: OrphanedFile; error: string }[]
  execution_time_ms: number
  files_to_delete?: OrphanedFile[]
  total_size_to_delete?: number
  message?: string
}

export class OrphanedFilesCleanupService {
  /**
   * Obtiene un resumen global de archivos huérfanos con cache
   */
  static async getGlobalOrphanedFilesSummary(): Promise<GlobalOrphanedFilesSummary | null> {
    const cacheKey = 'global_orphaned_summary'
    
    // Verificar cache primero
    const cachedData = orphanedFilesCache.get<GlobalOrphanedFilesSummary>(cacheKey)
    if (cachedData) {
      return cachedData
    }

    const { data, error } = await supabase
      .rpc('get_orphaned_files_summary')

    if (error) {
      console.error('Error fetching orphaned files summary:', error)
      throw new Error(`Error obteniendo resumen: ${error.message}`)
    }

    const result = data && data.length > 0 ? data[0] : null
    
    // Guardar en cache por 30 segundos
    if (result) {
      orphanedFilesCache.set(cacheKey, result, 30000)
    }

    return result
  }

  /**
   * Obtiene estadísticas de archivos huérfanos por bucket con cache
   */
  static async getOrphanedFilesSummary(): Promise<OrphanedFilesSummary[]> {
    const cacheKey = 'orphaned_files_stats'
    
    // Verificar cache primero
    const cachedData = orphanedFilesCache.get<OrphanedFilesSummary[]>(cacheKey)
    if (cachedData) {
      return cachedData
    }

    const { data, error } = await supabase
      .rpc('get_orphaned_files_stats')

    if (error) {
      console.error('Error fetching orphaned files stats:', error)
      throw new Error(`Error obteniendo estadísticas: ${error.message}`)
    }

    const result = data || []
    
    // Guardar en cache por 30 segundos
    orphanedFilesCache.set(cacheKey, result, 30000)

    return result
  }

  /**
   * Lista archivos huérfanos con filtros
   */
  static async listOrphanedFiles(
    bucketFilter?: string,
    daysOldMinimum: number = 0,
    limit: number = 100
  ): Promise<OrphanedFile[]> {
    const { data, error } = await supabase
      .rpc('list_orphaned_storage_files', {
        p_bucket_filter: bucketFilter,
        p_days_old_minimum: daysOldMinimum,
        p_limit: limit
      })

    if (error) {
      console.error('Error listing orphaned files:', error)
      throw new Error(`Error listando archivos: ${error.message}`)
    }

    // Filtrar archivos de sistema
    const allFiles = data || []
    const filteredFiles = allFiles.filter((file: OrphanedFile) => !isSystemFile(file.file_path))
    
    return filteredFiles
  }

  /**
   * Prepara un lote de archivos huérfanos para eliminación
   */
  static async prepareOrphanedFilesBatch(options: CleanupOptions): Promise<OrphanedFile[]> {
    const {
      bucket_name,
      min_age_days = 7,
      max_files = 50,
      max_size_mb = 100
    } = options

    const { data, error } = await supabase
      .rpc('prepare_orphaned_files_batch', {
        p_bucket_filter: bucket_name,
        p_days_old_minimum: min_age_days,
        p_max_files: max_files,
        p_max_size_mb: max_size_mb
      })

    if (error) {
      console.error('Error preparing batch:', error)
      throw new Error(`Error preparando lote: ${error.message}`)
    }

    // Filtrar archivos de sistema antes de devolver el lote
    const allFiles = data || []
    const filteredFiles = allFiles.filter((file: OrphanedFile) => !isSystemFile(file.file_path))
    
    return filteredFiles
  }

  /**
   * Ejecuta la limpieza de archivos huérfanos usando la Cloud Function
   */
  static async cleanupOrphanedFiles(options: CleanupOptions): Promise<CleanupResult> {
    try {
      // Obtener el token de sesión actual
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session?.access_token) {
        throw new Error('No hay sesión activa')
      }

      // Obtener la URL base de Supabase desde las variables de entorno
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      // Asegurar que no haya doble slash en la URL
      const cleanUrl = supabaseUrl.endsWith('/') ? supabaseUrl.slice(0, -1) : supabaseUrl
      const functionUrl = `${cleanUrl}/functions/v1/cleanup-orphaned-files`

      // Hacer la petición a la Cloud Function
      const response = await fetch(functionUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(options)
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `HTTP Error: ${response.status}`)
      }

      const result: CleanupResult = await response.json()
      
      // Invalidar cache si la operación fue exitosa
      if (result.success && result.deleted_files > 0) {
        orphanedFilesCache.invalidate('global_orphaned_summary')
        orphanedFilesCache.invalidate('orphaned_files_stats')
        orphanedFilesCache.invalidate('quick_orphaned_stats')
      }
      
      return result

    } catch (error) {
      console.error('Error in cleanup operation:', error)
      throw error
    }
  }

  /**
   * Valida archivos específicos antes de eliminación
   */
  static async validateOrphanedFiles(files: { bucket_name: string; file_path: string }[]) {
    const { data, error } = await supabase
      .rpc('validate_orphaned_files', {
        p_files: JSON.stringify(files)
      })

    if (error) {
      console.error('Error validating files:', error)
      throw new Error(`Error validando archivos: ${error.message}`)
    }

    return data || []
  }

  /**
   * Obtiene estadísticas rápidas para mostrar en dashboard
   * Aplica filtros de archivos de sistema para consistencia con el modal
   */
  static async getQuickStats(): Promise<QuickOrphanedStats> {
    const cacheKey = 'quick_orphaned_stats'
    
    // Verificar cache primero
    const cachedData = orphanedFilesCache.get<QuickOrphanedStats>(cacheKey)
    if (cachedData) {
      return cachedData
    }

    try {
      // Obtener una muestra de archivos para calcular estadísticas reales con filtros
      const allFiles = await this.listOrphanedFiles(undefined, 0, 2000) // muestra grande
      
      // Calcular estadísticas basadas en archivos filtrados
      const totalFiles = allFiles.length
      const totalSizeMB = allFiles.reduce((sum, file) => sum + file.file_size / (1024 * 1024), 0)
      const totalCost = allFiles.reduce((sum, file) => sum + file.estimated_cost_mb, 0)
      
      // Obtener buckets únicos
      const uniqueBuckets = new Set(allFiles.map(file => file.bucket_name))
      const bucketsWithOrphans = uniqueBuckets.size
      
      const summary = await this.getOrphanedFilesSummary()
      
      const result = {
        totalFiles,
        totalSizeMB: Math.round(totalSizeMB * 100) / 100,
        totalCost: Math.round(totalCost * 1000) / 1000,
        bucketsWithOrphans,
        summary,
        lastScan: new Date().toISOString()
      }
      
      // Guardar en cache por 30 segundos
      orphanedFilesCache.set(cacheKey, result, 30000)
      
      return result
    } catch (error) {
      console.error('Error getting quick stats:', error)
      return {
        totalFiles: 0,
        totalSizeMB: 0,
        totalCost: 0,
        bucketsWithOrphans: 0,
        summary: [],
        lastScan: new Date().toISOString()
      }
    }
  }
}
