import { useState, useEffect, useMemo } from 'react'
import { Theater, Eye, Search, Filter, Globe, Target } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { gameContentService } from '@/services/game-content.service'
import { 
  Scene,
  Challenge, 
  Adventure
} from '@/types/game-content'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminScenesPage() {
  const { toast } = useToast()
  const { profile, isLoading } = useAuth()
  
  // Estados principales
  const [scenes, setScenes] = useState<Scene[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedChallenge, setSelectedChallenge] = useState<string>('')
  
  // Estados para filtros
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')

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

  useEffect(() => {
    if (selectedChallenge) {
      loadScenesByChallenge(selectedChallenge)
    } else {
      setScenes([])
    }
  }, [selectedChallenge])

  const loadInitialData = async () => {
    try {
      setLoading(true)
      const [adventuresResult, challengesResult] = await Promise.all([
        gameContentService.getAllAdventures(),
        gameContentService.getAllChallenges()
      ])

      if (adventuresResult.error) {
        toast({
          title: 'Error',
          description: adventuresResult.error,
          variant: 'destructive',
        })
      } else {
        setAdventures(adventuresResult.data || [])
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

  const loadScenesByChallenge = async (challengeId: string) => {
    try {
      setLoading(true)
      const result = await gameContentService.getScenes(challengeId)
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
        setScenes([])
      } else {
        setScenes(result.data || [])
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar las escenas',
        variant: 'destructive',
      })
      setScenes([])
    } finally {
      setLoading(false)
    }
  }

  // Filtrar retos por aventura
  const filteredChallenges = useMemo(() => {
    if (selectedAdventure === 'all') {
      return challenges
    }
    return challenges.filter(challenge => challenge.adventure_id === selectedAdventure)
  }, [challenges, selectedAdventure])

  // Filtrar escenas por búsqueda
  const filteredScenes = useMemo(() => {
    if (!searchTerm) {
      return scenes
    }
    return scenes.filter(scene =>
      scene.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      scene.environment_description?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [scenes, searchTerm])

  // Funciones auxiliares
  const getAdventureName = (adventureId: string) => {
    const adventure = adventures.find(a => a.id === adventureId)
    return adventure?.name || 'Aventura desconocida'
  }

  const getChallengeName = (challengeId: string) => {
    const challenge = challenges.find(c => c.id === challengeId)
    return challenge?.name || 'Reto desconocido'
  }

  const handleAdventureChange = (adventureId: string) => {
    setSelectedAdventure(adventureId)
    setSelectedChallenge('')
    setScenes([])
  }

  const handleChallengeChange = (challengeId: string) => {
    setSelectedChallenge(challengeId)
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
            <Theater className="h-8 w-8" />
            Gestión de Escenas
          </h1>
          <p className="text-muted-foreground">
            Visualiza las escenas narrativas que componen la historia de cada reto (solo lectura)
          </p>
          {selectedAdventure !== 'all' && selectedChallenge && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <Badge variant="outline" className="text-blue-600">
                {getAdventureName(selectedChallenge)}
              </Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline" className="text-green-600">
                {getChallengeName(selectedChallenge)}
              </Badge>
            </div>
          )}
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
            Filtros de Selección
          </CardTitle>
          <CardDescription>
            Selecciona una aventura y reto para ver sus escenas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Aventura</label>
              <Select value={selectedAdventure} onValueChange={handleAdventureChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona una aventura" />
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
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Reto</label>
              <Select 
                value={selectedChallenge} 
                onValueChange={handleChallengeChange}
                disabled={selectedAdventure === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    selectedAdventure === 'all' 
                      ? 'Primero selecciona una aventura' 
                      : 'Selecciona un reto'
                  } />
                </SelectTrigger>
                <SelectContent>
                  {filteredChallenges.map((challenge) => (
                    <SelectItem key={challenge.id} value={challenge.id}>
                      {challenge.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedChallenge && (
            <div className="mt-4">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar escenas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contenido de escenas */}
      {!selectedChallenge ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <Theater className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">Selecciona un reto</h3>
              <p>
                Para ver las escenas, primero debes seleccionar una aventura específica 
                y luego un reto. Las escenas están organizadas por retos para mantener 
                la narrativa estructurada.
              </p>
              {selectedAdventure === 'all' && (
                <p className="mt-2 text-sm">
                  📍 <strong>Paso 1:</strong> Selecciona una aventura en los filtros de arriba
                </p>
              )}
              {selectedAdventure !== 'all' && !selectedChallenge && (
                <p className="mt-2 text-sm">
                  📍 <strong>Paso 2:</strong> Ahora selecciona un reto específico
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Escenas del Reto</CardTitle>
            <CardDescription>
              {filteredScenes.length} escena(s) encontrada(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Cargando escenas...</div>
            ) : filteredScenes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Theater className="h-12 w-12 mx-auto mb-4" />
                <p>No hay escenas para este reto</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredScenes.map((scene) => (
                  <Card key={scene.id}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg flex items-center gap-2">
                            <Theater className="h-5 w-5" />
                            {scene.name || `Escena ${scene.order_num}`}
                          </CardTitle>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline">
                              Orden: {scene.order_num}
                            </Badge>
                            {scene.scene_type && (
                              <Badge variant="secondary">
                                {scene.scene_type}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {scene.environment_description && (
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {scene.environment_description}
                          </p>
                        )}
                        
                        <div className="pt-2 border-t text-xs text-muted-foreground">
                          Creado: {new Date(scene.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Escenas</CardTitle>
            <Theater className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scenes.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aventuras</CardTitle>
            <Globe className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{adventures.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Retos</CardTitle>
            <Target className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{challenges.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reto Seleccionado</CardTitle>
            <Theater className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-bold">
              {selectedChallenge ? getChallengeName(selectedChallenge) : 'Ninguno'}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
