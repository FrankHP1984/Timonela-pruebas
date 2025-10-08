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
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Trash2 } from 'lucide-react'
import { gameContentService } from '@/services/game-content.service'
import {
  ChallengeQuestion,
  CreateChallengeQuestionData,
  UpdateChallengeQuestionData,
  AnswerOption,
  CreateAnswerOptionData,
  UpdateAnswerOptionData,
} from '@/types/game-content'
import DragDropConfigEditor from './DragDropConfigEditor'

// Schema for the question form itself
const questionSchema = z.object({
  question: z.string().min(1, 'El texto de la pregunta es obligatorio'),
  question_type: z.enum(['multiple_choice', 'drag_drop', 'open_text', 'point_click']),
  order_num: z.number().min(0, 'El orden debe ser mayor o igual a 0'),
  required: z.boolean(),
})

type QuestionFormData = z.infer<typeof questionSchema>

interface ChallengeQuestionDialogProps {
  question?: ChallengeQuestion | null
  challengeId: string
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export const ChallengeQuestionDialog: React.FC<ChallengeQuestionDialogProps> = ({
  question,
  challengeId,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false)
  const [answerOptions, setAnswerOptions] = useState<AnswerOption[]>([])
  const [initialAnswerOptions, setInitialAnswerOptions] = useState<AnswerOption[]>([])
  const [dragDropConfig, setDragDropConfig] = useState<any>(null)

  const form = useForm<QuestionFormData>({
    resolver: zodResolver(questionSchema),
    defaultValues: {
      question: '',
      question_type: 'multiple_choice',
      order_num: 0,
      required: true,
    },
  })

  const watchedQuestionType = form.watch('question_type')

  useEffect(() => {
    if (isOpen) {
      form.clearErrors('root'); 
      if (question) {
        form.reset({
          question: question.question,
          question_type: question.question_type as any,
          order_num: question.order_num,
          required: question.required,
        })
        
        // Cargar opciones para preguntas de tipo multiple_choice
        if (question.question_type === 'multiple_choice' && question.id) {
          loadAnswerOptions(question.id);
        } 
        // Cargar configuración para drag_drop
        else if (question.question_type === 'drag_drop' && question.configuration) {
          setDragDropConfig(question.configuration);
        }
      } else {
        form.reset({
          question: '',
          question_type: 'multiple_choice',
          order_num: 0,
          required: true,
        })
        setAnswerOptions([])
        setInitialAnswerOptions([])
        setDragDropConfig(null)
      }
    } 
  }, [question, isOpen, form])

  const loadAnswerOptions = async (questionId: string) => {
    setLoading(true)
    try {
      const result = await gameContentService.getAnswerOptions(questionId)
      if (result.data && !result.error) {
        setAnswerOptions(result.data)
        setInitialAnswerOptions(result.data)
      } else {
        setAnswerOptions([])
        setInitialAnswerOptions([])
        console.error("Error fetching answer options:", result.error)
        form.setError('root', { message: `Error al cargar opciones: ${result.error}` })
      }
    } catch (error) {
      console.error("Error fetching answer options:", error)
      setAnswerOptions([])
      setInitialAnswerOptions([])
      form.setError('root', { message: 'Error inesperado al cargar opciones de respuesta.' })
    } finally {
      setLoading(false)
    }
  }

  const handleAddAnswerOption = () => {
    setAnswerOptions([
      ...answerOptions,
      {
        id: `temp-${Date.now()}`,
        option_text: '',
        is_correct: false,
        question_id: question?.id || '',
        order_num: answerOptions.length,
        drag_value: null,
        target_value: null,
        created_at: new Date().toISOString(), 
        created_by: null, 
      } as AnswerOption,
    ])
  }

  const handleAnswerOptionChange = (index: number, field: keyof Pick<AnswerOption, 'option_text' | 'is_correct'>, value: string | boolean | null) => {
    const updatedOptions = [...answerOptions]
    const optionToUpdate = { ...updatedOptions[index] }
    
    if (field === 'option_text') {
      optionToUpdate.option_text = value as string | null;
    } else if (field === 'is_correct') {
      optionToUpdate.is_correct = value as boolean;
    }
    
    updatedOptions[index] = optionToUpdate
    setAnswerOptions(updatedOptions)
  }

  const handleDeleteAnswerOption = (optionIdToDelete: string) => {
    setAnswerOptions(answerOptions.filter(opt => opt.id !== optionIdToDelete))
  }

  const onSubmit = async (data: QuestionFormData) => {
    setLoading(true)
    form.clearErrors('root')

    // Validaciones según el tipo de pregunta
    if (data.question_type === 'multiple_choice') {
      if (answerOptions.length === 0) {
        form.setError('root', { message: 'Para preguntas de opción múltiple, debe añadir al menos una opción.' });
        setLoading(false);
        return;
      }
      if (!answerOptions.some(opt => opt.is_correct)) {
        form.setError('root', { message: 'Al menos una opción de respuesta debe ser marcada como correcta.' });
        setLoading(false);
        return;
      }
      if (answerOptions.some(opt => !opt.option_text?.trim())) {
        form.setError('root', { message: 'Todas las opciones de respuesta deben tener texto.' });
        setLoading(false);
        return;
      }
    }
    
    // Validación para preguntas tipo drag_drop
    if (data.question_type === 'drag_drop' && (!dragDropConfig || !dragDropConfig.drag_items || !dragDropConfig.drop_targets)) {
      form.setError('root', { message: 'Debe configurar elementos arrastrables y zonas de destino.' });
      setLoading(false);
      return;
    }

    try {
      // Configurar el payload según el tipo de pregunta
      let configuration = {};
      if (data.question_type === 'drag_drop' && dragDropConfig) {
        configuration = dragDropConfig;
      }
      
      const questionPayload = {
        ...data,
        challenge_id: challengeId,
        configuration
      };

      let savedQuestion: ChallengeQuestion | null = null;

      // Guardar la pregunta
      if (question && question.id) {
        const updateResult = await gameContentService.updateChallengeQuestion(
          question.id,
          questionPayload as UpdateChallengeQuestionData
        )
        if (updateResult.error || !updateResult.data) {
          form.setError('root', { message: updateResult.error || 'Error al actualizar la pregunta.' })
          setLoading(false)
          return
        }
        savedQuestion = updateResult.data;
      } else {
        const createResult = await gameContentService.createChallengeQuestion(
          questionPayload as CreateChallengeQuestionData
        )
        if (createResult.error || !createResult.data) {
          form.setError('root', { message: createResult.error || 'Error al crear la pregunta.' })
          setLoading(false)
          return
        }
        savedQuestion = createResult.data;
      }

      // Para preguntas de opción múltiple, guardar las opciones
      if (savedQuestion && savedQuestion.id && data.question_type === 'multiple_choice') {
        // Eliminar opciones que ya no existen
        const currentOptionIds = answerOptions
          .filter(o => !o.id.startsWith('temp-'))
          .map(o => o.id);
          
        const initialOptionIds = initialAnswerOptions
          .filter(o => !o.id.startsWith('temp-'))
          .map(o => o.id);
          
        const idsToDelete = initialOptionIds.filter(id => !currentOptionIds.includes(id));
        
        for (const idToDelete of idsToDelete) {
          await gameContentService.deleteAnswerOption(idToDelete);
        }

        // Crear o actualizar opciones
        for (let i = 0; i < answerOptions.length; i++) {
          const option = answerOptions[i];
          
          if (option.id.startsWith('temp-')) {
            // Crear nueva opción
            const createPayload: CreateAnswerOptionData = {
              question_id: savedQuestion.id,
              option_text: option.option_text || '',
              is_correct: option.is_correct,
              order_num: i,
            };
            await gameContentService.createAnswerOption(createPayload);
          } else {
            // Actualizar opción existente
            const initialOption = initialAnswerOptions.find(o => o.id === option.id);
            if (
              !initialOption || 
              initialOption.option_text !== option.option_text || 
              initialOption.is_correct !== option.is_correct ||
              initialOption.order_num !== i
            ) {              const updatePayload: UpdateAnswerOptionData = {
                option_text: option.option_text === null ? undefined : option.option_text,
                is_correct: option.is_correct,
                order_num: i,
              };
              await gameContentService.updateAnswerOption(option.id, updatePayload);
            }
          }
        }
      } else if (savedQuestion && savedQuestion.id && data.question_type !== 'multiple_choice' && initialAnswerOptions.length > 0) {
        // Si cambió de multiple_choice a otro tipo, eliminar las opciones anteriores
        for (const optToDelete of initialAnswerOptions) {
          if (optToDelete.id && !optToDelete.id.startsWith('temp-')) {
             await gameContentService.deleteAnswerOption(optToDelete.id);
          }
        }
      }

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Error al guardar:", error);
      form.setError('root', { message: 'Error inesperado al guardar la pregunta o sus opciones.' })
    } finally {
      setLoading(false)
    }
  }

  const questionTypeLabels: Record<string, string> = {
    'multiple_choice': 'Opción Múltiple',
    'drag_drop': 'Arrastrar y Soltar',
    'open_text': 'Texto Abierto',
    'point_click': 'Punto y Click'
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open && !loading) onClose();
    }}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {question ? 'Editar Pregunta' : 'Crear Nueva Pregunta'}
          </DialogTitle>
          <DialogDescription>
            {question 
              ? 'Modifica los datos de la pregunta existente.'
              : 'Completa la información para crear una nueva pregunta.'
            }
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="question"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Texto de la Pregunta *</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Escribe el texto de la pregunta..."
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="question_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de Pregunta *</FormLabel>
                    <Select 
                      onValueChange={(value) => {
                        field.onChange(value);
                        // Limpiar configuraciones específicas del tipo anterior
                        if (value !== 'multiple_choice') {
                          setAnswerOptions([]);
                        }
                        if (value !== 'drag_drop') {
                          setDragDropConfig(null);
                        }
                      }} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Object.entries(questionTypeLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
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

            <FormField
              control={form.control}
              name="required"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Pregunta Obligatoria</FormLabel>
                    <FormDescription>
                      Las preguntas obligatorias deben ser respondidas para continuar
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
            />

            {/* Configuración específica por tipo de pregunta */}
            {watchedQuestionType === 'multiple_choice' && (
              <div className="space-y-4 pt-4 border-t mt-6">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-medium">Opciones de Respuesta</h3>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddAnswerOption} disabled={loading || answerOptions.length >= 10}>
                    Añadir Opción
                  </Button>
                </div>
                {answerOptions.length === 0 && (
                    <p className="text-sm text-muted-foreground">Aún no hay opciones de respuesta. Haz clic en "Añadir Opción".</p>
                )}
                {answerOptions.map((option, index) => (
                  <div key={option.id || `new-${index}`} className="flex items-center space-x-2 p-3 border rounded-md bg-slate-50 dark:bg-slate-800 shadow-sm">
                    <Input
                      type="text"
                      placeholder={`Texto de la opción ${index + 1}`}
                      value={option.option_text || ''}
                      onChange={(e) => handleAnswerOptionChange(index, 'option_text', e.target.value)}
                      className="flex-grow"
                      disabled={loading}
                    />
                    <FormItem className="flex items-center space-x-2 shrink-0">
                       <Switch
                        checked={option.is_correct}
                        onCheckedChange={(checked) => handleAnswerOptionChange(index, 'is_correct', checked)}
                        id={`is_correct_${option.id || index}`}
                        disabled={loading}
                      />
                      <FormLabel htmlFor={`is_correct_${option.id || index}`} className="text-sm font-normal whitespace-nowrap cursor-pointer">
                        ¿Correcta?
                      </FormLabel>
                    </FormItem>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteAnswerOption(option.id!)}
                      disabled={loading}
                      aria-label="Eliminar opción"
                      className="shrink-0"
                    >
                      <Trash2 className="h-4 w-4 text-red-500 hover:text-red-700" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {/* Editor de configuración para arrastrar y soltar */}
            {watchedQuestionType === 'drag_drop' && (
              <div className="space-y-4 pt-4 border-t mt-6">
                <h3 className="text-lg font-medium">Configuración de Arrastrar y Soltar</h3>
                <DragDropConfigEditor
                  initialConfig={dragDropConfig}
                  onChange={(config) => setDragDropConfig(config)}
                />
              </div>
            )}

            {form.formState.errors.root && (
              <p className="text-sm font-medium text-destructive">
                {form.formState.errors.root.message}
              </p>
            )}

            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                Cancelar
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Guardando...' : (question ? 'Actualizar Pregunta' : 'Crear Pregunta')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
