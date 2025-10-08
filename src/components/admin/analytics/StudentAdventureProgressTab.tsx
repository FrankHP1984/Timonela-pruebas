import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertCircle, TrendingUp, Target, Award, BookOpen, Clock, ChevronRight, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'

// Service import
import StudentResponseAnalyticsService, { AdventureProgressDetail } from '@/services/studentResponseAnalytics.service'

interface StudentAdventureProgressTabProps {
  studentId: string
  adventureId?: string
}

export default function StudentAdventureProgressTab({
  studentId,
  adventureId
}: StudentAdventureProgressTabProps) {
  const [adventures, setAdventures] = useState<AdventureProgressDetail[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [selectedAdventure, setSelectedAdventure] = useState<AdventureProgressDetail | null>(null)

  // Load adventure progress
  useEffect(() => {
    if (studentId) {
      loadAdventureProgress()
    }
  }, [studentId, adventureId, currentPage, pageSize])

  const loadAdventureProgress = async () => {
    setIsLoading(true)
    try {
      const result = await StudentResponseAnalyticsService.getStudentAdventureProgressDetail(
        studentId,
        adventureId,
        pageSize,
        currentPage * pageSize
      )
      
      setAdventures(result)
    } catch (error) {
      console.error('Error loading adventure progress:', error)
      toast.error('Error al cargar el progreso por aventura')
      setAdventures([])
    } finally {
      setIsLoading(false)
    }
  }

  const formatDuration = (seconds: number | null) => {
    if (!seconds) return 'N/A'
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`
    } else {
      return `${minutes}m`
    }
  }

  const getCompletionColor = (rate: number) => {
    if (rate >= 80) return 'text-green-600 bg-green-100'
    if (rate >= 60) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const getAccuracyColor = (accuracy: number | null) => {
    if (accuracy == null) return 'text-gray-600 bg-gray-100'
    if (accuracy >= 85) return 'text-green-600 bg-green-100'
    if (accuracy >= 70) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const totalPages = adventures.length > 0 ? Math.ceil(adventures[0].total_count / pageSize) : 0

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <BookOpen className="w-8 h-8 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{adventures.length}</p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Aventuras Iniciadas</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Número total de aventuras diferentes que el estudiante ha comenzado, 
                          independientemente de si las completó o no.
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
                <Target className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold">
                    {adventures.reduce((acc, a) => acc + a.completed_attempts, 0)}
                  </p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Aventuras Completadas</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Suma total de intentos exitosamente completados across todas las aventuras. 
                          Una aventura puede tener múltiples completaciones.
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
                    {adventures.length > 0
                      ? `${Math.round(adventures.reduce((acc, a) => acc + a.overall_accuracy, 0) / adventures.length)}%`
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
                          Promedio de precisión across todas las aventuras iniciadas. 
                          Se calcula como la media aritmética de los porcentajes de aciertos por aventura.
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
                    {adventures.reduce((acc, a) => acc + a.total_doubloons_earned, 0)}
                  </p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Doblones Totales</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Suma total de doblones ganados por el estudiante across todas las aventuras completadas. 
                          Los doblones se otorgan según el rendimiento y completitud de cada aventura.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Adventures Progress Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Progreso por Aventura</CardTitle>
                <CardDescription>
                  Progreso detallado y métricas de rendimiento por cada aventura iniciada
                </CardDescription>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">
                    Vista detallada del progreso del estudiante en cada aventura individual, 
                    incluyendo intentos, completitud, precisión, puntuaciones y recompensas obtenidas.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium">Aventuras por página:</label>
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
                            Aventura
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Nombre de la aventura educativa y el mundo temático al que pertenece. 
                              Las aventuras están organizadas por mundos con diferentes temáticas académicas.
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
                              Desglose de intentos: total realizados, completados exitosamente (✓), 
                              fallidos (✗), y en progreso (⏳). Múltiples intentos indican persistencia o dificultad.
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
                              Número de preguntas respondidas del total disponible en la aventura. 
                              La barra visual y porcentaje muestran el nivel de completitud alcanzado.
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
                              Porcentaje de respuestas correctas en esta aventura específica, 
                              calculado como (respuestas correctas / preguntas respondidas) × 100. 
                              Incluye el desglose numérico.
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
                              Puntuación más alta alcanzada por el estudiante en esta aventura, 
                              considerando todos los intentos realizados. Refleja el mejor desempeño logrado.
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
                              Tiempo promedio invertido por intento completado en esta aventura. 
                              Se calcula solo con intentos finalizados, excluyendo sesiones incompletas.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TableHead>
                      <TableHead>
                        <Tooltip>
                          <TooltipTrigger className="flex items-center">
                            Doblones
                            <Info className="w-3 h-3 ml-1 text-muted-foreground hover:text-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs">
                            <p className="text-sm">
                              Total de doblones (moneda virtual) ganados en esta aventura específica. 
                              Los doblones se otorgan basados en precisión, completitud y rendimiento general.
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
                            <span className="ml-2">Cargando progreso...</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : adventures.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          <div className="flex flex-col items-center">
                            <BookOpen className="w-12 h-12 text-gray-400 mb-4" />
                            <p className="text-gray-500">No se encontraron aventuras</p>
                            <p className="text-sm text-gray-400">
                              El estudiante no ha iniciado aventuras con los filtros seleccionados
                            </p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      adventures.map((adventure) => (
                        <TableRow key={adventure.adventure_id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{adventure.adventure_name}</p>
                              <p className="text-sm text-muted-foreground">{adventure.world_name}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <Badge variant="outline">{adventure.total_attempts} total</Badge>
                              </div>
                              <div className="flex items-center space-x-1 text-xs">
                                <span className="text-green-600">✓ {adventure.completed_attempts}</span>
                                <span className="text-red-600">✗ {adventure.failed_attempts}</span>
                                <span className="text-yellow-600">⏳ {adventure.in_progress_attempts}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2">
                                <div className="w-20 bg-gray-200 rounded-full h-2">
                                  <div 
                                    className="bg-blue-600 h-2 rounded-full"
                                    style={{ 
                                      width: `${(adventure.questions_answered / adventure.total_questions) * 100}%` 
                                    }}
                                  ></div>
                                </div>
                                <span className="text-sm">
                                  {adventure.questions_answered}/{adventure.total_questions}
                                </span>
                              </div>
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${getCompletionColor(
                                  (adventure.questions_answered / adventure.total_questions) * 100
                                )}`}
                              >
                                {Math.round((adventure.questions_answered / adventure.total_questions) * 100)}%
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline"
                              className={getAccuracyColor(adventure.overall_accuracy)}
                            >
                              {adventure.overall_accuracy != null ? adventure.overall_accuracy.toFixed(1) : 'N/A'}%
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {adventure.correct_answers}/{adventure.questions_answered}
                            </p>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Target className="w-4 h-4 mr-1 text-purple-500" />
                              <span className="font-medium">{adventure.best_score}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Clock className="w-4 h-4 mr-1 text-muted-foreground" />
                              <span className="text-sm">
                                {formatDuration(adventure.average_attempt_duration)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Award className="w-4 h-4 mr-1 text-yellow-500" />
                              <span className="font-medium">{adventure.total_doubloons_earned}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedAdventure(adventure)}
                            >
                              <ChevronRight className="w-4 h-4" />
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

        {/* Adventure Details Modal/Card */}
        {selectedAdventure && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>
                    Detalles de Aventura: {selectedAdventure.adventure_name}
                  </CardTitle>
                  <CardDescription>
                    {selectedAdventure.world_name} • Última actividad: {' '}
                    {new Date(selectedAdventure.latest_attempt_date).toLocaleDateString()}
                  </CardDescription>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Vista detallada de la aventura seleccionada, incluyendo métricas específicas 
                      y cronología completa de todos los intentos realizados por el estudiante.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Summary Metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 border rounded-lg">
                    <p className="text-2xl font-bold text-blue-600">
                      {selectedAdventure.total_attempts}
                    </p>
                    <div className="flex items-center justify-center space-x-1">
                      <p className="text-sm text-muted-foreground">Intentos Totales</p>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Número total de veces que el estudiante ha iniciado esta aventura, 
                            incluyendo intentos completados, fallidos y en progreso.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <p className="text-2xl font-bold text-green-600">
                      {selectedAdventure.completion_rate != null ? selectedAdventure.completion_rate.toFixed(1) : 'N/A'}%
                    </p>
                    <div className="flex items-center justify-center space-x-1">
                      <p className="text-sm text-muted-foreground">Tasa de Finalización</p>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Porcentaje de intentos que el estudiante ha completado exitosamente. 
                            Se calcula como (intentos completados / intentos totales) × 100.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <p className="text-2xl font-bold text-purple-600">
                      {selectedAdventure.overall_accuracy != null ? selectedAdventure.overall_accuracy.toFixed(1) : 'N/A'}%
                    </p>
                    <div className="flex items-center justify-center space-x-1">
                      <p className="text-sm text-muted-foreground">Precisión General</p>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Precisión agregada across todos los intentos en esta aventura específica. 
                            Refleja el rendimiento académico general del estudiante en este contenido.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                  <div className="text-center p-4 border rounded-lg">
                    <p className="text-2xl font-bold text-yellow-600">
                      {selectedAdventure.total_doubloons_earned}
                    </p>
                    <div className="flex items-center justify-center space-x-1">
                      <p className="text-sm text-muted-foreground">Doblones Ganados</p>
                      <Tooltip>
                        <TooltipTrigger>
                          <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-sm">
                            Total de doblones obtenidos en esta aventura específica. 
                            Las recompensas se basan en precisión, completitud y eficiencia en el aprendizaje.
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </div>

                {/* Attempts Timeline */}
                <div>
                  <div className="flex items-center space-x-2 mb-4">
                    <h4 className="text-lg font-semibold">Historial de Intentos</h4>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Cronología detallada de todos los intentos del estudiante en esta aventura, 
                          incluyendo estado, fecha, puntuación obtenida y duración de cada sesión.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="space-y-2">
                    {selectedAdventure.attempts_details.map((attempt: any) => (
                      <div 
                        key={attempt.attempt_id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <Badge variant="outline">
                            Intento #{attempt.attempt_number}
                          </Badge>
                          <Badge 
                            variant={attempt.status === 'completed' ? 'default' : 
                                    attempt.status === 'failed' ? 'destructive' : 'secondary'}
                          >
                            {attempt.status}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-sm">
                          <span>{new Date(attempt.started_at).toLocaleDateString()}</span>
                          <span>Puntuación: {attempt.score}</span>
                          {attempt.duration_seconds && (
                            <span>Duración: {formatDuration(attempt.duration_seconds)}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Summary Alert */}
        {adventures.length > 0 && (
          <Alert>
            <div className="flex items-start space-x-2">
              <AlertCircle className="h-4 w-4 mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="font-semibold">Resumen de Progreso:</span>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p className="text-sm">
                        Síntesis automática del progreso general del estudiante across todas las aventuras, 
                        incluyendo estadísticas de participación, finalización y rendimiento académico.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <AlertDescription>
                  El estudiante ha iniciado {adventures.length} aventuras
                  con una tasa de finalización promedio del {' '}
                  {Math.round(adventures.reduce((acc, a) => acc + a.completion_rate, 0) / adventures.length)}% 
                  y una precisión general del {' '}
                  {Math.round(adventures.reduce((acc, a) => acc + a.overall_accuracy, 0) / adventures.length)}%.
                </AlertDescription>
              </div>
            </div>
          </Alert>
        )}
      </div>
    </TooltipProvider>
  )
}
