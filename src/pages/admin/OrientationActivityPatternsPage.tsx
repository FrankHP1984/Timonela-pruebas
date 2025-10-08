import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Activity, Download, Search, RefreshCw, Clock, TrendingUp, Info } from 'lucide-react'
import { OrientationStatisticsService, OrientationActivityPattern } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'
import { OrientationExportModal } from '@/components/OrientationExportModal'

interface OrientationActivityPatternsPageProps {
  centerId?: string
  userRole: 'admin' | 'superadmin' | 'tutor'
}

export const OrientationActivityPatternsPage: React.FC<OrientationActivityPatternsPageProps> = ({
  centerId
}) => {
  const { toast } = useToast()
  const [data, setData] = useState<OrientationActivityPattern[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [pageSize] = useState(20)
  const [searchTerm, setSearchTerm] = useState('')
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  useEffect(() => {
    loadData()
  }, [centerId, currentPage, searchTerm])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const offset = (currentPage - 1) * pageSize
      
      const result = await OrientationStatisticsService.getActivityPatterns(
        centerId,
        undefined, // dateStart
        undefined, // dateEnd
        pageSize,
        offset
      )

      if (result.length > 0) {
        setTotalCount(result[0].total_count)
      }

      let filteredData = result
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase()
        filteredData = result.filter(item => 
          item.username.toLowerCase().includes(searchLower) ||
          item.display_name.toLowerCase().includes(searchLower)
        )
      }

      setData(filteredData)
    } catch (error) {
      console.error('Error loading activity patterns:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar los patrones de actividad',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleExport = () => {
    setIsExportModalOpen(true)
  }

  const getActivityColor = (frequency: string) => {
    switch (frequency.toLowerCase()) {
      case 'muy activo': return 'default'
      case 'activo': return 'secondary'
      case 'poco activo': return 'outline'
      case 'inactivo': return 'destructive'
      default: return 'outline'
    }
  }

  const getTrendColor = (trend: string) => {
    switch (trend.toLowerCase()) {
      case 'creciente': return 'text-green-600'
      case 'decreciente': return 'text-red-600'
      case 'estable': return 'text-blue-600'
      default: return 'text-gray-600'
    }
  }

  const totalPages = Math.ceil(totalCount / pageSize)

  const activitySummary = data.reduce((acc, item) => {
    acc[item.activity_frequency] = (acc[item.activity_frequency] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Patrones de Actividad</h2>
          <p className="text-muted-foreground">Análisis de uso y comportamiento de estudiantes</p>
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

      {/* Resumen de actividad */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Object.entries(activitySummary).map(([frequency, count]) => (
          <Card key={frequency}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Activity className="h-4 w-4" />
                {frequency}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{count}</div>
              <p className="text-xs text-muted-foreground">estudiantes</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filtro de búsqueda */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar estudiante..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <Button
              onClick={() => setSearchTerm('')}
              variant="outline"
            >
              Limpiar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de datos */}
      <Card>
        <CardHeader>
          <CardTitle>
            Actividad por Estudiante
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
                                <p>Centro educativo y aula del estudiante</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Último Acceso
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Fecha y hora del último login del estudiante.<br/>
                                Obtenido de la tabla auth.users.</p>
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
                                <p>Número de días desde el último login.<br/>
                                Indicador de frecuencia de uso de la plataforma.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Frecuencia
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Clasificación de actividad basada en último login:<br/>
                                🟢 Muy activo: &lt;7 días<br/>
                                🔵 Activo: 7-14 días<br/>
                                🟡 Poco activo: 14-30 días<br/>
                                🔴 Inactivo: &gt;30 días</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Sesiones
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Número de intentos de aventuras en el período seleccionado.<br/>
                                Proxy para medir sesiones de actividad.</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Tendencia
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Tendencia de engagement comparando actividad:<br/>
                                📈 Creciente: Más activo últimos 7 días<br/>
                                📉 Decreciente: Menos activo últimos 7 días<br/>
                                ➡️ Estable: Actividad similar</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                      </TableHead>
                      <TableHead>
                        <div className="flex items-center gap-2">
                          Intentos Período
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <Info className="h-4 w-4 text-muted-foreground" />
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Total de intentos de aventuras en el período específico.<br/>
                                Medida cuantitativa de la actividad del estudiante.</p>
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
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">
                              {student.last_login ? new Date(student.last_login).toLocaleDateString() : 'Nunca'}
                            </span>
                          </div>
                        </TableCell>
                        
                        <TableCell className="text-center">
                          {student.days_since_last_login !== null ? (
                            <span className={`font-medium ${
                              student.days_since_last_login > 30 ? 'text-red-600' :
                              student.days_since_last_login > 14 ? 'text-yellow-600' :
                              'text-green-600'
                            }`}>
                              {student.days_since_last_login}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        
                        <TableCell>
                          <Badge variant={getActivityColor(student.activity_frequency)}>
                            {student.activity_frequency}
                          </Badge>
                        </TableCell>
                        
                        <TableCell className="text-center">
                          <div className="flex items-center gap-1 justify-center">
                            <Activity className="h-3 w-3 text-muted-foreground" />
                            <span className="font-medium">{student.total_sessions}</span>
                          </div>
                        </TableCell>
                        
                        <TableCell>
                          <div className={`flex items-center gap-1 ${getTrendColor(student.engagement_trend)}`}>
                            <TrendingUp className="h-3 w-3" />
                            <span className="text-sm font-medium">{student.engagement_trend}</span>
                          </div>
                        </TableCell>
                        
                        <TableCell className="text-center">
                          <span className="font-medium">{student.total_attempts_period}</span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Paginación simple */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Página {currentPage} de {totalPages}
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
        exportType="activity"
        centerId={centerId}
        userRole="admin"
      />
    </div>
  )
}
