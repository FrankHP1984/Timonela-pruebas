import { supabase } from '@/lib/supabase/client'

/**
 * Servicio para manejar la subida y gestión de imágenes
 * para elementos de drag & drop
 */
export class DragDropImageService {
  private static readonly BUCKET_NAME = 'drag-drop-images'
  private static readonly MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
  private static readonly ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
  /**
   * Sube una imagen al bucket de Supabase
   * NOTA: Solo usuarios con rol 'superadmin' pueden subir imágenes
   */
  static async uploadImage(file: File, folder: 'drag-items' | 'drop-targets' = 'drag-items'): Promise<{
    data: { url: string } | null
    error: string | null
  }> {
    try {
      // Validar tipo de archivo
      if (!this.ALLOWED_TYPES.includes(file.type)) {
        return {
          data: null,
          error: 'Tipo de archivo no permitido. Use: JPEG, PNG, GIF o WebP'
        }
      }

      // Validar tamaño
      if (file.size > this.MAX_FILE_SIZE) {
        return {
          data: null,
          error: 'El archivo es demasiado grande. Máximo 5MB'
        }
      }

      // Generar nombre único
      const timestamp = Date.now()
      const random = Math.random().toString(36).substring(2, 15)
      const extension = file.name.split('.').pop()
      const fileName = `${folder}/${timestamp}_${random}.${extension}`      // Subir archivo
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        // Verificar si es un error de permisos (RLS policy violation)
        if (error.message.includes('policy') || error.message.includes('permission')) {
          return {
            data: null,
            error: 'No tienes permisos para subir imágenes. Solo superadministradores pueden gestionar imágenes.'
          }
        }
        
        return {
          data: null,
          error: `Error al subir imagen: ${error.message}`
        }
      }

      // Obtener URL pública
      const { data: { publicUrl } } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(data.path)

      return {
        data: { url: publicUrl },
        error: null
      }

    } catch (error) {
      return {
        data: null,
        error: `Error inesperado: ${error instanceof Error ? error.message : 'Error desconocido'}`
      }
    }
  }
  /**
   * Elimina una imagen del bucket
   * NOTA: Solo usuarios con rol 'superadmin' pueden eliminar imágenes
   */
  static async deleteImage(imageUrl: string): Promise<{
    success: boolean
    error: string | null
  }> {
    try {
      // Extraer el path de la URL
      const url = new URL(imageUrl)
      const path = url.pathname.split(`/storage/v1/object/public/${this.BUCKET_NAME}/`)[1]

      if (!path) {
        return {
          success: false,
          error: 'URL de imagen inválida'
        }
      }      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([path])

      if (error) {
        // Verificar si es un error de permisos (RLS policy violation)
        if (error.message.includes('policy') || error.message.includes('permission')) {
          return {
            success: false,
            error: 'No tienes permisos para eliminar imágenes. Solo superadministradores pueden gestionar imágenes.'
          }
        }
        
        return {
          success: false,
          error: `Error al eliminar imagen: ${error.message}`
        }
      }

      return {
        success: true,
        error: null
      }

    } catch (error) {
      return {
        success: false,
        error: `Error inesperado: ${error instanceof Error ? error.message : 'Error desconocido'}`
      }
    }
  }

  /**
   * Valida si un archivo es una imagen válida
   */
  static validateImageFile(file: File): {
    isValid: boolean
    error?: string
  } {
    if (!this.ALLOWED_TYPES.includes(file.type)) {
      return {
        isValid: false,
        error: 'Tipo de archivo no permitido. Use: JPEG, PNG, GIF o WebP'
      }
    }

    if (file.size > this.MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: 'El archivo es demasiado grande. Máximo 5MB'
      }
    }

    return { isValid: true }
  }  /**
   * Verifica si el usuario actual tiene permisos de superadmin
   * Usa la estructura de roles de la base de datos (tabla profiles)
   */
  static async checkSuperadminPermissions(): Promise<{
    isSuperadmin: boolean
    error: string | null
  }> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      
      if (authError || !user) {
        return {
          isSuperadmin: false,
          error: 'Usuario no autenticado'
        }
      }

      // Consultar el rol desde la tabla profiles
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      
      if (profileError) {
        return {
          isSuperadmin: false,
          error: `Error al verificar rol: ${profileError.message}`
        }
      }

      return {
        isSuperadmin: profile?.role === 'superadmin',
        error: null
      }
    } catch (error) {
      return {
        isSuperadmin: false,
        error: `Error inesperado: ${error instanceof Error ? error.message : 'Error desconocido'}`
      }
    }
  }

  /**
   * Obtiene la URL completa de una imagen
   */
  static getImageUrl(path: string): string {
    const { data } = supabase.storage
      .from(this.BUCKET_NAME)
      .getPublicUrl(path)
    
    return data.publicUrl
  }
}
