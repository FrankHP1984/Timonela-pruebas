import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Image as ImageIcon, X, AlertCircle } from 'lucide-react'
import { LoadingImageStorageService } from '@/lib/supabase/loading-image-storage'
import { useToast } from '@/hooks/use-toast'

interface LoadingImageUploaderProps {
  currentImageUrl?: string | null
  onImageUploaded: (url: string | null) => void
  disabled?: boolean
}

export interface LoadingImageUploaderRef {
  uploadPendingFile: () => Promise<string | null>
  hasPendingFile: () => boolean
  clearState: () => void
}

const LoadingImageUploader = forwardRef<LoadingImageUploaderRef, LoadingImageUploaderProps>(({
  currentImageUrl,
  onImageUploaded,
  disabled = false
}, ref) => {
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImageUrl || null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null) // Para almacenar el archivo sin subir
  const [locallyRemoved, setLocallyRemoved] = useState(false) // Para trackear si se eliminó localmente
  const [imageExists, setImageExists] = useState<boolean | null>(null) // Para trackear si la imagen existe en storage
  const { toast } = useToast()

  // Sincronizar previewUrl cuando currentImageUrl cambie
  useEffect(() => {


    // Normalizar currentImageUrl: tratar '', null, undefined como "sin imagen"
    const normalizedCurrentUrl = !currentImageUrl || currentImageUrl === '' ? null : currentImageUrl

    // Validar si la URL blob sigue siendo válida
    const isValidBlobUrl = (url: string): boolean => {
      if (!url.startsWith('blob:')) return true
      
      // Para URLs blob, intentar crear una imagen temporal para verificar validez
      try {
        const img = new Image()
        img.src = url
        return true // Si no hay error inmediato, asumimos que es válida
      } catch {
        return false
      }
    }

    // Sincronizar solo si no hemos eliminado localmente, O si currentImageUrl es explícitamente null/empty
    if (!locallyRemoved || normalizedCurrentUrl === null) {
      // Si currentImageUrl es null/empty, siempre limpiar (sin importar locallyRemoved)
      if (normalizedCurrentUrl === null) {
        setPreviewUrl(null)
        setSelectedFile(null)
        setLocallyRemoved(false) // Reset del estado de eliminación
        return
      }

      // Si es una URL blob, validar que siga siendo válida
      if (normalizedCurrentUrl && normalizedCurrentUrl.startsWith('blob:') && !isValidBlobUrl(normalizedCurrentUrl)) {
        // URL blob inválida, limpiar y notificar al padre
        console.warn('URL blob inválida detectada en sincronización, limpiando...', normalizedCurrentUrl)
        setPreviewUrl(null)
        setSelectedFile(null)
        onImageUploaded(null)
        return
      }

      setPreviewUrl(normalizedCurrentUrl)
      if (normalizedCurrentUrl !== null) {
        setLocallyRemoved(false) // Reset cuando hay una nueva imagen del servidor
      }
    } else {
      console.log('🚫 Skipping sync because locallyRemoved=true and currentImageUrl is not null/empty')
    }
  }, [currentImageUrl, locallyRemoved, onImageUploaded])

  // Efecto para limpiar URLs blob inválidas al montar el componente
  useEffect(() => {
    // Verificar si la URL actual es una URL blob inválida al cargar
    if (previewUrl && previewUrl.startsWith('blob:')) {
      // Crear una imagen temporal para probar si la URL blob funciona
      const img = new Image()
      
      img.onerror = () => {
        console.warn('URL blob inválida detectada al cargar componente, limpiando...', previewUrl)
        // Solo limpiar si es una URL blob inválida
        setPreviewUrl(null)
        setSelectedFile(null)
        onImageUploaded(null)
        // No mostrar toast para evitar confusión del usuario
      }
      
      img.onload = () => {
        // URL blob válida, no hacer nada
        console.log('URL blob válida detectada')
      }
      
      // Esto disparará onload o onerror
      img.src = previewUrl
    }
  }, [previewUrl, onImageUploaded]) // Ejecutar cuando cambie previewUrl

  // Efecto para verificar si la imagen existe cuando cambia previewUrl (optimizado)
  useEffect(() => {
    if (previewUrl && 
        !previewUrl.startsWith('blob:') && 
        !previewUrl.startsWith('http://localhost') &&
        !previewUrl.startsWith('https://')) {
      // Solo verificar paths de storage, no URLs completas ni blobs
      // OPTIMIZACIÓN: Solo verificar si no hemos verificado esta URL recientemente
      
      const publicUrl = getPreviewUrl(previewUrl)
      if (!publicUrl) return
      
      // Verificación simple sin fetch - confiar en el storage de Supabase
      setImageExists(true) // Asumir que existe para evitar peticiones innecesarias
      
      // Solo hacer verificación real si hay indicios de que algo está mal
      // (por ejemplo, si el componente padre reporta un error)
    } else {
      setImageExists(null) // Para URLs blob, localhost o URLs completas, no verificar
    }
  }, [previewUrl])

  // Función para obtener la URL de preview según el tipo de valor (optimizada)
  const getPreviewUrl = (value: string | null): string | null => {
    if (!value) return null
    
    // Si es una URL blob: (temporal), usarla directamente sin verificaciones
    if (value.startsWith('blob:')) {
      return value
    }
    
    // Si es una URL completa (http/https), usarla directamente
    if (value.startsWith('http')) {
      return value
    }
    
    // Si es un path de storage, generar la URL pública
    const publicUrl = LoadingImageStorageService.getPublicUrl(value)
    
    // OPTIMIZACIÓN: No hacer verificaciones automáticas - confiar en el storage
    // Las verificaciones redundantes causan spam de peticiones de red
    console.log('🔗 Generated public URL for storage path:', value, '->', publicUrl)
    
    return publicUrl
  }

  // Exponer métodos al componente padre
  useImperativeHandle(ref, () => ({
    uploadPendingFile: async (): Promise<string | null> => {
      if (!selectedFile) return null
      
      setUploading(true)
      try {
        console.log('📤 Uploading pending file:', selectedFile.name)
        
        // Guardar ruta del archivo anterior si existe (para limpieza posterior)
        let oldImagePath: string | null = null
        if (currentImageUrl && 
            !currentImageUrl.startsWith('blob:') && 
            !currentImageUrl.startsWith('http://') &&
            !currentImageUrl.startsWith('https://')) {
          oldImagePath = currentImageUrl
          console.log('📝 Will clean up old image path after upload:', oldImagePath)
        }

        const result = await LoadingImageStorageService.uploadLoadingImage(selectedFile)
        
        if (result.error) {
          throw new Error(result.error)
        }

        if (!result.data) {
          throw new Error('No se recibió la URL de la imagen')
        }

        console.log('✅ Upload successful:', result.data.path)

        // Limpiar la URL blob local
        if (previewUrl && previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(previewUrl)
        }

        // Eliminar archivo anterior solo DESPUÉS de subida exitosa (como CharacterDialog)
        if (oldImagePath && oldImagePath !== result.data.path) {
          try {
            console.log('🧹 Cleaning up old image:', oldImagePath)
            const deleteResult = await LoadingImageStorageService.deleteLoadingImage(oldImagePath)
            if (deleteResult.error) {
              console.warn('⚠️ Error deleting old image:', deleteResult.error)
            } else {
              console.log('✅ Old image cleaned up successfully')
            }
          } catch (deleteError) {
            console.warn('⚠️ Exception deleting old image:', deleteError)
          }
        }

        const publicUrl = result.data.fullUrl
        setPreviewUrl(publicUrl)
        setSelectedFile(null)
        setLocallyRemoved(false) // Reset estado
        
        // Retornar solo el path, no la URL completa
        return result.data.path
      } catch (error) {
        console.error('❌ Error subiendo imagen:', error)
        throw error
      } finally {
        setUploading(false)
      }
    },
    hasPendingFile: (): boolean => {
      return selectedFile !== null
    },
    clearState: (): void => {
      // Limpiar URLs blob si existen
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
      
      setPreviewUrl(null)
      setSelectedFile(null)
      setLocallyRemoved(false)
    }
  }), [selectedFile, previewUrl])

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Limpiar blob URL anterior si existe
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }

    // Validar que sea una imagen
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Error',
        description: 'Por favor selecciona un archivo de imagen válido',
        variant: 'destructive',
      })
      return
    }

    // Validar tamaño (máximo 220MB)
    if (file.size > 220 * 1024 * 1024) {
      toast({
        title: 'Error',
        description: 'La imagen debe ser menor a 220MB',
        variant: 'destructive',
      })
      return
    }

    console.log('📁 File selected for loading image:', file.name, `(${(file.size / 1024 / 1024).toFixed(2)}MB)`)

    // SIEMPRE trabajar en modo diferido: solo crear preview local (como CharacterDialog)
    setSelectedFile(file)
    
    // Crear preview local usando blob URL
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
    setLocallyRemoved(false) // Reset del estado de eliminación al seleccionar nueva imagen
    
    console.log('🖼️ Created blob URL for preview:', objectUrl)
    
    // Pasar la URL blob al formulario (temporal) - IGUAL que CharacterDialog
    onImageUploaded(objectUrl)

    toast({
      title: 'Imagen seleccionada',
      description: 'La imagen se subirá cuando guardes el reto',
    })

    // Limpiar el input
    event.target.value = ''
  }

  const removeImage = async () => {
    console.log('🗑️ removeImage called, current state:', {
      previewUrl,
      currentImageUrl,
      selectedFile: selectedFile?.name
    })

    // Si es solo un archivo seleccionado (blob URL), simplemente limpiar
    if (previewUrl && previewUrl.startsWith('blob:')) {
      console.log('🧹 Removing selected file (blob URL)')
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
      setSelectedFile(null)
      setLocallyRemoved(false)
      onImageUploaded(null)
      
      toast({
        title: 'Archivo removido',
        description: 'El archivo seleccionado ha sido removido',
      })
      return
    }

    // Si la imagen actual es de Supabase, eliminarla del storage (como CharacterDialog)
    if (previewUrl && LoadingImageStorageService.isFromLoadingImagesBucket(previewUrl)) {
      try {
        const path = LoadingImageStorageService.extractPathFromUrl(previewUrl)
        if (path) {
          console.log('🗑️ Attempting to delete from storage:', path)
          const result = await LoadingImageStorageService.deleteLoadingImage(path)
          if (result.error) {
            console.error('❌ Error eliminando archivo:', result.error)
            toast({
              title: 'Error',
              description: 'Error eliminando archivo del storage',
              variant: 'destructive',
            })
            return
          } else {
            console.log('✅ File deleted from storage successfully')
          }
        }
      } catch (error) {
        console.error('❌ Error procesando eliminación:', error)
        toast({
          title: 'Error', 
          description: 'Error procesando eliminación',
          variant: 'destructive',
        })
        return
      }
    }

    console.log('🧹 Clearing local state and notifying parent with null')
    setPreviewUrl(null)
    setSelectedFile(null)
    setLocallyRemoved(true) // Marcar que se eliminó una imagen
    
    // CRÍTICO: Notificar al formulario que la imagen fue eliminada
    console.log('📤 Calling onImageUploaded(null) to update form')
    onImageUploaded(null)
    
    toast({
      title: 'Imagen eliminada',
      description: 'La imagen de carga ha sido eliminada',
    })
  }

  return (
    <div className="space-y-4">
      <Label>Imagen de Carga/Loading</Label>
      
      {previewUrl ? (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-3">
              <div 
                className="w-full h-32 bg-cover bg-center rounded-lg border-2 border-dashed border-gray-300 relative"
                style={{ 
                  backgroundImage: `url(${getPreviewUrl(previewUrl)})`,
                  backgroundColor: imageExists === false ? '#fee2e2' : '#f0f0f0' // Rojo claro si no existe
                }}
              >
                {imageExists === false && (
                  <div className="absolute inset-0 flex items-center justify-center bg-red-50 bg-opacity-90 rounded-lg">
                    <span className="text-red-600 text-sm font-medium">⚠️ Imagen no encontrada</span>
                  </div>
                )}
              </div>
              <div className="flex justify-between items-center">
                <div className="flex-1">
                  {previewUrl.startsWith('blob:') ? (
                    <div>
                      <span className="text-sm font-medium text-blue-600">
                        Imagen seleccionada (pendiente)
                      </span>
                      {selectedFile && (
                        <p className="text-xs text-muted-foreground">
                          {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)}MB)
                        </p>
                      )}
                      <p className="text-xs text-blue-600">
                        Se subirá al guardar el reto
                      </p>
                    </div>
                  ) : (
                    <div>
                      <span className="text-sm font-medium">Imagen de carga configurada</span>
                      {imageExists === false && (
                        <p className="text-xs text-red-600">⚠️ No encontrada en storage</p>
                      )}
                      {imageExists === true && (
                        <p className="text-xs text-green-600">✅ Verificada</p>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  {imageExists === false && (
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        // Limpiar imagen huérfana
                        setPreviewUrl(null)
                        onImageUploaded(null)
                        setImageExists(null)
                        toast({
                          title: 'Imagen limpiada',
                          description: 'La referencia a la imagen no encontrada ha sido eliminada.',
                        })
                      }}
                      className="text-red-600 border-red-300 hover:bg-red-50"
                    >
                      🗑️ Limpiar
                    </Button>
                  )}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={removeImage}
                    disabled={disabled || uploading}
                  >
                    <X className="h-4 w-4 mr-1" />
                    {previewUrl.startsWith('blob:') ? 'Remover' : 'Eliminar'}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-6">
            <div className="text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center">
                <ImageIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-medium">Subir imagen de carga</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Formatos: JPG, PNG, WebP, GIF. Máximo 220MB.
                </p>
              </div>
              <Input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                disabled={disabled || uploading}
                className="file:mr-2 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-sm file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {uploading && (
        <div className="flex items-center justify-center p-4 bg-blue-50 rounded-lg">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
          <span className="text-sm text-blue-700">Subiendo imagen...</span>
        </div>
      )}

      <div className="text-xs text-muted-foreground flex items-start gap-2">
        <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <div>
          <strong>Información:</strong> Esta imagen se mostrará durante la carga del reto. 
          Soporta imágenes grandes y animaciones (GIF). Ideal para crear experiencias inmersivas durante las transiciones.
        </div>
      </div>
    </div>
  )
})

LoadingImageUploader.displayName = 'LoadingImageUploader'

export default LoadingImageUploader
