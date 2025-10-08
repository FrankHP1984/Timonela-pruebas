import { useState, useEffect, useMemo } from 'react'
import { Settings, Eye, Search, Filter, Globe, Target, Cog } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { gameContentService } from '@/services/game-content.service'
import { 
  MechanicType,
  Challenge
} from '@/types/game-content'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminMechanicsPage() {
  const { toast } = useToast()
  const { profile, isLoading } = useAuth()
  
  // Estados principales
  const [mechanicTypes, setMechanicTypes] = useState<MechanicType[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [loading, setLoading] = useState(true)
  
  // Estados para filtros
  const [searchTerm, setSearchTerm] = useState('')
  const [questionSupportFilter, setQuestionSupportFilter] = useState<string>('all')
  const [multimediaSupportFilter, setMultimediaSupportFilter] = useState<string>('all')

  // Verificar permisos - admin solo puede ver
  const userRole = profile?.role
  const canView = userRole === 'superadmin' || userRole === 'admin'

  useEffect(() => {
    if (!canView) {
      toast({
        title: 'Error',
        description: 'No tienes permisos para ver esta página',
        variant: 'destructive',
      })
      return
    }
    loadInitialData()
  }, [canView])

  const loadInitialData = async () => {
    try {
      setLoading(true)
      const [mechanicTypesResult, challengesResult] = await Promise.all([
        gameContentService.getAllMechanicTypes(),
        gameContentService.getAllChallenges()
      ])

      if (mechanicTypesResult.error) {
        toast({
          title: 'Error',
          description: mechanicTypesResult.error,
          variant: 'destructive',
        })
      } else {
        setMechanicTypes(mechanicTypesResult.data || [])
      }

      if (challengesResult.error) {
        toast({
          title: 'Error', 
          description: challengesResult.error,
          variant: 'destructive',
        })
      } else {
        setChallenges(challengesResult.data || [])
      }

    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar los datos',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Filtrar mecánicas por búsqueda y filtros
  const filteredMechanicTypes = useMemo(() => {
    let filtered = mechanicTypes

    // Filtro por soporte de preguntas
    if (questionSupportFilter !== 'all') {
      const supportsQuestions = questionSupportFilter === 'supports'
      filtered = filtered.filter(mechanic => mechanic.supports_questions === supportsQuestions)
    }

    // Filtro por soporte multimedia
    if (multimediaSupportFilter !== 'all') {
      const supportsMultimedia = multimediaSupportFilter === 'supports'
      filtered = filtered.filter(mechanic => mechanic.supports_multimedia === supportsMultimedia)
    }

    // Filtro por búsqueda
    if (searchTerm) {
      filtered = filtered.filter(mechanic =>
        mechanic.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        mechanic.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    return filtered
  }, [mechanicTypes, searchTerm, questionSupportFilter, multimediaSupportFilter])

  // Estadísticas auxiliares
  const getChallengesUsingMechanic = (mechanicTypeId: string) => {
    return challenges.filter(challenge => challenge.mechanic_type_id === mechanicTypeId).length
  }

  const getMostUsedMechanics = () => {
    const mechanicUsage = mechanicTypes.map(mechanic => ({
      ...mechanic,
      usageCount: getChallengesUsingMechanic(mechanic.id)
    }))
    return mechanicUsage.sort((a, b) => b.usageCount - a.usageCount).slice(0, 3)
  }

  if (!canView) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-red-600">
              <h2 className="text-xl font-semibold mb-2">Acceso Denegado</h2>
              <p>No tienes permisos para acceder a esta página.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (isLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Settings className="h-8 w-8" />
            Gestión de Mecánicas
          </h1>
          <p className="text-muted-foreground">
            Visualiza los tipos de mecánicas disponibles para los retos educativos (solo lectura)
          </p>
        </div>
      </div>

      {/* Info de permisos */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center gap-2 text-blue-800">
          <Eye className="h-4 w-4" />
          <span className="text-sm font-medium">
            Modo de solo lectura: Puedes visualizar el contenido pero no modificarlo
          </span>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros de Búsqueda
          </CardTitle>
          <CardDescription>
            Filtra las mecánicas por soporte de preguntas, multimedia o búsqueda de texto
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Soporte de Preguntas</label>
              <Select value={questionSupportFilter} onValueChange={setQuestionSupportFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filtrar por soporte de preguntas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="supports">Soportan preguntas</SelectItem>
                  <SelectItem value="no-support">No soportan preguntas</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Soporte Multimedia</label>
              <Select value={multimediaSupportFilter} onValueChange={setMultimediaSupportFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Filtrar por multimedia" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="supports">Soportan multimedia</SelectItem>
                  <SelectItem value="no-support">No soportan multimedia</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Búsqueda</label>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar mecánicas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de mecánicas */}
      <Card>
        <CardHeader>
          <CardTitle>Tipos de Mecánicas</CardTitle>
          <CardDescription>
            {filteredMechanicTypes.length} mecánica(s) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Cargando mecánicas...</div>
          ) : filteredMechanicTypes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Settings className="h-12 w-12 mx-auto mb-4" />
              <p>No hay mecánicas que coincidan con los filtros</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredMechanicTypes.map((mechanic) => (
                <Card key={mechanic.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Cog className="h-5 w-5" />
                          {mechanic.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline">
                            {mechanic.supports_questions ? '✓ Preguntas' : '✗ Sin preguntas'}
                          </Badge>
                          <Badge variant="secondary">
                            {mechanic.supports_multimedia ? '✓ Multimedia' : '✗ Sin multimedia'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {mechanic.description && (
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {mechanic.description}
                        </p>
                      )}

                      {/* Configuración de la mecánica */}
                      <div className="space-y-2">
                        <div className="text-sm">
                          <span className="font-medium text-muted-foreground">Retos usando esta mecánica: </span>
                          <Badge variant="outline">
                            {getChallengesUsingMechanic(mechanic.id)}
                          </Badge>
                        </div>

                        {mechanic.supports_questions && mechanic.allowed_question_types && mechanic.allowed_question_types.length > 0 && (
                          <div className="text-sm">
                            <span className="font-medium text-muted-foreground mb-1 block">Tipos de pregunta permitidos:</span>
                            <div className="flex flex-wrap gap-1">
                              {mechanic.allowed_question_types.map((type, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {type}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="pt-2 border-t text-xs text-muted-foreground">
                        Creado: {new Date(mechanic.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mecánicas más utilizadas */}
      {mechanicTypes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Mecánicas Más Utilizadas</CardTitle>
            <CardDescription>
              Las 3 mecánicas con mayor número de retos asociados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {getMostUsedMechanics().map((mechanic, index) => (
                <div key={mechanic.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                      {index + 1}
                    </div>
                    <div>
                      <span className="font-medium">{mechanic.name}</span>
                      <Badge variant="outline" className="ml-2">
                        {mechanic.supports_questions ? 'Con preguntas' : 'Sin preguntas'}
                      </Badge>
                    </div>
                  </div>
                  <Badge variant="secondary">
                    {mechanic.usageCount} reto(s)
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Mecánicas</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mechanicTypes.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Con Soporte de Preguntas</CardTitle>
            <Cog className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {mechanicTypes.filter(m => m.supports_questions).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Con Soporte Multimedia</CardTitle>
            <Target className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {mechanicTypes.filter(m => m.supports_multimedia).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Retos Totales</CardTitle>
            <Globe className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{challenges.length}</div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
