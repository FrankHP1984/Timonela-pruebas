import { supabase } from '@/lib/supabase/client'
import { FileUploadResult, ImageUploadOptions, STORAGE_CONFIG } from '@/types/game-content'

/**
 * Servicio para manejo de imágenes en Supabase Storage
 */
export class ImageStorageService {
  private bucketName = STORAGE_CONFIG.BUCKET_NAME

  /**
   * Sube una imagen al bucket de avatares de personajes
   */
  async uploadCharacterAvatar(
    file: File, 
    characterId: string, 
    emotion: string,
    options: ImageUploadOptions = {}
  ): Promise<FileUploadResult> {
    try {
      // Validar el archivo
      const validation = this.validateFile(file, options)
      if (!validation.success) {
        return { success: false, error: validation.error }
      }

      // Procesar imagen si es necesario
      const processedFile = await this.processImage(file, options)

      // Generar ruta del archivo
      const filePath = this.generateFilePath(characterId, emotion, file.name)

      // Subir archivo a Supabase Storage
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .upload(filePath, processedFile, {
          cacheControl: '3600',
          upsert: true // Permite sobrescribir si existe
        })

      if (error) {
        console.error('Error subiendo archivo:', error)
        return { success: false, error: error.message }
      }

      // Obtener URL pública
      const { data: publicUrlData } = supabase.storage
        .from(this.bucketName)
        .getPublicUrl(filePath)

      return {
        success: true,
        filePath: data.path,
        publicUrl: publicUrlData.publicUrl,
        fileSize: processedFile.size,
        fileType: processedFile.type
      }

    } catch (error) {
      console.error('Error en uploadCharacterAvatar:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Error desconocido' 
      }
    }
  }

  /**
   * Elimina una imagen del storage
   */
  async deleteCharacterAvatar(filePath: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.storage
        .from(this.bucketName)
        .remove([filePath])

      if (error) {
        console.error('Error eliminando archivo:', error)
        return { success: false, error: error.message }
      }

      return { success: true }

    } catch (error) {
      console.error('Error en deleteCharacterAvatar:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Error desconocido' 
      }
    }
  }

  /**
   * Obtiene la URL pública de un archivo
   */
  getPublicUrl(filePath: string): string {
    const { data } = supabase.storage
      .from(this.bucketName)
      .getPublicUrl(filePath)
    
    return data.publicUrl
  }

  /**
   * Lista archivos de un personaje
   */
  async listCharacterAvatars(characterId: string): Promise<string[]> {
    try {
      const { data, error } = await supabase.storage
        .from(this.bucketName)
        .list(`characters/${characterId}`)

      if (error) {
        console.error('Error listando archivos:', error)
        return []
      }

      return data?.map(file => `characters/${characterId}/${file.name}`) || []

    } catch (error) {
      console.error('Error en listCharacterAvatars:', error)
      return []
    }
  }
  /**
   * Valida un archivo antes de subirlo
   */
  private validateFile(file: File, options: ImageUploadOptions = {}): { success: boolean; error?: string } {
    const maxSize = options.maxSize || STORAGE_CONFIG.MAX_FILE_SIZE
    const allowedTypes = options.allowedTypes || STORAGE_CONFIG.ALLOWED_TYPES

    // Validar tamaño
    if (file.size > maxSize) {
      return { 
        success: false, 
        error: `El archivo es demasiado grande. Máximo ${this.formatBytes(maxSize)}` 
      }
    }

    // Validar tipo - convertir a string para evitar problemas de tipos
    const allowedTypesArray = Array.from(allowedTypes)
    if (!allowedTypesArray.includes(file.type)) {
      return { 
        success: false, 
        error: `Tipo de archivo no permitido. Tipos válidos: ${allowedTypesArray.join(', ')}` 
      }
    }

    return { success: true }
  }

  /**
   * Procesa la imagen (redimensiona, comprime, etc.)
   * IMPORTANTE: Los GIFs no se procesan para preservar la animación
   */
  private async processImage(file: File, options: ImageUploadOptions = {}): Promise<File> {
    // No procesar GIFs para preservar la animación
    if (file.type === 'image/gif') {
      return file
    }

    const maxWidth = options.maxWidth || STORAGE_CONFIG.MAX_WIDTH
    const maxHeight = options.maxHeight || STORAGE_CONFIG.MAX_HEIGHT
    const quality = options.quality || STORAGE_CONFIG.QUALITY

    // Si no necesita procesamiento, devolver archivo original
    if (!maxWidth && !maxHeight && quality >= 1) {
      return file
    }

    return new Promise((resolve) => {
      const img = new Image()
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')!

      img.onload = () => {
        // Calcular nuevas dimensiones manteniendo proporción
        let { width, height } = this.calculateDimensions(
          img.width, 
          img.height, 
          maxWidth, 
          maxHeight
        )

        // Configurar canvas
        canvas.width = width
        canvas.height = height

        // Dibujar imagen redimensionada
        ctx.drawImage(img, 0, 0, width, height)

        // Convertir a blob con compresión
        canvas.toBlob(
          (blob) => {
            if (blob) {
              const processedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now()
              })
              resolve(processedFile)
            } else {
              resolve(file) // Fallback al archivo original
            }
          },
          file.type,
          quality
        )
      }

      img.onerror = () => resolve(file) // Fallback al archivo original
      img.src = URL.createObjectURL(file)
    })
  }

  /**
   * Calcula dimensiones manteniendo proporción
   */
  private calculateDimensions(
    originalWidth: number, 
    originalHeight: number, 
    maxWidth?: number, 
    maxHeight?: number
  ): { width: number; height: number } {
    let width = originalWidth
    let height = originalHeight

    if (maxWidth && width > maxWidth) {
      height = (height * maxWidth) / width
      width = maxWidth
    }

    if (maxHeight && height > maxHeight) {
      width = (width * maxHeight) / height
      height = maxHeight
    }

    return { width: Math.round(width), height: Math.round(height) }
  }

  /**
   * Genera la ruta del archivo en el bucket
   */
  private generateFilePath(characterId: string, emotion: string, originalName: string): string {
    const timestamp = Date.now()
    const extension = originalName.split('.').pop()
    const sanitizedEmotion = emotion.toLowerCase().replace(/[^a-z0-9]/g, '-')
    
    return `characters/${characterId}/${sanitizedEmotion}-${timestamp}.${extension}`
  }

  /**
   * Formatea bytes en formato legible
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }
}

// Instancia singleton
export const imageStorageService = new ImageStorageService()
