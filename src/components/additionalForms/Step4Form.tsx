import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form'
import { Checkbox } from '@/components/ui/checkbox'
import { useFormState } from '@/hooks/useFormState'
import { AdditionalFormsService } from '@/services/additionalForms.service'

const step4Schema = z.object({
  interest_topics: z.array(z.string()).min(1, 'Selecciona al menos un tema de interés')
})

export type Step4FormValues = z.infer<typeof step4Schema>

interface Step4FormProps {
  onComplete: (data: Step4FormValues) => void
  onBack: () => void
  initialValues?: Partial<Step4FormValues>
  studentId: string
}

export function Step4Form({ onComplete, onBack, initialValues, studentId }: Step4FormProps) {
  const formState = useFormState()
  const additionalFormsService = new AdditionalFormsService()
  
  const form = useForm<Step4FormValues>({
    resolver: zodResolver(step4Schema),
    defaultValues: {
      interest_topics: initialValues?.interest_topics || []
    }
  })

  const interestTopicsOptions = [
    'Orientación profesional / Estudios posteriores',
    'Acoso escolar',
    'Adicciones a las tecnologías',
    'Dinámicas de cohesión grupal',
    'Consumo de sustancias (alcohol, tabaco, drogas)',
    'Habilidades sociales',
    'Adicciones al juego online',
    'Autoconocimiento / Autoestima',
    'Inteligencia artificial: uso y abuso',
    'Educación y gestión emocional',
    'Viaje al mar de las emociones',
    'Mindfulness',
    'Prevención del suicidio',
    'Búsqueda de empleo',
    'Economía personal',
    'Trastornos alimenticios',
    'Técnicas y hábitos de estudio',
    'La isla de las técnicas de estudio',
    'Estrategias de aprendizaje',
    'Homofobia',
    'Emprendimiento',
    'Sexualidad y salud sexual',
    'Violencia de género',
    'Diversidad cultural y étnica',
    'Racismo y xenofobia',
    'Competencias interculturales'
  ]

  async function onSubmit(data: Step4FormValues) {
    formState.startSubmitting()
    
    try {
      // Guardar datos finales
      const { error } = await additionalFormsService.savePartialProgress(studentId, {
        interest_topics: data.interest_topics
      })
      
      if (error) {
        throw error
      }
      
      formState.handleSuccess()
      onComplete(data)
    } catch (error: any) {
      formState.handleError(error)
    }
  }

  return (

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {formState.error && (
              <div className="p-3 text-sm bg-destructive/10 text-destructive rounded-md">
                {formState.error}
              </div>
            )}

            <FormField
              control={form.control}
              name="interest_topics"
              render={() => (
                <FormItem>
                  <FormLabel className="text-lg font-medium">
                    ¿Qué temas te interesan más?
                  </FormLabel>
                  <FormDescription>
                    Selecciona todos los temas que te interesen. Esto nos ayudará a personalizar tu experiencia
                  </FormDescription>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto p-2">
                    {interestTopicsOptions.map((topic) => (
                      <FormField
                        key={topic}
                        control={form.control}
                        name="interest_topics"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={topic}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(topic)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, topic])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== topic
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer text-sm">
                                {topic}
                              </FormLabel>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                {formState.isLoading ? 'Finalizando...' : 'Finalizar'}
              </Button>
            </div>
          </form>
        </Form>
  )
}
