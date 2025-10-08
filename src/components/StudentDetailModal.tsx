import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { 
  User, 
  School, 
  MapPin, 
  Settings, 
  Shield,
  Heart,
  BookOpen,
  Target,
  Lightbulb,
  Lock,
  Unlock,
  Users,
  UserCheck,
  Info
} from 'lucide-react'
import { CenterManagementService } from '@/services/center-management.service'
import { StudentAdventureAccessModal } from '@/components/StudentAdventureAccessModal'
import type { StudentDetail } from '@/types/centers'

interface StudentDetailModalProps {
  isOpen: boolean
  onClose: () => void
  studentId: string | null
}

export function StudentDetailModal({ isOpen, onClose, studentId }: StudentDetailModalProps) {
  const [student, setStudent] = useState<StudentDetail | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('profile')
  const [isAdventureModalOpen, setIsAdventureModalOpen] = useState(false)

  const centerService = new CenterManagementService()

  useEffect(() => {
    if (isOpen && studentId) {
      fetchStudentDetail()
    }
  }, [isOpen, studentId])

  const fetchStudentDetail = async () => {
    if (!studentId) return

    setIsLoading(true)
        try {
      const result = await centerService.getStudentDetail(studentId)
      if (result.error) {
        toast.error(result.error)
      } else {
        setStudent(result.data || null)
      }
    } catch (error) {
      toast.error('Error al cargar el detalle del estudiante')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setStudent(null)
    setActiveTab('profile')
    onClose()
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const getAbilityColor = (ability: string) => {
    const colors = {
      'Creativo': 'bg-purple-100 text-purple-800',
      'Resolutivo': 'bg-blue-100 text-blue-800',
      'Trabajo en equipo': 'bg-green-100 text-green-800',
      'Práctico': 'bg-orange-100 text-orange-800',
      'Teórico': 'bg-gray-100 text-gray-800'
    }
    return colors[ability as keyof typeof colors] || 'bg-gray-100 text-gray-800'
  }

  const getPersonalStateColor = (state: string) => {
    const colors = {
      'Motivado': 'bg-green-100 text-green-800',
      'Desorientado': 'bg-yellow-100 text-yellow-800',
      'Estresado': 'bg-red-100 text-red-800',
      'Indiferente': 'bg-gray-100 text-gray-800'
    }
    return colors[state as keyof typeof colors] || 'bg-gray-100 text-gray-800'
  }

  if (!isOpen) return null

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Detalle del Estudiante
            </DialogTitle>
          </DialogHeader>

          {isLoading ? (
            <div className="flex items-center justify-center p-8">
              <p>Cargando información del estudiante...</p>
            </div>
          ) : student ? (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="profile" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Perfil
                </TabsTrigger>
                <TabsTrigger value="academic" className="flex items-center gap-2">
                  <School className="h-4 w-4" />
                  Académico
                </TabsTrigger>
                <TabsTrigger value="forms" className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" />
                  Formularios
                </TabsTrigger>
                <TabsTrigger value="adventures" className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Aventuras
                </TabsTrigger>
              </TabsList>

              {/* Perfil Tab */}
              <TabsContent value="profile" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Información Personal
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Nombre Completo</label>
                        <p className="font-medium">{student.profile.name} {student.profile.last_name}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Usuario</label>
                        <p className="font-medium">{student.username}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Modo de Cuenta</label>
                        <Badge variant={student.mode === 'classroom' ? 'default' : 'secondary'}>
                          {student.mode === 'classroom' ? 'Aula' : 'Libre'}
                        </Badge>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Tipo de Cuenta</label>
                        <Badge variant={student.is_group_account ? 'outline' : 'secondary'}>
                          {student.is_group_account ? 'Grupal' : 'Individual'}
                        </Badge>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Fecha de Registro</label>
                        <p className="text-sm">{formatDate(student.created_at)}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Última Actualización</label>
                        <p className="text-sm">{formatDate(student.updated_at)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Academic Tab */}
              <TabsContent value="academic" className="space-y-4">
                {student.classroom ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <School className="h-5 w-5" />
                        Información Académica
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Centro Educativo</label>
                          <p className="font-medium">{student.classroom.center.name}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Ubicación</label>
                          <p className="text-sm flex items-center gap-1">
                            <MapPin className="h-4 w-4" />
                            {student.classroom.center.locality}, {student.classroom.center.province}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Curso</label>
                          <p className="font-medium">{student.classroom.course}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Grupo</label>
                          <p className="font-medium">{student.classroom.group_name}</p>
                        </div>
                        <div className="col-span-2">
                          <label className="text-sm font-medium text-muted-foreground">Etapa Educativa</label>
                          <Badge variant="outline" className="ml-2">
                            {student.classroom.educational_stage.toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="flex items-center justify-center p-8">
                      <div className="text-center">
                        <School className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">Estudiante en modo libre</p>
                        <p className="text-sm text-muted-foreground">No asignado a ninguna aula</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Forms Tab */}
              <TabsContent value="forms" className="space-y-4">
                {student.additional_forms ? (
                  <div className="space-y-4">
                    {/* Información Personal */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Heart className="h-5 w-5" />
                          Información Personal
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          {student.additional_forms.gender && (
                            <div>
                              <label className="text-sm font-medium text-muted-foreground">Identidad de Género</label>
                              <p className="font-medium">{student.additional_forms.gender}</p>
                            </div>
                          )}
                          {student.additional_forms.personal_state && (
                            <div>
                              <label className="text-sm font-medium text-muted-foreground">Estado Personal</label>
                              <Badge className={getPersonalStateColor(student.additional_forms.personal_state)}>
                                {student.additional_forms.personal_state}
                              </Badge>
                            </div>
                          )}
                          {student.additional_forms.influence_of_others && (
                            <div className="col-span-2">
                              <label className="text-sm font-medium text-muted-foreground">Influencia de la opinión de otros</label>
                              <p className="font-medium">{student.additional_forms.influence_of_others}</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Habilidades */}
                    {student.additional_forms.abilities && student.additional_forms.abilities.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Lightbulb className="h-5 w-5" />
                            Habilidades
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="flex flex-wrap gap-2">
                            {student.additional_forms.abilities.map((ability, index) => (
                              <Badge key={index} className={getAbilityColor(ability)}>
                                {ability}
                              </Badge>
                            ))}
                          </div>
                          {student.additional_forms.abilities_other && (
                            <div className="mt-3">
                              <label className="text-sm font-medium text-muted-foreground">Otras habilidades</label>
                              <p className="text-sm">{student.additional_forms.abilities_other}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Necesidades de Orientación */}
                    {student.additional_forms.guidance_needs && student.additional_forms.guidance_needs.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Target className="h-5 w-5" />
                            Necesidades de Orientación
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {student.additional_forms.guidance_needs.map((need, index) => (
                              <div key={index} className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                <span className="text-sm">{need}</span>
                              </div>
                            ))}
                          </div>
                          {student.additional_forms.guidance_needs_other && (
                            <div className="mt-3">
                              <label className="text-sm font-medium text-muted-foreground">Otras necesidades</label>
                              <p className="text-sm">{student.additional_forms.guidance_needs_other}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}

                    {/* Temas de Interés */}
                    {student.additional_forms.interest_topics && student.additional_forms.interest_topics.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <BookOpen className="h-5 w-5" />
                            Temas de Interés
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-1 gap-2">
                            {student.additional_forms.interest_topics.map((topic, index) => (
                              <div key={index} className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                <span className="text-sm">{topic}</span>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                ) : (
                  <Card>
                    <CardContent className="flex items-center justify-center p-8">
                      <div className="text-center">
                        <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">Sin formularios adicionales</p>
                        <p className="text-sm text-muted-foreground">El estudiante no ha completado formularios adicionales</p>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>              {/* Adventures Tab */}
              <TabsContent value="adventures" className="space-y-4">
                {/* Information Card */}
                <Card className="border-blue-200 bg-blue-50/50">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm text-blue-800">
                        <p className="font-medium mb-1">¿Qué son las reglas de acceso?</p>
                        <p className="text-blue-700">
                          Las reglas determinan qué aventuras puede jugar el estudiante. 
                          Las reglas de aula se aplican a todos los estudiantes del grupo, 
                          mientras que las individuales son específicas para este estudiante.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Access Summary */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="h-5 w-5" />
                      Estado de Acceso a Aventuras
                    </CardTitle>
                    <CardDescription>
                      Resumen del acceso del estudiante a las aventuras disponibles
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {student.adventure_access_summary ? (
                      <div className="space-y-6">
                        {/* Main Stats */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
                            <Unlock className="h-8 w-8 mx-auto text-green-600 mb-3" />
                            <div className="text-3xl font-bold text-green-700 mb-1">
                              {student.adventure_access_summary.accessible_adventures}
                            </div>
                            <div className="text-sm font-medium text-green-700 mb-1">Aventuras Disponibles</div>
                            <div className="text-xs text-green-600">
                              Aventuras que el estudiante puede jugar actualmente
                            </div>
                          </div>
                          <div className="text-center p-6 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200">
                            <Lock className="h-8 w-8 mx-auto text-gray-600 mb-3" />
                            <div className="text-3xl font-bold text-gray-700 mb-1">
                              {student.adventure_access_summary.total_adventures - student.adventure_access_summary.accessible_adventures}
                            </div>
                            <div className="text-sm font-medium text-gray-700 mb-1">Aventuras Bloqueadas</div>
                            <div className="text-xs text-gray-600">
                              Aventuras sin acceso por reglas del aula o individuales
                            </div>
                          </div>
                        </div>

                        {/* Rules Breakdown */}
                        <div>
                          <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                            <Settings className="h-4 w-4" />
                            Configuración de Reglas Activas
                          </h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                              <div className="flex items-center gap-2 mb-2">
                                <Users className="h-5 w-5 text-purple-600" />
                                <span className="font-medium text-purple-800">Reglas de Aula</span>
                              </div>
                              <div className="text-2xl font-bold text-purple-700 mb-1">
                                {student.adventure_access_summary.classroom_rules}
                              </div>
                              <div className="text-sm text-purple-600">
                                Reglas aplicadas a todo el grupo de clase
                              </div>
                            </div>
                            <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                              <div className="flex items-center gap-2 mb-2">
                                <UserCheck className="h-5 w-5 text-orange-600" />
                                <span className="font-medium text-orange-800">Reglas Individuales</span>
                              </div>
                              <div className="text-2xl font-bold text-orange-700 mb-1">
                                {student.adventure_access_summary.individual_rules}
                              </div>
                              <div className="text-sm text-orange-600">
                                Reglas específicas para este estudiante
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Total Adventures Info */}
                        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Shield className="h-5 w-5 text-blue-600" />
                              <span className="font-medium text-blue-800">Total de Aventuras en el Sistema</span>
                            </div>
                            <div className="text-xl font-bold text-blue-700">
                              {student.adventure_access_summary.total_adventures}
                            </div>
                          </div>
                          <div className="text-sm text-blue-600 mt-1">
                            Todas las aventuras disponibles en la plataforma
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Shield className="h-12 w-12 mx-auto text-gray-400 mb-3" />
                        <p className="text-gray-500">Cargando información de acceso...</p>
                      </div>
                    )}
                    
                    <Separator className="my-6" />
                    
                    <div className="flex justify-end">
                      <Button 
                        onClick={() => setIsAdventureModalOpen(true)}
                        className="flex items-center gap-2"
                      >
                        <Settings className="h-4 w-4" />
                        Gestionar Acceso Individual
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          ) : (
            <div className="flex items-center justify-center p-8">
              <p className="text-muted-foreground">No se pudo cargar la información del estudiante</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Adventure Access Modal */}
      {student && (
        <StudentAdventureAccessModal
          isOpen={isAdventureModalOpen}
          onClose={() => setIsAdventureModalOpen(false)}
          student={{
            id: 'temp-id',
            student_id: student.id,
            classroom_id: student.classroom?.id || '',
            assigned_at: student.created_at,
            student: {
              id: student.id,
              username: student.username,
              mode: student.mode,
              is_group_account: student.is_group_account,
              profile: student.profile
            }
          }}
        />
      )}
    </>
  )
}
