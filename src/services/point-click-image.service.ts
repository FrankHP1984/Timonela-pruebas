import { supabase } from '@/lib/supabase/client'

/**
 * Servicio para manejar la subida y gestión de imágenes
 * para objetos clicables de Point & Click
 */
export class PointClickImageService {
  private static readonly BUCKET_NAME = 'point-click-objects'
  private static readonly MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
  private static readonly ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

  /**
   * Valida un archivo de imagen
   */
  static validateImageFile(file: File): { isValid: boolean; error?: string } {
    // Validar tipo de archivo
    if (!this.ALLOWED_TYPES.includes(file.type)) {
      return {
        isValid: false,
        error: 'Tipo de archivo no permitido. Use: JPEG, PNG, GIF o WebP'
      }
    }

    // Validar tamaño
    if (file.size > this.MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: 'El archivo es demasiado grande. Máximo 5MB'
      }
    }

    return { isValid: true }
  }

  /**
   * Sube una imagen al bucket de Supabase
   * NOTA: Solo usuarios con rol 'superadmin' pueden subir imágenes
   */
  static async uploadImage(file: File): Promise<{
    data: { url: string } | null
    error: string | null
  }> {
    try {
      // Validar archivo
      const validation = this.validateImageFile(file)
      if (!validation.isValid) {
        return {
          data: null,
          error: validation.error || 'Archivo inválido'
        }
      }

      // Generar nombre único
      const timestamp = Date.now()
      const random = Math.random().toString(36).substring(2, 15)
      const extension = file.name.split('.').pop()
      const fileName = `objects/${timestamp}_${random}.${extension}`

      // Subir archivo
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
      }

      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([path])

      if (error) {
        // Verificar si es un error de permisos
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
   * Lista todas las imágenes del bucket (para administración)
   * NOTA: Solo usuarios con rol 'superadmin' pueden listar imágenes
   */
  static async listImages(): Promise<{
    data: Array<{ name: string; url: string; created_at: string; size: number }> | null
    error: string | null
  }> {
    try {
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .list('objects', {
          limit: 100,
          offset: 0,
          sortBy: { column: 'created_at', order: 'desc' }
        })

      if (error) {
        return {
          data: null,
          error: `Error al listar imágenes: ${error.message}`
        }
      }

      const images = data.map(file => {
        const { data: { publicUrl } } = supabase.storage
          .from(this.BUCKET_NAME)
          .getPublicUrl(`objects/${file.name}`)

        return {
          name: file.name,
          url: publicUrl,
          created_at: file.created_at || '',
          size: file.metadata?.size || 0
        }
      })

      return {
        data: images,
        error: null
      }

    } catch (error) {
      return {
        data: null,
        error: `Error inesperado: ${error instanceof Error ? error.message : 'Error desconocido'}`
      }
    }
  }
}
