import React, { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { User, HelpCircle } from 'lucide-react'
import { gameContentService } from '@/services/game-content.service'
import { getCharacterAvatar } from '@/utils/character-helpers'
import { 
  Dialogue, 
  CreateDialogueData, 
  UpdateDialogueData, 
  Character, 
  Scene,
  EMOTIONS, 
  EmotionType 
} from '@/types/game-content'

const dialogueSchema = z.object({
  text: z.string().min(1, 'El texto del diálogo es obligatorio'),
  scene_id: z.string().min(1, 'Debes seleccionar una escena'),
  character_id: z.string().optional(),
  emotion: z.string().optional(),
  order_num: z.number().min(0, 'El orden debe ser mayor o igual a 0'),
})

type DialogueFormData = z.infer<typeof dialogueSchema>

interface DialogueDialogProps {
  dialogue?: Dialogue | null
  challengeId?: string
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export const DialogueDialog: React.FC<DialogueDialogProps> = ({
  dialogue,
  challengeId,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false)
  const [characters, setCharacters] = useState<Character[]>([])
  const [scenes, setScenes] = useState<Scene[]>([])
  const [availableEmotions, setAvailableEmotions] = useState<string[]>([])

  const form = useForm<DialogueFormData>({
    resolver: zodResolver(dialogueSchema),
    defaultValues: {
      text: '',
      scene_id: '',
      character_id: '',
      emotion: 'none',
      order_num: 0,
    },
  })

  // Load characters and scenes when component mounts
  useEffect(() => {
    const loadData = async () => {
      try {
        const [charactersResult, scenesResult] = await Promise.all([
          gameContentService.getCharactersWithExpressions(),
          challengeId ? gameContentService.getScenes(challengeId) : Promise.resolve({ data: [] })
        ])
        
        if (charactersResult.data) {
          setCharacters(charactersResult.data)
        }
        
        if (scenesResult.data) {
          setScenes(scenesResult.data)
          
          // Auto-asignar escena si solo hay una y estamos creando un nuevo diálogo
          if (!dialogue && scenesResult.data.length === 1) {
            form.setValue('scene_id', scenesResult.data[0].id)
          }
        }
      } catch (error) {
        console.error('Error loading data:', error)
      }
    }
    
    if (isOpen) {
      loadData()
    }
  }, [isOpen, challengeId, dialogue, form])
  // Load available emotions when character changes
  useEffect(() => {    const loadEmotions = async () => {
      const characterId = form.watch('character_id')
      if (characterId && characterId !== 'none') {
        try {
          const result = await gameContentService.getCharacterExpressions(characterId)
          if (result.data) {
            const emotions = result.data.map(exp => exp.emotion)
            setAvailableEmotions([...EMOTIONS, ...emotions.filter(e => !EMOTIONS.includes(e as EmotionType))])
          } else {
            setAvailableEmotions([...EMOTIONS])
          }
        } catch (error) {
          console.error('Error loading emotions:', error)
          setAvailableEmotions([...EMOTIONS])
        }
      } else {
        setAvailableEmotions([...EMOTIONS])
      }
    }

    loadEmotions()
  }, [form.watch('character_id')])
  
  useEffect(() => {
    if (dialogue) {      
      form.reset({
        text: dialogue.text,
        scene_id: dialogue.scene_id || '',
        character_id: dialogue.character_id || 'none',
        emotion: dialogue.emotion || 'none',
        order_num: dialogue.order_num,
      })
    } else {
      form.reset({
        text: '',
        scene_id: '',
        character_id: 'none',
        emotion: 'none',
        order_num: 0,
      })
    }
  }, [dialogue, form])

  const onSubmit = async (data: DialogueFormData) => {
    setLoading(true)
    try {
      const dialogueData = {
        ...data,
        scene_id: data.scene_id, // Usar scene_id del formulario
        character_id: data.character_id === 'none' ? null : data.character_id || null,
        emotion: data.emotion === 'none' ? null : data.emotion || null,
      }

      let result
      if (dialogue) {
        result = await gameContentService.updateDialogue(
          dialogue.id, 
          dialogueData as UpdateDialogueData
        )
      } else {
        result = await gameContentService.createDialogue(
          dialogueData as CreateDialogueData
        )
      }

      if (result.error) {
        form.setError('root', { message: result.error })
      } else {
        onSuccess()
      }
    } catch (error) {
      form.setError('root', { message: 'Error inesperado al guardar el diálogo' })
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    form.reset()
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>
            {dialogue ? 'Editar Diálogo' : 'Crear Nuevo Diálogo'}
          </DialogTitle>
          <DialogDescription>
            {dialogue 
              ? 'Modifica los datos del diálogo existente'
              : 'Completa la información para crear un nuevo diálogo'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2">
          <Form {...form}>
            <form id="dialogue-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="text"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Texto del Diálogo *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Escribe el texto del diálogo..."
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Selector de Escena - Solo mostrar si hay múltiples escenas */}
            {scenes.length > 1 && (
              <FormField
                control={form.control}
                name="scene_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Escena *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona una escena" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {scenes.map((scene) => (
                          <SelectItem key={scene.id} value={scene.id}>
                            {scene.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Selecciona la escena donde aparecerá este diálogo
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Mostrar escena auto-asignada si solo hay una */}
            {scenes.length === 1 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-green-800">
                  <span className="text-sm font-medium">✓ Escena asignada automáticamente:</span>
                  <Badge variant="outline" className="text-green-700">
                    {scenes[0].name}
                  </Badge>
                </div>
              </div>
            )}            <FormField
              control={form.control}
              name="character_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Personaje</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un personaje (opcional)" />
                      </SelectTrigger>
                    </FormControl>                    <SelectContent>
                      <SelectItem value="none">Sin personaje</SelectItem>
                      {characters.map((character) => (
                        <SelectItem key={character.id} value={character.id}>
                          {character.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Si se deja vacío, el diálogo no tendrá personaje asignado
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="order_num"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Número de Orden *</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                    />
                  </FormControl>
                  <FormDescription>
                    Orden de aparición en la escena
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Selector de Emoción y Preview */}
            {form.watch('character_id') && form.watch('character_id') !== 'none' && (
              <div className="space-y-4">
                {/* Explicación del sistema de emociones */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="text-sm font-medium text-blue-900 mb-2">
                    💡 ¿Cómo funcionan las emociones?
                  </h4>
                  <div className="text-xs text-blue-800 space-y-1">
                    <p>• <strong>Emociones predefinidas:</strong> Son universales para todos los personajes</p>
                    <p>• <strong>Emociones personalizadas:</strong> Son específicas de este personaje (creadas en Gestión de Personajes)</p>
                    <p>• <strong>Para agregar nuevas emociones:</strong> Ve a Gestión de Personajes → Editar personaje → Expresiones</p>
                  </div>
                </div>                <FormField
                  control={form.control}
                  name="emotion"
                  render={({ field }) => (
                    <FormItem>                      <div className="flex items-center gap-2">
                        <FormLabel>Emoción del Personaje</FormLabel>
                        <div title="Haz clic para más información sobre cómo usar las emociones">
                          <HelpCircle className="h-4 w-4 text-gray-400" />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          {/* Selector principal */}
                          <div>
                            <label className="text-xs font-medium text-gray-600 mb-1 block">
                              Emociones disponibles:
                            </label>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecciona una emoción" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="none">Sin emoción específica</SelectItem>
                                {availableEmotions.map((emotion) => (
                                  <SelectItem key={emotion} value={emotion}>
                                    <span className="capitalize">{emotion}</span>
                                    {!EMOTIONS.includes(emotion as EmotionType) && (
                                      <Badge variant="secondary" className="ml-2 text-xs">
                                        Personalizada
                                      </Badge>
                                    )}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground mt-1">
                              💡 Para agregar nuevas emociones, ve a <strong>Gestión de Personajes</strong> y edita las expresiones del personaje
                            </p>
                          </div>
                        </div>

                        {/* Preview del Avatar */}
                        <Card className="p-4">
                          <div className="text-center space-y-3">
                            <p className="text-sm font-medium">Preview del Personaje</p>{(() => {
                              const selectedCharacter = characters.find(c => c.id === form.watch('character_id'))
                              const selectedEmotion = form.watch('emotion')
                              const emotionToUse = selectedEmotion === 'none' ? null : selectedEmotion
                              
                              if (!selectedCharacter) {
                                return (
                                  <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center">
                                    <User className="h-8 w-8 text-muted-foreground" />
                                  </div>
                                )
                              }                              
                              // Usar helper para obtener avatar correcto según emoción
                              const avatarUrl = getCharacterAvatar(selectedCharacter, emotionToUse || undefined)

                              return (
                                <div className="space-y-2">
                                  <img
                                    src={avatarUrl}
                                    alt={`${selectedCharacter.name} ${selectedEmotion || 'normal'}`}
                                    className="w-16 h-16 mx-auto rounded-full object-cover border-2 border-border"
                                    onError={(e) => {
                                      console.error('Error loading avatar:', e)
                                      e.currentTarget.src = '/avatars/default.png'
                                    }}
                                  />                                  <div className="text-xs text-center">
                                    <p className="font-medium">{selectedCharacter.name}</p>
                                    {emotionToUse ? (
                                      <p className="text-muted-foreground capitalize">
                                        {emotionToUse}
                                      </p>
                                    ) : (
                                      <p className="text-muted-foreground italic">
                                        Expresión por defecto
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )
                            })()}
                          </div>
                        </Card>                      </div>
                      <div className="space-y-2 text-xs text-muted-foreground">
                        <div className="font-medium">¿Cómo usar las emociones?</div>
                        <div className="space-y-1">
                          <div>• <strong>Predefinidas:</strong> Emociones básicas disponibles para todos los personajes</div>
                          <div>• <strong>Personalizadas:</strong> Emociones específicas del personaje con imágenes propias</div>
                          <div>• <strong>Agregar nuevas:</strong> Ve a Gestión de Personajes para crear expresiones con imágenes</div>
                        </div>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {form.formState.errors.root && (
              <div className="text-sm text-red-500">
                {form.formState.errors.root.message}
              </div>
            )}
            </form>
          </Form>
        </div>

        <DialogFooter className="flex-shrink-0 mt-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button type="submit" form="dialogue-form" disabled={loading}>
            {loading ? 'Guardando...' : (dialogue ? 'Actualizar' : 'Crear')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
