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
 * Utility functions for Supabase Storage operations
 */
export class SupabaseStorageService {
  private static readonly BUCKET_NAME = 'world-images'
  private static readonly AUDIO_BUCKET_NAME = 'world-audios'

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
   * Upload an image file to Supabase Storage
   * @param file - The file to upload
   * @param folder - Optional folder within the bucket (default: 'worlds')
   * @returns Upload result with path and full URL
   */  static async uploadImage(file: File, folder: string = 'worlds'): Promise<UploadResult> {
    try {
      // Check if user has permission to upload
      const hasAccess = await this.checkSuperAdminAccess()
      if (!hasAccess) {
        return { error: 'Solo los superadministradores pueden subir imágenes' }
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        return { error: 'El archivo debe ser una imagen' }
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024 // 5MB
      if (file.size > maxSize) {
        return { error: 'El archivo no puede exceder 5MB' }
      }

      // Generate unique filename
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `${folder}/${fileName}`

      // Upload file directly (bucket should already exist)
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
      console.error('Storage service error:', error)
      return { error: 'Error inesperado al subir la imagen' }
    }
  }

  /**
   * Delete an image from Supabase Storage
   * @param path - The path of the file to delete
   * @returns Delete result
   */  static async deleteImage(path: string): Promise<DeleteResult> {
    try {
      // Check if user has permission to delete
      const hasAccess = await this.checkSuperAdminAccess()
      if (!hasAccess) {
        return { error: 'Solo los superadministradores pueden eliminar imágenes' }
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
      console.error('Storage service error:', error)
      return { error: 'Error inesperado al eliminar la imagen' }
    }
  }

  /**
   * Get the public URL for a stored image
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
      
      if (url.includes(baseUrl)) {
        return url.split(`${baseUrl}/${this.BUCKET_NAME}/`)[1]
      }
      
      return null
    } catch {
      return null
    }
  }

  // =============================================
  // MÉTODOS PARA GESTIÓN DE AUDIO
  // =============================================

  /**
   * Upload an audio file to Supabase Storage
   * @param file - The audio file to upload
   * @param folder - Optional folder within the bucket (default: 'worlds')
   * @returns Upload result with path and full URL
   */
  static async uploadAudio(file: File, folder: string = 'worlds'): Promise<UploadResult> {
    try {
      // Check if user has permission to upload
      const hasAccess = await this.checkSuperAdminAccess()
      if (!hasAccess) {
        return { error: 'Solo los superadministradores pueden subir archivos de audio' }
      }

      // Validate file type (audio files)
      const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/aac']
      if (!allowedTypes.includes(file.type) && !file.name.match(/\.(mp3|wav|ogg|m4a|aac)$/i)) {
        return { error: 'El archivo debe ser un audio válido (MP3, WAV, OGG, M4A, AAC)' }
      }

      // Validate file size (max 10MB for audio)
      const maxSize = 10 * 1024 * 1024 // 10MB
      if (file.size > maxSize) {
        return { error: 'El archivo de audio no puede exceder 10MB' }
      }

      // Generate unique filename
      const fileExt = file.name.split('.').pop()?.toLowerCase() || 'mp3'
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`
      const filePath = `${folder}/${fileName}`

      // Upload file to audio bucket
      const { data, error } = await supabase.storage
        .from(this.AUDIO_BUCKET_NAME)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (error) {
        console.error('Audio upload error:', error)
        return { error: `Error subiendo archivo de audio: ${error.message}` }
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(this.AUDIO_BUCKET_NAME)
        .getPublicUrl(data.path)

      return {
        data: {
          path: data.path,
          fullUrl: urlData.publicUrl
        }
      }
    } catch (error) {
      console.error('Audio storage service error:', error)
      return { error: 'Error inesperado al subir el archivo de audio' }
    }
  }

  /**
   * Delete an audio file from Supabase Storage
   * @param path - The path of the audio file to delete
   * @returns Delete result
   */
  static async deleteAudio(path: string): Promise<DeleteResult> {
    try {
      // Check if user has permission to delete
      const hasAccess = await this.checkSuperAdminAccess()
      if (!hasAccess) {
        return { error: 'Solo los superadministradores pueden eliminar archivos de audio' }
      }

      const { error } = await supabase.storage
        .from(this.AUDIO_BUCKET_NAME)
        .remove([path])

      if (error) {
        console.error('Audio delete error:', error)
        return { error: `Error eliminando archivo de audio: ${error.message}` }
      }

      return {}
    } catch (error) {
      console.error('Audio storage service error:', error)
      return { error: 'Error inesperado al eliminar el archivo de audio' }
    }
  }

  /**
   * Get the public URL for a stored audio file
   * @param path - The path of the stored audio file
   * @returns The public URL
   */
  static getAudioPublicUrl(path: string): string {
    const { data } = supabase.storage
      .from(this.AUDIO_BUCKET_NAME)
      .getPublicUrl(path)
    
    return data.publicUrl
  }

  /**
   * Extract the audio storage path from a full URL
   * @param url - The full URL
   * @returns The storage path or null if not a storage URL
   */
  static extractAudioPathFromUrl(url: string): string | null {
    try {
      const { data } = supabase.storage.from(this.AUDIO_BUCKET_NAME).getPublicUrl('')
      const baseUrl = data.publicUrl.replace(`/${this.AUDIO_BUCKET_NAME}/`, '')
      
      if (url.includes(baseUrl)) {
        return url.split(`${baseUrl}/${this.AUDIO_BUCKET_NAME}/`)[1]
      }
      
      return null
    } catch {
      return null
    }
  }
}
