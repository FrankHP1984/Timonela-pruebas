import { useState, useEffect, useMemo } from 'react'
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Filter, 
  Play, 
  Theater, 
  MapPin, 
  Clock, 
  Users,
  Clapperboard,
  Film,
  Sparkles,
  Calendar
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { gameContentService } from '@/services/game-content.service'
import { 
  Scene, 
  Adventure, 
  Challenge
} from '@/types/game-content'
import { SceneDialog } from '@/components/SceneDialog'

export default function ScenesManagementPage() {
  const { toast } = useToast()
  const { profile } = useAuth()
  
  // Estados principales
  const [scenes, setScenes] = useState<Scene[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [dialogueCounts, setDialogueCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  
  // Estados para filtros
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [selectedChallenge, setSelectedChallenge] = useState<string>('')
  const [selectedSceneType, setSelectedSceneType] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState<'cards' | 'timeline'>('cards')
  
  // Estados para diálogo
  const [selectedScene, setSelectedScene] = useState<Scene | null>(null)
  const [isSceneDialogOpen, setIsSceneDialogOpen] = useState(false)
  const [selectedChallengeForDialog, setSelectedChallengeForDialog] = useState<string>('')

  // Verificar permisos del usuario
  const canEdit = profile?.role === 'superadmin'
  const canView = ['superadmin', 'admin', 'student'].includes(profile?.role || '')

  // Cargar datos iniciales
  useEffect(() => {
    if (canView) {
      loadInitialData()
    }
  }, [canView])

  // Cargar escenas cuando se seleccione una aventura y reto específicos
  useEffect(() => {
    if (selectedAdventure !== 'all' && selectedChallenge) {
      loadScenesForChallenge()
    } else {
      // Limpiar escenas si no hay selección específica
      setScenes([])
      setDialogueCounts({})
    }
  }, [selectedAdventure, selectedChallenge])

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

  const loadScenesForChallenge = async () => {
    if (!selectedChallenge) return
    
    try {
      setLoading(true)
      const scenesResult = await gameContentService.getAllScenes()

      if (scenesResult.error) {
        toast({
          title: 'Error',
          description: scenesResult.error,
          variant: 'destructive',
        })
      } else {
        // Filtrar solo las escenas del reto seleccionado
        const challengeScenes = (scenesResult.data || []).filter(
          scene => scene.challenge_id === selectedChallenge
        )
        setScenes(challengeScenes)
        // Cargar conteo de diálogos para las escenas del reto
        loadDialogueCounts(challengeScenes)
      }

    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar las escenas',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Cargar conteo de diálogos por escena
  const loadDialogueCounts = async (scenesData: Scene[]) => {
    const counts: Record<string, number> = {}
    
    try {
      const promises = scenesData.map(async (scene) => {
        const result = await gameContentService.getDialogues(scene.id)
        counts[scene.id] = result.data?.length || 0
      })
      
      await Promise.all(promises)
      setDialogueCounts(counts)
    } catch (error) {
      console.error('Error loading dialogue counts:', error)
    }
  }

  // Filtrar retos por aventura
  const filteredChallenges = useMemo(() => {
    if (selectedAdventure === 'all') {
      return challenges
    }
    return challenges.filter(challenge => challenge.adventure_id === selectedAdventure)
  }, [challenges, selectedAdventure])

  // Resetear selección de reto cuando cambie la aventura
  useEffect(() => {
    setSelectedChallenge('')
  }, [selectedAdventure])

  // Filtrar escenas (ahora solo aplicamos filtros locales ya que las escenas están pre-filtradas por reto)
  const filteredScenes = useMemo(() => {
    let filtered = scenes

    // Filtrar por tipo de escena
    if (selectedSceneType !== 'all') {
      filtered = filtered.filter(scene => scene.scene_type === selectedSceneType)
    }

    // Filtrar por búsqueda
    if (searchTerm) {
      filtered = filtered.filter(scene =>
        scene.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        scene.environment_description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    return filtered.sort((a, b) => {
      // Primero por scene_type (intro primero), luego por order_num
      if (a.scene_type !== b.scene_type) {
        return a.scene_type === 'intro' ? -1 : 1
      }
      return a.order_num - b.order_num
    })
  }, [scenes, selectedSceneType, searchTerm])

  // Agrupar escenas por reto para vista timeline
  const scenesByChallenge = useMemo(() => {
    const grouped: Record<string, Scene[]> = {}
    filteredScenes.forEach(scene => {
      if (!grouped[scene.challenge_id]) {
        grouped[scene.challenge_id] = []
      }
      grouped[scene.challenge_id].push(scene)
    })
    return grouped
  }, [filteredScenes])

  // Handlers
  const handleAdventureChange = (adventureId: string) => {
    setSelectedAdventure(adventureId)
    setSelectedChallenge('')
  }
    const handleCreateScene = () => {
    // Para crear una nueva escena, necesitamos que el usuario haya seleccionado un reto
    if (!selectedChallenge) {
      toast({
        title: 'Selecciona un reto específico',
        description: 'Debes seleccionar primero una aventura y luego un reto específico para crear una nueva escena.',
        variant: 'destructive',
      })
      return
    }
    
    setSelectedScene(null)
    setSelectedChallengeForDialog(selectedChallenge)
    setIsSceneDialogOpen(true)
  }

  const handleEditScene = (scene: Scene) => {
    setSelectedScene(scene)
    setSelectedChallengeForDialog(scene.challenge_id)
    setIsSceneDialogOpen(true)
  }

  const handleDeleteScene = async (scene: Scene) => {
    if (!window.confirm(`¿Estás seguro de que quieres eliminar la escena "${scene.name || 'Sin nombre'}"?`)) {
      return
    }

    try {
      setLoading(true)
      const result = await gameContentService.deleteScene(scene.id)
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Éxito',
          description: 'Escena eliminada correctamente',
        })
        await loadScenesForChallenge()
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al eliminar la escena',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSceneDialogSuccess = async () => {
    await loadScenesForChallenge()
  }

  const clearSearch = () => {
    setSelectedAdventure('all')
    setSelectedChallenge('')
    setSelectedSceneType('all')
    setSearchTerm('')
  }

  const getChallengeName = (challengeId: string) => {
    return challenges.find(c => c.id === challengeId)?.name || 'Reto desconocido'
  }

  const getAdventureName = (challengeId: string) => {
    const challenge = challenges.find(c => c.id === challengeId)
    if (!challenge) return 'Aventura desconocida'
    return adventures.find(a => a.id === challenge.adventure_id)?.name || 'Aventura desconocida'
  }

  const getSceneTypeColor = (type: 'intro' | 'closing') => {
    return type === 'intro' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
  }

  const getSceneTypeIcon = (type: 'intro' | 'closing') => {
    return type === 'intro' ? Play : Sparkles
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Escenas</h1>
          <p className="text-muted-foreground">
            Administra las escenas narrativas del juego
          </p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <p>No tienes permisos para ver esta página.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading && scenes.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Escenas</h1>
        </div>
        <div className="text-center">Cargando...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Theater className="h-8 w-8 text-purple-600" />
            Gestión de Escenas
          </h1>
          <p className="text-muted-foreground">
            Administra las escenas narrativas que componen la historia de cada reto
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
          )}        </div>
        {canEdit && (
          selectedChallenge ? (
            <Button onClick={handleCreateScene} className="w-full lg:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Nueva Escena
            </Button>
          ) : (
            <Button disabled className="w-full lg:w-auto opacity-50" title="Selecciona un reto específico para crear escenas">
              <Plus className="h-4 w-4 mr-2" />
              Nueva Escena
            </Button>
          )
        )}
      </div>

      {/* Estadísticas rápidas */}
      {selectedAdventure !== 'all' && selectedChallenge && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Escenas</p>
                  <p className="text-2xl font-bold">{scenes.length}</p>
                </div>
                <Film className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Introducciones</p>
                  <p className="text-2xl font-bold">{scenes.filter(s => s.scene_type === 'intro').length}</p>
                </div>
                <Play className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Cierres</p>
                  <p className="text-2xl font-bold">{scenes.filter(s => s.scene_type === 'closing').length}</p>
                </div>
                <Sparkles className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Diálogos</p>
                  <p className="text-2xl font-bold">{Object.values(dialogueCounts).reduce((a, b) => a + b, 0)}</p>
                </div>
                <Users className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros y controles */}
      <Card>
        <CardHeader>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filtros y Vista
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'cards' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('cards')}
              >
                <Theater className="h-4 w-4 mr-2" />
                Tarjetas
              </Button>
              <Button
                variant={viewMode === 'timeline' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('timeline')}
              >
                <Clock className="h-4 w-4 mr-2" />
                Timeline
              </Button>
            </div>
          </div>
        </CardHeader>        <CardContent className="space-y-4">
          {/* Indicación de flujo para crear escenas */}
          {canEdit && !selectedChallenge && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <div className="flex items-center gap-2 text-blue-800">
                <Theater className="h-5 w-5" />
                <span className="font-medium">Para crear una nueva escena:</span>
              </div>
              <p className="text-sm text-blue-700 mt-1">
                1. Selecciona una aventura → 2. Selecciona un reto específico → 3. Haz clic en "Nueva Escena"
              </p>
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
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
                onValueChange={setSelectedChallenge}
                disabled={selectedAdventure === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    selectedAdventure === 'all' 
                      ? "Primero selecciona una aventura" 
                      : "Selecciona un reto específico"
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

            <div>
              <label className="text-sm font-medium mb-2 block">Tipo de Escena</label>
              <Select value={selectedSceneType} onValueChange={setSelectedSceneType}>
                <SelectTrigger>
                  <SelectValue placeholder="Tipo de escena" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los tipos</SelectItem>
                  <SelectItem value="intro">Introducción</SelectItem>
                  <SelectItem value="closing">Cierre</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Búsqueda</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar escenas..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          {selectedAdventure !== 'all' && selectedChallenge && (selectedSceneType !== 'all' || searchTerm) && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">
                Mostrando {filteredScenes.length} de {scenes.length} escenas
              </span>
              <Button variant="outline" size="sm" onClick={clearSearch}>
                Limpiar filtros
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contenido principal */}
      {selectedAdventure === 'all' || !selectedChallenge ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <MapPin className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-lg font-medium mb-2">Selecciona una aventura y un reto</p>
              <p>
                Para ver y gestionar las escenas, primero debes seleccionar una aventura específica 
                y luego un reto. Esto ayuda a mantener organizada la visualización cuando hay muchas escenas.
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
      ) : filteredScenes.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <Clapperboard className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-lg font-medium mb-2">No hay escenas en este reto</p>
              <p>
                Este reto aún no tiene escenas creadas.
                {canEdit && ' Puedes crear la primera escena ahora.'}
              </p>
              {canEdit && (
                <Button className="mt-4" onClick={handleCreateScene}>
                  <Plus className="h-4 w-4 mr-2" />
                  Crear primera escena
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : viewMode === 'cards' ? (
        /* Vista de tarjetas */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredScenes.map((scene) => {
            const SceneIcon = getSceneTypeIcon(scene.scene_type)
            return (
              <Card key={scene.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <SceneIcon className="h-5 w-5 text-purple-600" />
                      <Badge className={getSceneTypeColor(scene.scene_type)}>
                        {scene.scene_type === 'intro' ? 'Introducción' : 'Cierre'}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">#{scene.order_num}</span>
                  </div>
                  <CardTitle className="text-lg line-clamp-2">
                    {scene.name || `Escena ${scene.order_num}`}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {scene.environment_description && (
                      <p className="text-sm text-muted-foreground line-clamp-3">
                        {scene.environment_description}
                      </p>
                    )}
                    
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        <span>{dialogueCounts[scene.id] || 0} diálogos</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        <span>{new Date(scene.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {canEdit && (
                      <div className="flex gap-2 pt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditScene(scene)}
                          className="flex-1"
                        >
                          <Edit className="h-3 w-3 mr-1" />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteScene(scene)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        /* Vista de timeline */
        <div className="space-y-6">
          {Object.entries(scenesByChallenge).map(([challengeId, challengeScenes]) => (
            <Card key={challengeId}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clapperboard className="h-5 w-5 text-purple-600" />
                  {getChallengeName(challengeId)}
                  <Badge variant="outline">{challengeScenes.length} escenas</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {challengeScenes.map((scene, index) => {
                    const SceneIcon = getSceneTypeIcon(scene.scene_type)
                    const isLast = index === challengeScenes.length - 1
                    
                    return (
                      <div key={scene.id} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`p-2 rounded-full ${
                            scene.scene_type === 'intro' 
                              ? 'bg-green-100 text-green-600' 
                              : 'bg-blue-100 text-blue-600'
                          }`}>
                            <SceneIcon className="h-4 w-4" />
                          </div>
                          {!isLast && (
                            <div className="w-px bg-gray-200 h-12 mt-2"></div>
                          )}
                        </div>
                        
                        <div className="flex-1 pb-8">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="font-medium">
                              {scene.name || `Escena ${scene.order_num}`}
                            </h4>
                            <div className="flex items-center gap-2">
                              <Badge className={getSceneTypeColor(scene.scene_type)}>
                                {scene.scene_type === 'intro' ? 'Introducción' : 'Cierre'}
                              </Badge>
                              <span className="text-xs text-muted-foreground">#{scene.order_num}</span>
                            </div>
                          </div>
                          
                          {scene.environment_description && (
                            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                              {scene.environment_description}
                            </p>
                          )}
                          
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {dialogueCounts[scene.id] || 0} diálogos
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(scene.created_at).toLocaleDateString()}
                              </span>
                            </div>
                            
                            {canEdit && (
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditScene(scene)}
                                >
                                  <Edit className="h-3 w-3 mr-1" />
                                  Editar
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeleteScene(scene)}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Diálogo de escena */}
      <SceneDialog
        scene={selectedScene}
        challengeId={selectedChallengeForDialog}
        challengeName={selectedChallengeForDialog ? getChallengeName(selectedChallengeForDialog) : undefined}
        adventureName={selectedChallengeForDialog ? getAdventureName(selectedChallengeForDialog) : undefined}
        isOpen={isSceneDialogOpen}
        onClose={() => setIsSceneDialogOpen(false)}
        onSuccess={handleSceneDialogSuccess}
      />
    </div>
  )
}
