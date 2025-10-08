import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useFormState } from '@/hooks/useFormState'
import { AdditionalFormsService } from '@/services/additionalForms.service'

const step1Schema = z.object({
  gender: z.string().min(1, 'Selecciona una opción')
})

export type Step1FormValues = z.infer<typeof step1Schema>

interface Step1FormProps {
  onNext: (data: Step1FormValues) => void
  initialValues?: Partial<Step1FormValues>
  studentId: string
}

export function Step1Form({ onNext, initialValues, studentId }: Step1FormProps) {
  const formState = useFormState()
  const additionalFormsService = new AdditionalFormsService()
  
  const form = useForm<Step1FormValues>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      gender: initialValues?.gender || ''
    }
  })

  const genderOptions = [
    'Masculino',
    'Femenino', 
    'Otro / Prefiero no contestar'
  ]

  async function onSubmit(data: Step1FormValues) {
    formState.startSubmitting()
    
    try {
      // Guardar progreso parcial
      const { error } = await additionalFormsService.savePartialProgress(studentId, {
        gender: data.gender
      })
      
      if (error) {
        throw error
      }
      
      formState.handleSuccess()
      onNext(data)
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
              name="gender"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="space-y-3"
                    >
                      {genderOptions.map((option) => (
                        <div key={option} className="flex items-center space-x-3">
                          <RadioGroupItem value={option} id={option} />
                          <FormLabel htmlFor={option} className="font-normal cursor-pointer">
                            {option}
                          </FormLabel>
                        </div>
                      ))}
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end pt-6">
              <Button 
                type="submit"
                variant="primary" 
                className="px-8"
                disabled={formState.isLoading}
              >
                {formState.isLoading ? 'Guardando...' : 'Continuar'}
              </Button>
            </div>
          </form>
        </Form>

  )
}
