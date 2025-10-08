import React, { useState, forwardRef, useImperativeHandle } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Image as ImageIcon, X, Upload, ExternalLink } from 'lucide-react'
import { imageStorageService } from '@/services/image-storage.service'
import { useToast } from '@/hooks/use-toast'
import { validateImageFile, formatFileSize } from '@/utils/character-helpers'

interface CharacterAvatarUploaderProps {
  currentImageUrl?: string | null
  currentFilePath?: string | null
  onImageChange: (url: string | null) => void
  disabled?: boolean
}

export interface CharacterAvatarUploaderRef {
  uploadPendingFile: (characterId: string) => Promise<string | null>
  hasPendingFile: () => boolean
}

const CharacterAvatarUploader = forwardRef<CharacterAvatarUploaderRef, CharacterAvatarUploaderProps>(({
  currentImageUrl,
  currentFilePath,
  onImageChange,
  disabled = false
}, ref) => {
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    currentImageUrl || (currentFilePath ? imageStorageService.getPublicUrl(currentFilePath) : null)
  )
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [activeTab, setActiveTab] = useState<'url' | 'upload'>(currentFilePath ? 'upload' : 'url')
  const { toast } = useToast()

  // Función para obtener la URL de preview según el tipo de valor
  const getPreviewUrl = (value: string | null): string | null => {
    if (!value) return null
    
    // Si es una URL blob: (temporal), usarla directamente
    if (value.startsWith('blob:')) {
      return value
    }
    
    // Si es una URL completa (http/https), usarla directamente
    if (value.startsWith('http')) {
      return value
    }
    
    // Si es un path de storage, generar la URL pública
    return imageStorageService.getPublicUrl(value)
  }

  // Exponer métodos al componente padre
  useImperativeHandle(ref, () => ({
    uploadPendingFile: async (characterId: string): Promise<string | null> => {
      if (!selectedFile) return null

      try {
        setUploading(true)
        
        const uploadResult = await imageStorageService.uploadCharacterAvatar(
          selectedFile,
          characterId,
          'main'
        )

        if (!uploadResult.success) {
          throw new Error(uploadResult.error)
        }

        // Limpiar archivo temporal
        if (previewUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(previewUrl)
        }
        setSelectedFile(null)
        setPreviewUrl(null)

        return uploadResult.filePath!

      } catch (error) {
        console.error('Error uploading avatar:', error)
        throw error
      } finally {
        setUploading(false)
      }
    },
    hasPendingFile: (): boolean => {
      return selectedFile !== null
    }
  }), [selectedFile, previewUrl])

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const validation = validateImageFile(file)
    if (!validation.valid) {
      toast({
        title: 'Error',
        description: validation.error,
        variant: 'destructive',
      })
      return
    }

    // Trabajar en modo diferido: solo crear preview local
    setSelectedFile(file)
    
    // Crear preview local usando blob URL
    const objectUrl = URL.createObjectURL(file)
    setPreviewUrl(objectUrl)
    
    // Limpiar el campo URL cuando se selecciona archivo
    onImageChange('')
  }

  const handleUrlChange = (url: string) => {
    // Si hay archivo seleccionado, limpiarlo
    if (selectedFile) {
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
      setSelectedFile(null)
    }
    
    setPreviewUrl(url)
    onImageChange(url)
  }

  const removeImage = () => {
    // Limpiar blob URL si existe
    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }

    setPreviewUrl(null)
    setSelectedFile(null)
    onImageChange(null)
    
    toast({
      title: 'Avatar eliminado',
      description: 'El avatar ha sido eliminado',
    })
  }

  return (
    <div className="space-y-4">
      <Label>Avatar del Personaje</Label>
      
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'url' | 'upload')}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="url" className="flex items-center gap-2">
            <ExternalLink className="h-4 w-4" />
            URL Externa
          </TabsTrigger>
          <TabsTrigger value="upload" className="flex items-center gap-2">
            <Upload className="h-4 w-4" />
            Subir Archivo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="url" className="space-y-3">
          <Input
            placeholder="https://ejemplo.com/avatar.png"
            value={previewUrl?.startsWith('blob:') ? '' : previewUrl || ''}
            onChange={(e) => handleUrlChange(e.target.value)}
            disabled={disabled || uploading}
          />
          <p className="text-xs text-muted-foreground">
            Ingresa la URL de una imagen externa
          </p>
        </TabsContent>

        <TabsContent value="upload" className="space-y-3">
          {!previewUrl ? (
            <Card className="border-dashed">
              <CardContent className="p-6">
                <div className="text-center space-y-4">
                  <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center">
                    <ImageIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <label
                      htmlFor="avatar-upload"
                      className="cursor-pointer text-primary hover:text-primary/80 font-medium"
                    >
                      Haz clic para subir un avatar
                    </label>
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={handleFileUpload}
                      disabled={disabled || uploading}
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      PNG, JPG, WebP, GIF hasta 5MB
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>
      </Tabs>

      {previewUrl && (
        <Card>
          <CardContent className="p-4">
            <div className="space-y-3">
              <div 
                className="w-full h-32 bg-cover bg-center rounded-lg border-2 border-dashed border-gray-300"
                style={{ backgroundImage: `url(${getPreviewUrl(previewUrl)})` }}
              />
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">
                  {previewUrl.startsWith('blob:') 
                    ? 'Archivo seleccionado (se subirá al guardar)' 
                    : previewUrl.startsWith('http') 
                    ? 'URL externa configurada' 
                    : 'Archivo almacenado'
                  }
                  {selectedFile && (
                    <span className="block text-xs">
                      {formatFileSize(selectedFile.size)} • {selectedFile.type}
                    </span>
                  )}
                </span>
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
          </CardContent>
        </Card>
      )}

      {uploading && (
        <div className="text-center text-sm text-muted-foreground">
          Subiendo avatar...
        </div>
      )}
    </div>
  )
})

CharacterAvatarUploader.displayName = 'CharacterAvatarUploader'

export default CharacterAvatarUploader
