import React, { useState, useEffect, useRef, useCallback } from 'react'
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
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { gameContentService } from '@/services/game-content.service'
import { Challenge, Adventure, MechanicType, CreateChallengeData, UpdateChallengeData } from '@/types/game-content'
import ChallengeBackgroundUploader, { ChallengeBackgroundUploaderRef } from './ChallengeBackgroundUploader'
import LoadingImageUploader, { LoadingImageUploaderRef } from './LoadingImageUploader'
import { ChallengeBackgroundStorageService } from '@/lib/supabase/challenge-storage'
import { LoadingImageStorageService } from '@/lib/supabase/loading-image-storage'

const challengeSchema = z.object({
  name: z.string().min(1, 'El nombre es obligatorio').max(255, 'El nombre es muy largo'),
  adventure_id: z.string().min(1, 'La aventura es obligatoria'),
  mechanic_type_id: z.string().optional(),
  order_num: z.number().min(0, 'El orden debe ser mayor o igual a 0'),
  reward_amount: z.number().min(0, 'La recompensa debe ser mayor o igual a 0').optional(),
  instructions: z.string().optional(),
  game_configuration: z.any().optional(),
  background_image_url: z.union([z.string(), z.null()]).optional(),
  loading_image_url: z.union([z.string(), z.null()]).optional(),
  active: z.boolean(),
})

type ChallengeFormData = z.infer<typeof challengeSchema>

interface ChallengeDialogProps {
  challenge?: Challenge | null
  adventures: Adventure[]
  mechanicTypes: MechanicType[]
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export const ChallengeDialog: React.FC<ChallengeDialogProps> = ({
  challenge,
  adventures,
  mechanicTypes,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false)
  const [currentChallenge, setCurrentChallenge] = useState<Challenge | null>(null)
  const backgroundUploaderRef = useRef<ChallengeBackgroundUploaderRef>(null)
  const loadingImageUploaderRef = useRef<LoadingImageUploaderRef>(null)
  const form = useForm<ChallengeFormData>({
    resolver: zodResolver(challengeSchema),
    defaultValues: {
      name: '',
      adventure_id: '',
      mechanic_type_id: '',
      order_num: 0,
      reward_amount: 20,
      instructions: '',
      background_image_url: '',
      loading_image_url: '',
      active: true,
    },  })

  // Función para recargar los datos del reto desde la base de datos
  const loadCurrentChallengeData = useCallback(async () => {
    if (!challenge?.id) {
      setCurrentChallenge(null)
      return
    }

    try {
      console.log('🔄 Loading fresh challenge data from database:', challenge.id)
      const result = await gameContentService.getChallengeById(challenge.id)
      
      if (result.data && !result.error) {
        console.log('✅ Fresh challenge data loaded:', {
          challengeId: result.data.id,
          loading_image_url: result.data.loading_image_url,
          background_image_url: result.data.background_image_url
        })
        setCurrentChallenge(result.data)
      } else {
        console.warn('⚠️ Error loading fresh challenge data:', result.error)
        // Si no se puede cargar desde la BD, usar los datos de la prop
        setCurrentChallenge(challenge)
      }
    } catch (error) {
      console.error('❌ Error loading challenge data:', error)
      // En caso de error, usar los datos de la prop
      setCurrentChallenge(challenge)
    }
  }, [challenge])

  // Cargar datos frescos cuando se abre el modal
  useEffect(() => {
    if (isOpen && challenge?.id) {
      loadCurrentChallengeData()
    } else if (!challenge) {
      setCurrentChallenge(null)
    }
  }, [isOpen, challenge?.id, loadCurrentChallengeData])

  // Actualizar el formulario cuando cambie el currentChallenge
  useEffect(() => {
    if (currentChallenge) {
      console.log('🔄 Resetting form with challenge data:', {
        challengeId: currentChallenge.id,
        loading_image_url: currentChallenge.loading_image_url,
        background_image_url: currentChallenge.background_image_url
      })

      form.reset({
        name: currentChallenge.name,
        adventure_id: currentChallenge.adventure_id,
        mechanic_type_id: currentChallenge.mechanic_type_id || '',
        order_num: currentChallenge.order_num,
        reward_amount: currentChallenge.reward_amount || 20,
        instructions: currentChallenge.instructions || '',
        // Los uploaders manejarán la validación de URLs
        background_image_url: currentChallenge.background_image_url || '',
        loading_image_url: currentChallenge.loading_image_url || '',
        active: currentChallenge.active,
      })
    } else {
      console.log('🆕 Resetting form for new challenge')
      form.reset({
        name: '',
        adventure_id: '',
        mechanic_type_id: '',
        order_num: 0,
        reward_amount: 20,
        instructions: '',
        background_image_url: '',
        loading_image_url: '',
        active: true,
      })
    }
  }, [currentChallenge, form])

  // Detectar el tipo de mecánica seleccionado para mostrar información sobre sus capacidades
  const selectedMechanicTypeId = form.watch('mechanic_type_id')
  const selectedMechanicType = mechanicTypes.find(mt => mt.id === selectedMechanicTypeId)

  const onSubmit = async (data: ChallengeFormData) => {
    setLoading(true)
    try {
      let finalBackgroundImageUrl = data.background_image_url
      let finalLoadingImageUrl = data.loading_image_url

      // Si hay un archivo de background pendiente de subir (es una URL blob:), subirlo a Supabase
      if (backgroundUploaderRef.current?.hasPendingFile()) {
        try {
          console.log('Subiendo imagen de fondo pendiente a Supabase...')
          const uploadedUrl = await backgroundUploaderRef.current.uploadPendingFile()
          if (uploadedUrl) {
            finalBackgroundImageUrl = uploadedUrl
            console.log('Imagen de fondo subida correctamente:', uploadedUrl)
          }
        } catch (uploadError) {
          console.error('Error al subir imagen de fondo:', uploadError)
          form.setError('background_image_url', { 
            message: 'Error al subir la imagen de fondo. Inténtalo de nuevo.' 
          })
          return
        }
      }

      // Si hay un archivo de loading pendiente de subir (es una URL blob:), subirlo a Supabase
      if (loadingImageUploaderRef.current?.hasPendingFile()) {
        try {
          console.log('Subiendo imagen de carga pendiente a Supabase...')
          const uploadedUrl = await loadingImageUploaderRef.current.uploadPendingFile()
          if (uploadedUrl) {
            finalLoadingImageUrl = uploadedUrl
            console.log('Imagen de carga subida correctamente:', uploadedUrl)
          }
        } catch (uploadError) {
          console.error('Error al subir imagen de carga:', uploadError)
          form.setError('loading_image_url', { 
            message: 'Error al subir la imagen de carga. Inténtalo de nuevo.' 
          })
          return
        }
      }

      // Limpiar imágenes anteriores del storage si estamos actualizando un reto
      if (currentChallenge) {
        // Limpiar imagen de fondo anterior si se cambió
        if (finalBackgroundImageUrl !== currentChallenge.background_image_url) {
          const oldBackgroundPath = currentChallenge.background_image_url
          if (oldBackgroundPath && 
              !oldBackgroundPath.startsWith('http') && 
              !oldBackgroundPath.startsWith('blob:')) {
            ChallengeBackgroundStorageService.deleteBackgroundImage(oldBackgroundPath).catch(error => {
              console.warn('Failed to delete old background image:', error)
            })
          }
        }

        // Limpiar imagen de loading anterior si se cambió
        if (finalLoadingImageUrl !== currentChallenge.loading_image_url) {
          const oldLoadingPath = currentChallenge.loading_image_url
          if (oldLoadingPath && 
              !oldLoadingPath.startsWith('http') && 
              !oldLoadingPath.startsWith('blob:')) {
            LoadingImageStorageService.deleteLoadingImage(oldLoadingPath).catch(error => {
              console.warn('Failed to delete old loading image:', error)
            })
          }
        }
      }

      const challengeData = {
        ...data,
        mechanic_type_id: data.mechanic_type_id === 'none' ? null : data.mechanic_type_id || null,
        instructions: data.instructions || null,
        reward_amount: data.reward_amount || 20,
        game_configuration: data.game_configuration || null,
        background_image_url: finalBackgroundImageUrl || null,
        loading_image_url: finalLoadingImageUrl || null,
      }

      console.log('🔍 Form data before processing:', {
        'data.loading_image_url': data.loading_image_url,
        'finalLoadingImageUrl': finalLoadingImageUrl,
        'challengeData.loading_image_url': challengeData.loading_image_url
      })
      console.log('📄 Guardando reto con datos completos:', challengeData)

      let result
      if (currentChallenge) {
        result = await gameContentService.updateChallenge(currentChallenge.id, challengeData as UpdateChallengeData)
      } else {
        result = await gameContentService.createChallenge(challengeData as CreateChallengeData)
      }

      if (result.error) {
        form.setError('root', { message: result.error })
      } else {
        onSuccess()
      }
    } catch (error) {
      console.error('Error al guardar reto:', error)
      form.setError('root', { message: 'Error inesperado al guardar el reto' })
    } finally {
      setLoading(false)
    }
  }
  const handleClose = () => {
    // Resetear el formulario
    form.reset()
    
    // Limpiar explícitamente el estado de los uploaders
    // Esto evita URLs blob inválidas cuando se reabre el modal
    if (backgroundUploaderRef.current) {
      backgroundUploaderRef.current.clearState()
    }
    if (loadingImageUploaderRef.current) {
      loadingImageUploaderRef.current.clearState()
    }
    
    onClose()
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[700px] w-[95vw] max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 p-6 pb-4">
          <DialogTitle>
            {currentChallenge ? 'Editar Reto' : 'Crear Nuevo Reto'}
          </DialogTitle>
          <DialogDescription>
            {currentChallenge 
              ? 'Modifica los datos del reto existente'
              : 'Completa la información para crear un nuevo reto'
            }
          </DialogDescription>
        </DialogHeader>        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto px-6">
          <Form {...form}>
            <form id="challenge-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Nombre del Reto *</FormLabel>
                    <FormControl>
                      <Input placeholder="Ej: Reto de Reflexión Personal" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="adventure_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Aventura *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona una aventura" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {adventures.map((adventure) => (
                          <SelectItem key={adventure.id} value={adventure.id}>
                            {adventure.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="mechanic_type_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de Mecánica</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un tipo" />
                        </SelectTrigger>
                      </FormControl>                      <SelectContent>
                        <SelectItem value="none">Sin tipo específico</SelectItem>
                        {mechanicTypes.map((mechanicType) => (
                          <SelectItem key={mechanicType.id} value={mechanicType.id}>
                            <div className="flex items-center justify-between w-full">
                              <span>{mechanicType.name}</span>
                              <div className="flex gap-1 ml-2">
                                {mechanicType.supports_questions && (
                                  <span className="text-xs bg-green-100 text-green-700 px-1 rounded">Q</span>
                                )}
                                {mechanicType.supports_multimedia && (
                                  <span className="text-xs bg-blue-100 text-blue-700 px-1 rounded">M</span>
                                )}
                              </div>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription className="text-xs text-gray-500">
                      Badges: <span className="bg-green-100 text-green-700 px-1 rounded text-xs">Q</span> = Preguntas, 
                      <span className="bg-blue-100 text-blue-700 px-1 rounded text-xs ml-1">M</span> = Multimedia
                    </FormDescription>
                    <FormMessage />
                  </FormItem>                )}
              />

              {/* Información sobre capacidades de la mecánica seleccionada */}
              {selectedMechanicType && selectedMechanicTypeId !== 'none' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-2 text-blue-700">
                    <span className="text-lg">ℹ️</span>
                    <h3 className="font-semibold">Capacidades de "{selectedMechanicType.name}"</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      {selectedMechanicType.supports_questions ? (
                        <>
                          <span className="text-green-600">✅</span>
                          <span className="text-green-700">Soporta preguntas</span>
                        </>
                      ) : (
                        <>
                          <span className="text-red-600">❌</span>
                          <span className="text-red-700">No soporta preguntas</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedMechanicType.supports_multimedia ? (
                        <>
                          <span className="text-green-600">✅</span>
                          <span className="text-green-700">Soporta multimedia</span>
                        </>
                      ) : (
                        <>
                          <span className="text-red-600">❌</span>
                          <span className="text-red-700">No soporta multimedia</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="bg-white/60 rounded p-2 mt-3">
                    <p className="text-xs text-blue-800">
                      💡 Estas capacidades determinan qué opciones estarán disponibles al gestionar este reto.
                    </p>
                  </div>
                </div>
              )}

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
                      Orden de aparición dentro de la aventura
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reward_amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Recompensa (Doblones)</FormLabel>                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        placeholder="20"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormDescription>
                      Cantidad de doblones que otorga el reto
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>            <FormField              control={form.control}
              name="instructions"
              render={({ field }) => {
                // Generar placeholder y descripción dinámicos según las capacidades de la mecánica
                const getPlaceholderAndDescription = () => {
                  if (!selectedMechanicType || selectedMechanicTypeId === 'none') {
                    return {
                      placeholder: "Describe las instrucciones para completar el reto...",
                      description: "Instrucciones que verá el jugador antes de comenzar el reto"
                    }
                  }                  const supportsQuestions = selectedMechanicType.supports_questions
                  
                  if (!supportsQuestions) {
                    // Si no soporta preguntas, las instrucciones son el contenido principal
                    return {
                      placeholder: "Ej: Toma un momento para reflexionar sobre tu viaje hasta ahora. Respira profundamente y cuando estés listo para continuar, haz clic en 'Continuar mi Viaje'...",
                      description: "Este es el contenido principal del reto. Como esta mecánica no utiliza preguntas, toda la experiencia del usuario se basa en estas instrucciones."
                    }
                  } else {
                    // Si soporta preguntas, las instrucciones son introductorias
                    return {
                      placeholder: "Ej: ¡Perfecto! Ahora vamos a poner a prueba lo que has aprendido. Lee cuidadosamente cada pregunta antes de responder...",
                      description: "Instrucciones introductorias para el reto. Las preguntas específicas se configuran en la sección 'Gestión de Preguntas'."
                    }
                  }
                }

                const { placeholder, description } = getPlaceholderAndDescription()

                return (
                  <FormItem>
                    <FormLabel>Instrucciones</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={placeholder}
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      {description}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )
              }}
            />

            <FormField
              control={form.control}
              name="background_image_url"
              render={({ field }) => (
                <FormItem>
                  <ChallengeBackgroundUploader
                    ref={backgroundUploaderRef}
                    currentImageUrl={field.value}
                    onImageUploaded={(url) => field.onChange(url)}
                    disabled={loading}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="loading_image_url"
              render={({ field }) => (
                <FormItem>
                  <LoadingImageUploader
                    ref={loadingImageUploaderRef}
                    currentImageUrl={field.value}
                    onImageUploaded={(url) => field.onChange(url)}
                    disabled={loading}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="active"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Estado del Reto</FormLabel>
                    <FormDescription>
                      Los retos activos están disponibles para los jugadores
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />            {form.formState.errors.root && (
              <div className="text-sm text-red-500">
                {form.formState.errors.root.message}
              </div>
            )}
          </form>
        </Form>
        </div>

        <DialogFooter className="flex-shrink-0 p-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button 
            type="submit" 
            form="challenge-form"
            disabled={loading}
          >
            {loading ? 'Guardando...' : (currentChallenge ? 'Actualizar' : 'Crear')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
