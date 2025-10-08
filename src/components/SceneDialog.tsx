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
import { gameContentService } from '@/services/game-content.service'
import { Scene, CreateSceneData, UpdateSceneData } from '@/types/game-content'

const sceneSchema = z.object({
  name: z.string().min(1, 'El nombre de la escena es obligatorio'),
  scene_type: z.enum(['intro', 'closing']),
  environment_description: z.string().optional(),
  order_num: z.number().min(0, 'El orden debe ser mayor o igual a 0'),
})

type SceneFormData = z.infer<typeof sceneSchema>

interface SceneDialogProps {
  scene?: Scene | null
  challengeId: string
  challengeName?: string
  adventureName?: string
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export const SceneDialog: React.FC<SceneDialogProps> = ({
  scene,
  challengeId,
  challengeName,
  adventureName,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false)
  
  const form = useForm<SceneFormData>({
    resolver: zodResolver(sceneSchema),
    defaultValues: {
      name: '',
      scene_type: 'intro',
      environment_description: '',
      order_num: 1,
    },
  })

  useEffect(() => {
    if (scene) {
      form.reset({
        name: scene.name || '',
        scene_type: scene.scene_type,
        environment_description: scene.environment_description || '',
        order_num: scene.order_num,
      })
    } else {
      form.reset({
        name: '',
        scene_type: 'intro',
        environment_description: '',
        order_num: 1,
      })
    }
  }, [scene, form])

  const onSubmit = async (data: SceneFormData) => {
    setLoading(true)
    try {
      const sceneData = {
        ...data,
        challenge_id: challengeId,
        environment_description: data.environment_description || null,
      }

      let result
      if (scene) {
        result = await gameContentService.updateScene(
          scene.id, 
          sceneData as UpdateSceneData
        )
      } else {
        result = await gameContentService.createScene(
          sceneData as CreateSceneData
        )
      }

      if (result.error) {
        form.setError('root', { message: result.error })
      } else {
        onSuccess()
        handleClose() // Cerrar el modal después del éxito
      }
    } catch (error) {
      form.setError('root', { message: 'Error inesperado al guardar la escena' })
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
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {scene ? 'Editar Escena' : 'Crear Nueva Escena'}
          </DialogTitle>
          <DialogDescription>
            {scene 
              ? 'Modifica los datos de la escena existente'
              : challengeName && adventureName
                ? `Crear nueva escena para: ${adventureName} → ${challengeName}`
                : 'Completa la información para crear una nueva escena'
            }
          </DialogDescription>
          {challengeName && adventureName && (
            <div className="flex items-center gap-2 mt-2 p-2 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-1 text-blue-700">
                <span className="text-sm">📚</span>
                <span className="text-sm font-medium">Aventura:</span>
                <span className="text-sm">{adventureName}</span>
              </div>
              <span className="text-blue-400">→</span>
              <div className="flex items-center gap-1 text-green-700">
                <span className="text-sm">🎯</span>
                <span className="text-sm font-medium">Reto:</span>
                <span className="text-sm">{challengeName}</span>
              </div>
            </div>
          )}
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de la Escena *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ej: Escena de Introducción"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />            <FormField
              control={form.control}
              name="scene_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Escena *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un tipo" />
                      </SelectTrigger>
                    </FormControl>                    <SelectContent>
                      <SelectItem value="intro">Introducción</SelectItem>
                      <SelectItem value="closing">Cierre</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="environment_description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción del Ambiente</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe el ambiente de esta escena..."
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Descripción opcional del ambiente de la escena
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                      Orden de aparición en el reto
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {form.formState.errors.root && (
              <div className="text-sm text-red-500">
                {form.formState.errors.root.message}
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Guardando...' : (scene ? 'Actualizar' : 'Crear')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
