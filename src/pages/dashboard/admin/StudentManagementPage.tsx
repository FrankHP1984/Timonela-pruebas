import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Select, 
  SelectContent,
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { toast } from 'sonner'
import { 
  Search, 
  Users, 
  Eye, 
  ChevronLeft, 
  ChevronRight, 
  Filter,
  RefreshCw
} from 'lucide-react'
import { CenterManagementService } from '@/services/center-management.service'
import { StudentDetailModal } from '@/components/StudentDetailModal'
import type { 
  PaginatedStudentsResponse, 
  StudentFilters,
  Center,
  Classroom
} from '@/types/centers'

export default function StudentManagementPage() {
  // State for students data
  const [studentsData, setStudentsData] = useState<PaginatedStudentsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // State for filters
  const [filters, setFilters] = useState<StudentFilters>({
    search: '',
    center_id: '',
    classroom_id: '',
    mode: '',  // Changed from 'all' to empty string
    gender: '',
    abilities: [],
    personal_state: '',
    influence_of_others: '',
    guidance_needs: [],
    interest_topics: [],
    page: 1,
    limit: 20
  })

  // State for filter options
  const [centers, setCenters] = useState<Center[]>([])
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [filteredClassrooms, setFilteredClassrooms] = useState<Classroom[]>([])

  // State for modals
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  const centerService = new CenterManagementService()

  useEffect(() => {
    fetchInitialData()
  }, [])

  useEffect(() => {
    fetchStudents()
  }, [filters])

  useEffect(() => {
    // Filter classrooms based on selected center
    if (filters.center_id) {
      const filtered = classrooms.filter(c => c.center_id === filters.center_id)
      setFilteredClassrooms(filtered)
      // Reset classroom selection if current selection is not valid
      if (filters.classroom_id && !filtered.find(c => c.id === filters.classroom_id)) {
        setFilters(prev => ({ ...prev, classroom_id: '' }))
      }
    } else {
      setFilteredClassrooms(classrooms)
    }
  }, [filters.center_id, classrooms])

  const fetchInitialData = async () => {
    try {
      // Fetch centers
      const centersResult = await centerService.getAllCenters()
      if (centersResult.error) {
        toast.error(centersResult.error)
      } else {
        setCenters(centersResult.data || [])
      }

      // Fetch all classrooms
      const classroomsResult = await centerService.getAllClassrooms()
      if (classroomsResult.error) {
        toast.error(classroomsResult.error)      } else {
        setClassrooms(classroomsResult.data || [])
      }
    } catch (error) {
      toast.error('Error al cargar datos iniciales')
    }
  }

  const fetchStudents = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const result = await centerService.getStudentsWithFilters(filters)
      
      if (result.error) {
        setError(result.error)
        toast.error(result.error)
      } else {
        setStudentsData(result.data || null)
      }
    } catch (error) {
      const errorMessage = 'Error al cargar los estudiantes'
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFilterChange = (key: keyof StudentFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: key === 'page' ? value : 1 // Reset to page 1 when filters change
    }))
  }
  const handleClearFilters = () => {
    setFilters({
      search: '',
      center_id: '',
      classroom_id: '',
      mode: '',  // Changed from 'all' to empty string
      gender: '',
      abilities: [],
      personal_state: '',
      influence_of_others: '',
      guidance_needs: [],
      interest_topics: [],
      page: 1,
      limit: 20
    })
  }

  const handleViewStudent = (studentId: string) => {
    setSelectedStudentId(studentId)
    setIsDetailModalOpen(true)
  }

  const handleCloseDetailModal = () => {
    setIsDetailModalOpen(false)
    setSelectedStudentId(null)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getModeColor = (mode: string) => {
    return mode === 'classroom' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
  }

  const getAccountTypeColor = (isGroup: boolean) => {
    return isGroup ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-800'
  }

  // Pagination helpers
  const totalPages = studentsData?.total_pages || 0
  const currentPage = filters.page
  const hasNextPage = studentsData?.has_next_page || false
  const hasPreviousPage = studentsData?.has_previous_page || false

  return (
<>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-6 w-6" />
            <div>
              <h1 className="text-2xl font-bold">Estudiantes</h1>
              <p className="text-muted-foreground">
                {studentsData ? `${studentsData.total_count} estudiantes encontrados` : 'Cargando...'}
              </p>
            </div>
          </div>
          <Button onClick={fetchStudents} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualizar
          </Button>        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filtros de Búsqueda
            </CardTitle>
            <CardDescription>
              Utiliza los filtros para encontrar estudiantes específicos
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Basic filters */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Búsqueda</label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Nombre, apellido o usuario..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>              <div>
                <label className="text-sm font-medium mb-2 block">Centro</label>
                <Select value={filters.center_id || "all"} onValueChange={(value) => handleFilterChange('center_id', value === "all" ? "" : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos los centros" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los centros</SelectItem>
                    {centers.map((center) => (
                      <SelectItem key={center.id} value={center.id}>
                        {center.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Aula</label>
                <Select value={filters.classroom_id || "all"} onValueChange={(value) => handleFilterChange('classroom_id', value === "all" ? "" : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todas las aulas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las aulas</SelectItem>
                    {filteredClassrooms.map((classroom) => (
                      <SelectItem key={classroom.id} value={classroom.id}>
                        {classroom.course} - {classroom.group_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Modo</label>
                <Select value={filters.mode || "all"} onValueChange={(value) => handleFilterChange('mode', value === "all" ? "" : value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los modos</SelectItem>
                    <SelectItem value="classroom">Aula</SelectItem>
                    <SelectItem value="free">Libre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Additional form filters */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Género</label>
                <Select value={filters.gender || "all"} onValueChange={(value) => handleFilterChange('gender', value === "all" ? "" : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos los géneros" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los géneros</SelectItem>
                    <SelectItem value="Masculino">Masculino</SelectItem>
                    <SelectItem value="Femenino">Femenino</SelectItem>
                    <SelectItem value="Otro / Prefiero no contestar">Otro / Prefiero no contestar</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Estado Personal</label>
                <Select value={filters.personal_state || "all"} onValueChange={(value) => handleFilterChange('personal_state', value === "all" ? "" : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos los estados" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los estados</SelectItem>
                    <SelectItem value="Motivado">Motivado</SelectItem>
                    <SelectItem value="Desorientado">Desorientado</SelectItem>
                    <SelectItem value="Estresado">Estresado</SelectItem>
                    <SelectItem value="Indiferente">Indiferente</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Influencia de Otros</label>
                <Select value={filters.influence_of_others || "all"} onValueChange={(value) => handleFilterChange('influence_of_others', value === "all" ? "" : value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todas las opciones" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las opciones</SelectItem>
                    <SelectItem value="Mucho">Mucho</SelectItem>
                    <SelectItem value="Poco">Poco</SelectItem>
                    <SelectItem value="Nada">Nada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="outline" onClick={handleClearFilters}>
                Limpiar Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Error Display */}
        {error && (
          <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md border border-red-200">
            {error}
          </div>
        )}

        {/* Students Table */}
        <Card>
          <CardHeader>
            <CardTitle>Lista de Estudiantes</CardTitle>
            <CardDescription>
              Página {currentPage} de {totalPages} - Mostrando {studentsData?.students.length || 0} de {studentsData?.total_count || 0} estudiantes
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center p-8">
                <p>Cargando estudiantes...</p>
              </div>
            ) : studentsData && studentsData.students.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Estudiante</TableHead>
                        <TableHead>Usuario</TableHead>
                        <TableHead>Modo</TableHead>
                        <TableHead>Tipo de Cuenta</TableHead>
                        <TableHead>Centro/Aula</TableHead>
                        <TableHead>Información Adicional</TableHead>
                        <TableHead>Registro</TableHead>
                        <TableHead>Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {studentsData.students.map((student) => (
                        <TableRow key={student.id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">
                                {student.profile.name} {student.profile.last_name}
                              </p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                              {student.username}
                            </code>
                          </TableCell>
                          <TableCell>
                            <Badge className={getModeColor(student.mode)}>
                              {student.mode === 'classroom' ? 'Aula' : 'Libre'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={getAccountTypeColor(student.is_group_account)}>
                              {student.is_group_account ? 'Grupal' : 'Individual'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {student.classroom ? (
                              <div className="text-sm">
                                <p className="font-medium">{student.classroom.center.name}</p>
                                <p className="text-muted-foreground">
                                  {student.classroom.course} - {student.classroom.group_name}
                                </p>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">Sin asignar</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {student.additional_forms?.gender && (
                                <p>Género: {student.additional_forms.gender}</p>
                              )}
                              {student.additional_forms?.personal_state && (
                                <Badge variant="outline" className="text-xs">
                                  {student.additional_forms.personal_state}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {formatDate(student.created_at)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewStudent(student.id)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Ver Detalle
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Mostrando {((currentPage - 1) * filters.limit) + 1} a {Math.min(currentPage * filters.limit, studentsData.total_count)} de {studentsData.total_count} resultados
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleFilterChange('page', currentPage - 1)}
                      disabled={!hasPreviousPage}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Anterior
                    </Button>
                    <span className="text-sm">
                      Página {currentPage} de {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleFilterChange('page', currentPage + 1)}
                      disabled={!hasNextPage}
                    >
                      Siguiente
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center p-8">
                <div className="text-center">
                  <Users className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">No se encontraron estudiantes</p>
                  <p className="text-sm text-muted-foreground">Intenta ajustar los filtros de búsqueda</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Student Detail Modal */}
      <StudentDetailModal
        isOpen={isDetailModalOpen}
        onClose={handleCloseDetailModal}
        studentId={selectedStudentId}
      />
</>
  )
}
