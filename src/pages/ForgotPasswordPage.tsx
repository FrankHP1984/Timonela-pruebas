import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { FormContainer } from '@/components/ui/form-container'
import { AuthPageContainer } from '@/components/ui/auth-page-container'
import { useFormState } from '@/hooks/useFormState'
import { supabase } from '@/lib/supabase/client'

const forgotPasswordSchema = z.object({
  email: z.string().email('Ingresa un correo electrónico válido'),
})

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

export default function ForgotPasswordPage() {
  const formState = useFormState()
  
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  })

  async function onSubmit(data: ForgotPasswordValues) {
    formState.startSubmitting()
    
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, {
        redirectTo: `${import.meta.env.VITE_PUBLIC_URL}/reset-password`,
      })
      
      if (error) {
        throw error
      }
      
      formState.handleSuccess()
    } catch (error: any) {
      formState.handleError(error)
    }
  }

  const footerContent = (
    <p className="text-sm text-white">
      ¿Recordaste tu contraseña? <a href="/login" className="text-white hover:underline">Iniciar sesión</a>
    </p>
  )

  return (
    <AuthPageContainer variant='standard'>
      <FormContainer
        title="Restablecer contraseña"
        error={formState.error}
        success={formState.success}
        successMessage="Te hemos enviado un correo vinculado a tu cuenta. Te enviaremos un enlace para restablecer tu contraseña."
        footer={footerContent}
        className="bg-transparent  border-none shadow-none "
      >
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white">Email</FormLabel>
                  <FormControl>
                    <Input placeholder="usuario123@gmail.com" className="bg-white" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" variant={'primary'} className="w-full" disabled={formState.isLoading}>
              {formState.isLoading ? 'Enviando...' : 'Continuar'}
            </Button>
          </form>
        </Form>
      </FormContainer>
    </AuthPageContainer>
  )
}