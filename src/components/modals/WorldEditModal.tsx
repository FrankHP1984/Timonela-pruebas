import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Upload, X, Image as ImageIcon, Music, Volume2 } from 'lucide-react'
import { toast } from 'sonner'
import { GameContentService } from '@/services/game-content.service'
import { World, CreateWorldData, UpdateWorldData } from '@/types/game-content'
import { useAuth } from '@/contexts/AuthContext'
import { SupabaseStorageService } from '@/lib/supabase/storage'

interface WorldEditModalProps {
  isOpen: boolean
  onClose: () => void
  world?: World | null
  onSuccess?: () => void
}

export function WorldEditModal({ isOpen, onClose, world, onSuccess }: WorldEditModalProps) {
  const { profile } = useAuth()
  const [formData, setFormData] = useState<CreateWorldData>({
    name: '',
    description: '',
    menu_image: '',
    background_audio: '',
    order_num: 0,
    active: true
  })
  const [selectedFile, setSelectedFile] = useState<File | null>(null) // Image file to upload when saving
  const [previewUrl, setPreviewUrl] = useState<string | null>(null) // Local image preview URL
  
  // Estados para audio
  const [selectedAudioFile, setSelectedAudioFile] = useState<File | null>(null) // Audio file to upload when saving
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null) // Local audio preview URL

  const gameContentService = new GameContentService()
  const userRole = profile?.role
  const canEdit = userRole === 'superadmin'

  // Resetear formulario cuando cambia el mundo o se abre el modal
  useEffect(() => {
    if (isOpen) {
      if (world) {
        setFormData({
          name: world.name,
          description: world.description || '',
          menu_image: world.menu_image || '',
          background_audio: world.background_audio || '',
          order_num: world.order_num,
          active: world.active
        })
      } else {
        resetForm()
      }
    }
  }, [isOpen, world])

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      menu_image: '',
      background_audio: '',
      order_num: 0,
      active: true
    })
    // Clear file selection and preview
    setSelectedFile(null)
    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
    
    // Clear audio selection and preview
    setSelectedAudioFile(null)
    if (audioPreviewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(audioPreviewUrl)
    }
    setAudioPreviewUrl(null)
  }

  const handleImageChange = async (file: File | string) => {
    if (typeof file === 'string') {
      // Handle URL input (external image)
      setFormData({ ...formData, menu_image: file })
      setSelectedFile(null)
      if (previewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl)
      }
      setPreviewUrl(null)
    } else {
      // Handle file selection - create preview but don't upload yet
      const objectUrl = URL.createObjectURL(file)
      setSelectedFile(file)
      setPreviewUrl(objectUrl)
      setFormData({ ...formData, menu_image: '' }) // Clear URL since we have a file
      
      toast.success('Imagen seleccionada. Se subirá al guardar.')
    }
  }

  const handleRemoveImage = async () => {
    // Clear file selection and preview
    setSelectedFile(null)
    if (previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl(null)
    setFormData({ ...formData, menu_image: '' })
    
    toast.success('Imagen eliminada')
  }

  // =============================================
  // FUNCIONES PARA MANEJAR AUDIO
  // =============================================
  
  const handleAudioChange = async (file: File) => {
    // Handle file selection - create preview but don't upload yet
    const objectUrl = URL.createObjectURL(file)
    setSelectedAudioFile(file)
    setAudioPreviewUrl(objectUrl)
    setFormData({ ...formData, background_audio: '' }) // Clear URL since we have a file
    
    toast.success('Audio seleccionado. Se subirá al guardar.')
  }

  const handleRemoveAudio = async () => {
    // Clear file selection and preview
    setSelectedAudioFile(null)
    if (audioPreviewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(audioPreviewUrl)
    }
    setAudioPreviewUrl(null)
    setFormData({ ...formData, background_audio: '' })
    
    toast.success('Audio eliminado')
  }

  const handleCreateWorld = async () => {
    if (!canEdit) {
      toast.error('Solo los superadministradores pueden crear mundos')
      return
    }

    if (!formData.name.trim()) {
      toast.error('El nombre del mundo es requerido')
      return
    }

    try {
      let finalImagePath = formData.menu_image
      let finalAudioPath = formData.background_audio

      // Upload image if selected
      if (selectedFile) {
        const toastId = toast.loading('Subiendo imagen...')
        const uploadResult = await SupabaseStorageService.uploadImage(selectedFile, 'worlds')
        toast.dismiss(toastId)
        
        if (uploadResult.error) {
          toast.error(`Error subiendo imagen: ${uploadResult.error}`)
          return
        } else if (uploadResult.data) {
          finalImagePath = uploadResult.data.path
        }
      }

      // Upload audio if selected
      if (selectedAudioFile) {
        const toastId = toast.loading('Subiendo audio...')
        const uploadResult = await SupabaseStorageService.uploadAudio(selectedAudioFile, 'worlds')
        toast.dismiss(toastId)
        
        if (uploadResult.error) {
          toast.error(`Error subiendo audio: ${uploadResult.error}`)
          // If image was uploaded, clean it up since we're aborting
          if (selectedFile && finalImagePath && finalImagePath !== formData.menu_image) {
            SupabaseStorageService.deleteImage(finalImagePath).catch(console.warn)
          }
          return
        } else if (uploadResult.data) {
          finalAudioPath = uploadResult.data.path
        }
      }

      // Create world with final paths
      const worldData = { 
        ...formData, 
        menu_image: finalImagePath,
        background_audio: finalAudioPath
      }
      const result = await gameContentService.createWorld(worldData)
      
      if (result.error) {
        toast.error(result.error)
        // If world creation failed but we uploaded files, clean them up
        if (selectedFile && finalImagePath && finalImagePath !== formData.menu_image) {
          SupabaseStorageService.deleteImage(finalImagePath).catch(console.warn)
        }
        if (selectedAudioFile && finalAudioPath && finalAudioPath !== formData.background_audio) {
          SupabaseStorageService.deleteAudio(finalAudioPath).catch(console.warn)
        }
      } else {
        toast.success('Mundo creado correctamente')
        onClose()
        resetForm()
        onSuccess?.()
      }
    } catch (error) {
      toast.error('Error al crear el mundo')
    }
  }

  const handleUpdateWorld = async () => {
    if (!canEdit || !world) {
      toast.error('Solo los superadministradores pueden editar mundos')
      return
    }

    if (!formData.name.trim()) {
      toast.error('El nombre del mundo es requerido')
      return
    }

    try {
      let finalImagePath = formData.menu_image
      let finalAudioPath = formData.background_audio

      // Upload new image if selected
      if (selectedFile) {
        const toastId = toast.loading('Subiendo imagen...')
        const uploadResult = await SupabaseStorageService.uploadImage(selectedFile, 'worlds')
        toast.dismiss(toastId)
        
        if (uploadResult.error) {
          toast.error(`Error subiendo imagen: ${uploadResult.error}`)
          return
        } else if (uploadResult.data) {
          finalImagePath = uploadResult.data.path
          
          // Clean up old image if it was from storage
          const oldImagePath = world.menu_image
          if (oldImagePath && 
              oldImagePath !== finalImagePath && 
              !oldImagePath.startsWith('http')) {
            SupabaseStorageService.deleteImage(oldImagePath).catch(error => {
              console.warn('Failed to delete old image:', error)
            })
          }
        }
      } else if (formData.menu_image === '' && world.menu_image) {
        // User removed image (finalImagePath is empty but world had image)
        // Clean up old image from storage
        const oldImagePath = world.menu_image
        if (oldImagePath && !oldImagePath.startsWith('http')) {
          SupabaseStorageService.deleteImage(oldImagePath).catch(error => {
            console.warn('Failed to delete removed image:', error)
          })
        }
        finalImagePath = '' // Ensure it's explicitly empty
      }

      // Upload new audio if selected
      if (selectedAudioFile) {
        const toastId = toast.loading('Subiendo audio...')
        const uploadResult = await SupabaseStorageService.uploadAudio(selectedAudioFile, 'worlds')
        toast.dismiss(toastId)
        
        if (uploadResult.error) {
          toast.error(`Error subiendo audio: ${uploadResult.error}`)
          // If image was uploaded, clean it up since we're aborting
          if (selectedFile && finalImagePath && finalImagePath !== formData.menu_image) {
            SupabaseStorageService.deleteImage(finalImagePath).catch(console.warn)
          }
          return
        } else if (uploadResult.data) {
          finalAudioPath = uploadResult.data.path
          
          // Clean up old audio if it was from storage
          const oldAudioPath = world.background_audio
          if (oldAudioPath && 
              oldAudioPath !== finalAudioPath && 
              !oldAudioPath.startsWith('http')) {
            SupabaseStorageService.deleteAudio(oldAudioPath).catch(error => {
              console.warn('Failed to delete old audio:', error)
            })
          }
        }
      } else if (formData.background_audio === '' && world.background_audio) {
        // User removed audio (finalAudioPath is empty but world had audio)
        // Clean up old audio from storage
        const oldAudioPath = world.background_audio
        if (oldAudioPath && !oldAudioPath.startsWith('http')) {
          SupabaseStorageService.deleteAudio(oldAudioPath).catch(error => {
            console.warn('Failed to delete removed audio:', error)
          })
        }
        finalAudioPath = '' // Ensure it's explicitly empty
      }

      // Update world with final paths
      const updateData: UpdateWorldData = {
        name: formData.name,
        description: formData.description,
        menu_image: finalImagePath,
        background_audio: finalAudioPath,
        order_num: formData.order_num,
        active: formData.active
      }

      const result = await gameContentService.updateWorld(world.id, updateData)
      if (result.error) {
        toast.error(result.error)
        // If update failed but we uploaded new files, clean them up
        if (selectedFile && finalImagePath && finalImagePath !== formData.menu_image) {
          SupabaseStorageService.deleteImage(finalImagePath).catch(console.warn)
        }
        if (selectedAudioFile && finalAudioPath && finalAudioPath !== formData.background_audio) {
          SupabaseStorageService.deleteAudio(finalAudioPath).catch(console.warn)
        }
      } else {
        toast.success('Mundo actualizado correctamente')
        onClose()
        resetForm()
        onSuccess?.()
      }
    } catch (error) {
      toast.error('Error al actualizar el mundo')
    }
  }

  const handleClose = () => {
    resetForm()
    onClose()
  }

  const handleSubmit = () => {
    if (world) {
      handleUpdateWorld()
    } else {
      handleCreateWorld()
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {world ? 'Editar Mundo' : 'Crear Nuevo Mundo'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pb-4">
          <div>
            <Label htmlFor="name">Nombre *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Nombre del mundo"
            />
          </div>
          <div>
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Descripción del mundo"
              rows={3}
            />
          </div>            
          <div>              
            <Label>Imagen del mundo</Label>
            <div className="space-y-3">
              {/* Preview de imagen actual o seleccionada */}
              {(formData.menu_image || previewUrl) && (
                <div className="relative group">
                  <div className="aspect-video bg-muted rounded-md overflow-hidden border">
                    <img
                      src={previewUrl || (formData.menu_image?.startsWith('http') 
                        ? formData.menu_image 
                        : SupabaseStorageService.getPublicUrl(formData.menu_image || ''))}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={() => {
                        toast.error('Error cargando la imagen')
                        handleRemoveImage()
                      }}
                    />
                  </div>
                  {canEdit && (
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={handleRemoveImage}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              )}

              {/* Área de selección de archivo */}
              {!formData.menu_image && !previewUrl && canEdit && (
                <div className="border-2 border-dashed rounded-lg p-4 sm:p-6 text-center border-muted-foreground/25 hover:border-muted-foreground/50">
                  <div className="flex flex-col items-center gap-3 sm:gap-4">
                    <div className="flex flex-col items-center gap-2">
                      <Upload className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
                      <div className="text-xs sm:text-sm">
                        <p className="font-medium">Selecciona una imagen</p>
                        <p className="text-muted-foreground">PNG, JPG, GIF hasta 5MB</p>
                      </div>
                    </div>
                    
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById('file-input')?.click()}
                      className="gap-2"
                    >
                      <ImageIcon className="h-4 w-4" />
                      <span className="hidden sm:inline">Seleccionar archivo</span>
                      <span className="sm:hidden">Seleccionar</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Input oculto para archivos */}
              <input
                id="file-input"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    // Validaciones
                    if (!file.type.startsWith('image/')) {
                      toast.error('El archivo debe ser una imagen')
                      return
                    }
                    if (file.size > 5 * 1024 * 1024) {
                      toast.error('La imagen debe ser menor a 5MB')
                      return
                    }
                    handleImageChange(file)
                  }
                }}
                className="hidden"
                disabled={!canEdit}
              />
            </div>
          </div>
          
          {/* Campo de audio */}
          <div>              
            <Label>Audio de fondo del mundo</Label>
            <div className="space-y-3">
              {/* Preview de audio actual o seleccionado */}
              {(formData.background_audio || audioPreviewUrl) && (
                <div className="relative group">
                  <div className="bg-muted rounded-md p-3 sm:p-4 border">
                    <div className="flex items-start sm:items-center gap-3 flex-col sm:flex-row">
                      <Volume2 className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0 w-full">
                        <p className="text-sm font-medium truncate">
                          {selectedAudioFile?.name || 'Audio de fondo'}
                        </p>
                        <audio 
                          controls 
                          className="w-full mt-2"
                          src={audioPreviewUrl || (formData.background_audio?.startsWith('http') 
                            ? formData.background_audio 
                            : SupabaseStorageService.getAudioPublicUrl(formData.background_audio || ''))}
                        >
                          Tu navegador no soporta el elemento de audio.
                        </audio>
                      </div>
                      {canEdit && (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={handleRemoveAudio}
                          className="opacity-0 group-hover:opacity-100 transition-opacity self-start sm:self-center"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Área de selección de archivo de audio */}
              {!formData.background_audio && !audioPreviewUrl && canEdit && (
                <div className="border-2 border-dashed rounded-lg p-4 sm:p-6 text-center border-muted-foreground/25 hover:border-muted-foreground/50">
                  <div className="flex flex-col items-center gap-3 sm:gap-4">
                    <div className="flex flex-col items-center gap-2">
                      <Music className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
                      <div className="text-xs sm:text-sm">
                        <p className="font-medium">Selecciona un archivo de audio</p>
                        <p className="text-muted-foreground">MP3, WAV, OGG hasta 10MB</p>
                      </div>
                    </div>
                    
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById('audio-input')?.click()}
                      className="gap-2"
                    >
                      <Music className="h-4 w-4" />
                      <span className="hidden sm:inline">Seleccionar audio</span>
                      <span className="sm:hidden">Seleccionar</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* Input oculto para archivos de audio */}
              <input
                id="audio-input"
                type="file"
                accept="audio/*"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    // Validaciones
                    const allowedTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/aac']
                    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(mp3|wav|ogg|m4a|aac)$/i)) {
                      toast.error('El archivo debe ser un audio válido (MP3, WAV, OGG, M4A, AAC)')
                      return
                    }
                    if (file.size > 10 * 1024 * 1024) {
                      toast.error('El archivo de audio debe ser menor a 10MB')
                      return
                    }
                    handleAudioChange(file)
                  }
                }}
                className="hidden"
                disabled={!canEdit}
              />
            </div>
          </div>
          
          <div>
            <Label htmlFor="order_num">Número de orden *</Label>
            <Input
              id="order_num"
              type="number"
              value={formData.order_num}
              onChange={(e) => setFormData({ ...formData, order_num: parseInt(e.target.value) || 0 })}
              min="0"
            />
          </div>
          <div className="flex items-center space-x-2">
            <Switch
              id="active"
              checked={formData.active}
              onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
            />
            <Label htmlFor="active">Mundo activo</Label>
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-0 sm:space-x-2 pt-4">
            <Button variant="outline" onClick={handleClose} className="order-2 sm:order-1">
              Cancelar
            </Button>
            <Button onClick={handleSubmit} className="order-1 sm:order-2">
              {world ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
