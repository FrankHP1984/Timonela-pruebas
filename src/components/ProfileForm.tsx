import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAuth } from '@/contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Info } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useFormState } from '@/hooks/useFormState'

const profileFormSchema = z.object({
  nombre: z.string().min(2, {
    message: 'El nombre debe tener al menos 2 caracteres',
  }),
  apellido: z.string().min(2, {
    message: 'El apellido debe tener al menos 2 caracteres',
  }),
  nombreUsuario: z.string().min(3, {
    message: 'El nombre de usuario debe tener al menos 3 caracteres',
  }),
  modoAula: z.boolean(),
  modoGrupo: z.boolean(),
}).refine((data) => {
  // Si modo grupo está activado, modo aula debe estar activado también
  if (data.modoGrupo && !data.modoAula) {
    return false;
  }
  return true;
}, {
  message: "El modo grupo solo puede activarse junto con el modo aula",
  path: ["modoGrupo"],
})

export type ProfileFormValues = z.infer<typeof profileFormSchema>

interface ProfileFormProps {
  email: string
  onComplete: () => void
  initialValues?: Partial<ProfileFormValues>
}

export function ProfileForm({ email, onComplete, initialValues }: ProfileFormProps) {
  const navigate = useNavigate()
  const { createUserProfile, user } = useAuth()
  const formState = useFormState()
  // const [modoAulaChecked, setModoAulaChecked] = useState(false)  // Commented out unused state
  
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      nombre: initialValues?.nombre || '',
      apellido: initialValues?.apellido || '',
      nombreUsuario: initialValues?.nombreUsuario || '',
      modoAula: initialValues?.modoAula || false,
      modoGrupo: initialValues?.modoGrupo || false,
    },
  })

  // Watch modoAula to control modoGrupo availability
  const watchModoAula = form.watch('modoAula')
  const watchModoGrupo = form.watch('modoGrupo')
  const isGroupMode = watchModoAula && watchModoGrupo
  
  useEffect(() => {
    // setModoAulaChecked(watchModoAula)  // Commented out unused function call
    // Si se desactiva modo aula, también desactivar modo grupo
    if (!watchModoAula) {
      form.setValue('modoGrupo', false)
    }
  }, [watchModoAula, form])

  useEffect(() => {
    if (!user) {
      navigate('/login', { 
        state: { 
          message: 'Por favor inicia sesión para completar tu perfil',
          email: email 
        } 
      })
    }
  }, [user, navigate, email])

  async function onSubmit(data: ProfileFormValues) {
    formState.startSubmitting()
    
    try {
      const { error } = await createUserProfile({
        name: data.nombre,
        last_name: data.apellido,
        username: data.nombreUsuario,
        isClassroomMode: data.modoAula,
        isGroupMode: data.modoGrupo,
      })
      
      if (error) {
        throw error
      }
      
      formState.handleSuccess()
      onComplete()
      navigate('/profile-success')
    } catch (error: any) {
      formState.handleError(error)
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {formState.error && (
          <div className="p-3 text-sm bg-destructive/10 text-destructive rounded-md">
            {formState.error}
          </div>
        )}
        
        <FormField
          control={form.control}
          name="nombre"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{isGroupMode ? 'Nombre del responsable' : 'Nombre'}</FormLabel>
              <FormControl>
                <Input placeholder={isGroupMode ? 'Nombre de quien registra el grupo' : 'Introduce tu nombre'} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="apellido"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{isGroupMode ? 'Apellido del responsable' : 'Apellido'}</FormLabel>
              <FormControl>
                <Input placeholder={isGroupMode ? 'Apellido de quien registra el grupo' : 'Introduce tu apellido'} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="nombreUsuario"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{isGroupMode ? 'Nombre del Grupo' : 'Nombre de Usuario'}</FormLabel>
              <FormControl>
                <Input placeholder={isGroupMode ? 'Introduce el nombre del grupo' : 'Crea tu nombre de usuario'} {...field} />
              </FormControl>
              <FormDescription>
                {isGroupMode ? 'Será visible como el nombre del grupo en los marcadores' : 'Será visible en tu perfil y en los marcadores'}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium">Modo de registro</h4>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-xs">
                    Por defecto serás un usuario libre. El modo aula es para uso en entornos educativos supervisados donde algunas aventuras pueden no estar disponibles. El modo grupo permite crear una cuenta colaborativa (requiere modo aula).
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          
          <FormField
            control={form.control}
            name="modoAula"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel>
                    Modo aula
                  </FormLabel>
                </div>
              </FormItem>
            )}
          />

          {watchModoAula && (
            <FormField
              control={form.control}
              name="modoGrupo"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 ml-6">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Modo grupo
                    </FormLabel>
                    <FormMessage />
                  </div>
                </FormItem>
              )}
            />
          )}
        </div>
        
        <Button type="submit" variant={'primary'} className="w-full" disabled={formState.isLoading}>
          {formState.isLoading ? "Procesando..." : "Guardar perfil"}
        </Button>
      </form>
    </Form>
  )
}