import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Plus, Search, School, Building, BookOpen, Edit, Users } from 'lucide-react'
import { CenterManagementService } from '@/services/center-management.service'
import { Classroom, CreateClassroomData, Center, EDUCATIONAL_STAGES, EducationalStage } from '@/types/centers'

export default function AdminClassroomsPage() {
  const { isLoading } = useAuth()
  const navigate = useNavigate()
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [centers, setCenters] = useState<Center[]>([])
  const [filteredClassrooms, setFilteredClassrooms] = useState<Classroom[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCenterFilter, setSelectedCenterFilter] = useState<string>('')
  const [isLoadingClassrooms, setIsLoadingClassrooms] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingClassroom, setEditingClassroom] = useState<Classroom | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Form state
  const [formData, setFormData] = useState<CreateClassroomData>({
    center_id: '',
    course: '',
    group_name: '',
    educational_stage: 'eso'
  })

  const centerService = new CenterManagementService()

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    // Filtrar aulas basado en el término de búsqueda y centro seleccionado
    let filtered = classrooms

    if (searchTerm) {
      filtered = filtered.filter(classroom => {
        const center = centers.find(c => c.id === classroom.center_id)
        return (
          classroom.course.toLowerCase().includes(searchTerm.toLowerCase()) ||
          classroom.group_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          center?.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
      })
    }

    if (selectedCenterFilter) {
      filtered = filtered.filter(classroom => classroom.center_id === selectedCenterFilter)
    }

    setFilteredClassrooms(filtered)
  }, [classrooms, centers, searchTerm, selectedCenterFilter])

  const fetchData = async () => {
    setIsLoadingClassrooms(true)
    try {
      // Fetch both classrooms and centers
      const [classroomsResult, centersResult] = await Promise.all([
        centerService.getAllClassrooms(),
        centerService.getAllCenters()
      ])

      if (classroomsResult.error) {
        setError(classroomsResult.error)
      } else {
        setClassrooms(classroomsResult.data || [])
      }

      if (centersResult.error) {
        setError(centersResult.error)
      } else {
        setCenters(centersResult.data || [])
      }
    } catch (err) {
      setError('Error al cargar los datos')
    } finally {
      setIsLoadingClassrooms(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      let result
      if (editingClassroom) {
        result = await centerService.updateClassroom(editingClassroom.id, formData)
      } else {
        result = await centerService.createClassroom(formData)
      }

      if (result.error) {
        setError(result.error)
      } else {
        setSuccessMessage(editingClassroom ? 'Aula actualizada correctamente' : 'Aula creada correctamente')
        setIsModalOpen(false)
        resetForm()
        await fetchData()
      }
    } catch (err) {
      setError('Error al guardar el aula')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = (classroom: Classroom) => {
    setEditingClassroom(classroom)
    setFormData({
      center_id: classroom.center_id,
      course: classroom.course,
      group_name: classroom.group_name,
      educational_stage: classroom.educational_stage
    })
    setIsModalOpen(true)
  }

  const resetForm = () => {
    setFormData({
      center_id: '',
      course: '',
      group_name: '',
      educational_stage: 'eso'
    })
    setEditingClassroom(null)
    setError(null)
  }

  const openCreateModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  const getCenterName = (centerId: string) => {
    const center = centers.find(c => c.id === centerId)
    return center?.name || 'Centro no encontrado'
  }

  if (isLoading || isLoadingClassrooms) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Título */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Gestión de Aulas</h1>
        <p className="text-muted-foreground">
          Administra las aulas del centro educativo
        </p>
      </div>

      {/* Modal de crear/editar */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingClassroom ? 'Editar Aula' : 'Crear Nueva Aula'}
            </DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Centro *
              </label>
              <select
                value={formData.center_id}
                onChange={(e) => setFormData({ ...formData, center_id: e.target.value })}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                <option value="">Seleccionar centro</option>
                {centers.map(center => (
                  <option key={center.id} value={center.id}>
                    {center.name} - {center.locality}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Curso *
              </label>
              <Input
                value={formData.course}
                onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                placeholder="Ej: 1º, 2º, 3º, 4º"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Grupo *
              </label>
              <Input
                value={formData.group_name}
                onChange={(e) => setFormData({ ...formData, group_name: e.target.value })}
                placeholder="Ej: A, B, C"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Etapa educativa *
              </label>
              <select
                value={formData.educational_stage}
                onChange={(e) => setFormData({ ...formData, educational_stage: e.target.value as EducationalStage })}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                required
              >
                {Object.entries(EDUCATIONAL_STAGES).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Guardando...' : editingClassroom ? 'Actualizar' : 'Crear'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Mensajes */}
      {successMessage && (
        <div className="text-sm text-green-600 bg-green-50 p-3 rounded-md">
          {successMessage}
          <button
            onClick={() => setSuccessMessage(null)}
            className="ml-2 text-green-800 hover:text-green-900"
          >
            ×
          </button>
        </div>
      )}

      {error && !isModalOpen && (
        <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-2 text-red-800 hover:text-red-900"
          >
            ×
          </button>
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar aula..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
        <div className="sm:w-48">
          <select
            value={selectedCenterFilter}
            onChange={(e) => setSelectedCenterFilter(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">Todos los centros</option>
            {centers.map(center => (
              <option key={center.id} value={center.id}>
                {center.name}
              </option>
            ))}
          </select>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4 mr-2" />
          Nueva aula
        </Button>
      </div>

      {/* Tabla de aulas */}
      <div className="bg-card rounded-lg border">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Aula
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Centro
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Etapa educativa
                </th>
                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredClassrooms.length === 0 ? (
                <tr>
                  <td colSpan={4} className="h-24 text-center text-muted-foreground">
                    {searchTerm ? 'No se encontraron aulas que coincidan con la búsqueda' : 'No hay aulas registradas'}
                  </td>
                </tr>
              ) : (
                filteredClassrooms.map((classroom) => (
                  <tr key={classroom.id} className="border-b transition-colors hover:bg-muted/50">
                    <td className="p-4">
                      <div className="font-medium">
                        {classroom.course} {classroom.group_name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Creada el {new Date(classroom.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-medium">
                        {getCenterName(classroom.center_id)}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {centers.find(c => c.id === classroom.center_id)?.locality}
                      </div>
                    </td>
                    <td className="p-4">
                      <Badge 
                        variant={
                          classroom.educational_stage === 'eso' ? 'default' :
                          classroom.educational_stage === 'bachillerato' ? 'secondary' :
                          classroom.educational_stage === 'fp_basico' ? 'outline' :
                          classroom.educational_stage === 'fp_medio' ? 'destructive' :
                          'default'
                        }
                      >
                        {EDUCATIONAL_STAGES[classroom.educational_stage as EducationalStage]}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(classroom)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigate(`/dashboard/admin/classrooms/${classroom.id}/users`)}
                          title="Gestionar usuarios"
                        >
                          <Users className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Estadísticas básicas */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
          <div className="flex items-center gap-2">
            <School className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-medium text-muted-foreground">Total Aulas</h3>
          </div>
          <p className="text-2xl font-bold mt-2">{classrooms.length}</p>
        </div>
        
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4 text-secondary" />
            <h3 className="text-sm font-medium text-muted-foreground">Centros</h3>
          </div>
          <p className="text-2xl font-bold mt-2">{centers.length}</p>
        </div>

        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-medium text-muted-foreground">ESO</h3>
          </div>
          <p className="text-2xl font-bold mt-2">{classrooms.filter(c => c.educational_stage === 'eso').length}</p>
        </div>

        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-green-600" />
            <h3 className="text-sm font-medium text-muted-foreground">Bachillerato</h3>
          </div>
          <p className="text-2xl font-bold mt-2">{classrooms.filter(c => c.educational_stage === 'bachillerato').length}</p>
        </div>
      </div>
    </div>
  )
}
