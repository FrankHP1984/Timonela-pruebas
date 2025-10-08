import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FormContainer } from '@/components/ui/form-container'
import { AuthPageContainer } from '@/components/ui/auth-page-container'
import { useFormState } from '@/hooks/useFormState'
// import { useAuth } from '@/contexts/AuthContext'  // Commented out unused import
import { supabase } from '@/lib/supabase/client'

const resetPasswordSchema = z.object({
  password: z.string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .max(100, 'La contraseña no puede tener más de 100 caracteres'),
  confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword'],
})

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>

export default function ResetPasswordPage() {
  const formState = useFormState()
  const navigate = useNavigate()
  // const { session } = useAuth()  // Commented out unused and non-existent property
  
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  })

  async function onSubmit(data: ResetPasswordValues) {
    formState.startSubmitting()
    
    try {
      const { error } = await supabase.auth.updateUser({
        password: data.password
      })
      
      if (error) {
        throw error
      }
      
      formState.handleSuccess()
    } catch (error: any) {
      formState.handleError(error)
    }
  }

  if (formState.success) {
    return (
      <AuthPageContainer variant='standard'>
        <FormContainer
          title="¡Listo!"
          successMessage="Tu contraseña ha sido actualizada con éxito"
          className="bg-transparent border-none shadow-none "
        >
          <div className="space-y-4 text-center">
            <p className="text-white">
              Ahora puedes iniciar sesión con tu nueva contraseña.
            </p>
            <Button onClick={() => navigate('/login')} className="w-full">
              Continuar
            </Button>
          </div>
        </FormContainer>
      </AuthPageContainer>
    )
  }

  return (
    <AuthPageContainer variant='standard'>
      <FormContainer
        title="Crear nueva contraseña"
        error={formState.error}
        className="bg-transparent border-none shadow-none"
      >
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Contraseña</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="Digita tu nueva contraseña" className="bg-white" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Confirmar contraseña</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="Vuelve a escribir tu contraseña" className="bg-white" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" variant={'primary'} className="w-full" disabled={formState.isLoading}>
              {formState.isLoading ? 'Actualizando...' : 'Continuar'}
            </Button>
          </form>
        </Form>
      </FormContainer>
    </AuthPageContainer>
  )
}