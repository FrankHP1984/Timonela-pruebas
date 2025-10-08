import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus, Edit, Trash2, Search, Users } from 'lucide-react'
import { CenterManagementService } from '@/services/center-management.service'
import { Center, Classroom, CreateClassroomData, EDUCATIONAL_STAGES, EducationalStage } from '@/types/centers'

export default function ClassroomManagementPage() {
  const { isLoading } = useAuth()
  const [centers, setCenters] = useState<Center[]>([])
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [filteredClassrooms, setFilteredClassrooms] = useState<Classroom[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCenterFilter, setSelectedCenterFilter] = useState<string>('')
  const [isLoadingData, setIsLoadingData] = useState(true)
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
      filtered = filtered.filter(classroom =>
        classroom.course.toLowerCase().includes(searchTerm.toLowerCase()) ||
        classroom.group_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        classroom.center?.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (selectedCenterFilter) {
      filtered = filtered.filter(classroom => classroom.center_id === selectedCenterFilter)
    }

    setFilteredClassrooms(filtered)
  }, [classrooms, searchTerm, selectedCenterFilter])

  const fetchData = async () => {
    setIsLoadingData(true)
    try {
      const [centersResult, classroomsResult] = await Promise.all([
        centerService.getAllCenters(),
        centerService.getAllClassrooms()
      ])

      if (centersResult.error) {
        setError(centersResult.error)
      } else {
        setCenters(centersResult.data || [])
      }

      if (classroomsResult.error) {
        setError(classroomsResult.error)
      } else {
        setClassrooms(classroomsResult.data || [])
      }
    } catch (err) {
      setError('Error al cargar los datos')
    } finally {
      setIsLoadingData(false)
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

  const handleDelete = async (classroom: Classroom) => {
    if (!confirm(`¿Estás seguro de que quieres eliminar el aula "${classroom.course} ${classroom.group_name}"?`)) {
      return
    }

    try {
      const result = await centerService.deleteClassroom(classroom.id)
      if (result.error) {
        setError(result.error)
      } else {
        setSuccessMessage('Aula eliminada correctamente')
        await fetchData()
      }
    } catch (err) {
      setError('Error al eliminar el aula')
    }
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

  if (isLoading || isLoadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header con filtros y botón crear */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <div className="w-full sm:w-auto flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar aulas..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateModal} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                Crear Aula
              </Button>
            </DialogTrigger>
            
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
                    {centers.map((center) => (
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
                  <Input                      value={formData.group_name}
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
        </div>

        {/* Filtro por centro */}
        <div className="w-full max-w-md">
          <select
            value={selectedCenterFilter}
            onChange={(e) => setSelectedCenterFilter(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">Todos los centros</option>
            {centers.map((center) => (
              <option key={center.id} value={center.id}>
                {center.name} - {center.locality}
              </option>
            ))}
          </select>
        </div>
      </div>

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

      {/* Lista de aulas */}
      <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
        <div className="p-4 sm:p-6">
          <h2 className="text-xl font-semibold mb-4">
            Aulas Registradas ({filteredClassrooms.length})
          </h2>
          
          {filteredClassrooms.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm || selectedCenterFilter ? 'No se encontraron aulas que coincidan con los filtros' : 'No hay aulas registradas'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-3 px-4 text-left font-medium">Centro</th>
                    <th className="py-3 px-4 text-left font-medium">Curso</th>
                    <th className="py-3 px-4 text-left font-medium">Grupo</th>
                    <th className="py-3 px-4 text-left font-medium">Etapa</th>
                    <th className="py-3 px-4 text-left font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClassrooms.map((classroom) => (
                    <tr key={classroom.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4">
                        <div>
                          <div className="font-medium">{classroom.center?.name}</div>
                          <div className="text-xs text-muted-foreground">{classroom.center?.locality}</div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-medium">{classroom.course}</td>
                      <td className="py-3 px-4 font-medium">{classroom.group_name}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${(() => {
                          switch (classroom.educational_stage) {
                            case 'eso':
                              return 'bg-blue-100 text-blue-800';
                            case 'bachillerato':
                              return 'bg-green-100 text-green-800';
                            case 'fp_basico':
                              return 'bg-yellow-100 text-yellow-800';
                            case 'fp_medio':
                              return 'bg-orange-100 text-orange-800';
                            case 'fp_superior':
                              return 'bg-purple-100 text-purple-800';
                            default:
                              return 'bg-gray-100 text-gray-800';
                          }
                        })()}`}>
                          {EDUCATIONAL_STAGES[classroom.educational_stage]}
                        </span>
                      </td>                        <td className="py-3 px-4">
                        <div className="flex gap-2">                            <Link
                            to={`/dashboard/superadmin/classroom/${classroom.id}/users`}
                            className="text-blue-600 hover:text-blue-800 p-1"
                            title="Gestionar Usuarios"
                          >
                            <Users className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => handleEdit(classroom)}
                            className="text-primary hover:text-primary/80 p-1"
                            title="Editar"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(classroom)}
                            className="text-red-600 hover:text-red-800 p-1"
                            title="Eliminar"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
