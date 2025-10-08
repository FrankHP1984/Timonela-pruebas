import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { Upload, X, Star, Trash2, Plus } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { gameContentService } from '@/services/game-content.service'
import { imageStorageService } from '@/services/image-storage.service'
import { 
  Character, 
  CharacterExpression,
  CreateCharacterData, 
  UpdateCharacterData,
  EMOTIONS,
  EmotionType
} from '@/types/game-content'
import { validateImageFile, formatFileSize, getExpressionAvatarUrl } from '@/utils/character-helpers'

// Helper function para obtener la URL del avatar
const getAvatarUrl = (character: Character): string => {
  // Solo archivos subidos al storage
  if (character.avatar_file_path) {
    return imageStorageService.getPublicUrl(character.avatar_file_path)
  }
  return '/avatars/default.png'
}

const characterSchema = z.object({
  name: z.string().min(1, 'El nombre del personaje es obligatorio'),
  description: z.string().optional(),
  text_color: z.string().regex(/^#[0-9A-F]{6}$/i, 'Debe ser un color hexadecimal válido (ej: #FF0000)').optional().or(z.literal('')),
})

type CharacterFormData = z.infer<typeof characterSchema>

interface CharacterDialogProps {
  character?: Character | null
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

// Estado para gestión de expresiones
interface ExpressionUpload {
  emotion: EmotionType
  file: File | null
  preview: string | null
  uploading: boolean
}

export const CharacterDialog: React.FC<CharacterDialogProps> = ({
  character,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('basic')
  const [expressions, setExpressions] = useState<CharacterExpression[]>([])
  const [expressionUploads, setExpressionUploads] = useState<ExpressionUpload[]>([])
  const [loadingExpressions, setLoadingExpressions] = useState(false)
  // Estados para el avatar principal
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  
  // Estados para emociones personalizadas
  const [customEmotion, setCustomEmotion] = useState('')
  const [showCustomEmotionInput, setShowCustomEmotionInput] = useState(false)
  
  const { toast } = useToast()
  const form = useForm<CharacterFormData>({
    resolver: zodResolver(characterSchema),
    defaultValues: {
      name: '',
      description: '',
      text_color: '',
    },
  })

  // Cargar expresiones cuando se edita un personaje existente
  useEffect(() => {
    if (character?.id && isOpen) {
      loadCharacterExpressions()
    }
  }, [character?.id, isOpen])

  // Limpiar blob URLs al cerrar o desmontar
  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview)
      }
      expressionUploads.forEach(upload => {
        if (upload.preview) {
          URL.revokeObjectURL(upload.preview)
        }
      })
    }
  }, [avatarPreview, expressionUploads])

  const loadCharacterExpressions = async () => {
    if (!character?.id) return
    
    try {
      setLoadingExpressions(true)
      const result = await gameContentService.getCharacterExpressions(character.id)
      if (result.data) {
        setExpressions(result.data)
      }
    } catch (error) {
      console.error('Error cargando expresiones:', error)
    } finally {
      setLoadingExpressions(false)
    }
  }

  // Manejar subida de archivo para expresión
  const handleExpressionFileChange = (emotion: EmotionType, file: File | null) => {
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

    const preview = URL.createObjectURL(file)
    
    setExpressionUploads(prev => {
      const existing = prev.find(upload => upload.emotion === emotion)
      if (existing) {
        // Limpiar preview anterior
        if (existing.preview) URL.revokeObjectURL(existing.preview)
        return prev.map(upload => 
          upload.emotion === emotion 
            ? { ...upload, file, preview, uploading: false }
            : upload
        )
      }
      return [...prev, { emotion, file, preview, uploading: false }]
    })
  }

  // Subir expresión al storage
  const uploadExpression = async (emotion: EmotionType, file: File) => {
    if (!character?.id) {
      toast({
        title: 'Error',
        description: 'Primero debes guardar el personaje',
        variant: 'destructive',
      })
      return
    }

    try {
      setExpressionUploads(prev => 
        prev.map(upload => 
          upload.emotion === emotion 
            ? { ...upload, uploading: true }
            : upload
        )
      )

      // Verificar si existe una expresión anterior para esta emoción
      const existingExpression = expressions.find(exp => exp.emotion === emotion)
      let oldFilePath: string | null = null
      
      if (existingExpression) {
        oldFilePath = existingExpression.avatar_file_path
      }

      // Subir archivo al storage
      const uploadResult = await imageStorageService.uploadCharacterAvatar(
        file,
        character.id,
        emotion
      )

      if (!uploadResult.success) {
        throw new Error(uploadResult.error)
      }

      // Preparar datos de la expresión
      const expressionData = {
        character_id: character.id,
        emotion,
        avatar_file_path: uploadResult.filePath!,
        file_size: uploadResult.fileSize,
        file_type: uploadResult.fileType,
        is_default: expressions.length === 0 // Primera expresión es por defecto
      }

      let result
      if (existingExpression) {
        // Actualizar expresión existente
        result = await gameContentService.updateCharacterExpression(existingExpression.id, expressionData)
      } else {
        // Crear nueva expresión
        result = await gameContentService.createCharacterExpression(expressionData)
      }
      
      if (result.error) {
        throw new Error(result.error)
      }

      // Solo eliminar archivo anterior DESPUÉS de confirmar que la actualización fue exitosa
      if (oldFilePath && oldFilePath !== uploadResult.filePath) {
        try {
          const deleteResult = await imageStorageService.deleteCharacterAvatar(oldFilePath)
          if (deleteResult.success) {
            console.log('Archivo anterior eliminado exitosamente:', oldFilePath)
          } else {
            console.warn('Error eliminando archivo anterior:', deleteResult.error)
            // Opcional: Notificar al usuario que el archivo antiguo no se pudo eliminar
            toast({
              title: 'Advertencia',
              description: 'La nueva imagen se subió correctamente, pero el archivo anterior no se pudo eliminar del storage.',
              variant: 'default',
            })
          }
        } catch (deleteError) {
          console.warn('Error eliminando archivo anterior (excepción):', deleteError)
          // No lanzar error aquí, ya que la actualización fue exitosa
        }
      }

      // Actualizar lista de expresiones
      await loadCharacterExpressions()
      
      // Limpiar upload
      setExpressionUploads(prev => 
        prev.filter(upload => upload.emotion !== emotion)
      )

      toast({
        title: 'Éxito',
        description: `Expresión "${emotion}" subida correctamente`,
      })

    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Error subiendo expresión',
        variant: 'destructive',
      })
      
      setExpressionUploads(prev => 
        prev.map(upload => 
          upload.emotion === emotion 
            ? { ...upload, uploading: false }
            : upload
        )
      )
    }
  }

  // Eliminar expresión
  const deleteExpression = async (expressionId: string, filePath: string) => {
    try {
      // Primero eliminar el registro de la base de datos
      await gameContentService.deleteCharacterExpression(expressionId)
      
      // Luego eliminar el archivo del storage
      const deleteResult = await imageStorageService.deleteCharacterAvatar(filePath)
      
      if (!deleteResult.success) {
        console.warn('Expresión eliminada de BD pero error eliminando archivo:', deleteResult.error)
        // Continúar ya que el registro de BD se eliminó correctamente
      }
      
      await loadCharacterExpressions()
      
      toast({
        title: 'Éxito',
        description: 'Expresión eliminada correctamente',
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error eliminando expresión',
        variant: 'destructive',
      })
    }
  }

  // Establecer como expresión por defecto
  const setAsDefault = async (expressionId: string) => {
    try {
      await gameContentService.updateCharacterExpression(expressionId, { is_default: true })
      await loadCharacterExpressions()
      
      toast({
        title: 'Éxito',
        description: 'Expresión establecida como predeterminada',
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error actualizando expresión',
        variant: 'destructive',
      })
    }
  }

  // Funciones para el avatar principal
  const handleAvatarFileChange = (file: File | null) => {
    // Limpiar blob URL anterior si existe
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview)
    }

    if (!file) {
      setAvatarFile(null)
      setAvatarPreview(null)
      return
    }

    const validation = validateImageFile(file)
    if (!validation.valid) {
      toast({
        title: 'Error',
        description: validation.error,
        variant: 'destructive',
      })
      return
    }

    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }



  const deleteMainAvatar = async () => {
    if (!character?.avatar_file_path) return

    try {
      // Eliminar del storage
      const deleteResult = await imageStorageService.deleteCharacterAvatar(character.avatar_file_path)
      
      if (!deleteResult.success) {
        throw new Error(deleteResult.error || 'Error eliminando archivo del storage')
      }
      
      // Actualizar personaje para quitar ruta de archivo
      const updateData: UpdateCharacterData = {
        avatar_file_path: null,
        avatar_file_size: null,
        avatar_file_type: null,
      }

      const result = await gameContentService.updateCharacter(character.id, updateData)
      
      if (result.error) {
        throw new Error(result.error)
      }

      // Actualizar el estado local del personaje sin cerrar el modal
      Object.assign(character, updateData)

      toast({
        title: 'Éxito',
        description: 'Avatar principal eliminado correctamente',
      })

      // NO llamar onSuccess() para evitar recargar el modal

    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error eliminando avatar',
        variant: 'destructive',
      })
    }
  }

  // Función para agregar emoción personalizada
  const addCustomEmotion = () => {
    const emotion = customEmotion.trim().toLowerCase()
    
    if (!emotion) {
      toast({
        title: 'Error',
        description: 'Ingresa un nombre para la emoción',
        variant: 'destructive',
      })
      return
    }

    // Verificar que no existe ya (predefinida o en expresiones actuales)
    const allEmotions = [...EMOTIONS, ...expressions.map(exp => exp.emotion)]
    if (allEmotions.includes(emotion)) {
      toast({
        title: 'Error', 
        description: 'Esta emoción ya existe',
        variant: 'destructive',
      })
      return
    }

    // Agregar como si fuera una emoción predefinida temporalmente
    const fileInput = document.createElement('input')
    fileInput.type = 'file'
    fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif'
    fileInput.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        handleExpressionFileChange(emotion as EmotionType, file)
        setCustomEmotion('')
        setShowCustomEmotionInput(false)
      }
    }
    fileInput.click()
  }

  // Efecto para resetear el formulario cuando cambia el personaje
  useEffect(() => {
    if (character) {
      form.reset({
        name: character.name,
        description: character.description || '',
        text_color: character.text_color || '',
      })
    } else {
      form.reset({
        name: '',
        description: '',
        text_color: '',
      })
    }
  }, [character, form])

  const onSubmit = async (data: CharacterFormData) => {
    try {
      setLoading(true)

      // Clean empty strings to undefined for optional fields
      const cleanData = {
        name: data.name,
        description: data.description || undefined,
        text_color: data.text_color || undefined,
      }

      let result
      let createdCharacterId: string | undefined

      if (character) {
        // Update existing character
        result = await gameContentService.updateCharacter(character.id, cleanData as UpdateCharacterData)
        createdCharacterId = character.id
      } else {
        // Create new character
        result = await gameContentService.createCharacter(cleanData as CreateCharacterData)
        if (result.data) {
          createdCharacterId = result.data.id
        }
      }

      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
        return
      }

      // Si hay un archivo de avatar pendiente, subirlo (para crear Y editar)
      if (avatarFile && createdCharacterId) {
        try {
          // Guardar ruta del avatar anterior si existe (solo para edición)
          let oldMainAvatarPath: string | null = null
          if (character?.avatar_file_path) {
            oldMainAvatarPath = character.avatar_file_path
          }

          const uploadResult = await imageStorageService.uploadCharacterAvatar(
            avatarFile,
            createdCharacterId,
            'main'
          )

          if (uploadResult.success) {
            // Actualizar personaje con la ruta del archivo
            await gameContentService.updateCharacter(createdCharacterId, {
              avatar_file_path: uploadResult.filePath!,
              avatar_file_size: uploadResult.fileSize,
              avatar_file_type: uploadResult.fileType,
            })

            // Eliminar avatar anterior solo DESPUÉS de subida exitosa y actualización de BD
            if (oldMainAvatarPath && oldMainAvatarPath !== uploadResult.filePath) {
              try {
                const deleteResult = await imageStorageService.deleteCharacterAvatar(oldMainAvatarPath)
                if (deleteResult.success) {
                  console.log('Avatar anterior eliminado exitosamente:', oldMainAvatarPath)
                } else {
                  console.warn('Error eliminando avatar anterior:', deleteResult.error)
                }
              } catch (deleteError) {
                console.warn('Error eliminando avatar anterior (excepción):', deleteError)
              }
            }
          }
          
          // Limpiar estados después de subida exitosa
          if (avatarPreview) URL.revokeObjectURL(avatarPreview)
          setAvatarFile(null)
          setAvatarPreview(null)
        } catch (avatarError) {
          // Si falla la subida del avatar, solo mostrar warning pero no bloquear
          console.warn('Error subiendo avatar:', avatarError)
        }
      }

      toast({
        title: 'Éxito',
        description: character 
          ? 'Personaje actualizado correctamente' 
          : 'Personaje creado correctamente',
      })
      onSuccess()
      onClose()
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error inesperado al guardar el personaje',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    // Limpiar blob URLs antes de cerrar
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview)
    }
    expressionUploads.forEach(upload => {
      if (upload.preview) {
        URL.revokeObjectURL(upload.preview)
      }
    })
    
    // Limpiar estados
    setAvatarFile(null)
    setAvatarPreview(null)
    setExpressionUploads([])
    
    form.reset()
    onClose()
  }
  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {character ? 'Editar Personaje' : 'Nuevo Personaje'}
          </DialogTitle>
          <DialogDescription>
            {character 
              ? 'Modifica los datos del personaje y gestiona sus expresiones' 
              : 'Crea un nuevo personaje y configura sus expresiones'
            }
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="basic">Datos Básicos</TabsTrigger>
            <TabsTrigger value="expressions" disabled={!character}>
              Expresiones {character && expressions.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {expressions.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre *</FormLabel>
                      <FormControl>
                        <Input placeholder="Nombre del personaje" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descripción</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Descripción del personaje (opcional)"
                          rows={3}
                          {...field} 
                        />
                      </FormControl>
                      <FormDescription>
                        Breve descripción del personaje y su rol en la historia
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />                {/* Avatar Principal */}
                <div className="space-y-4">
                  <FormLabel>Avatar Principal</FormLabel>
                  
                  <div className="space-y-3">
                    {/* Preview del avatar actual */}
                    {character?.avatar_file_path && !avatarPreview && (
                      <div className="flex items-center gap-3 p-3 border rounded-lg">
                        <img
                          src={getAvatarUrl(character)}
                          alt="Avatar actual"
                          className="w-16 h-16 rounded-full object-cover"
                          onError={(e) => {
                            console.error('Error loading avatar:', e)
                            e.currentTarget.src = '/avatars/default.png'
                          }}
                        />
                        <div className="flex-1">
                          <p className="text-sm font-medium">Avatar actual</p>
                          <p className="text-xs text-muted-foreground">
                            {formatFileSize(character.avatar_file_size || 0)} • {character.avatar_file_type}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={deleteMainAvatar}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    )}

                    {/* Upload nuevo avatar */}
                    <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6">
                      <div className="text-center">
                        <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                        <div className="text-sm">
                          <label
                            htmlFor="main-avatar-upload"
                            className="cursor-pointer text-primary hover:text-primary/80"
                          >
                            Haz clic para subir un avatar
                          </label>
                          <input
                            id="main-avatar-upload"
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => handleAvatarFileChange(e.target.files?.[0] || null)}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          PNG, JPG, WebP, GIF hasta 5MB
                        </p>
                      </div>
                    </div>

                    {/* Preview del archivo seleccionado */}
                    {avatarPreview && (
                      <div className="flex items-center gap-3 p-3 border rounded-lg bg-muted/50">
                        <img
                          src={avatarPreview}
                          alt="Vista previa"
                          className="w-16 h-16 rounded-full object-cover"
                        />
                        <div className="flex-1">
                          <p className="text-sm font-medium">Nuevo avatar seleccionado</p>
                          <p className="text-xs text-muted-foreground">
                            {avatarFile && formatFileSize(avatarFile.size)} • {avatarFile?.type}
                          </p>
                          <p className="text-xs text-blue-600">
                            Se subirá al guardar el personaje
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (avatarPreview) URL.revokeObjectURL(avatarPreview)
                              setAvatarFile(null)
                              setAvatarPreview(null)
                            }}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {!avatarPreview && (
                      <p className="text-xs text-muted-foreground text-center">
                        El avatar se subirá automáticamente al guardar el personaje
                      </p>
                    )}
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="text_color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color del Texto</FormLabel>
                      <div className="flex gap-2">
                        <FormControl>
                          <Input 
                            placeholder="#FF0000"
                            className="flex-1"
                            {...field} 
                          />
                        </FormControl>
                        {field.value && (
                          <div 
                            className="w-10 h-10 rounded border border-gray-300"
                            style={{ backgroundColor: field.value }}
                            title="Vista previa del color"
                          />
                        )}
                      </div>
                      <FormDescription>
                        Color hexadecimal para los diálogos del personaje (opcional)
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={handleClose}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Guardando...' : (character ? 'Actualizar' : 'Crear')}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="expressions" className="space-y-4">
            {character ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold">Expresiones del Personaje</h3>                    <p className="text-sm text-muted-foreground">
                      Gestiona expresiones predefinidas y personalizadas de {character.name}
                    </p>
                  </div>                  <Badge variant="outline">
                    {expressions.length} expresiones
                  </Badge>
                </div>

                {loadingExpressions ? (
                  <div className="text-center py-8">
                    <p>Cargando expresiones...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {EMOTIONS.map((emotion) => {
                      const existingExpression = expressions.find(exp => exp.emotion === emotion)
                      const upload = expressionUploads.find(upload => upload.emotion === emotion)
                      
                      return (
                        <Card key={emotion} className="relative">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-sm capitalize">
                                {emotion}
                              </CardTitle>
                              {existingExpression?.is_default && (
                                <Badge variant="default" className="text-xs">
                                  <Star className="h-3 w-3 mr-1" />
                                  Por defecto
                                </Badge>
                              )}
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            {/* Vista previa de la imagen */}
                            <div className="aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                              {upload?.preview ? (
                                <img 
                                  src={upload.preview} 
                                  alt={`Preview ${emotion}`}
                                  className="w-full h-full object-cover"
                                />
                              ) : existingExpression ? (
                                <img 
                                  src={getExpressionAvatarUrl(existingExpression)} 
                                  alt={`${character.name} ${emotion}`}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    e.currentTarget.src = '/avatars/default.png'
                                  }}
                                />
                              ) : (
                                <div className="text-center text-muted-foreground">
                                  <Upload className="h-8 w-8 mx-auto mb-2" />
                                  <p className="text-xs">Sin imagen</p>
                                </div>
                              )}
                            </div>

                            {/* Controles */}
                            <div className="space-y-2">
                              {upload?.file ? (
                                <div className="space-y-2">
                                  <p className="text-xs text-muted-foreground">
                                    {upload.file.name} ({formatFileSize(upload.file.size)})
                                  </p>
                                  <div className="flex gap-2">
                                    <Button
                                      size="sm"
                                      onClick={() => uploadExpression(emotion, upload.file!)}
                                      disabled={upload.uploading}
                                      className="flex-1"
                                    >
                                      {upload.uploading ? 'Subiendo...' : 'Subir'}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        if (upload.preview) URL.revokeObjectURL(upload.preview)
                                        setExpressionUploads(prev => 
                                          prev.filter(u => u.emotion !== emotion)
                                        )
                                      }}
                                    >
                                      <X className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </div>
                              ) : existingExpression ? (
                                <div className="flex gap-2">
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0]
                                      if (file) handleExpressionFileChange(emotion, file)
                                    }}
                                    className="hidden"
                                    id={`file-${emotion}`}
                                  />
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => document.getElementById(`file-${emotion}`)?.click()}
                                    className="flex-1"
                                  >
                                    <Upload className="h-4 w-4 mr-2" />
                                    Cambiar
                                  </Button>
                                  {!existingExpression.is_default && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => setAsDefault(existingExpression.id)}
                                    >
                                      <Star className="h-4 w-4" />
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => deleteExpression(existingExpression.id, existingExpression.avatar_file_path)}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              ) : (
                                <div>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0]
                                      if (file) handleExpressionFileChange(emotion, file)
                                    }}
                                    className="hidden"
                                    id={`file-${emotion}`}
                                  />
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => document.getElementById(`file-${emotion}`)?.click()}
                                    className="w-full"
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Agregar Imagen
                                  </Button>
                                </div>
                              )}
                            </div>
                          </CardContent>                        </Card>
                      )
                    })}

                    {/* Card para emoción personalizada */}
                    <Card className="border-dashed border-2 border-muted-foreground/25 hover:border-muted-foreground/50 transition-colors">
                      <CardContent className="p-6">
                        <div className="aspect-square flex flex-col items-center justify-center text-center space-y-3">
                          {showCustomEmotionInput ? (
                            <div className="w-full space-y-3">
                              <Input
                                placeholder="Ej: maliciosa, tierna..."
                                value={customEmotion}
                                onChange={(e) => setCustomEmotion(e.target.value)}
                                className="text-center"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    addCustomEmotion()
                                  } else if (e.key === 'Escape') {
                                    setShowCustomEmotionInput(false)
                                    setCustomEmotion('')
                                  }
                                }}
                              />
                              <div className="flex gap-2">
                                <Button 
                                  size="sm" 
                                  onClick={addCustomEmotion}
                                  disabled={!customEmotion.trim()}
                                  className="flex-1"
                                >
                                  Agregar
                                </Button>
                                <Button 
                                  size="sm" 
                                  variant="outline"
                                  onClick={() => {
                                    setShowCustomEmotionInput(false)
                                    setCustomEmotion('')
                                  }}
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
                                <Plus className="h-6 w-6 text-blue-600" />
                              </div>
                              <div>
                                <p className="font-medium text-sm">Emoción personalizada</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  Agregar nueva expresión
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setShowCustomEmotionInput(true)}
                                className="w-full"
                              >
                                Agregar nueva
                              </Button>
                            </>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Expresiones personalizadas existentes */}
                    {expressions
                      .filter(exp => !EMOTIONS.includes(exp.emotion as EmotionType))
                      .map((expression) => (
                        <Card key={expression.id} className="relative border-purple-200">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-sm capitalize flex items-center gap-2">
                                <Badge variant="secondary" className="text-xs">
                                  Personalizada
                                </Badge>
                                {expression.emotion}
                              </CardTitle>
                              {expression.is_default && (
                                <Badge variant="default" className="text-xs">
                                  <Star className="h-3 w-3 mr-1" />
                                  Por defecto
                                </Badge>
                              )}
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            {/* Vista previa de la imagen */}
                            <div className="aspect-square bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                              <img 
                                src={getExpressionAvatarUrl(expression)} 
                                alt={`${character.name} ${expression.emotion}`}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.currentTarget.src = '/avatars/default.png'
                                }}
                              />
                            </div>

                            {/* Controles para expresión personalizada */}
                            <div className="flex gap-2">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0]
                                  if (file) {
                                    handleExpressionFileChange(expression.emotion as EmotionType, file)
                                  }
                                }}
                                className="hidden"
                                id={`replace-${expression.id}`}
                              />
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  document.getElementById(`replace-${expression.id}`)?.click()
                                }}
                                className="flex-1"
                              >
                                <Upload className="h-3 w-3 mr-1" />
                                Cambiar
                              </Button>
                              {!expression.is_default && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setAsDefault(expression.id)}
                                >
                                  <Star className="h-3 w-3" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => deleteExpression(expression.id, expression.avatar_file_path)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    }
                  </div>
                )}

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={handleClose}>
                    Cerrar
                  </Button>
                </DialogFooter>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>Primero debes crear el personaje para gestionar sus expresiones</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
