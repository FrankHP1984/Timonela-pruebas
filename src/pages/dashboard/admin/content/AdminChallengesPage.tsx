import { useState, useEffect, useMemo } from 'react'
import { 
  Search, BarChart3, Target, PlayCircle, Eye
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { gameContentService } from '@/services/game-content.service'
import { Challenge, Adventure, MechanicType } from '@/types/game-content'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminChallengesPage() {
  const { toast } = useToast()
  const { profile, isLoading } = useAuth()
  
  // Estados principales
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [mechanicTypes, setMechanicTypes] = useState<MechanicType[]>([])
  const [loading, setLoading] = useState(true)
  
  // Estados para filtros y búsqueda
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [selectedMechanicType, setSelectedMechanicType] = useState<string>('all')
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>(undefined)

  // Verificar permisos - admin solo puede ver
  const userRole = profile?.role
  const canView = userRole === 'superadmin' || userRole === 'admin'

  // Cargar datos iniciales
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
      const [challengesResult, adventuresResult, mechanicTypesResult] = await Promise.all([
        gameContentService.getAllChallenges(),
        gameContentService.getAllAdventures(),
        gameContentService.getAllMechanicTypes()
      ])

      if (challengesResult.error) {
        toast({
          title: 'Error',
          description: challengesResult.error,
          variant: 'destructive',
        })
      } else {
        setChallenges(challengesResult.data || [])
      }

      if (adventuresResult.error) {
        toast({
          title: 'Error',
          description: adventuresResult.error,
          variant: 'destructive',
        })
      } else {
        setAdventures(adventuresResult.data || [])
      }

      if (mechanicTypesResult.error) {
        toast({
          title: 'Error',
          description: mechanicTypesResult.error,
          variant: 'destructive',
        })
      } else {
        setMechanicTypes(mechanicTypesResult.data || [])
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

  // Filtrar retos
  const filteredChallenges = useMemo(() => {
    return challenges.filter(challenge => {
      const matchesSearch = !searchTerm || 
        challenge.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        challenge.instructions?.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesAdventure = selectedAdventure === 'all' || challenge.adventure_id === selectedAdventure
      
      const matchesMechanicType = selectedMechanicType === 'all' || 
        challenge.mechanic_type_id === selectedMechanicType

      const matchesActive = activeFilter === undefined || challenge.active === activeFilter

      return matchesSearch && matchesAdventure && matchesMechanicType && matchesActive
    })
  }, [challenges, searchTerm, selectedAdventure, selectedMechanicType, activeFilter])

  // Funciones auxiliares
  const getAdventureName = (adventureId: string) => {
    const adventure = adventures.find(a => a.id === adventureId)
    return adventure?.name || 'Aventura no encontrada'
  }

  const getMechanicTypeName = (mechanicTypeId: string | null) => {
    if (!mechanicTypeId) return 'Sin mecánica'
    const mechanicType = mechanicTypes.find(mt => mt.id === mechanicTypeId)
    return mechanicType?.name || 'Tipo no encontrado'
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
            <Target className="h-8 w-8" />
            Retos y Contenido
          </h1>
          <p className="text-muted-foreground">
            Visualiza los retos, tipos de mecánicas, preguntas y recursos multimedia (solo lectura)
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
          <CardTitle>Filtros de Búsqueda</CardTitle>
          <CardDescription>
            Filtra los retos por aventura, tipo de mecánica o estado
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar retos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <Select value={selectedAdventure} onValueChange={setSelectedAdventure}>
              <SelectTrigger className="w-full lg:w-48">
                <SelectValue placeholder="Aventura" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las aventuras</SelectItem>
                {adventures.map((adventure) => (
                  <SelectItem key={adventure.id} value={adventure.id}>
                    {adventure.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedMechanicType} onValueChange={setSelectedMechanicType}>
              <SelectTrigger className="w-full lg:w-48">
                <SelectValue placeholder="Tipo de mecánica" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                {mechanicTypes.map((type) => (
                  <SelectItem key={type.id} value={type.id}>
                    {type.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={activeFilter?.toString() || 'all'} onValueChange={(value) => setActiveFilter(value === 'all' ? undefined : value === 'true')}>
              <SelectTrigger className="w-full lg:w-32">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="true">Activos</SelectItem>
                <SelectItem value="false">Inactivos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de retos */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Retos</CardTitle>
          <CardDescription>
            {filteredChallenges.length} reto(s) encontrado(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Cargando retos...</div>
          ) : filteredChallenges.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No se encontraron retos con los filtros aplicados
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredChallenges.map((challenge) => (
                <Card key={challenge.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg flex items-center gap-2">
                          <Target className="h-5 w-5" />
                          {challenge.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant={challenge.active ? "default" : "secondary"}>
                            {challenge.active ? 'Activo' : 'Inactivo'}
                          </Badge>
                          <Badge variant="outline">
                            Orden: {challenge.order_num}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {challenge.instructions && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {challenge.instructions}
                        </p>
                      )}
                      
                      <div className="space-y-2">
                        <div className="text-sm">
                          <span className="font-medium">Aventura:</span>{' '}
                          <Badge variant="outline" className="text-xs">
                            {getAdventureName(challenge.adventure_id)}
                          </Badge>
                        </div>
                        <div className="text-sm">
                          <span className="font-medium">Mecánica:</span>{' '}
                          <Badge variant="outline" className="text-xs">
                            {getMechanicTypeName(challenge.mechanic_type_id)}
                          </Badge>
                        </div>
                      </div>
                      
                      <div className="pt-2 border-t text-xs text-muted-foreground">
                        Creado: {new Date(challenge.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Retos</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{challenges.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Retos Activos</CardTitle>
            <Target className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {challenges.filter(c => c.active).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tipos de Mecánica</CardTitle>
            <BarChart3 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mechanicTypes.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aventuras con Retos</CardTitle>
            <PlayCircle className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Set(challenges.map(c => c.adventure_id)).size}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
