import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Target, RefreshCw, Users, TrendingUp, Activity, Info } from 'lucide-react'
import { OrientationStatisticsService, OrientationEngagementMetrics } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'

interface OrientationEngagementMetricsPageProps {
  centerId?: string
  userRole: 'admin' | 'superadmin' | 'tutor'
}

export const OrientationEngagementMetricsPage: React.FC<OrientationEngagementMetricsPageProps> = ({
  centerId
}) => {
  const { toast } = useToast()
  const [data, setData] = useState<OrientationEngagementMetrics[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [selectedCenterIndex, setSelectedCenterIndex] = useState(0)

  useEffect(() => {
    loadData()
  }, [centerId])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const result = await OrientationStatisticsService.getEngagementMetrics(centerId, 30)
      
      // Si no hay centro específico y hay múltiples centros, ordenar por actividad
      if (!centerId && result.length > 1) {
        // Ordenar por engagement_rate descendente, luego por total_adventure_attempts
        const sortedResult = [...result].sort((a, b) => {
          if (a.engagement_rate !== b.engagement_rate) {
            return b.engagement_rate - a.engagement_rate
          }
          return b.total_adventure_attempts - a.total_adventure_attempts
        })
        setData(sortedResult)
        setSelectedCenterIndex(0)  // Reset to first (most active) center
        
        console.log('Multiple centers available, showing most active first:')
        console.log('Original order:', result.map(r => `${r.center_name}: ${r.engagement_rate}% engagement`))
        console.log('Sorted order:', sortedResult.map(r => `${r.center_name}: ${r.engagement_rate}% engagement`))
      } else {
        setData(result)
        setSelectedCenterIndex(0)  // Reset to first center
      }
      
      console.log('Engagement metrics loaded:', result.length, 'centers')
    } catch (error) {
      console.error('Error loading engagement metrics:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar las métricas de engagement',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <RefreshCw className="h-6 w-6 animate-spin mr-2" />
        Cargando métricas...
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No hay datos disponibles</p>
        <Button onClick={loadData} variant="outline" className="mt-4">
          <RefreshCw className="h-4 w-4 mr-2" />
          Reintentar
        </Button>
      </div>
    )
  }

  const metrics = data[selectedCenterIndex] || data[0]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Estadísticas del Sistema</h2>
          <p className="text-muted-foreground">
            Métricas de participación y rendimiento estudiantil (últimos 30 días)
            {!centerId && data.length > 1 && (
              <span className="text-blue-600 font-medium">
                <br />📊 Viendo centro {selectedCenterIndex + 1} de {data.length}: "{metrics.center_name}"
              </span>
            )}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          {!centerId && data.length > 1 && (
            <Select 
              value={selectedCenterIndex.toString()} 
              onValueChange={(value) => setSelectedCenterIndex(parseInt(value))}
            >
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {data.map((center, index) => (
                  <SelectItem key={index} value={index.toString()}>
                    {center.center_name} ({center.engagement_rate}% engagement)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          <Button onClick={loadData} variant="outline" size="sm" disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-500" />
              Estudiantes Totales
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Número total de estudiantes registrados en el centro.<br/>
                    Incluye todos los estudiantes independientemente de su actividad.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.total_students}</div>
            <p className="text-xs text-muted-foreground">registrados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="h-4 w-4 text-green-500" />
              Estudiantes Activos
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Estudiantes que han tenido actividad en los últimos 30 días.<br/>
                    Basado en la fecha del último login en la plataforma.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{metrics.active_students}</div>
            <p className="text-xs text-muted-foreground">{metrics.engagement_rate}% del total</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-yellow-500" />
              Doblones Promedio
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Promedio de doblones acumulados por estudiante.<br/>
                    Indicador del rendimiento académico general del centro.</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{Math.round(metrics.avg_doubloons_per_student)}</div>
            <p className="text-xs text-muted-foreground">por estudiante</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4 text-purple-500" />
              Tasa de Finalización
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Porcentaje de aventuras completadas exitosamente.<br/>
                    Calculado como aventuras completadas / total de intentos × 100</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{metrics.completion_rate}%</div>
            <p className="text-xs text-muted-foreground">aventuras completadas</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Distribución por rendimiento */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              Distribución por Rendimiento
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Clasificación de estudiantes según doblones acumulados:<br/>
                    🟢 Alto: ≥2000 doblones<br/>
                    🟡 Medio: 500-1999 doblones<br/>
                    🔴 Bajo: &lt;500 doblones</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(metrics.students_by_performance || {}).map(([level, count]) => (
                <div key={level} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${
                      level === 'Alto' ? 'bg-green-500' :
                      level === 'Medio' ? 'bg-yellow-500' : 'bg-red-500'
                    }`} />
                    <span className="text-sm font-medium">{level}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{count}</div>
                    <div className="text-xs text-muted-foreground">
                      {metrics.total_students > 0 ? Math.round((count / metrics.total_students) * 100) : 0}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Distribución de actividad */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              Distribución de Actividad
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Clasificación según último login:<br/>
                    🟢 Muy activo: &lt;7 días<br/>
                    🔵 Activo: 7-14 días<br/>
                    🟡 Poco activo: 14-30 días<br/>
                    🔴 Inactivo: &gt;30 días</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(metrics.activity_distribution || {}).map(([level, count]) => (
                <div key={level} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${
                      level === 'Muy activo' ? 'bg-green-500' :
                      level === 'Activo' ? 'bg-blue-500' :
                      level === 'Poco activo' ? 'bg-yellow-500' : 'bg-red-500'
                    }`} />
                    <span className="text-sm font-medium">{level}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{count}</div>
                    <div className="text-xs text-muted-foreground">
                      {metrics.total_students > 0 ? Math.round((count / metrics.total_students) * 100) : 0}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Distribución de riesgo */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              Distribución de Riesgo
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Evaluación de riesgo académico:<br/>
                    🔴 Alto: Inactivo &gt;30 días Y &lt;100 doblones<br/>
                    🟡 Medio: Inactivo &gt;14 días O &lt;300 doblones<br/>
                    🟢 Bajo: Activo y rendimiento adecuado</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {Object.entries(metrics.risk_distribution || {}).map(([level, count]) => (
                <div key={level} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${
                      level === 'Alto' ? 'bg-red-500' :
                      level === 'Medio' ? 'bg-yellow-500' : 'bg-green-500'
                    }`} />
                    <span className="text-sm font-medium">Riesgo {level}</span>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{count}</div>
                    <div className="text-xs text-muted-foreground">
                      {metrics.total_students > 0 ? Math.round((count / metrics.total_students) * 100) : 0}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              Actividad General
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Métricas generales de actividad en la plataforma:<br/>
                    • Total de intentos: Suma de todos los intentos de aventuras<br/>
                    • Promedio por estudiante: Intentos totales / estudiantes<br/>
                    • Tasa de engagement: % de estudiantes activos</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Total de intentos:</span>
                <span className="font-bold">{metrics.total_adventure_attempts}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">Promedio por estudiante:</span>
                <span className="font-bold">{Math.round(metrics.avg_attempts_per_student)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">Tasa de engagement:</span>
                <span className="font-bold text-green-600">{metrics.engagement_rate}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              Resumen del Centro
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Resumen consolidado del rendimiento del centro:<br/>
                    • Centro: Nombre del centro educativo<br/>
                    • Estudiantes activos: Ratio de participación<br/>
                    • Rendimiento promedio: Doblones acumulados promedio</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Centro:</span>
                <span className="font-bold">{metrics.center_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">Estudiantes activos:</span>
                <span className="font-bold text-green-600">
                  {metrics.active_students} / {metrics.total_students}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">Rendimiento promedio:</span>
                <span className="font-bold text-blue-600">
                  {Math.round(metrics.avg_doubloons_per_student)} doblones
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
