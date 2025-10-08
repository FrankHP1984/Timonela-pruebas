import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Input } from '@/components/ui/input'
import { useFormState } from '@/hooks/useFormState'
import { AdditionalFormsService } from '@/services/additionalForms.service'

const step3Schema = z.object({
  influence_of_others: z.string().min(1, 'Selecciona una opción'),
  guidance_needs: z.array(z.string()).min(1, 'Selecciona al menos una opción'),
  guidance_needs_other: z.string().optional()
}).refine((data) => {
  // Si se selecciona "otro" en guidance_needs, debe especificar guidance_needs_other
  if (data.guidance_needs.includes('otro') && (!data.guidance_needs_other || data.guidance_needs_other.trim() === '')) {
    return false
  }
  return true
}, {
  message: "Debes especificar el tema cuando seleccionas 'Otro'",
  path: ["guidance_needs_other"]
})

export type Step3FormValues = z.infer<typeof step3Schema>

interface Step3FormProps {
  onNext: (data: Step3FormValues) => void
  onBack: () => void
  initialValues?: Partial<Step3FormValues>
  studentId: string
}

export function Step3Form({ onNext, onBack, initialValues, studentId }: Step3FormProps) {
  const formState = useFormState()
  const additionalFormsService = new AdditionalFormsService()
  
  const form = useForm<Step3FormValues>({
    resolver: zodResolver(step3Schema),
    defaultValues: {
      influence_of_others: initialValues?.influence_of_others || '',
      guidance_needs: initialValues?.guidance_needs || [],
      guidance_needs_other: initialValues?.guidance_needs_other || ''
    }
  })

  const influenceOptions = [
    'Mucho',
    'Poco',
    'Nada'
  ]

  const guidanceNeedsOptions = [
    'Información para elegir estudios',
    'Conocerme mejor',
    'Elegir itinerarios',
    'Ayuda prelaboral o profesional',
    'Relacionarme con los demás'
  ]

  const watchGuidanceNeeds = form.watch('guidance_needs')

  async function onSubmit(data: Step3FormValues) {
    formState.startSubmitting()
    
    try {
      // Guardar progreso parcial
      const { error } = await additionalFormsService.savePartialProgress(studentId, {
        influence_of_others: data.influence_of_others,
        guidance_needs: data.guidance_needs,
        guidance_needs_other: data.guidance_needs_other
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
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {formState.error && (
              <div className="p-3 text-sm bg-destructive/10 text-destructive rounded-md">
                {formState.error}
              </div>
            )}

            <FormField
              control={form.control}
              name="influence_of_others"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="text-lg font-medium">
                    ¿Influye la opinión de los demás en tus decisiones?
                  </FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="space-y-3"
                    >
                      {influenceOptions.map((option) => (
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

            <FormField
              control={form.control}
              name="guidance_needs"
              render={() => (
                <FormItem>
                  <FormLabel className="text-lg font-medium">
                    ¿Sobre qué necesitas más orientación?
                  </FormLabel>
                  <FormDescription>
                    Puedes seleccionar varias opciones
                  </FormDescription>
                  <div className="space-y-3">
                    {guidanceNeedsOptions.map((need) => (
                      <FormField
                        key={need}
                        control={form.control}
                        name="guidance_needs"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={need}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(need)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, need])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== need
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {need}
                              </FormLabel>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                    <FormField
                      key="otro"
                      control={form.control}
                      name="guidance_needs"
                      render={({ field }) => {
                        return (
                          <FormItem
                            key="otro"
                            className="flex flex-row items-start space-x-3 space-y-0"
                          >
                            <FormControl>
                              <Checkbox
                                checked={field.value?.includes('otro')}
                                onCheckedChange={(checked) => {
                                  return checked
                                    ? field.onChange([...field.value, 'otro'])
                                    : field.onChange(
                                        field.value?.filter(
                                          (value) => value !== 'otro'
                                        )
                                      )
                                }}
                              />
                            </FormControl>
                            <FormLabel className="font-normal cursor-pointer">
                              Otro
                            </FormLabel>
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {watchGuidanceNeeds?.includes('otro') && (
              <FormField
                control={form.control}
                name="guidance_needs_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Especifica otros temas</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Describe otros temas sobre los que necesitas orientación..." 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <div className="flex justify-between pt-6">
              <Button 
                type="button" 
                variant="outline"
                onClick={onBack}
                className="px-8"
              >
                Anterior
              </Button>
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
