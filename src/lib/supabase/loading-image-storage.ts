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
 * Utility functions for Loading Images Storage operations
 */
export class LoadingImageStorageService {
  private static readonly BUCKET_NAME = 'loading-images'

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
   * Upload a loading image file to Supabase Storage
   * @param file - The file to upload
   * @returns Upload result with path and full URL
   */
  static async uploadLoadingImage(file: File): Promise<UploadResult> {
    try {
      // Check if user has permission to upload
      const hasAccess = await this.checkSuperAdminAccess()
      if (!hasAccess) {
        return { error: 'Solo los superadministradores pueden subir imágenes de carga' }
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        return { error: 'El archivo debe ser una imagen' }
      }

      // Validate file size (max 220MB for loading images)
      const maxSize = 220 * 1024 * 1024 // 220MB
      if (file.size > maxSize) {
        return { error: 'El archivo no puede exceder 220MB' }
      }

      // Generate unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `loading-img-${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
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
      console.error('Error in uploadLoadingImage:', error)
      return { error: 'Error inesperado al subir la imagen' }
    }
  }

  /**
   * Delete a loading image from Supabase Storage
   * @param path - The path of the file to delete
   * @returns Delete result
   */
  static async deleteLoadingImage(path: string): Promise<DeleteResult> {
    try {
      // Check if user has permission to delete
      const hasAccess = await this.checkSuperAdminAccess()
      if (!hasAccess) {
        return { error: 'Solo los superadministradores pueden eliminar imágenes de carga' }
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
      console.error('Error in deleteLoadingImage:', error)
      return { error: 'Error inesperado al eliminar la imagen' }
    }
  }

  /**
   * Get public URL for a loading image
   * @param path - The path of the file
   * @returns Public URL
   */
  static getPublicUrl(path: string): string {
    const { data } = supabase.storage
      .from(this.BUCKET_NAME)
      .getPublicUrl(path)
    
    return data.publicUrl
  }

  /**
   * Check if a URL belongs to the loading images bucket
   * @param url - The URL to check
   * @returns True if URL is from loading images bucket
   */
  static isFromLoadingImagesBucket(url: string): boolean {
    if (!url) return false
    return url.includes(`/storage/v1/object/public/${this.BUCKET_NAME}/`)
  }

  /**
   * Extract the file path from a loading images bucket URL
   * @param url - The full public URL
   * @returns The file path or null if invalid
   */
  static extractPathFromUrl(url: string): string | null {
    if (!this.isFromLoadingImagesBucket(url)) return null
    
    try {
      const urlParts = url.split(`/storage/v1/object/public/${this.BUCKET_NAME}/`)
      return urlParts.length > 1 ? urlParts[1] : null
    } catch {
      return null
    }
  }
}
