import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { 
  AlertTriangle, 
  Download, 
  Search, 
  Filter,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  XCircle,
  Info
} from 'lucide-react'
import { OrientationStatisticsService, OrientationRiskIndicator } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'
import { OrientationExportModal } from '@/components/OrientationExportModal'

interface OrientationRiskIndicatorsPageProps {
  centerId?: string
  userRole: 'admin' | 'superadmin' | 'tutor'
}

export const OrientationRiskIndicatorsPage: React.FC<OrientationRiskIndicatorsPageProps> = ({
  centerId
}) => {
  const { toast } = useToast()
  const [data, setData] = useState<OrientationRiskIndicator[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [pageSize] = useState(20)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  // Filtros
  const [filters, setFilters] = useState({
    riskLevel: 'all',
    searchTerm: ''
  })

  useEffect(() => {
    loadData()
  }, [centerId, currentPage, filters])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const offset = (currentPage - 1) * pageSize
      
      const result = await OrientationStatisticsService.getRiskIndicators(
        centerId,
        filters.riskLevel === 'all' ? undefined : filters.riskLevel,
        pageSize,
        offset
      )

      if (result.length > 0) {
        setTotalCount(result[0].total_count)
      }

      // Filtrar por término de búsqueda en el frontend
      let filteredData = result
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase()
        filteredData = result.filter(item => 
          item.username.toLowerCase().includes(searchLower) ||
          item.display_name.toLowerCase().includes(searchLower) ||
          item.center_name.toLowerCase().includes(searchLower) ||
          item.classroom_name.toLowerCase().includes(searchLower)
        )
      }

      setData(filteredData)
    } catch (error) {
      console.error('Error loading risk indicators:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar los indicadores de riesgo',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = () => {
    setIsExportModalOpen(true)
  }

  const getRiskLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'alto': return 'destructive'
      case 'medio': return 'default'
      case 'bajo': return 'secondary'
      default: return 'outline'
    }
  }

  const getRiskIcon = (level: string) => {
    switch (level.toLowerCase()) {
      case 'alto': return <XCircle className="h-4 w-4" />
      case 'medio': return <AlertCircle className="h-4 w-4" />
      case 'bajo': return <CheckCircle className="h-4 w-4" />
      default: return <AlertTriangle className="h-4 w-4" />
    }
  }

  const totalPages = Math.ceil(totalCount / pageSize)

  const riskSummary = data.reduce((acc, item) => {
    acc[item.risk_level] = (acc[item.risk_level] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Indicadores de Riesgo</h2>
          <p className="text-muted-foreground">
            Identificación de estudiantes que requieren atención especial
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            onClick={loadData}
            variant="outline"
            size="sm"
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          
          <Button
            onClick={handleExport}
            variant="outline"
            size="sm"
            disabled={data.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Resumen de riesgo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-red-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-500" />
              Riesgo Alto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {riskSummary['Alto'] || 0}
            </div>
            <p className="text-xs text-muted-foreground">estudiantes</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-yellow-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-500" />
              Riesgo Medio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {riskSummary['Medio'] || 0}
            </div>
            <p className="text-xs text-muted-foreground">estudiantes</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-green-500">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              Riesgo Bajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {riskSummary['Bajo'] || 0}
            </div>
            <p className="text-xs text-muted-foreground">estudiantes</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Buscar estudiante</label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Nombre o usuario..."
                  value={filters.searchTerm}
                  onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                  className="pl-8"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Nivel de riesgo</label>
              <Select
                value={filters.riskLevel}
                onValueChange={(value) => setFilters(prev => ({ ...prev, riskLevel: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todos los niveles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los niveles</SelectItem>
                  <SelectItem value="alto">Alto</SelectItem>
                  <SelectItem value="medio">Medio</SelectItem>
                  <SelectItem value="bajo">Bajo</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button
                onClick={() => {
                  setFilters({ riskLevel: 'all', searchTerm: '' })
                  setCurrentPage(1)
                }}
                variant="outline"
                className="w-full"
              >
                Limpiar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de datos */}
      <Card>
        <CardHeader>
          <CardTitle>
            Estudiantes por Nivel de Riesgo
            {totalCount > 0 && (
              <span className="text-sm font-normal text-muted-foreground ml-2">
                ({totalCount} total)
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              Cargando datos...
            </div>
          ) : data.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No se encontraron estudiantes con los filtros aplicados
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Estudiante
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Nombre y usuario del estudiante en riesgo</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Centro/Aula
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Centro educativo y aula del estudiante</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Nivel de Riesgo
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Clasificación del riesgo académico:<br/>
                                🔴 Alto: Sin login 30+ días Y &lt;100 doblones<br/>
                                🟡 Medio: Sin login 14+ días O &lt;300 doblones<br/>
                                🟢 Bajo: Actividad regular y rendimiento adecuado</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Días Inactivo
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Número de días desde el último login del estudiante.<br/>
                                Indicador clave para detectar abandono temprano.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Engagement
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Factores que contribuyen al riesgo académico:<br/>
                                • Nunca se ha conectado<br/>
                                • Inactividad prolongada<br/>
                                • Rendimiento muy bajo/bajo<br/>
                                • Sin intentos de aventuras</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Aventuras Incompletas
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Número de aventuras marcadas como "failed".<br/>
                                Indica dificultades en completar actividades.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Ratio Fallos
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Porcentaje de intentos con puntuación &lt;50.<br/>
                                Fórmula: (Intentos fallidos / Total intentos) × 100</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      {/* <TableHead>
                        <div className="flex items-center gap-2">
                          Acciones Recomendadas
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Intervenciones sugeridas según el perfil:<br/>
                                • Contactar al estudiante<br/>
                                • Refuerzo académico urgente/adicional<br/>
                                • Motivar participación</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead> */}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.map((student) => (
                      <TableRow key={student.student_id}>
                        <TableCell>
                          <div>
                            <div className="font-medium">{student.display_name}</div>
                            <div className="text-sm text-muted-foreground">@{student.username}</div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div>
                            <div className="text-sm font-medium">{student.center_name}</div>
                            <div className="text-xs text-muted-foreground">{student.classroom_name}</div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <Badge 
                            variant={getRiskLevelColor(student.risk_level)}
                            className="flex items-center gap-1 w-fit"
                          >
                            {getRiskIcon(student.risk_level)}
                            {student.risk_level}
                          </Badge>
                        </TableCell>
                        
                        <TableCell>
                          <div className="text-center">
                            {student.days_inactive !== null ? (
                              <span className={`font-medium ${
                                student.days_inactive > 30 ? 'text-red-600' :
                                student.days_inactive > 14 ? 'text-yellow-600' :
                                'text-green-600'
                              }`}>
                                {student.days_inactive}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">Nunca</span>
                            )}
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="space-y-1">
                            {student.risk_factors.slice(0, 3).map((factor, index) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {factor}
                              </Badge>
                            ))}
                            {student.risk_factors.length > 3 && (
                              <div className="text-xs text-muted-foreground">
                                +{student.risk_factors.length - 3} más
                              </div>
                            )}
                          </div>
                        </TableCell>
                        
                        <TableCell className="text-center">
                          <span className={`font-medium ${
                            student.incomplete_adventures > 5 ? 'text-red-600' :
                            student.incomplete_adventures > 2 ? 'text-yellow-600' :
                            'text-green-600'
                          }`}>
                            {student.incomplete_adventures}
                          </span>
                        </TableCell>
                        
                        <TableCell className="text-center">
                          <span className={`font-medium ${
                            student.failed_attempts_ratio > 70 ? 'text-red-600' :
                            student.failed_attempts_ratio > 40 ? 'text-yellow-600' :
                            'text-green-600'
                          }`}>
                            {student.failed_attempts_ratio}%
                          </span>
                        </TableCell>
                        
                        {/* <TableCell>
                          <div className="space-y-1">
                            {student.recommended_actions.slice(0, 2).map((action, index) => (
                              <div key={index} className="text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded">
                                {action}
                              </div>
                            ))}
                            {student.recommended_actions.length > 2 && (
                              <div className="text-xs text-muted-foreground">
                                +{student.recommended_actions.length - 2} más
                              </div>
                            )}
                          </div>
                        </TableCell> */}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Página {currentPage} de {totalPages} 
                    ({((currentPage - 1) * pageSize) + 1}-{Math.min(currentPage * pageSize, totalCount)} de {totalCount})
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      variant="outline"
                      size="sm"
                    >
                      Anterior
                    </Button>
                    
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        const page = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i
                        return (
                          <Button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            variant={currentPage === page ? "default" : "outline"}
                            size="sm"
                            className="w-8 h-8 p-0"
                          >
                            {page}
                          </Button>
                        )
                      })}
                    </div>
                    
                    <Button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      variant="outline"
                      size="sm"
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
      {/* Modal de exportación */}
      <OrientationExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        exportType="risk"
        centerId={centerId}
        userRole="admin"
      />
    </div>
  )
}
