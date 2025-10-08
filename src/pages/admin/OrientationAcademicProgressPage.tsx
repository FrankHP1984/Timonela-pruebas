import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Progress } from '@/components/ui/progress'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { 
  Download, 
  Search, 
  Filter,
  RefreshCw,
  Trophy,
  Target,
  BookOpen,
  Info,
  ChevronDown,
  ChevronUp
} from 'lucide-react'
import { OrientationStatisticsService, OrientationAcademicProgress } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'
import { OrientationExportModal } from '@/components/OrientationExportModal'

interface OrientationAcademicProgressPageProps {
  centerId?: string
  userRole: 'admin' | 'superadmin' | 'tutor'
}

// Componente para elementos expandibles
interface ExpandableItemsProps {
  items: string[]
  maxVisible?: number
  variant?: 'secondary' | 'outline'
}

const ExpandableItems: React.FC<ExpandableItemsProps> = ({ 
  items, 
  maxVisible = 2, 
  variant = 'secondary' 
}) => {
  const [isExpanded, setIsExpanded] = useState(false)
  
  if (items.length === 0) {
    return <span className="text-xs text-muted-foreground">Ninguno</span>
  }
  
  const visibleItems = isExpanded ? items : items.slice(0, maxVisible)
  const hasMore = items.length > maxVisible
  
  return (
    <div className="space-y-1">
      {visibleItems.map((item, index) => (
        <Badge key={index} variant={variant} className="text-xs mr-1 mb-1">
          {item}
        </Badge>
      ))}
      {hasMore && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
        >
          {isExpanded ? (
            <>
              <ChevronUp className="h-3 w-3" />
              Mostrar menos
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3" />
              +{items.length - maxVisible} más
            </>
          )}
        </button>
      )}
    </div>
  )
}

export const OrientationAcademicProgressPage: React.FC<OrientationAcademicProgressPageProps> = ({
  centerId
}) => {
  const { toast } = useToast()
  const [data, setData] = useState<OrientationAcademicProgress[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [pageSize] = useState(20)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  // Filtros
  const [filters, setFilters] = useState({
    stage: 'all',
    course: 'all',
    performanceLevel: 'all',
    searchTerm: ''
  })

  // Datos para filtros
  const [stages, setStages] = useState<string[]>([])
  const [courses, setCourses] = useState<string[]>([])

  useEffect(() => {
    loadFilterData()
  }, [])

  useEffect(() => {
    loadData()
  }, [centerId, currentPage, filters])

  const loadFilterData = async () => {
    try {
      const [stagesData, coursesData] = await Promise.all([
        OrientationStatisticsService.getEducationalStages(),
        OrientationStatisticsService.getCourses()
      ])
      
      setStages(stagesData)
      setCourses(coursesData)
    } catch (error) {
      console.error('Error loading filter data:', error)
    }
  }

  const loadData = async () => {
    try {
      setIsLoading(true)
      const offset = (currentPage - 1) * pageSize
      
      const result = await OrientationStatisticsService.getAcademicProgress(
        centerId,
        filters.stage === 'all' ? undefined : filters.stage,
        filters.course === 'all' ? undefined : filters.course,
        filters.performanceLevel === 'all' ? undefined : filters.performanceLevel,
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
      console.error('Error loading academic progress:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar el progreso académico',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = () => {
    setIsExportModalOpen(true)
  }

  const getPerformanceLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'alto': return 'default'
      case 'medio': return 'secondary'
      case 'bajo': return 'destructive'
      default: return 'outline'
    }
  }

  const totalPages = Math.ceil(totalCount / pageSize)

  const performanceSummary = data.reduce((acc, item) => {
    acc[item.performance_level] = (acc[item.performance_level] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const avgStats = data.length > 0 ? {
    avgDoubloons: Math.round(data.reduce((sum, item) => sum + item.total_doubloons, 0) / data.length),
    avgCompleted: Math.round(data.reduce((sum, item) => sum + item.adventures_completed, 0) / data.length),
    avgSuccessRate: Math.round(data.reduce((sum, item) => sum + item.success_rate, 0) / data.length)
  } : { avgDoubloons: 0, avgCompleted: 0, avgSuccessRate: 0 }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Progreso Académico</h2>
          <p className="text-muted-foreground">
            Análisis detallado del rendimiento y avance estudiantil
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

      {/* Resumen de rendimiento */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Trophy className="h-4 w-4 text-yellow-500" />
              Rendimiento Alto
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {performanceSummary['Alto'] || 0}
            </div>
            <p className="text-xs text-muted-foreground">estudiantes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-500" />
              Rendimiento Medio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {performanceSummary['Medio'] || 0}
            </div>
            <p className="text-xs text-muted-foreground">estudiantes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-orange-500" />
              Rendimiento Bajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {performanceSummary['Bajo'] || 0}
            </div>
            <p className="text-xs text-muted-foreground">estudiantes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Promedios</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <div className="text-sm">
                <span className="font-medium">{avgStats.avgDoubloons}</span> doblones
              </div>
              <div className="text-sm">
                <span className="font-medium">{avgStats.avgCompleted}</span> completadas
              </div>
              <div className="text-sm">
                <span className="font-medium">{avgStats.avgSuccessRate}%</span> éxito
              </div>
            </div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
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
              <label className="text-sm font-medium">Etapa educativa</label>
              <Select
                value={filters.stage}
                onValueChange={(value) => setFilters(prev => ({ ...prev, stage: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todas las etapas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las etapas</SelectItem>
                  {stages.map(stage => (
                    <SelectItem key={stage} value={stage}>{stage}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Curso</label>
              <Select
                value={filters.course}
                onValueChange={(value) => setFilters(prev => ({ ...prev, course: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todos los cursos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los cursos</SelectItem>
                  {courses.map(course => (
                    <SelectItem key={course} value={course}>{course}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Nivel de rendimiento</label>
              <Select
                value={filters.performanceLevel}
                onValueChange={(value) => setFilters(prev => ({ ...prev, performanceLevel: value }))}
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
                  setFilters({ stage: 'all', course: 'all', performanceLevel: 'all', searchTerm: '' })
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
            Progreso por Estudiante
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
                                <p>Nombre y usuario del estudiante</p>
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
                                <p>Centro educativo, aula, curso y etapa del estudiante</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Doblones
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Total de doblones acumulados por el estudiante.<br/>
                                Indica el rendimiento general en aventuras.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Aventuras
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Aventuras completadas vs intentadas.<br/>
                                La barra de progreso muestra el ratio de finalización.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Tasa de Éxito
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
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Rendimiento
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Nivel de rendimiento basado en doblones:<br/>
                                🟢 Alto: ≥2,000 doblones<br/>
                                🟡 Medio: 500-1,999 doblones<br/>
                                🔴 Bajo: &lt;500 doblones</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Ritmo
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Ritmo de aprendizaje inferido del estado personal:<br/>
                                🚀 Rápido: Estado "Motivado"<br/>
                                🐌 Lento: Estado "Desorientado"<br/>
                                ⚡ Normal: Otros estados</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Habilidades
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>¿Cómo te describes según tus habilidades?<br/>
                                Campo "abilities" del formulario adicional.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Necesidades de Orientación
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>¿Sobre qué necesitas más orientación?<br/>
                                Campo "guidance_needs" del formulario adicional.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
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
                            <div className="text-xs text-muted-foreground">{student.course} - {student.educational_stage}</div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="text-center">
                            <div className="font-bold text-lg">{student.total_doubloons}</div>
                            <div className="text-xs text-muted-foreground">doblones</div>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="space-y-1">
                            <div className="text-sm">
                              <span className="font-medium text-green-600">{student.adventures_completed}</span> completadas
                            </div>
                            <div className="text-sm">
                              <span className="font-medium text-blue-600">{student.adventures_attempted}</span> intentadas
                            </div>
                            <Progress 
                              value={student.adventures_attempted > 0 ? (student.adventures_completed / student.adventures_attempted) * 100 : 0} 
                              className="h-2"
                            />
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="text-center">
                            <div className={`font-bold text-lg ${
                              student.success_rate >= 80 ? 'text-green-600' :
                              student.success_rate >= 60 ? 'text-yellow-600' :
                              'text-red-600'
                            }`}>
                              {student.success_rate}%
                            </div>
                            <Progress 
                              value={student.success_rate} 
                              className="h-2 mt-1"
                              // @ts-ignore
                              color={student.success_rate >= 80 ? 'green' : student.success_rate >= 60 ? 'yellow' : 'red'}
                            />
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <Badge variant={getPerformanceLevelColor(student.performance_level)}>
                            {student.performance_level}
                          </Badge>
                        </TableCell>
                        
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {student.learning_pace}
                          </Badge>
                        </TableCell>
                        
                        <TableCell>
                          <ExpandableItems 
                            items={student.academic_strengths} 
                            variant="secondary"
                          />
                        </TableCell>
                        
                        <TableCell>
                          <ExpandableItems 
                            items={student.areas_for_improvement} 
                            variant="outline"
                          />
                        </TableCell>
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
        exportType="academic"
        centerId={centerId}
        userRole="admin"
      />
    </div>
  )
}
