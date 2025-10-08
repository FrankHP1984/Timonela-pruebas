import { supabase } from './client'

export interface UploadResult {
  data?: {
    path: string
    fullUrl: string
  }
  error?: string
}

export interface DeleteResult {
  error?: string
}

/**
 * Utility functions for Challenge Background Storage operations
 */
export class ChallengeBackgroundStorageService {
  private static readonly BUCKET_NAME = 'challenge-backgrounds'

  /**
   * Check if the current user is a superadmin
   */
  private static async checkSuperAdminAccess(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return false

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      if (error) {
        console.error('Error checking user role:', error)
        return false
      }

      return profile?.role === 'superadmin'
    } catch (error) {
      console.error('Error in checkSuperAdminAccess:', error)
      return false
    }
  }

  /**
   * Upload a background image file to Supabase Storage
   * @param file - The file to upload
   * @returns Upload result with path and full URL
   */
  static async uploadBackgroundImage(file: File): Promise<UploadResult> {
    try {
      // Check if user has permission to upload
      const hasAccess = await this.checkSuperAdminAccess()
      if (!hasAccess) {
        return { error: 'Solo los superadministradores pueden subir imágenes de fondo' }
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        return { error: 'El archivo debe ser una imagen' }
      }

      // Validate file size (max 220MB for backgrounds)
      const maxSize = 220 * 1024 * 1024 // 220MB
      if (file.size > maxSize) {
        return { error: 'El archivo no puede exceder 220MB' }
      }

      // Generate unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `challenge-bg-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = fileName

      // Upload file
      const { data, error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        console.error('Upload error:', error)
        return { error: `Error subiendo archivo: ${error.message}` }
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(this.BUCKET_NAME)
        .getPublicUrl(data.path)

      return {
        data: {
          path: data.path,
          fullUrl: urlData.publicUrl
        }
      }
    } catch (error) {
      console.error('Challenge background storage service error:', error)
      return { error: 'Error inesperado al subir la imagen de fondo' }
    }
  }

  /**
   * Delete a background image from Supabase Storage
   * @param path - The path of the file to delete
   * @returns Delete result
   */
  static async deleteBackgroundImage(path: string): Promise<DeleteResult> {
    try {
      // Check if user has permission to delete
      const hasAccess = await this.checkSuperAdminAccess()
      if (!hasAccess) {
        return { error: 'Solo los superadministradores pueden eliminar imágenes de fondo' }
      }

      const { error } = await supabase.storage
        .from(this.BUCKET_NAME)
        .remove([path])

      if (error) {
        console.error('Delete error:', error)
        return { error: `Error eliminando archivo: ${error.message}` }
      }

      return {}
    } catch (error) {
      console.error('Challenge background storage service error:', error)
      return { error: 'Error inesperado al eliminar la imagen de fondo' }
    }
  }

  /**
   * Get the public URL for a stored background image
   * @param path - The path of the stored file
   * @returns The public URL
   */
  static getPublicUrl(path: string): string {
    const { data } = supabase.storage
      .from(this.BUCKET_NAME)
      .getPublicUrl(path)
    
    return data.publicUrl
  }

  /**
   * Extract the storage path from a full URL
   * @param url - The full URL
   * @returns The storage path or null if not a storage URL
   */
  static extractPathFromUrl(url: string): string | null {
    try {
      const { data } = supabase.storage.from(this.BUCKET_NAME).getPublicUrl('')
      const baseUrl = data.publicUrl.replace(`/${this.BUCKET_NAME}/`, '')
      
      if (url.includes(baseUrl) && url.includes(this.BUCKET_NAME)) {
        return url.split(`${baseUrl}/${this.BUCKET_NAME}/`)[1]
      }
      
      return null
    } catch {
      return null
    }
  }

  /**
   * Check if a URL is from our challenge backgrounds bucket
   * @param url - The URL to check
   * @returns True if it's from our bucket
   */
  static isFromChallengeBackgroundsBucket(url: string): boolean {
    return url.includes(this.BUCKET_NAME)
  }
}
