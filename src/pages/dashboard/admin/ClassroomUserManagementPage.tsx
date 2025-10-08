import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select'
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from '@/components/ui/alert-dialog'
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs'
import { toast } from 'sonner'
import { ArrowLeft, UserPlus, UserMinus, Search, Shield, Plus, Minus, Settings } from 'lucide-react'
import { CenterManagementService } from '@/services/center-management.service'
import { StudentAdventureAccessModal } from '@/components/StudentAdventureAccessModal'
import type { 
  Classroom, 
  ClassroomUserAssignment, 
  AvailableStudent,
  ClassroomAccessMode,
  ClassroomAdventureAccess,
  Adventure
} from '@/types/centers'

export default function ClassroomUserManagementPage() {
  const { classroomId } = useParams<{ classroomId: string }>()
  const navigate = useNavigate()
  
  // User management state
  const [classroom, setClassroom] = useState<Classroom | null>(null)
  const [assignedUsers, setAssignedUsers] = useState<ClassroomUserAssignment[]>([])
  const [availableStudents, setAvailableStudents] = useState<AvailableStudent[]>([])
  const [filteredStudents, setFilteredStudents] = useState<AvailableStudent[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  
  // Adventure access state
  const [accessMode, setAccessMode] = useState<ClassroomAccessMode | null>(null)
  const [allAdventures, setAllAdventures] = useState<Adventure[]>([])
  const [classroomAdventures, setClassroomAdventures] = useState<ClassroomAdventureAccess[]>([])
  const [adventureSearchTerm, setAdventureSearchTerm] = useState('')
  const [filteredAdventures, setFilteredAdventures] = useState<Adventure[]>([])
  
  // Loading and modal state
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [assigningStudentId, setAssigningStudentId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('users')
  
  // Individual adventure access modal state
  const [isIndividualAccessModalOpen, setIsIndividualAccessModalOpen] = useState(false)
  const [selectedStudentForAccess, setSelectedStudentForAccess] = useState<ClassroomUserAssignment | null>(null)

  const centerService = new CenterManagementService()

  useEffect(() => {
    if (classroomId) {
      fetchClassroomData()
      fetchAssignedUsers()
      fetchAvailableStudents()
      fetchAdventureData()
    }
  }, [classroomId])

  useEffect(() => {
    const filtered = availableStudents.filter(student =>
      student.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.profile.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.profile.last_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredStudents(filtered)
  }, [availableStudents, searchTerm])
  useEffect(() => {
    if (allAdventures.length > 0) {
      const filtered = allAdventures.filter(adventure =>
        adventure.name.toLowerCase().includes(adventureSearchTerm.toLowerCase()) ||
        adventure.world?.name.toLowerCase().includes(adventureSearchTerm.toLowerCase())
      )
      setFilteredAdventures(filtered)
    }
  }, [allAdventures, adventureSearchTerm])

  const fetchClassroomData = async () => {
    if (!classroomId) return

    try {
      const result = await centerService.getAllClassrooms()
      if (result.error) {
        setError(result.error)
      } else {
        const foundClassroom = result.data?.find(c => c.id === classroomId)
        if (foundClassroom) {
          setClassroom(foundClassroom)
        } else {
          setError('Aula no encontrada')
        }
      }
    } catch (err) {
      setError('Error al cargar los datos del aula')
    }
  }

  const fetchAssignedUsers = async () => {
    if (!classroomId) return

    try {
      const result = await centerService.getClassroomUsers(classroomId)
      if (result.error) {
        setError(result.error)
      } else {
        setAssignedUsers(result.data || [])
      }
    } catch (err) {
      setError('Error al cargar los usuarios asignados')
    }
  }

  const fetchAvailableStudents = async () => {
    if (!classroomId) return

    try {
      const result = await centerService.getStudentsNotInClassroom(classroomId)
      if (result.error) {
        setError(result.error)
      } else {
        setAvailableStudents(result.data || [])
      }
    } catch (err) {
      setError('Error al cargar los estudiantes disponibles')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchAdventureData = async () => {
    if (!classroomId) return

    try {
      // Fetch all adventures
      const adventuresResult = await centerService.getAllAdventures()
      if (adventuresResult.error) {
        setError(adventuresResult.error)
        return
      }
      setAllAdventures(adventuresResult.data || [])

      // Fetch classroom access mode
      const accessModeResult = await centerService.getClassroomAccessMode(classroomId)
      if (accessModeResult.error) {
        setError(accessModeResult.error)
        return
      }
      setAccessMode(accessModeResult.data)

      // Fetch classroom adventure access
      const accessResult = await centerService.getClassroomAdventureAccess(classroomId)
      if (accessResult.error) {
        setError(accessResult.error)
        return
      }
      setClassroomAdventures(accessResult.data || [])
    } catch (err) {
      setError('Error al cargar los datos de aventuras')
    }
  }

  const handleAssignUser = async (studentId: string, studentName: string) => {
    if (!studentId || !classroomId) return

    setAssigningStudentId(studentId)
    try {
      const result = await centerService.assignStudentToClassroom({
        classroom_id: classroomId,
        student_id: studentId
      })

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success(`${studentName} asignado correctamente`)
        await fetchAssignedUsers()
        await fetchAvailableStudents()
      }
    } catch (err) {
      toast.error('Error al asignar el estudiante')
    } finally {
      setAssigningStudentId(null)
    }
  }

  const handleRemoveUser = async (studentId: string, username: string) => {
    if (!classroomId) return

    if (!confirm(`¿Estás seguro de que quieres remover a ${username} de esta aula?`)) {
      return
    }

    try {
      const result = await centerService.removeStudentFromClassroom(classroomId, studentId)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Estudiante removido correctamente')
        await fetchAssignedUsers()
        await fetchAvailableStudents()
      }
    } catch (err) {
      toast.error('Error al remover el estudiante')
    }
  }

  const handleOpenIndividualAccess = (student: ClassroomUserAssignment) => {
    setSelectedStudentForAccess(student)
    setIsIndividualAccessModalOpen(true)
  }

  const handleCloseIndividualAccess = () => {
    setIsIndividualAccessModalOpen(false)
    setSelectedStudentForAccess(null)
  }

  const handleAccessModeChange = async (mode: string) => {
    if (!classroomId) return

    // Show warning if changing from one restricted mode to another
    const currentMode = accessMode?.mode
    if (currentMode && currentMode !== 'full_access' && mode !== 'full_access' && currentMode !== mode) {
      toast.info('Las reglas de acceso anteriores se eliminarán al cambiar de modo')
    }

    try {
      const result = await centerService.setClassroomAccessMode(classroomId, mode as 'full_access' | 'whitelist' | 'blacklist')

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Modo de acceso actualizado')
        await fetchAdventureData()
      }
    } catch (err) {
      toast.error('Error al actualizar el modo de acceso')
    }
  }
  const handleAddAdventure = async (adventureId: string) => {
    if (!classroomId || !accessMode) return

    const accessType = accessMode.mode === 'whitelist' ? 'allowed' : 'restricted'

    try {
      const result = await centerService.addClassroomAdventureAccess({
        classroom_id: classroomId,
        adventure_id: adventureId,
        access_type: accessType
      })

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Aventura agregada correctamente')
        await fetchAdventureData()
      }
    } catch (err) {
      toast.error('Error al agregar la aventura')
    }
  }

  const handleRemoveAdventure = async (adventureId: string) => {
    if (!classroomId) return

    try {
      const result = await centerService.removeClassroomAdventureAccess(classroomId, adventureId)

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Aventura removida correctamente')
        await fetchAdventureData()
      }
    } catch (err) {
      toast.error('Error al remover la aventura')
    }
  }

  const getAccessStatusForAdventure = (adventureId: string) => {
    if (!accessMode) return null
    
    const adventureRule = classroomAdventures.find(ca => ca.adventure_id === adventureId)
    
    if (accessMode.mode === 'full_access') {
      return 'full_access'
    } else if (accessMode.mode === 'whitelist') {
      // En whitelist: solo permitido si tiene regla 'allowed'
      return (adventureRule && adventureRule.access_type === 'allowed') ? 'allowed' : 'denied'
    } else if (accessMode.mode === 'blacklist') {
      // En blacklist: denegado solo si tiene regla 'restricted'
      return (adventureRule && adventureRule.access_type === 'restricted') ? 'denied' : 'allowed'
    }
    
    return null
  }

  const getAvailableAdventures = () => {
    if (!accessMode) return []
    
    if (accessMode.mode === 'whitelist') {
      // Show adventures not marked as 'allowed'
      return filteredAdventures.filter(adventure => 
        !classroomAdventures.some(ca => ca.adventure_id === adventure.id && ca.access_type === 'allowed')
      )
    } else if (accessMode.mode === 'blacklist') {
      // Show adventures not marked as 'restricted'
      return filteredAdventures.filter(adventure => 
        !classroomAdventures.some(ca => ca.adventure_id === adventure.id && ca.access_type === 'restricted')
      )
    }
    
    return []
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  if (!classroom) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="text-center">
          <p className="text-red-600 mb-4">Aula no encontrada</p>
          <Button onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Volver a Aulas
        </Button>
      </div>

      {error && (
        <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Información del aula */}
      <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
        <h2 className="text-lg font-semibold mb-2">Información del Aula</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="font-medium text-muted-foreground">Centro:</span>
            <p>{classroom.center?.name}</p>
          </div>
          <div>
            <span className="font-medium text-muted-foreground">Curso:</span>
            <p>{classroom.course}</p>
          </div>
          <div>
            <span className="font-medium text-muted-foreground">Grupo:</span>
            <p>{classroom.group_name}</p>
          </div>
          <div>
            <span className="font-medium text-muted-foreground">Etapa:</span>
            <p>{classroom.educational_stage}</p>
          </div>
        </div>
      </div>

      {/* Tabs for Users and Adventure Access */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="users">
            <UserPlus className="h-4 w-4 mr-2" />
            Gestión de Usuarios ({assignedUsers.length})
          </TabsTrigger>
          <TabsTrigger value="adventures">
            <Shield className="h-4 w-4 mr-2" />
            Acceso a Aventuras
          </TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-6">
          {/* Lista de usuarios asignados */}
          <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
            <div className="p-4 sm:p-6">
              <h2 className="text-xl font-semibold mb-4">
                Estudiantes Asignados ({assignedUsers.length})
              </h2>
              
              {assignedUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No hay estudiantes asignados a esta aula
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="py-3 px-4 text-left font-medium">Nombre</th>
                        <th className="py-3 px-4 text-left font-medium">Usuario</th>
                        <th className="py-3 px-4 text-left font-medium">Tipo Cuenta</th>
                        <th className="py-3 px-4 text-left font-medium">Fecha Asignación</th>
                        <th className="py-3 px-4 text-left font-medium">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignedUsers.map((assignment) => (
                        <tr key={assignment.id} className="border-b hover:bg-muted/50">
                          <td className="py-3 px-4 font-medium">
                            {assignment.student?.profile?.name} {assignment.student?.profile?.last_name}
                          </td>
                          <td className="py-3 px-4">{assignment.student?.username}</td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                              assignment.student?.is_group_account 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-blue-100 text-blue-800'
                            }`}>
                              {assignment.student?.is_group_account ? 'Cuenta Grupal' : 'Individual'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {new Date(assignment.assigned_at).toLocaleDateString()}
                          </td>                            <td className="py-3 px-4">
                            <div className="flex gap-2">
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleOpenIndividualAccess(assignment)}
                                title="Gestionar acceso individual a aventuras"
                              >
                                <Settings className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="destructive" size="sm">
                                    <UserMinus className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>¿Remover estudiante?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      ¿Estás seguro de que quieres remover a {assignment.student?.username} de esta aula?
                                      Esta acción no se puede deshacer.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleRemoveUser(assignment.student_id, assignment.student?.username || '')}
                                    >
                                      Remover
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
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

          {/* Estudiantes disponibles para asignar */}
          {availableStudents.length > 0 ? (
            <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
              <div className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold">
                    Asignar Estudiantes ({filteredStudents.length} disponibles)
                  </h2>
                  <div className="w-full sm:w-auto max-w-md">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="search"
                        placeholder="Buscar estudiantes..."
                        className="pl-8"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                
                <p className="text-sm text-muted-foreground mb-4">
                  Haz clic en "Asignar" para agregar un estudiante a esta aula. Solo se muestran estudiantes en modo "aula" que no están asignados a esta aula.
                </p>
                
                {filteredStudents.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">
                    {searchTerm ? 'No se encontraron estudiantes que coincidan con la búsqueda' : 'No hay estudiantes disponibles para asignar'}
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {filteredStudents.map((student) => (
                      <div key={student.id} className="flex items-center justify-between p-3 border rounded-md">
                        <div>
                          <p className="font-medium">
                            {student.profile.name} {student.profile.last_name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Usuario: {student.username}
                            {student.is_group_account && ' (Cuenta grupal)'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                            Modo aula
                          </span>
                          <Button
                            size="sm"
                            onClick={() => handleAssignUser(student.id, `${student.profile.name} ${student.profile.last_name}`)}
                            disabled={assigningStudentId === student.id}
                          >
                            <UserPlus className="h-4 w-4 mr-1" />
                            {assigningStudentId === student.id ? 'Asignando...' : 'Asignar'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
              <div className="p-4 sm:p-6">
                <h2 className="text-xl font-semibold mb-4">
                  Asignar Estudiantes
                </h2>
                <div className="text-center py-8 text-muted-foreground">
                  No hay estudiantes disponibles para asignar a esta aula
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        {/* Adventures Tab */}
        <TabsContent value="adventures" className="space-y-6">
          {/* Access Mode Selector */}
          <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
            <h2 className="text-lg font-semibold mb-4">Modo de Acceso a Aventuras</h2>
            <div className="space-y-4">
              <Select 
                value={accessMode?.mode || 'full_access'} 
                onValueChange={handleAccessModeChange}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Selecciona el modo de acceso" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_access">
                    Acceso completo - Todas las aventuras disponibles
                  </SelectItem>
                  <SelectItem value="whitelist">
                    Lista blanca - Solo aventuras seleccionadas
                  </SelectItem>
                  <SelectItem value="blacklist">
                    Lista negra - Todas excepto las bloqueadas
                  </SelectItem>
                </SelectContent>
              </Select>
                <div className="text-sm text-muted-foreground">
                {accessMode?.mode === 'full_access' && 
                  'Los estudiantes tienen acceso a todas las aventuras disponibles.'
                }
                {accessMode?.mode === 'whitelist' && 
                  'Los estudiantes solo pueden acceder a las aventuras que agregues a la lista.'
                }
                {accessMode?.mode === 'blacklist' && 
                  'Los estudiantes pueden acceder a todas las aventuras excepto las que agregues a la lista.'
                }
              </div>
            </div>
          </div>

          {/* Adventure Management */}
          {accessMode && accessMode.mode !== 'full_access' && (
            <>                {/* Configured Adventures */}
              <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
                <div className="p-4 sm:p-6">
                  <h2 className="text-xl font-semibold mb-4">
                    Aventuras {accessMode.mode === 'whitelist' ? 'Permitidas' : 'Bloqueadas'} ({
                      classroomAdventures.filter(ca => 
                        accessMode.mode === 'whitelist' ? ca.access_type === 'allowed' : ca.access_type === 'restricted'
                      ).length
                    })
                  </h2>
                  
                  {classroomAdventures.filter(ca => 
                    accessMode.mode === 'whitelist' ? ca.access_type === 'allowed' : ca.access_type === 'restricted'
                  ).length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No hay aventuras {accessMode.mode === 'whitelist' ? 'permitidas' : 'bloqueadas'}
                    </div>
                  ) : (
                    <div className="grid gap-3">
                      {classroomAdventures
                        .filter(ca => 
                          accessMode.mode === 'whitelist' ? ca.access_type === 'allowed' : ca.access_type === 'restricted'
                        )
                        .map((ca) => {
                        const adventure = allAdventures.find(a => a.id === ca.adventure_id)
                        if (!adventure) return null
                        return (
                          <div key={ca.id} className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <p className="font-medium">{adventure.name}</p>
                              <p className="text-sm text-muted-foreground">
                                Mundo: {adventure.world?.name}
                              </p>
                            </div>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleRemoveAdventure(adventure.id)}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Available Adventures */}
              <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
                <div className="p-4 sm:p-6">
                  <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
                    <h2 className="text-xl font-semibold">
                      Aventuras Disponibles ({getAvailableAdventures().length})
                    </h2>
                    <div className="w-full sm:w-auto max-w-md">
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          type="search"
                          placeholder="Buscar aventuras..."
                          className="pl-8"
                          value={adventureSearchTerm}
                          onChange={(e) => setAdventureSearchTerm(e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  
                  {getAvailableAdventures().length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      {adventureSearchTerm ? 'No se encontraron aventuras que coincidan con la búsqueda' : 'No hay aventuras disponibles para agregar'}
                    </div>
                  ) : (
                    <div className="grid gap-3">                        {getAvailableAdventures().map((adventure) => (
                          <div key={adventure.id} className="flex items-center justify-between p-3 border rounded-md">
                            <div>
                              <p className="font-medium">{adventure.name}</p>
                              <p className="text-sm text-muted-foreground">
                                Mundo: {adventure.world?.name}
                              </p>
                            </div>
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleAddAdventure(adventure.id)}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Adventure Access Preview */}
            <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
              <div className="p-4 sm:p-6">
                <h2 className="text-xl font-semibold mb-4">Vista Previa del Acceso</h2>
                <p className="text-sm text-muted-foreground mb-4">
                  Así se verá el acceso a aventuras para los estudiantes de esta aula:
                </p>
                
                <div className="grid gap-2 max-h-60 overflow-y-auto">
                  {allAdventures.map((adventure) => {
                    const status = getAccessStatusForAdventure(adventure.id)
                    const isAccessible = status === 'full_access' || status === 'allowed'
                      return (
                      <div key={adventure.id} className="flex items-center justify-between p-2 border rounded text-sm">
                        <div>
                          <span className="font-medium">{adventure.name}</span>
                          <span className="text-muted-foreground ml-2">({adventure.world?.name})</span>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          isAccessible 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {isAccessible ? 'Accesible' : 'Bloqueada'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </TabsContent>
      </Tabs>
      {/* Student Adventure Access Modal */}
      <StudentAdventureAccessModal
        isOpen={isIndividualAccessModalOpen}
        onClose={handleCloseIndividualAccess}
        student={selectedStudentForAccess}
      />
    </div>
  )
}