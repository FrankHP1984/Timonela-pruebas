import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { BarChart3, RefreshCw, Download, Trophy, AlertTriangle, Info } from 'lucide-react'
import { OrientationStatisticsService, OrientationComparativeAnalysis } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'
import { OrientationExportModal } from '@/components/OrientationExportModal'

interface OrientationComparativeAnalysisPageProps {
  centerId?: string
  userRole: 'admin' | 'superadmin' | 'tutor'
}

export const OrientationComparativeAnalysisPage: React.FC<OrientationComparativeAnalysisPageProps> = ({
  centerId
}) => {
  const { toast } = useToast()
  const [data, setData] = useState<OrientationComparativeAnalysis[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [comparisonType, setComparisonType] = useState('centers')
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  useEffect(() => {
    loadData()
  }, [centerId, comparisonType])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const result = await OrientationStatisticsService.getComparativeAnalysis(
        centerId,
        comparisonType
      )
      setData(result)
    } catch (error) {
      console.error('Error loading comparative analysis:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar el análisis comparativo',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = () => {
    setIsExportModalOpen(true)
  }

  const getRankingColor = (position: number) => {
    if (position === 1) return 'text-yellow-600'
    if (position === 2) return 'text-gray-500'
    if (position === 3) return 'text-orange-600'
    return 'text-muted-foreground'
  }

  const getRankingIcon = (position: number) => {
    if (position <= 3) return <Trophy className="h-4 w-4" />
    return null
  }

  const getPerformanceColor = (avgDoubloons: number) => {
    if (avgDoubloons >= 2000) return 'bg-green-100 text-green-800'
    if (avgDoubloons >= 1000) return 'bg-yellow-100 text-yellow-800'
    return 'bg-red-100 text-red-800'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Análisis Comparativo</h2>
          <p className="text-muted-foreground">Comparación de rendimiento entre diferentes entidades</p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button onClick={loadData} variant="outline" size="sm" disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button onClick={handleExport} variant="outline" size="sm" disabled={data.length === 0}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Selector de tipo de comparación */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Tipo de Comparación
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium">Comparar por:</label>
            <Select value={comparisonType} onValueChange={setComparisonType}>
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="centers">Centros Educativos</SelectItem>
                <SelectItem value="classrooms">Aulas/Clases</SelectItem>
                <SelectItem value="stages">Etapas Educativas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Estadísticas de resumen */}
      {data.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Entidades</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.length}</div>
              <p className="text-xs text-muted-foreground">{comparisonType === 'centers' ? 'centros' : comparisonType === 'classrooms' ? 'aulas' : 'etapas'}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Estudiantes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {data.reduce((sum, item) => sum + item.total_students, 0)}
              </div>
              <p className="text-xs text-muted-foreground">en todas las entidades</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Promedio Doblones</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.round(data.reduce((sum, item) => sum + item.avg_doubloons, 0) / data.length)}
              </div>
              <p className="text-xs text-muted-foreground">general</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Estudiantes en Riesgo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {data.reduce((sum, item) => sum + item.risk_students_count, 0)}
              </div>
              <p className="text-xs text-muted-foreground">requieren atención</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabla comparativa */}
      <Card>
        <CardHeader>
          <CardTitle>
            Ranking Comparativo
            {data.length > 0 && (
              <span className="text-sm font-normal text-muted-foreground ml-2">
                ({data.length} {comparisonType === 'centers' ? 'centros' : comparisonType === 'classrooms' ? 'aulas' : 'etapas'})
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              Cargando análisis comparativo...
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No hay datos disponibles para la comparación
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">
                      <div className="flex items-center gap-2">
                        Posición
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Ranking basado en doblones promedio por estudiante</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableHead>
                    <TableHead>
                      <div className="flex items-center gap-2">
                        {comparisonType === 'centers' ? 'Centro' : 
                         comparisonType === 'classrooms' ? 'Aula' : 'Etapa'}
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Entidad que se está comparando según el tipo seleccionado</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center gap-2 justify-center">
                        Estudiantes
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Número total de estudiantes en esta entidad</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center gap-2 justify-center">
                        Doblones Promedio
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Promedio de doblones por estudiante.<br/>
                              Métrica principal para el ranking.</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center gap-2 justify-center">
                        Tasa Finalización
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Porcentaje de aventuras completadas exitosamente.<br/>
                              Fórmula: (Completadas / Intentadas) × 100</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center gap-2 justify-center">
                        Engagement
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Porcentaje de estudiantes activos (login últimos 30 días).<br/>
                              Indicador de participación en la plataforma.</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center gap-2 justify-center">
                        En Riesgo
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Número de estudiantes que requieren atención.<br/>
                              Criterios: inactividad 14+ días O &lt;300 doblones</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center gap-2 justify-center">
                        Rendimiento
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-4 w-4 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Evaluación general basada en doblones promedio:<br/>
                              🟢 Excelente: ≥2,000<br/>
                              🟡 Bueno: 1,000-1,999<br/>
                              🔴 Necesita mejora: &lt;1,000</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((entity, index) => (
                    <TableRow key={`${entity.entity_name}-${index}`}>
                      <TableCell>
                        <div className={`flex items-center gap-2 font-bold ${getRankingColor(entity.ranking_position)}`}>
                          {getRankingIcon(entity.ranking_position)}
                          #{entity.ranking_position}
                        </div>
                      </TableCell>
                      
                      <TableCell>
                        <div>
                          <div className="font-medium">{entity.entity_name}</div>
                          <div className="text-sm text-muted-foreground">{entity.entity_type}</div>
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-center">
                        <span className="font-medium">{entity.total_students}</span>
                      </TableCell>
                      
                      <TableCell className="text-center">
                        <div className={`px-2 py-1 rounded text-sm font-medium ${getPerformanceColor(entity.avg_doubloons)}`}>
                          {Math.round(entity.avg_doubloons)}
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center">
                          <span className={`font-medium ${
                            entity.completion_rate >= 80 ? 'text-green-600' :
                            entity.completion_rate >= 60 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {entity.completion_rate}%
                          </span>
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center">
                          <span className={`font-medium ${
                            entity.engagement_rate >= 70 ? 'text-green-600' :
                            entity.engagement_rate >= 50 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {entity.engagement_rate}%
                          </span>
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          {entity.risk_students_count > 0 && (
                            <AlertTriangle className="h-3 w-3 text-red-500" />
                          )}
                          <span className={`font-medium ${
                            entity.risk_students_count > 0 ? 'text-red-600' : 'text-green-600'
                          }`}>
                            {entity.risk_students_count}
                          </span>
                        </div>
                      </TableCell>
                      
                      <TableCell className="text-center">
                        <Badge variant={
                          entity.ranking_position === 1 ? 'default' :
                          entity.ranking_position <= 3 ? 'secondary' :
                          entity.ranking_position <= data.length / 2 ? 'outline' : 'destructive'
                        }>
                          {entity.ranking_position === 1 ? 'Excelente' :
                           entity.ranking_position <= 3 ? 'Muy Bueno' :
                           entity.ranking_position <= data.length / 2 ? 'Bueno' : 'Necesita Mejora'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Información adicional */}
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader>
          <CardTitle className="text-lg">Información del Análisis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>• El ranking se basa en el promedio de doblones por estudiante</p>
            <p>• La tasa de finalización indica el porcentaje de aventuras completadas exitosamente</p>
            <p>• El engagement muestra el porcentaje de estudiantes activos en los últimos 30 días</p>
            <p>• Los estudiantes en riesgo son aquellos que requieren atención especial por bajo rendimiento o inactividad</p>
          </div>
        </CardContent>
      </Card>

      {/* Modal de exportación */}
      <OrientationExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        exportType="comparative"
        centerId={centerId}
        userRole="admin"
      />
    </div>
  )
}
