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
import { MultimediaResource, CreateMultimediaResourceData, UpdateMultimediaResourceData } from '@/types/game-content'

const resourceSchema = z.object({
  url: z.string().url('Debe ser una URL válida'),
  resource_type: z.enum(['video', 'audio', 'image']),
  description: z.string().optional(),
})

type ResourceFormData = z.infer<typeof resourceSchema>

interface MultimediaResourceDialogProps {
  resource?: MultimediaResource | null
  challengeId: string
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export const MultimediaResourceDialog: React.FC<MultimediaResourceDialogProps> = ({
  resource,
  challengeId,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false)
  const form = useForm<ResourceFormData>({
    resolver: zodResolver(resourceSchema),
    defaultValues: {
      url: '',
      resource_type: 'image',
      description: '',
    },
  })

  useEffect(() => {
    if (resource) {
      form.reset({
        url: resource.url || '',
        resource_type: resource.resource_type as any,
        description: resource.description || '',
      })
    } else {
      form.reset({
        url: '',
        resource_type: 'image',
        description: '',
      })
    }
  }, [resource, form])
  const onSubmit = async (data: ResourceFormData) => {
    setLoading(true)
    try {
      const resourceData = {
        ...data,
        challenge_id: challengeId,
      }

      let result
      if (resource) {
        result = await gameContentService.updateMultimediaResource(
          resource.id, 
          resourceData as UpdateMultimediaResourceData
        )
      } else {
        result = await gameContentService.createMultimediaResource(
          resourceData as CreateMultimediaResourceData
        )
      }

      if (result.error) {
        form.setError('root', { message: result.error })
      } else {
        onSuccess()
      }
    } catch (error) {
      form.setError('root', { message: 'Error inesperado al guardar el recurso' })
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    form.reset()
    onClose()
  }

  const resourceTypeLabels: Record<string, string> = {
    'video': 'Video',
    'audio': 'Audio',
    'image': 'Imagen'
  }
  const handleFileTypeChange = (fileUrl: string) => {
    // Auto-detect file type based on URL extension
    const extension = fileUrl.split('.').pop()?.toLowerCase()
    
    if (extension) {
      if (['mp4', 'webm', 'ogg', 'avi', 'mov'].includes(extension)) {
        form.setValue('resource_type', 'video')
      } else if (['mp3', 'wav', 'ogg', 'aac', 'm4a'].includes(extension)) {
        form.setValue('resource_type', 'audio')
      } else if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extension)) {
        form.setValue('resource_type', 'image')
      }
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>
            {resource ? 'Editar Recurso Multimedia' : 'Crear Nuevo Recurso'}
          </DialogTitle>
          <DialogDescription>
            {resource 
              ? 'Modifica los datos del recurso multimedia existente'
              : 'Completa la información para agregar un nuevo recurso multimedia'
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL del Archivo *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="https://ejemplo.com/archivo.jpg"
                      {...field}
                      onChange={(e) => {
                        field.onChange(e)
                        handleFileTypeChange(e.target.value)
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    URL pública donde está alojado el archivo multimedia
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="resource_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Recurso *</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un tipo" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(resourceTypeLabels).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Descripción del recurso multimedia..."
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Descripción opcional del contenido del recurso
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                {loading ? 'Guardando...' : (resource ? 'Actualizar' : 'Crear')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
