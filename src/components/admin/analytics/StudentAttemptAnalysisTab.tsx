import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AlertCircle, CheckCircle, XCircle, Clock, Target, Award, TrendingUp, Play, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

// Service import
import StudentResponseAnalyticsService, { AttemptAnalysisDetail } from '@/services/studentResponseAnalytics.service'

interface StudentAttemptAnalysisTabProps {
  studentId: string
  adventureId?: string
}

export default function StudentAttemptAnalysisTab({
  studentId,
  adventureId
}: StudentAttemptAnalysisTabProps) {
  const [attempts, setAttempts] = useState<AttemptAnalysisDetail[]>([])
  const [selectedAttempt, setSelectedAttempt] = useState<AttemptAnalysisDetail | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)

  // Load student attempts - Optimized with single RPC call
  useEffect(() => {
    if (studentId) {
      loadStudentAttempts()
    }
  }, [studentId, adventureId])

  const loadStudentAttempts = async () => {
    setIsLoading(true)
    try {
      // Using optimized RPC that fetches all data in a single query
      // This eliminates the N+1 query problem that was causing multiple Supabase calls
      const result = await StudentResponseAnalyticsService.getStudentAttemptsList(
        studentId,
        adventureId
      )
      
      setAttempts(result)
    } catch (error) {
      console.error('Error loading student attempts:', error)
      toast.error('Error al cargar los intentos del estudiante')
      setAttempts([])
    } finally {
      setIsLoading(false)
    }
  }

  const loadAttemptDetails = async (attemptId: string) => {
    setIsLoadingDetails(true)
    try {
      const result = await StudentResponseAnalyticsService.getStudentAttemptAnalysisDetail(attemptId)
      
      if (result) {
        setSelectedAttempt(result)
      } else {
        toast.error('No se encontraron detalles del intento')
      }
    } catch (error) {
      console.error('Error loading attempt details:', error)
      toast.error('Error al cargar los detalles del intento')
    } finally {
      setIsLoadingDetails(false)
    }
  }

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const remainingSeconds = seconds % 60

    if (hours > 0) {
      return `${hours}h ${minutes}m ${remainingSeconds}s`
    } else if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`
    } else {
      return `${remainingSeconds}s`
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <Badge variant="default" className="bg-green-100 text-green-800">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completado
          </Badge>
        )
      case 'in_progress':
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            <Play className="w-3 h-3 mr-1" />
            En progreso
          </Badge>
        )
      case 'failed':
        return (
          <Badge variant="destructive" className="bg-red-100 text-red-800">
            <XCircle className="w-3 h-3 mr-1" />
            Fallido
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <Target className="w-8 h-8 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{attempts.length}</p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Total Intentos</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Número total de intentos realizados por el estudiante en todas las aventuras, 
                          incluyendo completados, fallidos y en progreso.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <CheckCircle className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">
                    {attempts.filter(a => a.attempt_status === 'completed').length}
                  </p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Completados</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Número de intentos finalizados exitosamente por el estudiante. 
                          Un intento completado indica que se llegó al final de la aventura.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <TrendingUp className="w-8 h-8 text-purple-500" />
                <div>
                  <p className="text-2xl font-bold">
                    {attempts.length > 0
                      ? `${Math.round(attempts.reduce((acc, a) => acc + a.accuracy_percentage, 0) / attempts.length)}%`
                      : '0%'
                    }
                  </p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Precisión Promedio</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Promedio de precisión across todos los intentos realizados. 
                          Se calcula como la media aritmética de los porcentajes de aciertos por intento.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <Award className="w-8 h-8 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold">
                    {attempts.reduce((acc, a) => acc + a.doubloons_earned, 0)}
                  </p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Doblones Totales</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Suma total de doblones ganados por el estudiante across todos los intentos. 
                          Los doblones se otorgan según rendimiento y completitud de cada intento.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Attempts List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Intentos por Aventura</CardTitle>
                <CardDescription>
                  Lista completa de intentos realizados con métricas detalladas
                </CardDescription>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">
                    Vista cronológica de todos los intentos del estudiante, mostrando progreso, 
                    rendimiento y resultados de cada sesión de aprendizaje individual.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent>
            <div className="border rounded-md">
              <ScrollArea className="h-[400px] w-full">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Intento
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Número secuencial del intento y nombre de la aventura correspondiente. 
                              Permite rastrear el progreso cronológico del estudiante.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Estado
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Estado actual del intento: Completado (finalizado exitosamente), 
                              En progreso (sesión activa), o Fallido (abandonado/no completado).
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Duración
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Tiempo total empleado en este intento específico, 
                              desde el inicio hasta la finalización o abandono de la sesión.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Progreso
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Número de preguntas respondidas versus total disponible en la aventura. 
                              La barra visual muestra el porcentaje de completitud alcanzado.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Precisión
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Porcentaje de respuestas correctas en este intento específico. 
                              Se calcula como (respuestas correctas / preguntas respondidas) × 100, 
                              con desglose numérico incluido.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Puntuación
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Puntuación final obtenida en el intento (en puntos) y doblones ganados 
                              como recompensa. Los doblones se otorgan basados en rendimiento y completitud.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="flex items-center justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            <span className="ml-2">Cargando intentos...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : attempts.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          <div className="flex flex-col items-center">
                            <Target className="w-12 h-12 text-gray-400 mb-4" />
                            <p className="text-gray-500">No se encontraron intentos</p>
                            <p className="text-sm text-gray-400">
                              El estudiante no ha realizado intentos con los filtros seleccionados
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      attempts.map((attempt) => (
                        <TableRow key={attempt.attempt_id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">#{attempt.attempt_number}</p>
                              <p className="text-sm text-muted-foreground">
                                {attempt.adventure_name}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(attempt.attempt_status)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Clock className="w-4 h-4 mr-1 text-muted-foreground" />
                              <span className="text-sm">
                                {formatDuration(attempt.duration_seconds)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <div className="w-24 bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-blue-600 h-2 rounded-full"
                                  style={{ 
                                    width: `${(attempt.questions_answered / attempt.total_questions) * 100}%` 
                                  }}
                                ></div>
                              </div>
                              <span className="text-sm">
                                {attempt.questions_answered}/{attempt.total_questions}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Badge 
                                variant={attempt.accuracy_percentage >= 70 ? 'default' : 'secondary'}
                                className={
                                  attempt.accuracy_percentage >= 70 
                                    ? 'bg-green-100 text-green-800' 
                                    : 'bg-orange-100 text-orange-800'
                                }
                              >
                                {attempt.accuracy_percentage.toFixed(1)}%
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {attempt.correct_answers}/{attempt.questions_answered}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex items-center">
                                <span className="text-sm font-medium">{attempt.final_score}</span>
                                <span className="text-xs text-muted-foreground ml-1">pts</span>
                              </div>
                              <div className="flex items-center">
                                <Award className="w-3 h-3 mr-1 text-yellow-500" />
                                <span className="text-xs">{attempt.doubloons_earned}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => loadAttemptDetails(attempt.attempt_id)}
                              disabled={isLoadingDetails}
                            >
                              Ver Detalles
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </CardContent>
        </Card>

        {/* Attempt Details */}
        {selectedAttempt && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>
                    Análisis Detallado - Intento #{selectedAttempt.attempt_number}
                  </CardTitle>
                  <CardDescription>
                    {selectedAttempt.adventure_name} • {formatDuration(selectedAttempt.duration_seconds)}
                  </CardDescription>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Vista detallada del intento seleccionado con métricas específicas 
                      y análisis pregunta por pregunta de todas las respuestas registradas.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent>
              {isLoadingDetails ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                  <span className="ml-2">Cargando detalles...</span>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Summary Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">
                        {selectedAttempt.questions_answered}
                      </p>
                      <div className="flex items-center justify-center space-x-1">
                        <p className="text-sm text-muted-foreground">Preguntas Respondidas</p>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Total de preguntas a las que el estudiante proporcionó una respuesta 
                              durante este intento específico de la aventura.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {selectedAttempt.correct_answers}
                      </p>
                      <div className="flex items-center justify-center space-x-1">
                        <p className="text-sm text-muted-foreground">Respuestas Correctas</p>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Número de preguntas respondidas correctamente por el estudiante 
                              en este intento. Refleja el conocimiento demostrado.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-600">
                        {selectedAttempt.incorrect_answers}
                      </p>
                      <div className="flex items-center justify-center space-x-1">
                        <p className="text-sm text-muted-foreground">Respuestas Incorrectas</p>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Número de preguntas respondidas incorrectamente. 
                              Útil para identificar áreas de conocimiento que requieren refuerzo.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-purple-600">
                        {selectedAttempt.accuracy_percentage.toFixed(1)}%
                      </p>
                      <div className="flex items-center justify-center space-x-1">
                        <p className="text-sm text-muted-foreground">Precisión</p>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Porcentaje de precisión específico de este intento, 
                              calculado como (respuestas correctas / preguntas respondidas) × 100.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                  </div>

                  {/* Question by Question Analysis */}
                  {selectedAttempt.question_details && selectedAttempt.question_details.length > 0 && (
                    <div>
                      <div className="flex items-center space-x-2 mb-4">
                        <h4 className="text-lg font-semibold">Análisis Pregunta por Pregunta</h4>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Desglose detallado de cada pregunta respondida en el intento, 
                              incluyendo texto, respuesta seleccionada, resultado y timestamp de cada interacción.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <div className="border rounded-md">
                        <ScrollArea className="h-[300px] w-full">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Pregunta</TableHead>
                                <TableHead>Reto</TableHead>
                                <TableHead>Respuesta</TableHead>
                                <TableHead>Resultado</TableHead>
                                <TableHead>Tiempo</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {selectedAttempt.question_details.map((detail: any) => (
                                <TableRow key={detail.question_id}>
                                  <TableCell className="max-w-[300px]">
                                    <p className="text-sm break-words">
                                      {detail.question_text}
                                    </p>
                                  </TableCell>
                                  <TableCell>
                                    <p className="text-sm">{detail.challenge_name}</p>
                                  </TableCell>
                                  <TableCell className="max-w-[200px]">
                                    {detail.selected_option_text || detail.answer_text || 'Sin respuesta'}
                                  </TableCell>
                                  <TableCell>
                                    {detail.is_correct ? (
                                      <Badge variant="default" className="bg-green-100 text-green-800">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Correcta
                                      </Badge>
                                    ) : (
                                      <Badge variant="destructive" className="bg-red-100 text-red-800">
                                        <XCircle className="w-3 h-3 mr-1" />
                                        Incorrecta
                                      </Badge>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    <span className="text-sm">
                                      {detail.answered_at ? 
                                        new Date(detail.answered_at).toLocaleTimeString() : 
                                        'N/A'
                                      }
                                    </span>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </ScrollArea>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Summary Alert */}
        {attempts.length > 0 && (
          <Alert>
            <div className="flex items-start space-x-2">
              <AlertCircle className="h-4 w-4 mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="font-semibold">Resumen de Rendimiento:</span>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p className="text-sm">
                        Síntesis automática del rendimiento del estudiante across todos los intentos, 
                        incluyendo actividad total, precisión promedio y recompensas acumuladas.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <AlertDescription>
                  El estudiante ha realizado {attempts.length} intentos
                  con una precisión promedio del {Math.round(attempts.reduce((acc, a) => acc + a.accuracy_percentage, 0) / attempts.length)}% 
                  y ha ganado un total de {attempts.reduce((acc, a) => acc + a.doubloons_earned, 0)} doblones.
                </AlertDescription>
              </div>
            </div>
          </Alert>
        )}
      </div>
    </TooltipProvider>
  )
}
