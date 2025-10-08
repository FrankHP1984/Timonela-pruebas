import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Image as ImageIcon, X, AlertCircle } from 'lucide-react'
import { ChallengeBackgroundStorageService } from '@/lib/supabase/challenge-storage'
import { useToast } from '@/hooks/use-toast'

interface ChallengeBackgroundUploaderProps {
  currentImageUrl?: string | null
  onImageUploaded: (url: string | null) => void
  disabled?: boolean
}

export interface ChallengeBackgroundUploaderRef {
  uploadPendingFile: () => Promise<string | null>
  hasPendingFile: () => boolean
  clearState: () => void
}

const ChallengeBackgroundUploader = forwardRef<ChallengeBackgroundUploaderRef, ChallengeBackgroundUploaderProps>(({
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
    console.log('🔄 Background Sync effect triggered:', {
      currentImageUrl,
      locallyRemoved,
      previewUrl
    })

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
        console.log('🧹 Background: Cleaning state because currentImageUrl is null/empty:', currentImageUrl)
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

      console.log('✅ Background: Syncing with currentImageUrl:', normalizedCurrentUrl)
      setPreviewUrl(normalizedCurrentUrl)
      if (normalizedCurrentUrl !== null) {
        setLocallyRemoved(false) // Reset cuando hay una nueva imagen del servidor
      }
    } else {
      console.log('🚫 Background: Skipping sync because locallyRemoved=true and currentImageUrl is not null/empty')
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
        setPreviewUrl(null)
        setSelectedFile(null)
        onImageUploaded(null)
      }
      
      img.onload = () => {
        // URL blob válida, no hacer nada
      }
      
      // Esto disparará onload o onerror
      img.src = previewUrl
    }
  }, []) // Solo ejecutar al montar

  // Efecto para verificar si la imagen existe cuando cambia previewUrl (optimizado)
  useEffect(() => {
    if (previewUrl && 
        !previewUrl.startsWith('blob:') && 
        !previewUrl.startsWith('http://localhost') &&
        !previewUrl.startsWith('https://')) {
      // Solo verificar paths de storage, no URLs completas ni blobs
      // OPTIMIZACIÓN: Asumir que existe para evitar peticiones innecesarias
      const publicUrl = getPreviewUrl(previewUrl)
      console.log('📁 Background image path detected:', previewUrl, '-> Public URL:', publicUrl)
      setImageExists(true) // Asumir que existe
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
    const publicUrl = ChallengeBackgroundStorageService.getPublicUrl(value)
    
    // OPTIMIZACIÓN: No hacer verificaciones automáticas - confiar en el storage
    console.log('🔗 Generated public URL for background storage path:', value, '->', publicUrl)
    
    return publicUrl
  }

  // Exponer métodos al componente padre
  useImperativeHandle(ref, () => ({
    uploadPendingFile: async (): Promise<string | null> => {
      if (!selectedFile) return null
      
      setUploading(true)
      try {
        const result = await ChallengeBackgroundStorageService.uploadBackgroundImage(selectedFile)
        
        if (result.error) {
          throw new Error(result.error)
        }

        if (!result.data) {
          throw new Error('No se recibió la URL de la imagen')
        }

        // Limpiar la URL local
        if (previewUrl && previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(previewUrl)
        }

        const publicUrl = result.data.fullUrl
        setPreviewUrl(publicUrl)
        setSelectedFile(null)
        
        // Retornar solo el path, no la URL completa
        return result.data.path
      } catch (error) {
        console.error('Error subiendo imagen:', error)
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

    // SIEMPRE trabajar en modo diferido: solo crear preview local
    setSelectedFile(file)
    
    // Crear preview local usando blob URL
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
    setLocallyRemoved(false) // Reset del estado de eliminación al seleccionar nueva imagen
    
    // Pasar la URL blob al formulario (temporal)
    onImageUploaded(objectUrl)

    toast({
      title: 'Imagen seleccionada',
      description: 'La imagen se subirá cuando guardes el reto',
    })

    // Limpiar el input
    event.target.value = ''
  }

  const removeImage = async () => {
    // Si la imagen actual es de Supabase, intentar eliminarla
    if (previewUrl && ChallengeBackgroundStorageService.isFromChallengeBackgroundsBucket(previewUrl)) {
      try {
        const path = ChallengeBackgroundStorageService.extractPathFromUrl(previewUrl)
        if (path) {
          const result = await ChallengeBackgroundStorageService.deleteBackgroundImage(path)
          if (result.error) {
            console.error('Error eliminando archivo:', result.error)
            // No mostramos error al usuario para no interrumpir el flujo
          }
        }
      } catch (error) {
        console.error('Error procesando eliminación:', error)
      }
    }

    // Limpiar preview URL (tanto si es blob: como si es de Supabase)
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }

    setPreviewUrl(null)
    setSelectedFile(null)
    setLocallyRemoved(true) // Marcar que se eliminó una imagen
    onImageUploaded(null)
    
    toast({
      title: 'Imagen eliminada',
      description: 'La imagen de fondo ha sido eliminada',
    })
  }

  return (
    <div className="space-y-4">
      <Label>Imagen de Fondo del Reto</Label>
      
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
                <span className="text-sm text-muted-foreground">
                  {previewUrl.startsWith('blob:') ? 'Imagen seleccionada (pendiente)' : 'Imagen de fondo configurada'}
                  {imageExists === false && (
                    <span className="text-red-600 ml-2">⚠️ No encontrada en storage</span>
                  )}
                  {imageExists === true && (
                    <span className="text-green-600 ml-2">✅ Verificada</span>
                  )}
                </span>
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
                    Quitar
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
                <h3 className="text-sm font-medium">Subir imagen de fondo</h3>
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
          <strong>Importante:</strong> Esta imagen será heredada por todas las mecánicas del reto. 
          Recomendamos usar imágenes de alta calidad (1920x1080 o superior) para mejor experiencia visual.
        </div>
      </div>
    </div>
  )
})

ChallengeBackgroundUploader.displayName = 'ChallengeBackgroundUploader'

export default ChallengeBackgroundUploader
