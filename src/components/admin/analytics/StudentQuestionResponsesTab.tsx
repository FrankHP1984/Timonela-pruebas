import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, CheckCircle, XCircle, BookOpen, Loader2, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

// Service imports
import StudentResponseAnalyticsService, { type StudentQuestionResponse } from '@/services/studentResponseAnalytics.service'

interface StudentQuestionResponsesTabProps {
  studentId: string
  adventureId?: string
  challengeId?: string
}

export default function StudentQuestionResponsesTab({
  studentId,
  adventureId,
  challengeId
}: StudentQuestionResponsesTabProps) {
  const [responses, setResponses] = useState<StudentQuestionResponse[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const [totalResponses, setTotalResponses] = useState(0)

  // Load question responses
  useEffect(() => {
    if (studentId) {
      loadQuestionResponses()
    }
  }, [studentId, adventureId, challengeId, currentPage, pageSize])

  const loadQuestionResponses = async () => {
    setIsLoading(true)
    try {
      const data = await StudentResponseAnalyticsService.getStudentQuestionResponses({
        studentId,
        adventureId,
        challengeId
      })

      console.log('Raw response data:', data.slice(0, 2)) // Debug: ver los primeros 2 registros
      setResponses(data)
      setTotalResponses(data.length)
    } catch (error) {
      console.error('Error loading question responses:', error)
      toast.error('Error al cargar las respuestas de preguntas')
    } finally {
      setIsLoading(false)
    }
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getQuestionTypeLabel = (type: string) => {
    const typeLabels: Record<string, string> = {
      'multiple_choice': 'Opción Múltiple',
      'true_false': 'Verdadero/Falso',
      'open_text': 'Texto Abierto',
      'drag_drop': 'Arrastrar y Soltar',
      'point_click': 'Punto y Click'
    }
    return typeLabels[type] || type
  }

  const getCurrentPageData = () => {
    const startIndex = currentPage * pageSize
    const endIndex = startIndex + pageSize
    return responses.slice(startIndex, endIndex)
  }

  const totalPages = Math.ceil(totalResponses / pageSize)

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span>Cargando respuestas por pregunta...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (responses.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <BookOpen className="w-5 h-5 mr-2" />
            Análisis por Pregunta
          </CardTitle>
          <CardDescription>
            Respuestas detalladas por pregunta específica
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No se encontraron respuestas para los filtros seleccionados.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
      {/* Header with Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <BookOpen className="w-5 h-5 mr-2" />
              Análisis por Pregunta
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 ml-2 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">
                    Vista granular de cada respuesta individual del estudiante, 
                    mostrando el contexto completo de cada interacción pregunta-respuesta.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
            <Badge variant="outline">
              {totalResponses} respuesta{totalResponses !== 1 ? 's' : ''}
            </Badge>
          </CardTitle>
          <CardDescription>
            Respuestas detalladas por pregunta específica con contexto completo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {responses.filter(r => r.is_correct).length}
              </div>
              <div className="flex items-center justify-center space-x-1">
                <div className="text-sm text-gray-600">Correctas</div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Número total de preguntas respondidas correctamente por el estudiante. 
                      Cada respuesta correcta refleja comprensión del contenido educativo.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {responses.filter(r => !r.is_correct).length}
              </div>
              <div className="flex items-center justify-center space-x-1">
                <div className="text-sm text-gray-600">Incorrectas</div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Número de preguntas respondidas incorrectamente. 
                      Útil para identificar conceptos específicos que requieren revisión o refuerzo.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {Math.round((responses.filter(r => r.is_correct).length / responses.length) * 100)}%
              </div>
              <div className="flex items-center justify-center space-x-1">
                <div className="text-sm text-gray-600">Precisión</div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Porcentaje global de aciertos del estudiante, calculado como 
                      (respuestas correctas / total respuestas) × 100. Métrica clave de rendimiento académico.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {new Set(responses.map(r => r.adventure_name)).size}
              </div>
              <div className="flex items-center justify-center space-x-1">
                <div className="text-sm text-gray-600">Aventuras</div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Número de aventuras diferentes en las que el estudiante ha respondido preguntas. 
                      Indica la diversidad de contenido educativo abordado.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {new Set(responses.map(r => `${r.student_id}-${r.question_text}`)).size}
              </div>
              <div className="flex items-center justify-center space-x-1">
                <div className="text-sm text-gray-600">Preguntas Únicas</div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Número de preguntas únicas respondidas. Si es menor que el total de respuestas, 
                      indica que algunas preguntas fueron respondidas múltiples veces.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pagination Controls */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">Mostrar:</span>
              <Select 
                value={pageSize.toString()} 
                onValueChange={(value) => {
                  setPageSize(parseInt(value))
                  setCurrentPage(0)
                }}
              >
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-sm text-gray-600">por página</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                disabled={currentPage === 0}
              >
                Anterior
              </Button>
              <span className="text-sm text-gray-600">
                Página {currentPage + 1} de {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                disabled={currentPage === totalPages - 1}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Questions Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-auto max-h-[600px]">
            <div className="min-w-[1400px] p-4">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-[60px]">
                    <div className="flex items-center space-x-1">
                      <span>Estado</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Resultado de la respuesta: ✓ (correcta) o ✗ (incorrecta). 
                            Indicador visual inmediato del rendimiento por pregunta.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[300px]">
                    <div className="flex items-center space-x-1">
                      <span>Pregunta</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Texto completo de la pregunta presentada al estudiante. 
                            Permite identificar el contenido específico y contexto educativo.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[120px]">
                    <div className="flex items-center space-x-1">
                      <span>Tipo</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Tipo de mecánica de la pregunta: Opción Múltiple, Verdadero/Falso, 
                            Texto Abierto, Arrastrar y Soltar, o Punto y Click.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[200px]">
                    <div className="flex items-center space-x-1">
                      <span>Respuesta</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Respuesta específica proporcionada por el estudiante: 
                            opción seleccionada, texto ingresado, o elemento interactuado.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[150px]">
                    <div className="flex items-center space-x-1">
                      <span>Aventura</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Nombre de la aventura educativa donde se encontraba la pregunta. 
                            Proporciona contexto temático y curricular.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[150px]">
                    <div className="flex items-center space-x-1">
                      <span>Reto</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Nombre del reto específico dentro de la aventura donde se formuló la pregunta. 
                            Nivel de granularidad más detallado del contexto educativo.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[120px]">
                    <div className="flex items-center space-x-1">
                      <span>Respondida</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Fecha y hora exacta cuando el estudiante respondió la pregunta. 
                            Útil para análisis temporal y seguimiento cronológico del aprendizaje.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="min-w-[80px]">
                    <div className="flex items-center space-x-1">
                      <span>Intento #</span>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Número de intento de aventura en el que se respondió esta pregunta. 
                            Permite identificar el contexto del intento específico de la aventura completa.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {getCurrentPageData().map((response, index) => (
                  <TableRow key={`${response.attempt_id}-${response.answered_at}-${index}`}>
                    <TableCell>
                      <Tooltip>
                        <TooltipTrigger>
                          {response.is_correct ? (
                            <CheckCircle className="h-5 w-5 text-green-600" />
                          ) : (
                            <XCircle className="h-5 w-5 text-red-600" />
                          )}
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            {response.is_correct 
                              ? 'Respuesta Correcta: El estudiante demostró comprensión del concepto' 
                              : 'Respuesta Incorrecta: Oportunidad de refuerzo en este tema'
                            }
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell className="max-w-[300px]">
                      <div className="truncate" title={response.question_text}>
                        {response.question_text}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {getQuestionTypeLabel(response.question_type)}
                      </Badge>
                    </TableCell>
                    <TableCell className="max-w-[200px]">
                      <div className="truncate">
                        {response.selected_option_text || response.answer_text || 'Sin respuesta'}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[150px]">
                      <div className="truncate" title={response.adventure_name}>
                        {response.adventure_name}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[150px]">
                      <div className="truncate" title={response.challenge_name}>
                        {response.challenge_name}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {formatDateTime(response.answered_at)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1">
                        <Badge 
                          variant="default"
                          className="text-xs bg-blue-100 text-blue-800 hover:bg-blue-200"
                        >
                          #{response.attempt_number || 'N/A'}
                        </Badge>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Intento de aventura #{response.attempt_number || 'N/A'}. 
                              Muestra en qué intento de la aventura completa se respondió esta pregunta.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
    </TooltipProvider>
  )
}
