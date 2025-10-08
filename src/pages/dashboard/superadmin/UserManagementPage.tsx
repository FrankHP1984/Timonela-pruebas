import { useState, useEffect } from 'react'
import { UserManagementService } from '@/services/user-management.service'
import RoleInfoComponent from './RoleInfoComponent'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'

type UserRole = 'superadmin' | 'admin' | 'student'

type User = {
  id: string
  name: string
  last_name: string
  role: UserRole
  username: string
  created_at: string
  updated_at: string
  is_classroom_mode?: boolean
  is_group_mode?: boolean
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [newRole, setNewRole] = useState<UserRole>('student')
  const [newUsername, setNewUsername] = useState('')
  const [isUpdating, setIsUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10)

  // Estados para el modal de modo de estudiante
  const [selectedStudentForMode, setSelectedStudentForMode] = useState<User | null>(null)
  const [isClassroomMode, setIsClassroomMode] = useState(false)
  const [isGroupMode, setIsGroupMode] = useState(false)
  const [isUpdatingMode, setIsUpdatingMode] = useState(false)

  const userManagementService = new UserManagementService()

  const fetchUsers = async (page: number, search: string) => {
    try {
      setError(null)
      const { data, error: fetchError } = await userManagementService.getUsersByPage(page, pageSize, search || null)
      if (fetchError) throw fetchError
      setUsers(data || [])
    } catch (err: any) {
      console.error('Error al cargar usuarios:', err)
      setError('No se pudieron cargar los usuarios. Por favor, intenta de nuevo.')
    } finally {
      setIsLoadingUsers(false)
    }
  }

  useEffect(() => {
    fetchUsers(currentPage, searchTerm)
  }, [currentPage, searchTerm])
  const handleChangeRole = async () => {
    if (!selectedUser || !newRole) return

    try {
      setIsUpdating(true)
      setError(null)
      setSuccessMessage(null)

      const { error } = await userManagementService.changeUserRole(
        selectedUser.id,
        newRole,
        newUsername
      )

      if (error) throw error

      await fetchUsers(currentPage, searchTerm)
      setSuccessMessage(`Rol de usuario actualizado correctamente a ${newRole}`)
      setSelectedUser(null)
      setNewRole('student')
      setNewUsername('')

    } catch (err: any) {
      console.error('Error al cambiar rol:', err)
      setError(err.message || 'Error al cambiar el rol del usuario')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleChangeStudentMode = async () => {
    if (!selectedStudentForMode) return

    try {
      setIsUpdatingMode(true)
      setError(null)
      setSuccessMessage(null)

      const { error } = await userManagementService.changeStudentMode(
        selectedStudentForMode.id,
        isClassroomMode,
        isGroupMode
      )

      if (error) throw error

      await fetchUsers(currentPage, searchTerm)

      let modeDescription = 'Usuario libre'
      if (isClassroomMode && isGroupMode) {
        modeDescription = 'Modo aula grupal'
      } else if (isClassroomMode) {
        modeDescription = 'Modo aula individual'
      }

      setSuccessMessage(`Modo de estudiante actualizado correctamente a: ${modeDescription}`)
      setSelectedStudentForMode(null)
      setIsClassroomMode(false)
      setIsGroupMode(false)

    } catch (err: any) {
      console.error('Error al cambiar modo de estudiante:', err)
      setError(err.message || 'Error al cambiar el modo del estudiante')    } finally {
      setIsUpdatingMode(false)
    }
  }

  if (isLoadingUsers) {
    return (
      <div className="flex items-center justify-center p-8">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Mensajes de error o éxito */}
      {error && (
        <div className="bg-destructive/15 text-destructive p-4 rounded-md">
          {error}
        </div>
      )}

      {successMessage && (
        <div className="bg-green-100 text-green-800 p-4 rounded-md">
          {successMessage}
        </div>
      )}

      {/* Barra de búsqueda */}
      <div className="flex items-center">
        <Input
          type="search"
          placeholder="Buscar por nombre, apellido o usuario..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value)
            setCurrentPage(1)
          }}
          className="max-w-md w-full"
        />
      </div>

      {/* Tabla de usuarios */}
      <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
        <div className="p-4 sm:p-6">
          <h2 className="text-xl font-semibold mb-4">Usuarios del Sistema</h2>

          {isLoadingUsers ? (
            <p>Cargando usuarios...</p>
          ) : users.length === 0 ? (
            <p>No hay usuarios para mostrar.</p>
          ) : (
            <div className="space-y-4">
              <ScrollArea className="w-full">
                <div className="min-w-full overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="py-3 px-4 text-left font-medium">Nombre</th>
                        <th className="py-3 px-4 text-left font-medium hidden sm:table-cell">Usuario</th>
                        <th className="py-3 px-4 text-left font-medium">Rol</th>
                        <th className="py-3 px-4 text-left font-medium hidden lg:table-cell">Modo</th>
                        <th className="py-3 px-4 text-left font-medium hidden md:table-cell">Fecha</th>
                        <th className="py-3 px-4 text-left font-medium">Acciones</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id} className="border-b hover:bg-muted/50">
                          <td className="py-3 px-4 align-middle">{user.name} {user.last_name}</td>
                          <td className="py-3 px-4 align-middle hidden sm:table-cell">{user.username}</td>
                          <td className="py-3 px-4 align-middle">
                            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${user.role === 'superadmin'
                              ? 'bg-blue-100 text-blue-800'
                              : user.role === 'admin'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                              }`}>
                              {user.role === 'superadmin' ? 'SuperAdmin' : user.role === 'admin' ? 'Admin' : 'Estudiante'}
                            </span>
                          </td>
                          <td className="py-3 px-4 align-middle hidden lg:table-cell">
                            {user.role === 'student' ? (
                              <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${user.is_classroom_mode && user.is_group_mode
                                ? 'bg-purple-100 text-purple-800'
                                : user.is_classroom_mode
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-green-100 text-green-800'
                                }`}>
                                {user.is_classroom_mode && user.is_group_mode
                                  ? 'Aula Grupal'
                                  : user.is_classroom_mode
                                    ? 'Aula Individual'
                                    : 'Libre'}
                              </span>
                            ) : (
                              <span className="text-gray-400 text-xs">-</span>
                            )}
                          </td>
                          <td className="py-3 px-4 align-middle hidden md:table-cell">
                            {new Date(user.created_at).toLocaleDateString()}
                          </td>                            <td className="py-3 px-4 align-middle">
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setSelectedUser(user)
                                  setNewRole(user.role)
                                  setNewUsername(user.username)
                                }}
                                className="text-primary hover:underline text-sm font-medium"
                              >
                                Editar
                              </button>
                              {user.role === 'student' && (
                                <button
                                  onClick={() => {
                                    setSelectedStudentForMode(user)
                                    setIsClassroomMode(user.is_classroom_mode || false)
                                    setIsGroupMode(user.is_group_mode || false)
                                  }}
                                  className="text-blue-600 hover:underline text-sm font-medium"
                                >
                                  Cambiar Modo
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ScrollArea>

              {/* Controles de paginación */}
              <div className="flex justify-center items-center gap-2 py-4">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm border rounded-md hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Anterior
                </button>
                <span className="text-sm">
                  Página {currentPage}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => prev + 1)}
                  disabled={users.length < pageSize}
                  className="px-3 py-2 text-sm border rounded-md hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Siguiente
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Componente de información de roles */}
      <RoleInfoComponent />        {/* Modal para cambiar rol */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-md p-6">
            <h3 className="text-lg font-semibold mb-4">Cambiar rol de usuario</h3>
            <p className="mb-4 text-sm">Usuario: <strong>{selectedUser.name} {selectedUser.last_name}</strong></p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Nombre de usuario</label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  className="w-full p-2 text-sm border rounded-md"
                  placeholder="Nombre de usuario"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Rol</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as UserRole)}
                  className="w-full p-2 text-sm border rounded-md"                  >
                  <option value="student">Estudiante</option>
                  <option value="admin">Administrador</option>
                  <option value="superadmin">SuperAdministrador</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => {
                  setSelectedUser(null)
                  setNewRole('student')
                  setNewUsername('')
                }}
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
                disabled={isUpdating}
              >
                Cancelar
              </button>
              <button
                onClick={handleChangeRole}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
                disabled={isUpdating}
              >
                {isUpdating ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para cambiar modo de estudiante */}
      {selectedStudentForMode && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-background rounded-lg shadow-lg w-full max-w-md p-6">
            <h3 className="text-lg font-semibold mb-4">Cambiar modo de estudiante</h3>
            <p className="mb-4 text-sm">
              Estudiante: <strong>{selectedStudentForMode.name} {selectedStudentForMode.last_name}</strong>
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Modo de estudiante</label>
                <div className="space-y-3">
                  <div className="flex items-center">
                    <input
                      type="radio"
                      id="free-mode"
                      name="student-mode"
                      checked={!isClassroomMode}
                      onChange={() => {
                        setIsClassroomMode(false)
                        setIsGroupMode(false)
                      }}
                      className="mr-2"
                    />
                    <label htmlFor="free-mode" className="text-sm">
                      Usuario libre
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="radio"
                      id="classroom-individual"
                      name="student-mode"
                      checked={isClassroomMode && !isGroupMode}
                      onChange={() => {
                        setIsClassroomMode(true)
                        setIsGroupMode(false)
                      }}
                      className="mr-2"
                    />
                    <label htmlFor="classroom-individual" className="text-sm">
                      Modo aula individual
                    </label>
                  </div>

                  <div className="flex items-center">
                    <input
                      type="radio"
                      id="classroom-group"
                      name="student-mode"
                      checked={isClassroomMode && isGroupMode}
                      onChange={() => {
                        setIsClassroomMode(true)
                        setIsGroupMode(true)
                      }}
                      className="mr-2"
                    />
                    <label htmlFor="classroom-group" className="text-sm">
                      Modo aula grupal
                    </label>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 p-3 rounded-md text-sm text-blue-800">
                <p className="font-medium mb-1">Descripción de modos:</p>
                <ul className="text-xs space-y-1">
                  <li><strong>Usuario libre:</strong> Acceso completo sin restricciones</li>
                  <li><strong>Modo aula individual:</strong> Restricciones para uso educativo individual</li>
                  <li><strong>Modo aula grupal:</strong> Cuenta compartida para trabajo en grupos</li>
                </ul>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => {
                  setSelectedStudentForMode(null)
                  setIsClassroomMode(false)
                  setIsGroupMode(false)
                }}
                className="px-4 py-2 text-sm border rounded-md hover:bg-muted"
                disabled={isUpdatingMode}
              >
                Cancelar
              </button>
              <button
                onClick={handleChangeStudentMode}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
                disabled={isUpdatingMode}
              >
                {isUpdatingMode ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}