import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Download, Search, RefreshCw } from 'lucide-react'
import { OrientationStatisticsService, OrientationStudentProfile } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'
import { OrientationExportModal } from '@/components/OrientationExportModal'

interface OrientationStudentProfilesPageProps {
  centerId?: string
  userRole: 'admin' | 'superadmin' | 'tutor'
}

export const OrientationStudentProfilesPage: React.FC<OrientationStudentProfilesPageProps> = ({
  centerId
}) => {
  const { toast } = useToast()
  const [data, setData] = useState<OrientationStudentProfile[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [pageSize] = useState(15)
  const [searchTerm, setSearchTerm] = useState('')
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  useEffect(() => {
    loadData()
  }, [centerId, currentPage, searchTerm])

  const loadData = async () => {
    try {
      setIsLoading(true)
      const offset = (currentPage - 1) * pageSize
      
      const result = await OrientationStatisticsService.getStudentProfiles(
        centerId,
        undefined,
        undefined,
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
      console.error('Error loading student profiles:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar los perfiles de estudiantes',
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Perfiles de Estudiantes</h2>
          <p className="text-muted-foreground">Información detallada de características individuales</p>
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

      {/* Filtro de búsqueda */}
      <Card>
        <CardContent className="pt-6">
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
            <Button onClick={() => setSearchTerm('')} variant="outline">
              Limpiar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de perfiles */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full flex items-center justify-center py-8">
            <RefreshCw className="h-6 w-6 animate-spin mr-2" />
            Cargando perfiles...
          </div>
        ) : data.length === 0 ? (
          <div className="col-span-full text-center py-8 text-muted-foreground">
            No se encontraron estudiantes con los filtros aplicados
          </div>
        ) : (
          data.map((student) => (
            <Card key={student.student_id} className="h-fit">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{student.display_name}</CardTitle>
                    <p className="text-sm text-muted-foreground">@{student.username}</p>
                  </div>
                  <Badge variant={
                    student.performance_level === 'Alto' ? 'default' :
                    student.performance_level === 'Medio' ? 'secondary' : 'destructive'
                  }>
                    {student.performance_level}
                  </Badge>
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Información básica */}
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="font-medium">Género:</span> {student.gender}
                  </div>
                  <div className="col-span-2">
                    <span className="font-medium">Centro:</span> {student.center_name}
                  </div>
                  <div className="col-span-2">
                    <span className="font-medium">Aula:</span> {student.classroom_name}
                  </div>
                </div>

                {/* Estilo de aprendizaje */}
                <div>
                  <h4 className="font-medium text-sm mb-2">Perfil de Aprendizaje</h4>
                  <div className="space-y-1">
                    <Badge variant="outline" className="text-xs">
                      {student.learning_style}
                    </Badge>
                    <Badge variant="outline" className="text-xs ml-1">
                      Ritmo: {student.learning_pace}
                    </Badge>
                  </div>
                </div>

                {/* Habilidades */}
                {student.academic_interests.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">Habilidades</h4>
                    <div className="flex flex-wrap gap-1">
                      {student.academic_interests.slice(0, 3).map((interest, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {interest}
                        </Badge>
                      ))}
                      {student.academic_interests.length > 3 && (
                        <span className="text-xs text-muted-foreground">
                          +{student.academic_interests.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Temas de Interés */}
                {student.preferred_subjects.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">Temas de Interés</h4>
                    <div className="flex flex-wrap gap-1">
                      {student.preferred_subjects.slice(0, 3).map((subject, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {subject}
                        </Badge>
                      ))}
                      {student.preferred_subjects.length > 3 && (
                        <span className="text-xs text-muted-foreground">
                          +{student.preferred_subjects.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Necesidades de Orientación */}
                {student.areas_for_improvement.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">Necesidades de Orientación</h4>
                    <div className="flex flex-wrap gap-1">
                      {student.areas_for_improvement.slice(0, 2).map((area, index) => (
                        <Badge key={index} variant="destructive" className="text-xs">
                          {area}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Necesidades especiales - Campo no disponible en la base de datos actual */}
                {/* {student.has_disabilities && (
                  <div>
                    <h4 className="font-medium text-sm mb-2">Necesidades Especiales</h4>
                    <Badge variant="secondary">Requiere apoyo</Badge>
                    {student.accessibility_needs.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {student.accessibility_needs.slice(0, 2).map((need, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {need}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>
                )} */}

                {/* Rendimiento */}
                <div className="pt-2 border-t">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Doblones:</span>
                    <span className="font-bold text-lg">{student.total_doubloons}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button
            onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
            disabled={currentPage === 1}
            variant="outline"
            size="sm"
          >
            Anterior
          </Button>
          
          <span className="text-sm text-muted-foreground">
            Página {currentPage} de {totalPages}
          </span>
          
          <Button
            onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
            disabled={currentPage === totalPages}
            variant="outline"
            size="sm"
          >
            Siguiente
          </Button>
        </div>
      )}

      {/* Modal de exportación */}
      <OrientationExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        exportType="profiles"
        centerId={centerId}
        userRole="admin"
      />
    </div>
  )
}
