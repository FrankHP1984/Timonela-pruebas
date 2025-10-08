import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Activity, Clock, TrendingUp, Calendar, Target, Brain, Zap, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

// Service import
import StudentResponseAnalyticsService, { ResponsePatterns } from '@/services/studentResponseAnalytics.service'

interface StudentResponsePatternsTabProps {
  studentId: string
}

export default function StudentResponsePatternsTab({
  studentId
}: StudentResponsePatternsTabProps) {
  const [patterns, setPatterns] = useState<ResponsePatterns | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [dateFrom, setDateFrom] = useState<string>('')
  const [dateTo, setDateTo] = useState<string>('')

  // Load response patterns
  useEffect(() => {
    if (studentId) {
      loadResponsePatterns()
    }
  }, [studentId, dateFrom, dateTo])

  const loadResponsePatterns = async () => {
    setIsLoading(true)
    try {
      const result = await StudentResponseAnalyticsService.getStudentResponsePatterns(
        studentId,
        dateFrom || undefined,
        dateTo || undefined
      )
      
      setPatterns(result)
      
      if (!result) {
        toast.error('No se encontraron datos suficientes para generar patrones')
      }
    } catch (error) {
      console.error('Error loading response patterns:', error)
      toast.error('Error al cargar los patrones de respuesta')
      setPatterns(null)
    } finally {
      setIsLoading(false)
    }
  }

  const formatHour = (hour: number) => {
    return `${hour.toString().padStart(2, '0')}:00`
  }

  const getDayName = (dayOfWeek: number) => {
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
    return days[dayOfWeek] || 'Desconocido'
  }

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'Improving':
        return 'text-green-600 bg-green-100'
      case 'Declining':
        return 'text-red-600 bg-red-100'
      case 'Stable':
        return 'text-blue-600 bg-blue-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getTrendText = (trend: string) => {
    switch (trend) {
      case 'Improving':
        return 'Mejorando'
      case 'Declining':
        return 'Declinando'
      case 'Stable':
        return 'Estable'
      default:
        return 'Datos Insuficientes'
    }
  }

  const getConsistencyColor = (consistency: number) => {
    if (consistency >= 80) return 'text-green-600 bg-green-100'
    if (consistency >= 60) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const resetFilters = () => {
    setDateFrom('')
    setDateTo('')
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <span className="ml-4 text-lg">Analizando patrones de respuesta...</span>
      </div>
    )
  }

  if (!patterns) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Activity className="w-16 h-16 text-gray-400 mb-4" />
        <p className="text-gray-500 text-lg">No se encontraron patrones de respuesta</p>
        <p className="text-sm text-gray-400">
          El estudiante no tiene suficientes datos para generar un análisis de patrones
        </p>
      </div>
    )
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="w-5 h-5 mr-2" />
              Filtros de Período
            </CardTitle>
            <CardDescription>
              Ajusta el período de análisis para obtener patrones más específicos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date-from">Fecha Desde</Label>
                <Input
                  id="date-from"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="date-to">Fecha Hasta</Label>
                <Input
                  id="date-to"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button variant="outline" onClick={resetFilters} className="w-full">
                  Limpiar Filtros
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Analysis Period Info */}
        <Alert>
          <Calendar className="h-4 w-4" />
          <AlertDescription>
            <strong>Período de Análisis:</strong>{' '}
            {new Date(patterns.analysis_period_start).toLocaleDateString()} -{' '}
            {new Date(patterns.analysis_period_end).toLocaleDateString()}
            {' '}({patterns.total_responses} respuestas analizadas)
          </AlertDescription>
        </Alert>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <Target className="w-8 h-8 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold">{Number(patterns.total_responses) || 0}</p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Respuestas Totales</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Número total de respuestas registradas por el estudiante en el período analizado. 
                          Incluye todas las interacciones con mecánicas de diferentes tipos.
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
                  <p className="text-2xl font-bold">{(Number(patterns.overall_accuracy) || 0).toFixed(1)}%</p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Precisión General</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Porcentaje de respuestas correctas sobre el total de respuestas del estudiante. 
                          Se calcula como: (respuestas correctas / total respuestas) × 100.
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
                  <p className="text-2xl font-bold">{Number(patterns.average_response_time) || 0}s</p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Tiempo Promedio</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Tiempo promedio que tarda el estudiante en responder a una pregunta o completar una mecánica. 
                          Se mide en segundos desde que se presenta la pregunta hasta que se registra la respuesta.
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
                <Brain className="w-8 h-8 text-orange-500" />
                <div>
                  <p className="text-2xl font-bold">{(Number(patterns.response_consistency) || 0).toFixed(1)}%</p>
                  <div className="flex items-center space-x-1">
                    <p className="text-xs text-muted-foreground">Consistencia</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Medida de qué tan consistente es el rendimiento del estudiante. 
                          Se calcula analizando la variabilidad en precisión y tiempos de respuesta a lo largo del tiempo.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pattern Analysis Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Activity Patterns */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <Activity className="w-5 h-5 mr-2" />
                    Patrones de Actividad
                  </CardTitle>
                  <CardDescription>
                    Momentos más activos de estudio y participación
                  </CardDescription>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Análisis de cuándo el estudiante está más activo basado en el registro de timestamps 
                      de todas sus respuestas. Ayuda a identificar patrones de estudio y momentos óptimos de aprendizaje.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 border rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    <Clock className="w-6 h-6 text-blue-500" />
                  </div>
                  <p className="text-lg font-bold">{formatHour(Math.max(0, Math.min(23, Number(patterns.most_active_hour) || 0)))}</p>
                  <div className="flex items-center justify-center space-x-1">
                    <p className="text-sm text-muted-foreground">Hora Más Activa</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Hora del día (formato 24h) en la que el estudiante registra más respuestas. 
                          Se calcula analizando los timestamps de todas las actividades.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
                <div className="text-center p-4 border rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    <Calendar className="w-6 h-6 text-green-500" />
                  </div>
                  <p className="text-lg font-bold">{getDayName(Math.max(0, Math.min(6, Number(patterns.most_active_day_of_week) || 0)))}</p>
                  <div className="flex items-center justify-center space-x-1">
                    <p className="text-sm text-muted-foreground">Día Más Activo</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Día de la semana en el que el estudiante muestra mayor actividad. 
                          Se determina contando las respuestas por cada día de la semana (0=Domingo, 6=Sábado).
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>

              {/* Hourly Distribution */}
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <h4 className="font-medium">Distribución por Horas</h4>
                  <Tooltip>
                    <TooltipTrigger>
                      <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p className="text-sm">
                        Top 5 horas del día con mayor número de respuestas registradas. 
                        Las barras muestran la proporción relativa de actividad en cada hora.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <div className="space-y-1">
                  {patterns.time_patterns?.hourly_distribution && 
                   Object.keys(patterns.time_patterns.hourly_distribution).length > 0 ? (
                    (() => {
                      const hourlyData = patterns.time_patterns.hourly_distribution;
                      const validEntries = Object.entries(hourlyData)
                        .filter(([hour, data]) => {
                          const hourNum = parseInt(hour);
                          const responseCount = typeof data === 'object' && data !== null ? 
                            Number((data as any).response_count) : Number(data);
                          return !isNaN(hourNum) && !isNaN(responseCount) && responseCount > 0;
                        })
                        .sort(([a], [b]) => parseInt(a) - parseInt(b))
                        .slice(0, 5);
                      
                      const maxCount = Math.max(...validEntries.map(([, data]) => {
                        const responseCount = typeof data === 'object' && data !== null ? 
                          Number((data as any).response_count) : Number(data);
                        return responseCount;
                      }));
                      
                      return validEntries.map(([hour, data]) => {
                        const responseCount = typeof data === 'object' && data !== null ? 
                          Number((data as any).response_count) : Number(data);
                        
                        return (
                          <div key={hour} className="flex items-center justify-between text-sm">
                            <span>{formatHour(parseInt(hour))}</span>
                            <div className="flex items-center space-x-2">
                              <div className="w-20 bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-blue-500 h-2 rounded-full"
                                  style={{ 
                                    width: `${maxCount > 0 ? (responseCount / maxCount) * 100 : 0}%` 
                                  }}
                                ></div>
                              </div>
                              <span className="w-8 text-right">{responseCount}</span>
                            </div>
                          </div>
                        );
                      });
                    })()
                  ) : (
                    <p className="text-sm text-muted-foreground">No hay datos de distribución horaria disponibles</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Learning Preferences */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <Brain className="w-5 h-5 mr-2" />
                    Preferencias de Aprendizaje
                  </CardTitle>
                  <CardDescription>
                    Análisis de fortalezas y áreas de mejora
                  </CardDescription>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Análisis automático basado en el rendimiento del estudiante en diferentes tipos de mecánicas, 
                      materias y la evolución temporal de sus respuestas.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center">
                    <Zap className="w-5 h-5 text-purple-500 mr-2" />
                    <span className="font-medium">Mecánica Preferida</span>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help ml-2" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Tipo de mecánica educativa donde el estudiante tiene mejor rendimiento 
                          (mayor precisión y/o menor tiempo de respuesta).
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Badge variant="outline">{patterns.preferred_mechanic_type}</Badge>
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center">
                    <TrendingUp className="w-5 h-5 text-green-500 mr-2" />
                    <span className="font-medium">Área Más Fuerte</span>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help ml-2" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Materia o área temática donde el estudiante demuestra el mejor desempeño académico 
                          basado en la precisión de sus respuestas.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Badge variant="default" className="bg-green-100 text-green-800">
                    {patterns.strongest_subject_area}
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center">
                    <Target className="w-5 h-5 text-red-500 mr-2" />
                    <span className="font-medium">Área a Mejorar</span>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help ml-2" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Materia o área temática donde el estudiante tiene menor precisión y necesita 
                          más práctica o apoyo adicional.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Badge variant="outline" className="bg-red-50 text-red-700">
                    {patterns.weakest_subject_area}
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center">
                    <Activity className="w-5 h-5 text-blue-500 mr-2" />
                    <span className="font-medium">Tendencia</span>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help ml-2" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Dirección del progreso académico del estudiante: Mejorando (accuracy creciente), 
                          Estable (sin cambios significativos), o Declinando (accuracy decreciente).
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Badge variant="outline" className={getTrendColor(patterns.improvement_trend)}>
                    {getTrendText(patterns.improvement_trend)}
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center">
                    <Brain className="w-5 h-5 text-orange-500 mr-2" />
                    <span className="font-medium">Consistencia</span>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help ml-2" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-sm">
                          Estabilidad del rendimiento del estudiante. Alta consistencia indica 
                          rendimiento predecible, baja consistencia sugiere variabilidad en el desempeño.
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Badge variant="outline" className={getConsistencyColor(patterns.response_consistency)}>
                    {patterns.response_consistency.toFixed(1)}%
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance by Mechanic */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Rendimiento por Tipo de Mecánica</CardTitle>
                <CardDescription>
                  Análisis comparativo del rendimiento según el tipo de actividad
                </CardDescription>
              </div>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">
                    Desglose del rendimiento del estudiante por cada tipo de mecánica educativa 
                    (ej: opción múltiple, arrastrar y soltar, completar texto). Incluye precisión, 
                    número de respuestas y tiempo promedio por mecánica.
                  </p>
                </TooltipContent>
              </Tooltip>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {patterns.mechanic_performance && Array.isArray(patterns.mechanic_performance) && patterns.mechanic_performance.length > 0 ? (
                patterns.mechanic_performance
                  .filter(mechanic => 
                    mechanic && 
                    typeof mechanic.mechanic_type === 'string' && 
                    typeof mechanic.responses_count === 'number' &&
                    typeof mechanic.accuracy === 'number'
                  )
                  .map((mechanic, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-medium flex items-center">
                          <div className="w-3 h-3 rounded-full bg-blue-500 mr-2"></div>
                          {mechanic.mechanic_type}
                        </h4>
                        <Badge variant="outline">{Number(mechanic.responses_count) || 0} respuestas</Badge>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center">
                          <p className="text-lg font-bold text-green-600">{(Number(mechanic.accuracy) || 0).toFixed(1)}%</p>
                          <p className="text-xs text-muted-foreground">Precisión</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-blue-600">{Number(mechanic.responses_count) || 0}</p>
                          <p className="text-xs text-muted-foreground">Respuestas</p>
                        </div>
                        <div className="text-center">
                          <p className="text-lg font-bold text-purple-600">{Number(mechanic.avg_response_time) || 0}s</p>
                          <p className="text-xs text-muted-foreground">Tiempo Promedio</p>
                        </div>
                      </div>

                      {/* Progress bar for accuracy */}
                      <div className="mt-3">
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-green-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(Math.max(Number(mechanic.accuracy) || 0, 0), 100)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))
              ) : (
                <div className="text-center py-8">
                  <Brain className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No hay datos de rendimiento por mecánica</p>
                  <p className="text-sm text-gray-400">Se necesitan más respuestas para generar este análisis</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Progress Over Time */}
        {patterns.difficulty_progression && Array.isArray(patterns.difficulty_progression) && patterns.difficulty_progression.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Progresión Temporal</CardTitle>
                  <CardDescription>
                    Evolución de la precisión a lo largo del tiempo
                  </CardDescription>
                </div>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Muestra cómo ha evolucionado la precisión del estudiante semana a semana. 
                      Útil para identificar patrones de mejora, estancamiento o declive en el rendimiento.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {patterns.difficulty_progression
                  .filter(week => 
                    week && 
                    typeof week.week_number === 'number' && 
                    typeof week.accuracy === 'number' &&
                    typeof week.responses_count === 'number'
                  )
                  .map((week, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Badge variant="outline">Semana {Number(week.week_number)}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {Number(week.responses_count)} respuestas
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <div className="w-32 bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-blue-500 h-2 rounded-full"
                            style={{ width: `${Math.min(Math.max(Number(week.accuracy) || 0, 0), 100)}%` }}
                          ></div>
                        </div>
                        <span className="font-medium w-12 text-right">
                          {(Number(week.accuracy) || 0).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Summary Insights */}
        <Alert>
          <div className="flex items-start space-x-2">
            <Activity className="h-4 w-4 mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-semibold">Resumen de Patrones:</span>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-3 h-3 text-muted-foreground hover:text-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Síntesis automática de los principales hallazgos del análisis de patrones, 
                      incluyendo tendencias de mejora, actividad temporal y diversidad de contenido estudiado.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <AlertDescription>
                El estudiante muestra una tendencia de {' '}
                <span className="font-medium">{getTrendText(patterns.improvement_trend).toLowerCase()}</span> con {' '}
                {Number(patterns.total_responses) || 0} respuestas en {Number(patterns.unique_adventures) || 0} aventuras diferentes. 
                Su momento más productivo es los {getDayName(Math.max(0, Math.min(6, Number(patterns.most_active_day_of_week) || 0))).toLowerCase()} a las {formatHour(Math.max(0, Math.min(23, Number(patterns.most_active_hour) || 0)))}.
              </AlertDescription>
            </div>
          </div>
        </Alert>
      </div>
    </TooltipProvider>
  )
}
