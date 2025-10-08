import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Users, TrendingUp, Award, Clock, Target, BarChart3, Trophy, Info } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from 'sonner'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import StudentResponseAnalyticsService, { StudentComparativeAnalysis } from '@/services/studentResponseAnalytics.service'

interface StudentComparativeAnalysisTabProps {
  studentId: string
  adventureId?: string
}

export default function StudentComparativeAnalysisTab({
  studentId,
  adventureId
}: StudentComparativeAnalysisTabProps) {
  const [analysis, setAnalysis] = useState<StudentComparativeAnalysis | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [comparisonScope, setComparisonScope] = useState<string>('classroom')

  // Función helper para formatear valores numéricos seguros
  const safeNumber = (value: any, defaultValue: number = 0): number => {
    const num = parseFloat(value)
    return isNaN(num) ? defaultValue : num
  }

  // Función helper para formatear tiempo
  const formatTime = (seconds: number): string => {
    if (seconds === 0 || !seconds) return '0s'
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`
  }

  // Load comparative analysis
  useEffect(() => {
    if (studentId) {
      loadComparativeAnalysis()
    }
  }, [studentId, comparisonScope, adventureId])

  const loadComparativeAnalysis = async () => {
    setIsLoading(true)
    try {
      const data = await StudentResponseAnalyticsService.getStudentComparativeAnalysis(
        studentId,
        comparisonScope as 'classroom' | 'center' | 'global',
        adventureId
      )

      if (data) {
        setAnalysis(data)
      } else {
        setAnalysis(null)
        toast.error('No se encontraron datos para el análisis comparativo')
      }
    } catch (error) {
      console.error('Error loading comparative analysis:', error)
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      
      if (errorMessage.includes('function') && errorMessage.includes('does not exist')) {
        toast.error('Las funciones de análisis no están disponibles. Verifica que el script SQL se haya ejecutado correctamente.')
      } else {
        toast.error(`Error al cargar el análisis comparativo: ${errorMessage}`)
      }
      setAnalysis(null)
    } finally {
      setIsLoading(false)
    }
  }

  const getComparisonColor = (comparison: string) => {
    switch (comparison) {
      case 'Significantly Above Average':
        return 'text-green-700 bg-green-100 border-green-200'
      case 'Above Average':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'Average':
        return 'text-blue-600 bg-blue-50 border-blue-200'
      case 'Below Average':
        return 'text-orange-600 bg-orange-50 border-orange-200'
      case 'Significantly Below Average':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'Much Faster':
      case 'Faster':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'Much Slower':
      case 'Slower':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getComparisonText = (comparison: string) => {
    const translations: Record<string, string> = {
      'Significantly Above Average': 'Significativamente Sobre la Media',
      'Above Average': 'Sobre la Media',
      'Average': 'En la Media',
      'Below Average': 'Bajo la Media',
      'Significantly Below Average': 'Significativamente Bajo la Media',
      'Much Faster': 'Mucho Más Rápido',
      'Faster': 'Más Rápido',
      'Much Slower': 'Mucho Más Lento',
      'Slower': 'Más Lento',
      'High Accuracy': 'Alta Precisión',
      'High Achievement': 'Alto Rendimiento',
      'Quick Responses': 'Respuestas Rápidas',
      'Accuracy Improvement Needed': 'Mejorar Precisión',
      'Achievement Focus Needed': 'Enfocarse en Logros',
      'Response Time Improvement': 'Mejorar Tiempo de Respuesta'
    }
    return translations[comparison] || comparison
  }

  const getStrengthColor = (_strength: string) => {
    return 'text-green-700 bg-green-100'
  }

  const getImprovementColor = (_area: string) => {
    return 'text-orange-700 bg-orange-100'
  }

  const getRankingColor = (percentile: number) => {
    if (percentile >= 80) return 'text-green-700 bg-green-100'
    if (percentile >= 60) return 'text-blue-700 bg-blue-100'
    if (percentile >= 40) return 'text-yellow-700 bg-yellow-100'
    return 'text-red-700 bg-red-100'
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        <span className="ml-4 text-lg">Realizando análisis comparativo...</span>
      </div>
    )
  }

  if (!analysis) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <Users className="w-16 h-16 text-gray-400 mb-4" />
        <p className="text-gray-500 text-lg">No se encontraron datos para comparación</p>
        <p className="text-sm text-gray-400">
          {comparisonScope === 'classroom' 
            ? 'El estudiante no pertenece a un aula o no hay suficientes compañeros'
            : comparisonScope === 'center'
            ? 'No hay suficientes estudiantes en el centro para realizar la comparación'
            : 'No hay suficientes datos globales para realizar la comparación'
          }
        </p>
      </div>
    )
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Comparison Scope Selector */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="w-5 h-5 mr-2" />
              Alcance de Comparación
            </CardTitle>
            <CardDescription>
              Selecciona el grupo de comparación para el análisis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <Label htmlFor="comparison-scope">Comparar con:</Label>
                <Select value={comparisonScope} onValueChange={setComparisonScope}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="classroom">Compañeros de Aula</SelectItem>
                    <SelectItem value="center">Estudiantes del Centro</SelectItem>
                    <SelectItem value="global">Todos los Estudiantes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Alert>
                <Users className="h-4 w-4" />
                <AlertDescription>
                  <strong>Grupo de Comparación:</strong> {analysis.comparison_scope_name} con {analysis.total_peers} compañeros
                </AlertDescription>
              </Alert>
            </div>
          </CardContent>
        </Card>

        {/* Ranking Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <Trophy className="w-8 h-8 text-yellow-500" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-2xl font-bold">#{analysis.student_rank}</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">
                          <strong>Posición General:</strong> Ranking basado en precisión de respuestas y doblones ganados.
                          <br /><br />
                          <strong>Cálculo:</strong> Se ordenan todos los estudiantes del grupo por precisión (descendente) y doblones (descendente).
                          <br /><br />
                          <strong>Fuente:</strong> Tablas user_answers y student_doubloons
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <p className="text-xs text-muted-foreground">Posición General</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-8 h-8 text-blue-500" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-2xl font-bold">{safeNumber(analysis.student_percentile).toFixed(0)}%</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">
                          <strong>Percentil:</strong> Porcentaje de estudiantes que tienen menor rendimiento.
                          <br /><br />
                          <strong>Cálculo:</strong> ((Total estudiantes - Posición + 1) / Total estudiantes) × 100
                          <br /><br />
                          <strong>Interpretación:</strong> Un percentil del 80% significa que supera al 80% de sus compañeros
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <p className="text-xs text-muted-foreground">Percentil</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-2">
                <Users className="w-8 h-8 text-purple-500" />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-2xl font-bold">{analysis.total_peers + 1}</p>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-4 h-4 text-gray-400 hover:text-gray-600" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">
                          <strong>Total Estudiantes:</strong> Número total de estudiantes en el grupo de comparación.
                          <br /><br />
                          <strong>Incluye:</strong> El estudiante actual + todos sus compañeros del {comparisonScope === 'classroom' ? 'aula' : comparisonScope === 'center' ? 'centro' : 'sistema'}
                          <br /><br />
                          <strong>Fuente:</strong> Tablas students, classroom_users y centers según el alcance seleccionado
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <p className="text-xs text-muted-foreground">Total Estudiantes</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Performance Comparison */}
        <Card>
          <CardHeader>
            <CardTitle>Comparación de Rendimiento</CardTitle>
            <CardDescription>
              Métricas del estudiante vs promedio de compañeros
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Accuracy Comparison */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <Target className="w-5 h-5 text-green-500 mr-2" />
                    <h4 className="font-medium">Precisión</h4>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 ml-2" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">
                          <strong>Precisión:</strong> Porcentaje de respuestas correctas del estudiante vs promedio de compañeros.
                          <br /><br />
                          <strong>Cálculo:</strong> (Respuestas correctas / Total respuestas) × 100
                          <br /><br />
                          <strong>Fuente:</strong> Tabla user_answers campo is_correct
                          <br /><br />
                          <strong>Comparación:</strong> Se compara con el promedio de precisión de todos los compañeros en el mismo grupo
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Badge variant="outline" className={getComparisonColor(analysis.accuracy_vs_peers)}>
                    {getComparisonText(analysis.accuracy_vs_peers)}
                  </Badge>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Estudiante</span>
                    <span className="text-lg font-bold text-green-600">
                      {safeNumber(analysis.student_accuracy, 0).toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={safeNumber(analysis.student_accuracy, 0)} className="h-2" />
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Promedio compañeros</span>
                    <span className="text-sm text-muted-foreground">
                      {safeNumber(analysis.peer_avg_accuracy, 0).toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={safeNumber(analysis.peer_avg_accuracy, 0)} className="h-1 opacity-50" />
                </div>
                
                <div className="mt-3 text-xs text-muted-foreground">
                  Diferencia: +{(safeNumber(analysis.student_accuracy, 0) - safeNumber(analysis.peer_avg_accuracy, 0)).toFixed(1)} puntos porcentuales
                </div>
              </div>

              {/* Doubloons Comparison */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <Award className="w-5 h-5 text-yellow-500 mr-2" />
                    <h4 className="font-medium">Doblones Ganados</h4>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 ml-2" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">
                          <strong>Doblones:</strong> Moneda virtual ganada por completar aventuras y responder correctamente.
                          <br /><br />
                          <strong>Fuente:</strong> Tabla student_doubloons (cache actualizado automáticamente)
                          <br /><br />
                          <strong>Origen:</strong> Tabla student_adventure_doubloons registra cada ganancia por aventura
                          <br /><br />
                          <strong>Comparación:</strong> Total acumulado vs promedio de compañeros del grupo
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Badge variant="outline" className={getComparisonColor(analysis.doubloons_vs_peers)}>
                    {getComparisonText(analysis.doubloons_vs_peers)}
                  </Badge>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Estudiante</span>
                    <span className="text-lg font-bold text-yellow-600">
                      {safeNumber(analysis.student_doubloons, 0).toLocaleString()}
                    </span>
                  </div>
                  <Progress 
                    value={(safeNumber(analysis.student_doubloons, 0) / Math.max(safeNumber(analysis.student_doubloons, 1), safeNumber(analysis.peer_avg_doubloons, 1))) * 100} 
                    className="h-2" 
                  />
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Promedio compañeros</span>
                    <span className="text-sm text-muted-foreground">
                      {safeNumber(analysis.peer_avg_doubloons, 0).toLocaleString()}
                    </span>
                  </div>
                  <Progress 
                    value={(safeNumber(analysis.peer_avg_doubloons, 0) / Math.max(safeNumber(analysis.student_doubloons, 1), safeNumber(analysis.peer_avg_doubloons, 1))) * 100} 
                    className="h-1 opacity-50" 
                  />
                </div>
                
                <div className="mt-3 text-xs text-muted-foreground">
                  Diferencia: {(safeNumber(analysis.student_doubloons, 0) - safeNumber(analysis.peer_avg_doubloons, 0)) >= 0 ? '+' : ''}{(safeNumber(analysis.student_doubloons, 0) - safeNumber(analysis.peer_avg_doubloons, 0)).toFixed(0)} doblones
                </div>
              </div>

              {/* Response Time Comparison */}
              <div className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center">
                    <Clock className="w-5 h-5 text-purple-500 mr-2" />
                    <h4 className="font-medium">Tiempo de Respuesta</h4>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 ml-2" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">
                          <strong>Tiempo de Respuesta:</strong> Tiempo promedio que tarda el estudiante en responder las preguntas.
                          <br /><br />
                          <strong>Cálculo:</strong> Diferencia entre answered_at (respuesta) y started_at (inicio del intento)
                          <br /><br />
                          <strong>Fuente:</strong> Tablas user_answers y student_adventure_attempts
                          <br /><br />
                          <strong>Nota:</strong> Tiempos más bajos son mejores (respuestas más rápidas)
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <Badge variant="outline" className={getComparisonColor(analysis.response_time_vs_peers)}>
                    {getComparisonText(analysis.response_time_vs_peers)}
                  </Badge>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Estudiante</span>
                    <span className="text-lg font-bold text-purple-600">
                      {formatTime(safeNumber(analysis.student_response_time, 0))}
                    </span>
                  </div>
                  <Progress 
                    value={100 - (safeNumber(analysis.student_response_time, 1) / Math.max(safeNumber(analysis.student_response_time, 1), safeNumber(analysis.peer_avg_response_time, 1))) * 100} 
                    className="h-2" 
                  />
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Promedio compañeros</span>
                    <span className="text-sm text-muted-foreground">
                      {formatTime(safeNumber(analysis.peer_avg_response_time, 0))}
                    </span>
                  </div>
                  <Progress 
                    value={100 - (safeNumber(analysis.peer_avg_response_time, 1) / Math.max(safeNumber(analysis.student_response_time, 1), safeNumber(analysis.peer_avg_response_time, 1))) * 100} 
                    className="h-1 opacity-50" 
                  />
                </div>
                
                <div className="mt-3 text-xs text-muted-foreground">
                  Diferencia: {(safeNumber(analysis.student_response_time, 0) - safeNumber(analysis.peer_avg_response_time, 0)).toFixed(0)}s 
                  {safeNumber(analysis.student_response_time, 0) < safeNumber(analysis.peer_avg_response_time, 0) ? ' más rápido' : ' más lento'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Strengths and Improvement Areas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Strengths */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-green-500" />
                Fortalezas vs Compañeros
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 ml-2" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="max-w-xs">
                      <strong>Fortalezas:</strong> Áreas donde el estudiante supera significativamente a sus compañeros.
                      <br /><br />
                      <strong>Criterios:</strong>
                      <br />• Alta Precisión: {'>'}10% sobre promedio
                      <br />• Alto Rendimiento: {'>'}20% más doblones
                      <br />• Respuestas Rápidas: {'>'}20% más rápido
                      <br /><br />
                      <strong>Cálculo:</strong> Análisis automático basado en comparaciones estadísticas
                    </p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
              <CardDescription>
                Áreas donde el estudiante destaca
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analysis.strengths_vs_peers.length > 0 ? (
                <div className="space-y-2">
                  {analysis.strengths_vs_peers.map((strength: string, index: number) => (
                    <div key={index} className="flex items-center p-3 border rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-green-500 mr-3"></div>
                      <Badge variant="outline" className={getStrengthColor(strength)}>
                        {getComparisonText(strength)}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <TrendingUp className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500">No se identificaron fortalezas específicas</p>
                  <p className="text-sm text-gray-400">El rendimiento está en línea con el promedio</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Improvement Areas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Target className="w-5 h-5 mr-2 text-orange-500" />
                Áreas de Mejora
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 ml-2" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="max-w-xs">
                      <strong>Áreas de Mejora:</strong> Aspectos donde el estudiante está por debajo del promedio de sus compañeros.
                      <br /><br />
                      <strong>Criterios:</strong>
                      <br />• Mejorar Precisión: {'<'}10% bajo promedio
                      <br />• Enfocarse en Logros: {'<'}20% menos doblones
                      <br />• Mejorar Tiempo: {'>'} 20% más lento
                      <br /><br />
                      <strong>Propósito:</strong> Identificar oportunidades de crecimiento académico
                    </p>
                  </TooltipContent>
                </Tooltip>
              </CardTitle>
              <CardDescription>
                Aspectos que pueden mejorarse
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analysis.improvement_areas.length > 0 ? (
                <div className="space-y-2">
                  {analysis.improvement_areas.map((area: string, index: number) => (
                    <div key={index} className="flex items-center p-3 border rounded-lg">
                      <div className="w-2 h-2 rounded-full bg-orange-500 mr-3"></div>
                      <Badge variant="outline" className={getImprovementColor(area)}>
                        {getComparisonText(area)}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Target className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-500">No se identificaron áreas específicas de mejora</p>
                  <p className="text-sm text-gray-400">El rendimiento está bien balanceado</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Detailed Rankings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              Posicionamiento Detallado
              <Tooltip>
                <TooltipTrigger>
                  <Info className="w-4 h-4 text-gray-400 hover:text-gray-600 ml-2" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="max-w-xs">
                    <strong>Posicionamiento Detallado:</strong> Desglose completo de métricas individuales vs promedios del grupo.
                    <br /><br />
                    <strong>Rendimiento del Estudiante:</strong> Métricas exactas del estudiante seleccionado
                    <br /><br />
                    <strong>Promedio del Grupo:</strong> Valores promedio calculados de todos los compañeros
                    <br /><br />
                    <strong>Fuente de datos:</strong> Combinación de user_answers, student_doubloons y student_adventure_attempts
                  </p>
                </TooltipContent>
              </Tooltip>
            </CardTitle>
            <CardDescription>
              Análisis detallado de la posición del estudiante en el grupo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-6 border rounded-lg">
                <div className="flex items-center justify-center mb-4">
                  <Trophy className={`w-12 h-12 ${getRankingColor(analysis.student_percentile)}`} />
                </div>
                <p className="text-3xl font-bold mb-2">#{analysis.student_rank}</p>
                <p className="text-sm text-muted-foreground">de {analysis.total_peers + 1} estudiantes</p>
                <Badge variant="outline" className={`mt-2 ${getRankingColor(safeNumber(analysis.student_percentile, 0))}`}>
                  Percentil {safeNumber(analysis.student_percentile, 0).toFixed(0)}
                </Badge>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Rendimiento del Estudiante</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Precisión:</span>
                      <span className="font-medium">{safeNumber(analysis.peer_comparison_details?.student_metrics?.accuracy, 0).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Doblones:</span>
                      <span className="font-medium">{safeNumber(analysis.peer_comparison_details?.student_metrics?.total_doubloons, 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tiempo promedio:</span>
                      <span className="font-medium">{formatTime(safeNumber(analysis.peer_comparison_details?.student_metrics?.avg_response_time, 0))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total respuestas:</span>
                      <span className="font-medium">{safeNumber(analysis.peer_comparison_details?.student_metrics?.total_questions_attempted, 0)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Promedio del Grupo</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Precisión:</span>
                      <span className="font-medium">{safeNumber(analysis.peer_comparison_details?.peer_averages?.accuracy, 0).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Doblones:</span>
                      <span className="font-medium">{safeNumber(analysis.peer_comparison_details?.peer_averages?.total_doubloons, 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tiempo promedio:</span>
                      <span className="font-medium">{formatTime(safeNumber(analysis.peer_comparison_details?.peer_averages?.avg_response_time, 0))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Muestra:</span>
                      <span className="font-medium">{safeNumber(analysis.peer_comparison_details?.peer_averages?.sample_size, 0)} estudiantes</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary */}
        <Alert>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <Tooltip>
              <TooltipTrigger>
                <Info className="w-4 h-4 text-gray-400 hover:text-gray-600" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="max-w-xs">
                  <strong>Resumen Comparativo:</strong> Síntesis automática del rendimiento del estudiante.
                  <br /><br />
                  <strong>Incluye:</strong> Posición, percentil, y evaluación cualitativa del rendimiento
                  <br /><br />
                  <strong>Generado por:</strong> Función SQL get_student_comparative_analysis que procesa y compara todas las métricas
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          <AlertDescription>
            <strong>Resumen Comparativo:</strong> {analysis.student_display_name} se encuentra en el puesto #{analysis.student_rank} 
            de {(analysis.total_peers || 0) + 1} estudiantes en {analysis.comparison_scope_name}, 
            ubicándose en el percentil {safeNumber(analysis.student_percentile, 0).toFixed(0)} con un rendimiento {' '}
            {getComparisonText(analysis.accuracy_vs_peers || 'Average').toLowerCase()} en precisión y {' '}
            {getComparisonText(analysis.response_time_vs_peers || 'Average').toLowerCase()} en tiempo de respuesta.
          </AlertDescription>
        </Alert>
      </div>
    </TooltipProvider>
  )
}
