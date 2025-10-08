import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Users, Download, Search, Filter, RefreshCw, Info, ChevronDown, ChevronUp } from 'lucide-react'
import { OrientationStatisticsService, OrientationDemographicData } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'
import { OrientationExportModal } from '@/components/OrientationExportModal'

interface OrientationDemographicsPageProps {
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

export const OrientationDemographicsPage: React.FC<OrientationDemographicsPageProps> = ({
  centerId
}) => {
  const { toast } = useToast()
  const [data, setData] = useState<OrientationDemographicData[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [pageSize] = useState(20)
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  const [filters, setFilters] = useState({
    stage: 'all',
    course: 'all',
    searchTerm: ''
  })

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
      
      const result = await OrientationStatisticsService.getDemographicStats(
        centerId,
        filters.stage === 'all' ? undefined : filters.stage,
        filters.course === 'all' ? undefined : filters.course,
        pageSize,
        offset
      )

      if (result.length > 0) {
        setTotalCount(result[0].total_count)
      }

      let filteredData = result
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase()
        filteredData = result.filter(item => 
          item.username.toLowerCase().includes(searchLower) ||
          item.display_name.toLowerCase().includes(searchLower)
        )
      }

      setData(filteredData)
    } catch (error) {
      console.error('Error loading demographic data:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar los datos demográficos',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = () => {
    setIsExportModalOpen(true)
  }

  const totalPages = Math.ceil(totalCount / pageSize)

  const demographics = data.reduce((acc, item) => {
    acc.genders[item.gender] = (acc.genders[item.gender] || 0) + 1
    // acc.disabilities += item.has_disabilities ? 1 : 0 // Campo no disponible
    return acc
  }, { genders: {} as Record<string, number> /* , disabilities: 0 */ })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Datos de Estudiantes</h2>
          <p className="text-muted-foreground">Información personal y académica de estudiantes</p>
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

      {/* Resumen demográfico */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4" />
              Total Estudiantes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.length}</div>
            <p className="text-xs text-muted-foreground">registrados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Distribución por Género</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              {Object.entries(demographics.genders).map(([gender, count]) => (
                <div key={gender} className="flex justify-between text-sm">
                  <span>{gender}:</span>
                  <span className="font-medium">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Necesidades Especiales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{demographics.disabilities}</div>
            <p className="text-xs text-muted-foreground">con discapacidades</p>
          </CardContent>
        </Card> */}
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
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              <Select value={filters.stage} onValueChange={(value) => setFilters(prev => ({ ...prev, stage: value }))}>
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
              <Select value={filters.course} onValueChange={(value) => setFilters(prev => ({ ...prev, course: value }))}>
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

            <div className="flex items-end">
              <Button
                onClick={() => {
                  setFilters({ stage: 'all', course: 'all', searchTerm: '' })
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
            Información de Estudiantes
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
                                <p>Nombre completo y usuario del estudiante</p>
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
                                <p>Centro educativo, aula, curso y etapa educativa</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Género
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Género registrado en el formulario adicional.<br/>
                                Puede mostrar "No especificado" si no se proporcionó.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      {/* <TableHead>
                        <div className="flex items-center gap-2">
                          Nacionalidad
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Campo no disponible en la base de datos actual.<br/>
                                Se muestra "No especificado" para todos los estudiantes.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead> */}
                      {/* <TableHead>
                        <div className="flex items-center gap-2">
                          Idioma
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Idioma preferido del estudiante.<br/>
                                Por defecto se asume "Español".</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead> */}
                      {/* <TableHead>
                        <div className="flex items-center gap-2">
                          Discapacidades
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Información sobre discapacidades o necesidades especiales.<br/>
                                Campo no disponible en la base de datos actual.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead> */}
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
                                Respuestas múltiples posibles</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Estado Personal
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>¿Cómo te encuentras personalmente?<br/>
                                Motivado, Desorientado, Estresado, Indiferente</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Influencia de Otros
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>¿Influye la opinión de los demás en tus decisiones?<br/>
                                Mucho, Poco, Nada</p>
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
                                Respuestas múltiples posibles</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Temas de Interés
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Temas que más interesan al estudiante o sobre los que le gustaría aprender.<br/>
                                Basado en el campo "interest_topics" del formulario.</p>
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
                          <Badge variant="outline">{student.gender}</Badge>
                        </TableCell>
                        
                        {/* <TableCell>
                          <span className="text-sm">{student.nationality}</span>
                        </TableCell> */}
                        
                        {/* <TableCell>
                          <span className="text-sm">{student.preferred_language}</span>
                        </TableCell> */}
                        
                        {/* <TableCell>
                          {student.has_disabilities ? (
                            <Badge variant="secondary">Sí</Badge>
                          ) : (
                            <Badge variant="outline">No</Badge>
                          )}
                        </TableCell> */}
                        
                        <TableCell>
                          <ExpandableItems 
                            items={student.abilities || []} 
                            variant="secondary"
                          />
                          {student.abilities_other && (
                            <div className="mt-1">
                              <Badge variant="secondary" className="text-xs">
                                Otro: {student.abilities_other}
                              </Badge>
                            </div>
                          )}
                        </TableCell>
                        
                        <TableCell>
                          <Badge variant={
                            student.personal_state === 'Motivado' ? 'default' :
                            student.personal_state === 'Desorientado' ? 'secondary' :
                            student.personal_state === 'Estresado' ? 'destructive' :
                            'outline'
                          }>
                            {student.personal_state || 'No especificado'}
                          </Badge>
                          {student.personal_state_other && (
                            <div className="mt-1 text-xs text-muted-foreground">
                              Otro: {student.personal_state_other}
                            </div>
                          )}
                        </TableCell>
                        
                        <TableCell>
                          <Badge variant={
                            student.influence_of_others === 'Mucho' ? 'destructive' :
                            student.influence_of_others === 'Poco' ? 'secondary' :
                            student.influence_of_others === 'Nada' ? 'default' :
                            'outline'
                          }>
                            {student.influence_of_others || 'No especificado'}
                          </Badge>
                        </TableCell>
                        
                        <TableCell>
                          <ExpandableItems 
                            items={student.guidance_needs || []} 
                            variant="outline"
                          />
                          {student.guidance_needs_other && (
                            <div className="mt-1">
                              <Badge variant="outline" className="text-xs">
                                Otro: {student.guidance_needs_other}
                              </Badge>
                            </div>
                          )}
                        </TableCell>
                        
                        <TableCell>
                          <ExpandableItems 
                            items={student.interest_topics || []} 
                            variant="secondary"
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
        exportType="demographics"
        centerId={centerId}
        userRole="admin"
      />
    </div>
  )
}
