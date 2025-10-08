import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Search, Shield, ShieldCheck, ShieldX, Minus, Info, User, Calendar, Gamepad2 } from 'lucide-react'
import { toast } from 'sonner'
import { CenterManagementService } from '@/services/center-management.service'
import {
  Adventure,
  StudentAdventureAccess,
  ClassroomUserAssignment
} from '@/types/centers'

interface StudentAdventureAccessModalProps {
  isOpen: boolean
  onClose: () => void
  student: ClassroomUserAssignment | null
}

export function StudentAdventureAccessModal({ 
  isOpen, 
  onClose, 
  student
}: StudentAdventureAccessModalProps) {
  const [allAdventures, setAllAdventures] = useState<Adventure[]>([])
  const [studentAccess, setStudentAccess] = useState<StudentAdventureAccess[]>([])
  const [filteredAdventures, setFilteredAdventures] = useState<Adventure[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState('overview')

  const centerService = new CenterManagementService()

  useEffect(() => {
    if (isOpen && student) {
      fetchData()
    }
  }, [isOpen, student])

  useEffect(() => {
    if (allAdventures.length > 0) {
      const filtered = allAdventures.filter(adventure =>
        adventure.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        adventure.world?.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
      setFilteredAdventures(filtered)
    }
  }, [allAdventures, searchTerm])
  const fetchData = async () => {
    if (!student) return
    
    try {
      // Fetch all adventures
      const adventuresResult = await centerService.getAllAdventures()
      if (adventuresResult.error) {
        toast.error(adventuresResult.error)
        return
      }
      setAllAdventures(adventuresResult.data || [])

      // Fetch student individual access rules
      const accessResult = await centerService.getStudentAdventureAccess(student.student_id)
      if (accessResult.error) {
        toast.error(accessResult.error)
        return
      }
      setStudentAccess(accessResult.data || [])
    } catch (err) {
      toast.error('Error al cargar los datos')
    }
  }

  const handleAddAccess = async (adventureId: string, accessType: 'allowed' | 'restricted') => {
    if (!student) return

    try {
      const result = await centerService.addStudentAdventureAccess({
        student_id: student.student_id,
        adventure_id: adventureId,
        access_type: accessType
      })

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success(`Aventura ${accessType === 'allowed' ? 'permitida' : 'bloqueada'} para el estudiante`)
        await fetchData()
      }
    } catch (err) {
      toast.error('Error al actualizar el acceso')
    }
  }
  const handleRemoveAccess = async (adventureId: string) => {
    if (!student) return

    try {
      const result = await centerService.removeStudentAdventureAccess(student.student_id, adventureId)

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Regla de acceso removida')
        await fetchData()
      }
    } catch (err) {
      toast.error('Error al remover el acceso')
    }
  }

  const getAvailableAdventures = () => {
    return filteredAdventures.filter(adventure => 
      !studentAccess.some(sa => sa.adventure_id === adventure.id)
    )
  }

  const getConfiguredAdventures = () => {
    return studentAccess.map(sa => {
      const adventure = allAdventures.find(a => a.id === sa.adventure_id)
      return adventure ? { ...sa, adventure } : null
    }).filter(Boolean)
  }

  if (!student) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Gestión de Acceso Individual - {student.student?.profile?.name} {student.student?.profile?.last_name}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">
              <Info className="h-4 w-4 mr-2" />
              Información
            </TabsTrigger>
            <TabsTrigger value="configured">
              <Shield className="h-4 w-4 mr-2" />
              Reglas Configuradas ({studentAccess.length})
            </TabsTrigger>
            <TabsTrigger value="manage">
              <Gamepad2 className="h-4 w-4 mr-2" />
              Gestionar Acceso
            </TabsTrigger>
          </TabsList>

          {/* Student Overview Tab */}
          <TabsContent value="overview" className="flex-1 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-muted/50 rounded-lg p-4">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Información del Estudiante
                </h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Nombre:</span> {student.student?.profile?.name} {student.student?.profile?.last_name}
                  </div>
                  <div>
                    <span className="font-medium">Usuario:</span> {student.student?.username}
                  </div>
                  <div>
                    <span className="font-medium">Tipo de Cuenta:</span>{' '}
                    <Badge variant={student.student?.is_group_account ? 'default' : 'secondary'}>
                      {student.student?.is_group_account ? 'Cuenta Grupal' : 'Individual'}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    <span className="font-medium">Asignado:</span> {new Date(student.assigned_at).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg p-4">
                <h3 className="font-semibold mb-2 flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Resumen de Acceso
                </h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Reglas Individuales:</span> {studentAccess.length}
                  </div>
                  <div>
                    <span className="font-medium">Aventuras Permitidas:</span> {studentAccess.filter(sa => sa.access_type === 'allowed').length}
                  </div>
                  <div>
                    <span className="font-medium">Aventuras Bloqueadas:</span> {studentAccess.filter(sa => sa.access_type === 'restricted').length}
                  </div>
                </div>
                
                <div className="mt-3 p-3 bg-blue-50 rounded-md">
                  <p className="text-xs text-blue-700">
                    <strong>Jerarquía de Reglas:</strong> Las reglas individuales tienen prioridad sobre las reglas del aula.
                  </p>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Configured Access Tab */}
          <TabsContent value="configured" className="flex-1 space-y-4">
            {studentAccess.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Shield className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No hay reglas de acceso individuales configuradas</p>
                <p className="text-xs">Este estudiante seguirá las reglas del aula</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {getConfiguredAdventures().map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between p-3 border rounded-md">
                    <div className="flex-1">
                      <p className="font-medium">{item.adventure?.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Mundo: {item.adventure?.world?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={item.access_type === 'allowed' ? 'default' : 'destructive'}>
                        {item.access_type === 'allowed' ? (
                          <>
                            <ShieldCheck className="h-3 w-3 mr-1" />
                            Permitida
                          </>
                        ) : (
                          <>
                            <ShieldX className="h-3 w-3 mr-1" />
                            Bloqueada
                          </>
                        )}
                      </Badge>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Minus className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>¿Remover regla de acceso?</AlertDialogTitle>
                            <AlertDialogDescription>
                              ¿Estás seguro de que quieres remover la regla individual para "{item.adventure?.name}"?
                              El estudiante volverá a seguir las reglas del aula.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleRemoveAccess(item.adventure_id)}
                            >
                              Remover
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Manage Access Tab */}
          <TabsContent value="manage" className="flex-1 space-y-4">
            <div className="flex gap-4 items-center">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar aventuras..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {getAvailableAdventures().map((adventure) => (
                <div key={adventure.id} className="flex items-center justify-between p-3 border rounded-md">
                  <div className="flex-1">
                    <p className="font-medium">{adventure.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Mundo: {adventure.world?.name}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={() => handleAddAccess(adventure.id, 'allowed')}
                    >
                      <ShieldCheck className="h-4 w-4 mr-1" />
                      Permitir
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleAddAccess(adventure.id, 'restricted')}
                    >
                      <ShieldX className="h-4 w-4 mr-1" />
                      Bloquear
                    </Button>
                  </div>
                </div>
              ))}
              
              {getAvailableAdventures().length === 0 && (
                <div className="text-center py-4 text-muted-foreground">
                  {searchTerm ? 'No se encontraron aventuras' : 'Todas las aventuras tienen reglas configuradas'}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
