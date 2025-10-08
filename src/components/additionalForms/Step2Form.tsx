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

const step2Schema = z.object({
  abilities: z.array(z.string()).min(1, 'Selecciona al menos una habilidad'),
  abilities_other: z.string().optional(),
  personal_state: z.string().min(1, 'Selecciona una opción'),
  personal_state_other: z.string().optional()
}).refine((data) => {
  // Si se selecciona "otro" en abilities, debe especificar abilities_other
  if (data.abilities.includes('otro') && (!data.abilities_other || data.abilities_other.trim() === '')) {
    return false
  }
  // Si se selecciona "otro" en personal_state, debe especificar personal_state_other
  if (data.personal_state === 'otro' && (!data.personal_state_other || data.personal_state_other.trim() === '')) {
    return false
  }
  return true
}, {
  message: "Debes especificar el campo cuando seleccionas 'Otro'",
  path: ["abilities_other"]
})

export type Step2FormValues = z.infer<typeof step2Schema>

interface Step2FormProps {
  onNext: (data: Step2FormValues) => void
  onBack: () => void
  initialValues?: Partial<Step2FormValues>
  studentId: string
}

export function Step2Form({ onNext, onBack, initialValues, studentId }: Step2FormProps) {
  const formState = useFormState()
  const additionalFormsService = new AdditionalFormsService()
  
  const form = useForm<Step2FormValues>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      abilities: initialValues?.abilities || [],
      abilities_other: initialValues?.abilities_other || '',
      personal_state: initialValues?.personal_state || '',
      personal_state_other: initialValues?.personal_state_other || ''
    }
  })

  const abilitiesOptions = [
    'Creativo',
    'Resolutivo', 
    'Trabajo en equipo',
    'Práctico',
    'Teórico'
  ]

  const personalStateOptions = [
    'Motivado',
    'Desorientado',
    'Estresado',
    'Indiferente'
  ]

  const watchPersonalState = form.watch('personal_state')
  const watchAbilities = form.watch('abilities')
  const showPersonalStateOther = !personalStateOptions.includes(watchPersonalState) && watchPersonalState !== ''

  async function onSubmit(data: Step2FormValues) {
    formState.startSubmitting()
    
    try {
      // Guardar progreso parcial
      const { error } = await additionalFormsService.savePartialProgress(studentId, {
        abilities: data.abilities,
        abilities_other: data.abilities_other,
        personal_state: data.personal_state,
        personal_state_other: data.personal_state_other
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
              name="abilities"
              render={() => (
                <FormItem>
                  <FormLabel className="justify-start text-slate-900 text-base font-bold leading-tight font-timonela-title">
                    ¿Cómo te describes según tus habilidades?
                  </FormLabel>
                  <FormDescription>
                    Puedes seleccionar varias opciones
                  </FormDescription>
                  <div className="space-y-3">
                    {abilitiesOptions.map((ability) => (
                      <FormField
                        key={ability}
                        control={form.control}
                        name="abilities"
                        render={({ field }) => {
                          return (
                            <FormItem
                              key={ability}
                              className="flex flex-row items-start space-x-3 space-y-0"
                            >
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(ability)}
                                  onCheckedChange={(checked) => {
                                    return checked
                                      ? field.onChange([...field.value, ability])
                                      : field.onChange(
                                          field.value?.filter(
                                            (value) => value !== ability
                                          )
                                        )
                                  }}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {ability}
                              </FormLabel>
                            </FormItem>
                          )
                        }}
                      />
                    ))}
                    <FormField
                      key="otro"
                      control={form.control}
                      name="abilities"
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

            {watchAbilities?.includes('otro') && (
              <FormField
                control={form.control}
                name="abilities_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Especifica otras habilidades</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Describe otras habilidades..." 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="personal_state"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className="justify-start text-slate-900 text-base font-bold leading-tight font-timonela-title">
                    ¿Cómo te encuentras personalmente?
                  </FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="space-y-3"
                    >
                      {personalStateOptions.map((option) => (
                        <div key={option} className="flex items-center space-x-3">
                          <RadioGroupItem value={option} id={option} />
                          <FormLabel htmlFor={option} className="font-normal cursor-pointer">
                            {option}
                          </FormLabel>
                        </div>
                      ))}
                      <div className="flex items-center space-x-3">
                        <RadioGroupItem value="otro" id="otro" />
                        <FormLabel htmlFor="otro" className="font-normal cursor-pointer">
                          Otro
                        </FormLabel>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {(showPersonalStateOther || watchPersonalState === 'otro') && (
              <FormField
                control={form.control}
                name="personal_state_other"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Especifica tu estado personal</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Describe cómo te encuentras..." 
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
