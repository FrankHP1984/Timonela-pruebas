import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, Target, Clock, BarChart3, TrendingUp, Zap, Award, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'

// Service import
import StudentResponseAnalyticsService, { ChallengePerformance } from '@/services/studentResponseAnalytics.service'

interface StudentChallengePerformanceTabProps {
  studentId: string
  challengeId?: string
  adventureId?: string
}

export default function StudentChallengePerformanceTab({
  studentId,
  challengeId,
  adventureId
}: StudentChallengePerformanceTabProps) {
  const [challenges, setChallenges] = useState<ChallengePerformance[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [mechanicFilter, setMechanicFilter] = useState<string>('all')
  const [selectedChallenge, setSelectedChallenge] = useState<ChallengePerformance | null>(null)

  // Load challenge performance
  useEffect(() => {
    if (studentId) {
      loadChallengePerformance()
    }
  }, [studentId, challengeId, adventureId, mechanicFilter, currentPage, pageSize])

  const loadChallengePerformance = async () => {
    setIsLoading(true)
    try {
      const result = await StudentResponseAnalyticsService.getStudentChallengePerformance(
        studentId,
        challengeId,
        adventureId,  
        mechanicFilter,
        pageSize,
        currentPage * pageSize
      )
      
      setChallenges(result)
    } catch (error) {
      console.error('Error loading challenge performance:', error)
      toast.error('Error al cargar el rendimiento por reto')
      setChallenges([])
    } finally {
      setIsLoading(false)
    }
  }

  const formatResponseTime = (seconds: number | null) => {
    if (!seconds) return 'N/A'
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return `${minutes}m ${remainingSeconds}s`
  }

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 85) return 'text-green-600 bg-green-100'
    if (accuracy >= 70) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const getMechanicIcon = (mechanicType: string) => {
    switch (mechanicType.toLowerCase()) {
      case 'quiz':
        return <BarChart3 className="w-4 h-4" />
      case 'point_and_drag':
        return <Target className="w-4 h-4" />
      case 'point_click':
        return <Zap className="w-4 h-4" />
      case 'reflection':
        return <Clock className="w-4 h-4" />
      case 'pause':
        return <Award className="w-4 h-4" />
      default:
        return <Target className="w-4 h-4" />
    }
  }

  const totalPages = challenges.length > 0 ? Math.ceil(challenges[0].total_count / pageSize) : 0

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
                  <p className="text-2xl font-bold">{challenges.length}</p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Retos Completados</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Número total de retos diferentes que el estudiante ha intentado o completado, 
                          independientemente del número de intentos por reto.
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
                <TrendingUp className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">
                    {challenges.length > 0
                      ? `${Math.round(challenges.reduce((acc, c) => acc + c.accuracy_percentage, 0) / challenges.length)}%`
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
                          Promedio de precisión across todos los retos completados. 
                          Se calcula como la media aritmética de los porcentajes de aciertos de cada reto.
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
                <Clock className="w-8 h-8 text-purple-500" />
                <div>
                  <p className="text-2xl font-bold">
                    {challenges.length > 0
                      ? formatResponseTime(
                          Math.round(
                            challenges
                              .filter(c => c.average_response_time)
                              .reduce((acc, c) => acc + (c.average_response_time || 0), 0) /
                            challenges.filter(c => c.average_response_time).length
                          )
                        )
                      : 'N/A'
                    }
                  </p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Tiempo Promedio</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Tiempo promedio que tarda el estudiante en responder preguntas across todos los retos. 
                          Se calcula excluyendo retos sin datos de tiempo registrados.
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
                    {challenges.reduce((acc, c) => acc + c.total_responses, 0)}
                  </p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Respuestas Totales</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Número total de respuestas registradas across todos los retos y todos los intentos. 
                          Incluye tanto respuestas correctas como incorrectas.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Challenge Performance Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Rendimiento por Reto</CardTitle>
                <CardDescription>
                  Análisis detallado del rendimiento en cada reto con desglose por preguntas
                </CardDescription>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">
                    Tabla detallada que muestra el rendimiento específico del estudiante en cada reto individual, 
                    incluyendo progreso, precisión, tiempos de respuesta y número de intentos.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium">Tipo de Mecánica:</label>
                  <Select value={mechanicFilter} onValueChange={setMechanicFilter}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Todas las mecánicas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las mecánicas</SelectItem>
                      <SelectItem value="quiz">Quiz</SelectItem>
                      <SelectItem value="point_and_drag">Señalar y Arrastrar</SelectItem>
                      <SelectItem value="point_click">Señalar y Hacer Clic</SelectItem>
                      <SelectItem value="reflection">Reflexión</SelectItem>
                      <SelectItem value="pause">Pausa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium">Por página:</label>
                  <Select value={pageSize.toString()} onValueChange={(value) => {
                    setPageSize(parseInt(value))
                    setCurrentPage(0)
                  }}>
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
                  disabled={currentPage === 0 || isLoading}
                >
                  Anterior
                </Button>
                <span className="text-sm text-muted-foreground">
                  Página {currentPage + 1} de {Math.max(1, totalPages)}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
                  disabled={currentPage >= totalPages - 1 || isLoading}
                >
                  Siguiente
                </Button>
              </div>
            </div>

            <div className="border rounded-md">
              <ScrollArea className="h-[500px] w-full">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Reto
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Nombre del reto y tipo de mecánica educativa utilizada 
                              (Quiz Interactivo, Arrastrar y Soltar, Completar Texto, etc.)
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Contexto
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Ubicación jerárquica del reto: aventura específica y mundo temático 
                              donde se encuentra el desafío educativo.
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
                              Número de preguntas respondidas del total disponible en el reto. 
                              La barra visual muestra el porcentaje de completitud del desafío.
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
                              Porcentaje de preguntas únicas respondidas correctamente en este reto. 
                              Se calcula como (preguntas respondidas correctamente / preguntas intentadas) × 100. 
                              El desglose muestra: preguntas correctas / preguntas intentadas.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Tiempo Promedio
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Tiempo promedio que el estudiante tarda en responder cada pregunta 
                              dentro de este reto específico, calculado across todos sus intentos.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Mejor Puntuación
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Puntuación más alta obtenida por el estudiante en este reto, 
                              considerando todos los intentos realizados. Refleja el mejor desempeño alcanzado.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Intentos
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Número total de veces que el estudiante ha intentado completar este reto. 
                              Múltiples intentos pueden indicar dificultad o persistencia del estudiante.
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
                        <TableCell colSpan={8} className="text-center py-8">
                          <div className="flex items-center justify-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                            <span className="ml-2">Cargando rendimiento...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : challenges.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          <div className="flex flex-col items-center">
                            <Target className="w-12 h-12 text-gray-400 mb-4" />
                            <p className="text-gray-500">No se encontraron retos</p>
                            <p className="text-sm text-gray-400">
                              El estudiante no ha completado retos con los filtros seleccionados
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      challenges.map((challenge) => (
                        <TableRow key={challenge.challenge_id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{challenge.challenge_name}</p>
                              <div className="flex items-center mt-1">
                                {getMechanicIcon(challenge.mechanic_type)}
                                <span className="text-sm text-muted-foreground ml-1">
                                  {challenge.mechanic_type}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <p className="text-sm font-medium">{challenge.adventure_name}</p>
                              <p className="text-xs text-muted-foreground">{challenge.world_name}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2">
                                <div className="w-16 bg-gray-200 rounded-full h-2">
                                  <div 
                                    className="bg-blue-600 h-2 rounded-full"
                                    style={{ 
                                      width: `${(challenge.questions_answered / challenge.total_questions) * 100}%` 
                                    }}
                                  ></div>
                                </div>
                                <span className="text-sm">
                                  {challenge.questions_answered}/{challenge.total_questions}
                                </span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline"
                              className={getAccuracyColor(challenge.accuracy_percentage)}
                            >
                              {challenge.accuracy_percentage.toFixed(1)}%
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {challenge.correct_answers}/{challenge.questions_answered}
                            </p>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Clock className="w-4 h-4 mr-1 text-muted-foreground" />
                              <span className="text-sm">
                                {formatResponseTime(challenge.average_response_time)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Award className="w-4 h-4 mr-1 text-purple-500" />
                              <span className="font-medium">{challenge.best_attempt_score}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {challenge.times_attempted}x
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedChallenge(challenge)}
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

        {/* Challenge Details */}
        {selectedChallenge && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>
                    Análisis Detallado: {selectedChallenge.challenge_name}
                  </CardTitle>
                  <CardDescription>
                    {selectedChallenge.adventure_name} • {selectedChallenge.mechanic_type}
                  </CardDescription>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Vista detallada del rendimiento del estudiante en el reto seleccionado, 
                      incluyendo métricas específicas y desglose pregunta por pregunta.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Performance Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 border rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">
                      {selectedChallenge.total_responses}
                    </p>
                    <div className="flex items-center justify-center space-x-1">
                      <p className="text-sm text-muted-foreground">Respuestas Totales</p>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Total de respuestas registradas en este reto específico, 
                            incluyendo todos los intentos y todas las preguntas.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <p className="text-2xl font-bold text-green-600">
                      {selectedChallenge.accuracy_percentage.toFixed(1)}%
                    </p>
                    <div className="flex items-center justify-center space-x-1">
                      <p className="text-sm text-muted-foreground">Precisión</p>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Porcentaje de preguntas únicas respondidas correctamente en este reto específico. 
                            Calculado como: (preguntas respondidas correctamente ÷ preguntas intentadas) × 100.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">
                      {formatResponseTime(selectedChallenge.average_response_time)}
                    </p>
                    <div className="flex items-center justify-center space-x-1">
                      <p className="text-sm text-muted-foreground">Tiempo Promedio</p>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Tiempo promedio de respuesta por pregunta en este reto específico, 
                            considerando todos los intentos del estudiante.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <p className="text-2xl font-bold text-yellow-600">
                      {selectedChallenge.times_attempted}
                    </p>
                    <div className="flex items-center justify-center space-x-1">
                      <p className="text-sm text-muted-foreground">Intentos</p>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Número de veces que el estudiante ha intentado completar este reto. 
                            Útil para evaluar persistencia y nivel de dificultad percibido.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </div>

                {/* Questions Breakdown */}
                {selectedChallenge.questions_breakdown && selectedChallenge.questions_breakdown.length > 0 && (
                  <div>
                    <div className="flex items-center space-x-2 mb-4">
                      <h4 className="text-lg font-semibold">Desglose por Pregunta</h4>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Análisis detallado del rendimiento del estudiante en cada pregunta individual 
                            dentro del reto, incluyendo precisión por pregunta y fecha de última respuesta.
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
                              <TableHead>Tipo</TableHead>
                              <TableHead>Respuestas</TableHead>
                              <TableHead>Correctas</TableHead>
                              <TableHead>Precisión</TableHead>
                              <TableHead>Última Respuesta</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedChallenge.questions_breakdown.map((question) => (
                              <TableRow key={question.question_id}>
                                <TableCell className="max-w-[300px]">
                                  <p className="text-sm break-words">
                                    {question.question_text}
                                  </p>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs">
                                    {question.question_type}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <span className="font-medium">{question.responses_count}</span>
                                </TableCell>
                                <TableCell>
                                  <span className="text-green-600 font-medium">
                                    {question.correct_responses}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <Badge 
                                    variant="outline"
                                    className={getAccuracyColor(question.accuracy)}
                                  >
                                    {question.accuracy.toFixed(1)}%
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  <span className="text-sm">
                                    {question.last_answered ? 
                                      new Date(question.last_answered).toLocaleDateString() : 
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
            </CardContent>
          </Card>
        )}

        {/* Summary Alert */}
        {challenges.length > 0 && (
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
                        Síntesis automática del rendimiento general del estudiante across todos los retos, 
                        incluyendo estadísticas agregadas de completitud, precisión y actividad total.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <AlertDescription>
                  El estudiante ha completado {challenges.length} retos
                  con una precisión promedio del {' '}
                  {Math.round(challenges.reduce((acc, c) => acc + c.accuracy_percentage, 0) / challenges.length)}% 
                  y un total de {challenges.reduce((acc, c) => acc + c.total_responses, 0)} respuestas.
                </AlertDescription>
              </div>
            </div>
          </Alert>
        )}
      </div>
    </TooltipProvider>
  )
}
