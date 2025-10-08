import React, { useState, useEffect, useCallback } from 'react'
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
import { PointClickImageService } from '@/services/point-click-image.service'
import { DragDropImageService } from '@/services/drag-drop-image.service'
import {
  ChallengeQuestion,
  CreateChallengeQuestionData,
  UpdateChallengeQuestionData,
  AnswerOption,
  CreateAnswerOptionData,
  UpdateAnswerOptionData,
  Challenge,
} from '@/types/game-content'
import DragDropConfigEditor from './DragDropConfigEditorSimple'
import PointAndClickConfigEditor from './PointAndClickConfigEditor'
import OpenTextConfigEditor from './OpenTextConfigEditor'

// Schema for the question form itself
const questionSchema = z.object({
  question: z.string().min(1, 'El texto de la pregunta es obligatorio'),
  question_type: z.enum(['multiple_choice', 'drag_drop', 'open_text', 'point_click']),
  order_num: z.number().min(0, 'El orden debe ser mayor o igual a 0'),
  required: z.boolean(),
  configuration: z.any().optional(),
})

type QuestionFormData = z.infer<typeof questionSchema>

interface ChallengeQuestionDialogProps {
  question?: ChallengeQuestion | null
  challengeId: string
  challenge?: Challenge
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

export const ChallengeQuestionDialog: React.FC<ChallengeQuestionDialogProps> = ({
  question,
  challengeId,
  challenge,
  isOpen,
  onClose,
  onSuccess,
}) => {  const [loading, setLoading] = useState(false)
  const [answerOptions, setAnswerOptions] = useState<AnswerOption[]>([])
  const [initialAnswerOptions, setInitialAnswerOptions] = useState<AnswerOption[]>([])
  const [dragDropConfig, setDragDropConfig] = useState<any>(null)
  const [pointClickConfig, setPointClickConfig] = useState<any>(null)
  const [openTextConfig, setOpenTextConfig] = useState<any>(null)
  const [allowedQuestionTypes, setAllowedQuestionTypes] = useState<string[]>([])
  const [mechanicInfo, setMechanicInfo] = useState<{name: string, description: string} | null>(null)
  // Memoize the onChange handler to prevent infinite loops
  const handleDragDropConfigChange = useCallback((config: any) => {
    setDragDropConfig(config)
  }, [])
  const handlePointClickConfigChange = useCallback((config: any) => {
    setPointClickConfig(config)
  }, [])

  const handleOpenTextConfigChange = useCallback((config: any) => {
    setOpenTextConfig(config)
  }, [])

  const form = useForm<QuestionFormData>({
    resolver: zodResolver(questionSchema),
    defaultValues: {
      question: '',
      question_type: 'multiple_choice',
      order_num: 0,
      required: true,
      configuration: null,
    },
  })

  const watchedQuestionType = form.watch('question_type')

  useEffect(() => {
    if (isOpen && challenge?.mechanic_type) {
      // Cargar tipos de pregunta permitidos para esta mecánica
      const loadAllowedQuestionTypes = async () => {
        try {
          const mechanicType = challenge.mechanic_type
          if (!mechanicType) return
          
          const result = await gameContentService.getAllowedQuestionTypesForMechanic(mechanicType.name)
          if (result.data && !result.error) {
            setAllowedQuestionTypes(result.data)
            setMechanicInfo({
              name: mechanicType.name,
              description: mechanicType.description || ''
            })
            
            // Auto-seleccionar el tipo de pregunta si es una nueva pregunta
            if (!question && result.data.length > 0) {
              form.setValue('question_type', result.data[0] as any)
            }
          }
        } catch (error) {
          console.error('Error loading allowed question types:', error)
          setAllowedQuestionTypes(['multiple_choice', 'drag_drop', 'open_text', 'point_click'])
        }
      }
      
      loadAllowedQuestionTypes()
    }
  }, [isOpen, challenge, question, form])

  useEffect(() => {
    if (isOpen) {
      form.clearErrors('root'); // Clear previous root errors
      if (question) {        form.reset({
          question: question.question,
          question_type: question.question_type as any,
          order_num: question.order_num,
          required: question.required,
          configuration: question.configuration,
        })
        
        if (question.question_type === 'multiple_choice' && question.id) {
          const fetchAnswerOptions = async () => {
            setLoading(true)
            try {
              const result = await gameContentService.getAnswerOptions(question.id)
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
              form.setError('root', { message: 'Error inesperado al cargar opciones de respuesta.' })            } finally {
              setLoading(false)
            }
          }
          fetchAnswerOptions()
          setDragDropConfig(null)
          setPointClickConfig(null)
          setOpenTextConfig(null)
        } else if (question.question_type === 'drag_drop') {
          // Cargar configuración para drag_drop
          setDragDropConfig(question.configuration || null)
          setAnswerOptions([])
          setInitialAnswerOptions([])
          setPointClickConfig(null)
          setOpenTextConfig(null)
        } else if (question.question_type === 'point_click') {
          // Cargar configuración para point_click
          setPointClickConfig(question.configuration || null)
          setAnswerOptions([])
          setInitialAnswerOptions([])
          setDragDropConfig(null)
          setOpenTextConfig(null)
        } else if (question.question_type === 'open_text') {
          // Cargar configuración para open_text
          setOpenTextConfig(question.configuration || null)
          setAnswerOptions([])
          setInitialAnswerOptions([])
          setDragDropConfig(null)
          setPointClickConfig(null)
        } else {          setAnswerOptions([])
          setInitialAnswerOptions([])
          setDragDropConfig(null)
          setPointClickConfig(null)
          setOpenTextConfig(null)
        }
      } else {
        // Para preguntas nuevas: usar el tipo auto-seleccionado si existe
        const autoSelectedType = allowedQuestionTypes.length > 0 ? allowedQuestionTypes[0] : 'multiple_choice'
        
        form.reset({
          question: '',
          question_type: autoSelectedType as any,
          order_num: 0,
          required: true,
          configuration: null,        })
        setAnswerOptions([])
        setInitialAnswerOptions([])
        setDragDropConfig(null)
        setPointClickConfig(null)
        setOpenTextConfig(null)
      }
    } 
  }, [question, isOpen, form, allowedQuestionTypes]) // ⬅️ Agregamos allowedQuestionTypes como dependencia

  const handleAddAnswerOption = () => {
    setAnswerOptions([
      ...answerOptions,
      {
        id: `temp-${Date.now()}`,
        option_text: '', // Corrected: use 'option_text'
        is_correct: false,
        question_id: question?.id || '', // This will be updated with actual savedQuestion.id for new options
        order_num: answerOptions.length,
        drag_value: null, // Initialize other optional fields of AnswerOption
        target_value: null, // Initialize other optional fields of AnswerOption
        created_at: new Date().toISOString(), 
        created_by: null, 
      } as AnswerOption, // Cast to ensure all fields are covered for state
    ])
  }

  const handleAnswerOptionChange = (index: number, field: keyof Pick<AnswerOption, 'option_text' | 'is_correct'>, value: string | boolean | null) => { // Corrected field type and value type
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

  const onSubmit = async (data: QuestionFormData) => {    setLoading(true)
    form.clearErrors('root')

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
      if (answerOptions.some(opt => !opt.option_text?.trim())) { // Corrected: use 'option_text'
        form.setError('root', { message: 'Todas las opciones de respuesta deben tener texto.' });
        setLoading(false);
        return;
      }
    }
      // Validación para preguntas tipo drag_drop
    if (data.question_type === 'drag_drop') {
      if (!dragDropConfig || !dragDropConfig.drag_items || !dragDropConfig.drop_targets) {
        form.setError('root', { message: 'Debe configurar elementos arrastrables y zonas de destino.' });
        setLoading(false);
        return;
      }
      if (dragDropConfig.drag_items.length === 0) {
        form.setError('root', { message: 'Debe añadir al menos un elemento arrastrable.' });
        setLoading(false);
        return;
      }
      if (dragDropConfig.drop_targets.length === 0) {
        form.setError('root', { message: 'Debe añadir al menos una zona de destino.' });
        setLoading(false);
        return;
      }      // Validación adicional: todos los elementos deben tener contenido y destino asignado
      if (!dragDropConfig.drag_items.every((item: any) => 
        (item.content?.trim() || item.image_url || item.selected_file) && item.correct_target_id
      )) {
        form.setError('root', { message: 'Todos los elementos arrastrables deben tener texto o imagen, y un destino asignado.' });
        setLoading(false);
        return;
      }
      // Validación adicional: todas las zonas deben tener etiqueta o imagen
      if (!dragDropConfig.drop_targets.every((target: any) => 
        target.label?.trim() || target.image_url || target.selected_file
      )) {
        form.setError('root', { message: 'Todas las zonas de destino deben tener una etiqueta o imagen.' });        setLoading(false);
        return;
      }
    }

    // Validación para preguntas tipo point_click
    if (data.question_type === 'point_click') {
      if (!pointClickConfig || !pointClickConfig.objects) {
        form.setError('root', { message: 'Debe configurar objetos clicables para esta mecánica.' });
        setLoading(false);
        return;
      }
      if (pointClickConfig.objects.length === 0) {
        form.setError('root', { message: 'Debe añadir al menos un objeto clicable.' });
        setLoading(false);
        return;
      }
      // Validar que hay al menos un objetivo
      const targetObjects = pointClickConfig.objects.filter((obj: any) => obj.type === 'target');
      if (targetObjects.length === 0) {        form.setError('root', { message: 'Debe haber al menos un objeto objetivo (tipo "target").' });
        setLoading(false);
        return;
      }
    }

    try {      // Preparar la configuración según el tipo de pregunta
      let configuration = data.configuration || {};
      if (data.question_type === 'drag_drop' && dragDropConfig) {
        // Procesar archivos de imagen para drag_drop antes de guardar
        const processedConfig = { ...dragDropConfig };
        const uploadedUrls: string[] = []; // Para limpiar en caso de error
        
        try {
          // Procesar elementos arrastrables
          for (let i = 0; i < processedConfig.drag_items.length; i++) {
            const item = processedConfig.drag_items[i];
            
            // Si hay un archivo seleccionado, subirlo
            if (item.selected_file) {
              const uploadResult = await DragDropImageService.uploadImage(item.selected_file, 'drag-items');
              
              if (uploadResult.error || !uploadResult.data) {
                throw new Error(`Error subiendo imagen para elemento ${item.content || i + 1}: ${uploadResult.error}`);
              }
              
              // Actualizar elemento con la URL final y limpiar campos temporales
              processedConfig.drag_items[i] = {
                ...item,
                image_url: uploadResult.data.url,
                selected_file: undefined,
                preview_url: undefined
              };
              
              uploadedUrls.push(uploadResult.data.url);
            } else {
              // Limpiar campos temporales si no hay archivo
              processedConfig.drag_items[i] = {
                ...item,
                selected_file: undefined,
                preview_url: undefined
              };
            }
          }
          
          // Procesar zonas de destino
          for (let i = 0; i < processedConfig.drop_targets.length; i++) {
            const target = processedConfig.drop_targets[i];
            
            // Si hay un archivo seleccionado, subirlo
            if (target.selected_file) {
              const uploadResult = await DragDropImageService.uploadImage(target.selected_file, 'drop-targets');
              
              if (uploadResult.error || !uploadResult.data) {
                throw new Error(`Error subiendo imagen para zona ${target.label || i + 1}: ${uploadResult.error}`);
              }
              
              // Actualizar zona con la URL final y limpiar campos temporales
              processedConfig.drop_targets[i] = {
                ...target,
                image_url: uploadResult.data.url,
                selected_file: undefined,
                preview_url: undefined
              };
              
              uploadedUrls.push(uploadResult.data.url);
            } else {
              // Limpiar campos temporales si no hay archivo
              processedConfig.drop_targets[i] = {
                ...target,
                selected_file: undefined,
                preview_url: undefined
              };
            }
          }
          
          configuration = processedConfig;
        } catch (uploadError) {
          // Si falla la subida, limpiar archivos ya subidos
          for (const imageUrl of uploadedUrls) {
            DragDropImageService.deleteImage(imageUrl).catch(console.warn);
          }
          throw uploadError;
        }
      }
      if (data.question_type === 'point_click' && pointClickConfig) {
        // Procesar archivos de imagen para objetos point_click antes de guardar
        const processedConfig = { ...pointClickConfig };
        const uploadedUrls: string[] = []; // Para limpiar en caso de error
        
        try {
          for (let i = 0; i < processedConfig.objects.length; i++) {
            const obj = processedConfig.objects[i];
            
            // Si hay un archivo seleccionado, subirlo
            if (obj.selected_file) {
              const uploadResult = await PointClickImageService.uploadImage(obj.selected_file);
              
              if (uploadResult.error || !uploadResult.data) {
                throw new Error(`Error subiendo imagen para ${obj.label}: ${uploadResult.error}`);
              }
              
              // Actualizar objeto con la URL final y limpiar campos temporales
              processedConfig.objects[i] = {
                ...obj,
                image_url: uploadResult.data.url,
                selected_file: undefined,
                preview_url: undefined
              };
              
              uploadedUrls.push(uploadResult.data.url);
            } else {
              // Limpiar campos temporales si no hay archivo
              processedConfig.objects[i] = {
                ...obj,
                selected_file: undefined,
                preview_url: undefined
              };
            }
          }
          
          configuration = processedConfig;
        } catch (uploadError) {
          // Si falla la subida, limpiar archivos ya subidos
          for (const imageUrl of uploadedUrls) {
            PointClickImageService.deleteImage(imageUrl).catch(console.warn);
          }
          throw uploadError;
        }
      }
      if (data.question_type === 'open_text' && openTextConfig) {
        configuration = openTextConfig;
      }
      
      const questionPayload = {
        ...data,
        challenge_id: challengeId,
        configuration
      }

      let savedQuestion: ChallengeQuestion | null = null;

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

      if (savedQuestion && savedQuestion.id && data.question_type === 'multiple_choice') {
        const optionsToProcess = [...answerOptions]; // Work with a copy

        // 1. Delete options that were removed from the UI
        const currentPersistedOptionIds = optionsToProcess.map(opt => opt.id).filter(id => !id.startsWith('temp-'));
        const initialPersistedOptionIds = initialAnswerOptions.map(opt => opt.id).filter(id => !id.startsWith('temp-'));
        
        const idsToDelete = initialPersistedOptionIds.filter(id => !currentPersistedOptionIds.includes(id));
        for (const idToDelete of idsToDelete) {
          await gameContentService.deleteAnswerOption(idToDelete);
        }

        // 2. Create or Update options
        for (let i = 0; i < optionsToProcess.length; i++) {
          const option = optionsToProcess[i];

          if (option.id?.startsWith('temp-')) {
            // For CreateAnswerOptionData, ensure all required fields are present if any
            // and optional fields are correctly typed.
            const createPayload: CreateAnswerOptionData = {
                question_id: savedQuestion.id,
                option_text: option.option_text || '', // Ensure option_text is string or undefined
                is_correct: option.is_correct,
                order_num: i,
            };
            await gameContentService.createAnswerOption(createPayload);
          } else if (option.id) {
            const initialOpt = initialAnswerOptions.find(initOpt => initOpt.id === option.id);
            const hasChanged = !initialOpt ||
                               initialOpt.option_text !== option.option_text || // Corrected: use 'option_text'
                               initialOpt.is_correct !== option.is_correct ||
                               initialOpt.order_num !== i;

            if (hasChanged) {
              // For UpdateAnswerOptionData, only include changed fields.
              // However, our current payload includes all, which is fine if the service handles it.
              // Let's ensure the types match for the service call.
              const updatePayload: UpdateAnswerOptionData = {
                option_text: option.option_text === null ? undefined : option.option_text, // Handle null to undefined conversion
                is_correct: option.is_correct,
                order_num: i,
              };
              await gameContentService.updateAnswerOption(option.id, updatePayload);
            }
          }
        }
      } else if (savedQuestion && savedQuestion.id && data.question_type !== 'multiple_choice' && initialAnswerOptions.length > 0) {
        // If question type changed FROM multiple_choice, delete all previously associated options
        for (const optToDelete of initialAnswerOptions) {
          if (optToDelete.id && !optToDelete.id.startsWith('temp-')) {
             await gameContentService.deleteAnswerOption(optToDelete.id);
          }
        }
      }

      onSuccess()
      handleClose() 
    } catch (error) {
      console.error("Error submitting question/options:", error);
      form.setError('root', { message: 'Error inesperado al guardar la pregunta o sus opciones.' })
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    form.reset({
        question: '',
        question_type: 'multiple_choice',
        order_num: 0,
        required: true,        configuration: null,
    })
    setAnswerOptions([])
    setInitialAnswerOptions([])
    setDragDropConfig(null)
    setPointClickConfig(null)
    setOpenTextConfig(null)
    form.clearErrors()
    onClose()
  }
  const questionTypeLabels: Record<string, string> = {
    'multiple_choice': 'Opción Múltiple',
    'drag_drop': 'Arrastrar y Soltar',
    'open_text': 'Texto Abierto',
    'point_click': 'Punto y Click'
  }
    return (
    <Dialog open={isOpen} onOpenChange={!loading ? handleClose : undefined}>
      <DialogContent className="sm:max-w-[900px] w-[95vw] max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="flex-shrink-0 p-6 pb-4">
          <DialogTitle>
            {question ? 'Editar Pregunta' : 'Crear Nueva Pregunta'}
          </DialogTitle>
          <DialogDescription>
            {question 
              ? 'Modifica los datos de la pregunta existente y sus opciones de respuesta si aplica.'
              : 'Completa la información para crear una nueva pregunta y sus opciones de respuesta si aplica.'
            }
          </DialogDescription>
        </DialogHeader>        {/* Contenido scrollable unificado */}
        <div className="flex-1 overflow-y-auto px-6 space-y-6">
          {/* Formulario principal */}
          <Form {...form}>
            <form id="question-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                    {mechanicInfo && (
                      <FormDescription className="text-sm bg-blue-50 border border-blue-200 rounded p-3 mb-2">
                        <div className="flex items-center gap-2 text-blue-700">
                          <span className="text-lg">🎯</span>
                          <span className="font-semibold">Mecánica: {mechanicInfo.name}</span>
                        </div>
                        <p className="text-blue-600 text-xs mt-1">
                          {mechanicInfo.description}
                        </p>
                        <p className="text-blue-800 text-xs mt-2 font-medium">
                          💡 El tipo de pregunta se ha seleccionado automáticamente según la mecánica.
                        </p>
                      </FormDescription>
                    )}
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
                        if (value !== 'point_click') {
                          setPointClickConfig(null);
                        }
                        if (value !== 'open_text') {
                          setOpenTextConfig(null);
                        }
                      }}
                      value={field.value}
                      disabled={allowedQuestionTypes.length <= 1} // Deshabilitar si solo hay un tipo permitido
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecciona un tipo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>

                        {allowedQuestionTypes.length > 0 
                          ? allowedQuestionTypes.map((type) => (
                              <SelectItem key={type} value={type}>
                                {questionTypeLabels[type] || type}
                              </SelectItem>
                            ))
                          : Object.entries(questionTypeLabels).map(([value, label]) => (
                              <SelectItem key={value} value={value}>
                                {label} 
                              </SelectItem>
                            ))
                        }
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
                      value={option.option_text || ''} // Corrected: use 'option_text', provide fallback for null
                      onChange={(e) => handleAnswerOptionChange(index, 'option_text', e.target.value)} // Corrected: use 'option_text'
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
                ))}              </div>
            )}            {/* Editor de configuración para arrastrar y soltar */}            {form.formState.errors.root && (
              <p className="text-sm font-medium text-destructive">
                {form.formState.errors.root.message}
              </p>
            )}
            </form>
          </Form>
        </div>        {/* Editores de configuración fuera del formulario principal */}
        <div className="flex-1 overflow-y-auto px-6">
          {watchedQuestionType === 'drag_drop' && (
            <div className="space-y-4 py-6 border-t">
              <h3 className="text-lg font-medium">Configuración de Arrastrar y Soltar</h3>
              <DragDropConfigEditor
                initialConfig={dragDropConfig}
                onChange={handleDragDropConfigChange}
              />
            </div>
          )}          {watchedQuestionType === 'point_click' && (
            <div className="space-y-4 py-6 border-t">
              <h3 className="text-lg font-medium">Configuración de Point and Click</h3>
              <PointAndClickConfigEditor
                initialConfig={pointClickConfig}
                onChange={handlePointClickConfigChange}
              />
            </div>
          )}

          {watchedQuestionType === 'open_text' && (
            <div className="space-y-4 py-6 border-t">
              <h3 className="text-lg font-medium">Configuración de Pregunta Abierta</h3>
              <OpenTextConfigEditor
                initialConfig={openTextConfig}
                onChange={handleOpenTextConfigChange}
              />
            </div>
          )}
        </div>

        <DialogFooter className="flex-shrink-0 mt-6 pt-4 px-6 border-t">
          <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>
            Cancelar
          </Button>
          <Button 
            type="submit" 
            form="question-form"
            disabled={loading || (watchedQuestionType === 'multiple_choice' && answerOptions.some(opt => !opt.option_text?.trim()))}
          > {/* Corrected: use 'option_text' */}
            {loading ? 'Guardando...' : (question ? 'Actualizar Pregunta' : 'Crear Pregunta')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
