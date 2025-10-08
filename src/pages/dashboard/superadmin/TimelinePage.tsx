import { useState, useCallback, useMemo, useEffect } from 'react'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { gameContentService } from '@/services/game-content.service'
import type { World, Adventure, Challenge, Scene, Dialogue, Character, MechanicType } from '@/types/game-content'
import { 
  Globe, 
  Map, 
  Trophy, 
  Eye, 
  MessageSquare, 
  Users, 
  ChevronDown, 
  ChevronRight, 
  Edit, 
  Search, 
  Filter, 
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Sparkles,
  MessageCircle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { WorldEditModal } from '@/components/modals/WorldEditModal'
import { AdventureEditModal } from '@/components/modals/AdventureEditModal'
import { SceneDialog } from '@/components/SceneDialog'
import { DialogueDialog } from '@/components/DialogueDialog'
import { ChallengeDialog } from '@/components/ChallengeDialog'

interface TimelineData {
  worlds: World[]
  adventures: Adventure[]
  challenges: Challenge[]
  characters: Character[]
  scenes: Scene[]
  dialogues: Dialogue[]
  mechanicTypes: MechanicType[]
}

interface LoadingState {
  worlds: boolean
  adventures: boolean
  challenges: { [adventureId: string]: boolean }
  scenes: { [challengeId: string]: boolean }
  dialogues: { [sceneId: string]: boolean }
}

interface ExpandedState {
  [key: string]: boolean
}

export default function TimelinePage() {
  const { toast } = useToast()
  const { profile } = useAuth()
  
  // Estados principales
  const [data, setData] = useState<TimelineData>({
    worlds: [],
    adventures: [],
    challenges: [],
    characters: [],
    scenes: [],
    dialogues: [],
    mechanicTypes: []
  })
  const [loading, setLoading] = useState(true)
  const [loadingStates, setLoadingStates] = useState<LoadingState>({
    worlds: false,
    adventures: false,
    challenges: {},
    scenes: {},
    dialogues: {}
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [expanded, setExpanded] = useState<ExpandedState>({})
  
  // Estados para modales de edición
  const [isWorldModalOpen, setIsWorldModalOpen] = useState(false)
  const [editingWorld, setEditingWorld] = useState<World | null>(null)
  const [isAdventureModalOpen, setIsAdventureModalOpen] = useState(false)
  const [editingAdventure, setEditingAdventure] = useState<Adventure | null>(null)
  const [isSceneDialogOpen, setIsSceneDialogOpen] = useState(false)
  const [editingScene, setEditingScene] = useState<Scene | null>(null)
  const [selectedChallengeForDialog, setSelectedChallengeForDialog] = useState<string>('')
  const [isDialogueDialogOpen, setIsDialogueDialogOpen] = useState(false)
  const [editingDialogue, setEditingDialogue] = useState<Dialogue | null>(null)
  const [isChallengeDialogOpen, setIsChallengeDialogOpen] = useState(false)
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null)

  // Handlers para abrir modales de edición
  // IMPLEMENTACIÓN: Para mundos, aventuras, escenas, diálogos y retos, se reutilizan los modales robustos 
  // extraídos de las páginas de gestión (WorldEditModal, AdventureEditModal, SceneDialog, DialogueDialog y ChallengeDialog). 
  // Esto sigue el principio DRY y mantiene la consistencia de la UI sin duplicar código complejo.
  const handleEditWorld = useCallback((world: World) => {
    // Abrir modal de edición de mundo reutilizable
    setEditingWorld(world)
    setIsWorldModalOpen(true)
  }, [])

  const handleEditAdventure = useCallback((adventure: Adventure) => {
    // Abrir modal de edición de aventura reutilizable
    setEditingAdventure(adventure)
    setIsAdventureModalOpen(true)
  }, [])

  const handleEditChallenge = useCallback((challenge: Challenge) => {
    // Abrir modal de edición de reto reutilizable
    setEditingChallenge(challenge)
    setIsChallengeDialogOpen(true)
  }, [])

  const handleEditScene = useCallback((scene: Scene) => {
    // Abrir modal de edición de escena reutilizable
    setEditingScene(scene)
    setSelectedChallengeForDialog(scene.challenge_id)
    setIsSceneDialogOpen(true)
  }, [])

  const handleEditDialogue = useCallback((dialogue: Dialogue) => {
    // Abrir modal de edición de diálogo reutilizable
    setEditingDialogue(dialogue)
    setIsDialogueDialogOpen(true)
  }, [])

  // Funciones helper para el SceneDialog
  const getChallengeName = (challengeId: string) => {
    return data.challenges.find(c => c.id === challengeId)?.name || 'Reto desconocido'
  }

  const getAdventureName = (challengeId: string) => {
    const challenge = data.challenges.find(c => c.id === challengeId)
    if (!challenge) return 'Aventura desconocida'
    return data.adventures.find(a => a.id === challenge.adventure_id)?.name || 'Aventura desconocida'
  }

  const getChallengeIdFromDialogue = (dialogue: Dialogue) => {
    const scene = data.scenes.find(s => s.id === dialogue.scene_id)
    return scene?.challenge_id || ''
  }

  const handleSceneDialogSuccess = async () => {
    await loadTimelineData()
  }

  const handleDialogueDialogSuccess = async () => {
    await loadTimelineData()
  }

  const handleChallengeDialogSuccess = async () => {
    // Si hay un challenge siendo editado, recargar específicamente su aventura
    if (editingChallenge?.adventure_id) {
      console.log('🔄 Reloading challenges for adventure:', editingChallenge.adventure_id)
      
      // Forzar la recarga de challenges para esta aventura
      await loadAdventureChallenges(editingChallenge.adventure_id, true)
    } else {
      // Fallback: recargar todo
      await loadTimelineData()
    }
  }

  // Verificar permisos del usuario
  const canEdit = profile?.role === 'superadmin'
  const canView = ['superadmin', 'admin', 'student'].includes(profile?.role || '')

  // Cargar datos iniciales
  useEffect(() => {
    if (canView) {
      loadTimelineData()
    }
  }, [canView])

  const loadTimelineData = async () => {
    try {
      setLoading(true)
      
      // Cargar solo datos básicos inicialmente (NO cargar challenges)
      const [
        worldsResult,
        adventuresResult, 
        charactersResult,
        mechanicTypesResult
      ] = await Promise.all([
        gameContentService.getAllWorlds(),
        gameContentService.getAllAdventures(),
        gameContentService.getCharactersWithExpressions(),
        gameContentService.getAllMechanicTypes()
      ])

      const timelineData: TimelineData = {
        worlds: worldsResult.data || [],
        adventures: adventuresResult.data || [],
        challenges: [], // Inicialmente vacío - se cargará bajo demanda
        characters: charactersResult.data || [],
        scenes: [],
        dialogues: [],
        mechanicTypes: mechanicTypesResult.data || []
      }

      setData(timelineData)
      
      // Auto-expandir primer mundo o primera aventura
      if (timelineData.worlds.length > 0) {
        setExpanded({ [`world-${timelineData.worlds[0].id}`]: true })
      } else if (timelineData.adventures.length > 0) {
        setExpanded({ [`adventure-${timelineData.adventures[0].id}`]: true })
      }
      
    } catch (error) {
      console.error('Error loading timeline data:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar los datos del timeline',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Cargar retos de una aventura específica (carga lazy)
  const loadAdventureChallenges = useCallback(async (adventureId: string, forceReload = false) => {
    if (loadingStates.challenges[adventureId] && !forceReload) return
    
    setLoadingStates(prev => ({
      ...prev,
      challenges: { ...prev.challenges, [adventureId]: true }
    }))

    try {
      console.log('📡 Loading challenges for adventure:', adventureId, forceReload ? '(forced reload)' : '')
      const challengesResult = await gameContentService.getChallengesByAdventureId(adventureId)
      
      if (challengesResult.data) {
        console.log('✅ Loaded', challengesResult.data.length, 'challenges for adventure:', adventureId)
        setData(prev => ({
          ...prev,
          challenges: [
            ...prev.challenges.filter(c => String(c.adventure_id) !== String(adventureId)),
            ...(challengesResult.data || [])
          ]
        }))
      }
    } catch (error) {
      console.error(`Error loading challenges for adventure ${adventureId}:`, error)
      toast({
        title: 'Error',
        description: `Error al cargar retos de la aventura`,
        variant: 'destructive',
      })
    } finally {
      setLoadingStates(prev => ({
        ...prev,
        challenges: { ...prev.challenges, [adventureId]: false }
      }))
    }
  }, [loadingStates.challenges, toast])

  // Cargar escenas de un reto específico (carga lazy)
  const loadChallengeScenes = useCallback(async (challengeId: string) => {
    if (loadingStates.scenes[challengeId]) return
    
    setLoadingStates(prev => ({
      ...prev,
      scenes: { ...prev.scenes, [challengeId]: true }
    }))

    try {
      const scenesResult = await gameContentService.getScenes(challengeId)
      
      if (scenesResult.data) {
        setData(prev => ({
          ...prev,
          scenes: [
            ...prev.scenes.filter(s => String(s.challenge_id) !== String(challengeId)),
            ...(scenesResult.data || [])
          ]
        }))
      }
    } catch (error) {
      console.error(`Error loading scenes for challenge ${challengeId}:`, error)
      toast({
        title: 'Error',
        description: `Error al cargar escenas del reto`,
        variant: 'destructive',
      })
    } finally {
      setLoadingStates(prev => ({
        ...prev,
        scenes: { ...prev.scenes, [challengeId]: false }
      }))
    }
  }, [loadingStates.scenes, toast])

  // Cargar diálogos de una escena específica (carga lazy)
  const loadSceneDialogues = useCallback(async (sceneId: string) => {
    if (loadingStates.dialogues[sceneId]) return
    
    setLoadingStates(prev => ({
      ...prev,
      dialogues: { ...prev.dialogues, [sceneId]: true }
    }))

    try {
      const dialoguesResult = await gameContentService.getDialogues(sceneId)
      
      if (dialoguesResult.data) {
        setData(prev => ({
          ...prev,
          dialogues: [
            ...prev.dialogues.filter(d => String(d.scene_id) !== String(sceneId)),
            ...(dialoguesResult.data || [])
          ]
        }))
      }
    } catch (error) {
      console.error(`Error loading dialogues for scene ${sceneId}:`, error)
      toast({
        title: 'Error',
        description: `Error al cargar diálogos de la escena`,
        variant: 'destructive',
      })
    } finally {
      setLoadingStates(prev => ({
        ...prev,
        dialogues: { ...prev.dialogues, [sceneId]: false }
      }))
    }
  }, [loadingStates.dialogues, toast])

  // Toggle expansión de elementos con carga lazy
  const toggleExpanded = useCallback(async (key: string) => {
    const isCurrentlyExpanded = expanded[key]
    
    setExpanded(prev => ({
      ...prev,
      [key]: !prev[key]
    }))

    // Si se está expandiendo (no colapsando)
    if (!isCurrentlyExpanded) {
      
      // Si es una aventura, cargar retos si no están ya cargados
      if (key.startsWith('adventure-')) {
        const adventureId = key.replace('adventure-', '')
        const existingChallenges = data.challenges.filter(c => String(c.adventure_id) === String(adventureId))
        
        if (existingChallenges.length === 0) {
          await loadAdventureChallenges(adventureId)
        }
      }
      
      // Si es un reto completo (challenge-group-), cargar escenas si no están ya cargadas
      if (key.startsWith('challenge-group-')) {
        const challengeId = key.replace('challenge-group-', '')
        const existingScenes = data.scenes.filter(s => String(s.challenge_id) === String(challengeId))
        
        if (existingScenes.length === 0) {
          await loadChallengeScenes(challengeId)
        }
      }
      
      // Si es una sección de diálogos (intro/closing), cargar escenas si no están ya cargadas
      // NOTA: Esto se mantiene para compatibilidad, pero ahora se maneja principalmente por challenge-group
      if (key.startsWith('intro-') || key.startsWith('closing-')) {
        let challengeId = ''
        if (key.startsWith('intro-')) {
          challengeId = key.replace('intro-', '')
        } else if (key.startsWith('closing-')) {
          challengeId = key.replace('closing-', '')
        }
        
        if (challengeId) {
          const existingScenes = data.scenes.filter(s => String(s.challenge_id) === String(challengeId))
          
          if (existingScenes.length === 0) {
            await loadChallengeScenes(challengeId)
          }
        }
      }
      
      // Si es una escena, cargar diálogos si no están ya cargados
      if (key.startsWith('scene-')) {
        const sceneId = key.replace('scene-', '')
        const existingDialogues = data.dialogues.filter(d => String(d.scene_id) === String(sceneId))
        
        if (existingDialogues.length === 0) {
          await loadSceneDialogues(sceneId)
        }
      }
    }
  }, [expanded, data.challenges, data.scenes, data.dialogues, loadAdventureChallenges, loadChallengeScenes, loadSceneDialogues])

  // Filtrar datos según búsqueda y filtros
  const filteredData = useMemo(() => {
    let filtered = { ...data }
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered.worlds = filtered.worlds.filter(item => 
        item.name.toLowerCase().includes(term) || 
        item.description?.toLowerCase().includes(term)
      )
      filtered.adventures = filtered.adventures.filter(item => 
        item.name.toLowerCase().includes(term) || 
        item.description?.toLowerCase().includes(term)
      )
      filtered.challenges = filtered.challenges.filter(item => 
        item.name.toLowerCase().includes(term)
      )
      filtered.scenes = filtered.scenes.filter(item => 
        (item.name || '').toLowerCase().includes(term)
      )
      filtered.dialogues = filtered.dialogues.filter(item => 
        item.text.toLowerCase().includes(term)
      )
    }

    return filtered
  }, [data, searchTerm, filterType])

  // Obtener estadísticas generales
  const stats = useMemo(() => {
    const totalWorlds = data.worlds.length
    const totalAdventures = data.adventures.length
    const totalChallenges = data.challenges.length
    const totalScenes = data.scenes.length
    const totalDialogues = data.dialogues.length
    const totalCharacters = data.characters.length

    // Calcular qué aventuras han cargado sus retos
    const adventuresWithLoadedChallenges = data.adventures.filter(adventure => 
      data.challenges.some(challenge => String(challenge.adventure_id) === String(adventure.id)) ||
      loadingStates.challenges[adventure.id] === false // Se intentó cargar pero están vacíos
    ).length

    // Calcular qué retos han cargado sus escenas
    const challengesWithLoadedScenes = data.challenges.filter(challenge =>
      data.scenes.some(scene => String(scene.challenge_id) === String(challenge.id)) ||
      loadingStates.scenes[challenge.id] === false // Se intentó cargar pero están vacías
    ).length

    // Calcular completitud solo de los datos cargados
    const challengesWithScenes = data.challenges.filter(challenge => 
      data.scenes.some(scene => String(scene.challenge_id) === String(challenge.id))
    ).length

    const scenesWithDialogues = data.scenes.filter(scene => 
      data.dialogues.some(dialogue => String(dialogue.scene_id) === String(scene.id))
    ).length

    // Calcular porcentajes de datos cargados
    const adventuresDataLoaded = totalAdventures > 0 ? Math.round((adventuresWithLoadedChallenges / totalAdventures) * 100) : 100
    const challengesDataLoaded = totalChallenges > 0 ? Math.round((challengesWithLoadedScenes / totalChallenges) * 100) : 0

    return {
      totalWorlds,
      totalAdventures,
      totalChallenges,
      totalScenes,
      totalDialogues,
      totalCharacters,
      challengesWithScenes,
      scenesWithDialogues,
      adventuresWithLoadedChallenges,
      challengesWithLoadedScenes,
      adventuresDataLoaded,
      challengesDataLoaded,
      completionRate: totalChallenges > 0 ? Math.round((challengesWithScenes / totalChallenges) * 100) : 0,
      // Indicadores de si hay datos pendientes de cargar
      hasPendingChallenges: adventuresDataLoaded < 100,
      hasPendingScenes: challengesDataLoaded < 100 && totalChallenges > 0
    }
  }, [data, loadingStates])

  if (!canView) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold">Acceso Denegado</h3>
          <p className="text-muted-foreground">No tienes permisos para ver esta página</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Cargando timeline...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold">Timeline</h1>
            <p className="text-muted-foreground">
              Vista general de toda la estructura narrativa del juego
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Última actualización: {new Date().toLocaleString()}
            </span>
          </div>
        </div>

        {/* Estadísticas rápidas */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <Globe className="h-6 w-6 mx-auto mb-2 text-indigo-600" />
              <div className="text-2xl font-bold">{stats.totalWorlds}</div>
              <div className="text-xs text-muted-foreground">Mundos</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Map className="h-6 w-6 mx-auto mb-2 text-blue-600" />
              <div className="text-2xl font-bold">{stats.totalAdventures}</div>
              <div className="text-xs text-muted-foreground">Aventuras</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Trophy className="h-6 w-6 mx-auto mb-2 text-green-600" />
              <div className="text-2xl font-bold">
                {stats.totalChallenges}
                {stats.hasPendingChallenges && (
                  <span className="text-sm text-blue-600 ml-1">+</span>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                Retos{stats.hasPendingChallenges && ' (cargados)'}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Eye className="h-6 w-6 mx-auto mb-2 text-purple-600" />
              <div className="text-2xl font-bold">
                {stats.totalScenes}
                {stats.hasPendingScenes && (
                  <span className="text-sm text-blue-600 ml-1">+</span>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                Escenas{stats.hasPendingScenes && ' (cargadas)'}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <MessageSquare className="h-6 w-6 mx-auto mb-2 text-orange-600" />
              <div className="text-2xl font-bold">{stats.totalDialogues}</div>
              <div className="text-xs text-muted-foreground">Diálogos</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Users className="h-6 w-6 mx-auto mb-2 text-red-600" />
              <div className="text-2xl font-bold">{stats.totalCharacters}</div>
              <div className="text-xs text-muted-foreground">Personajes</div>
            </CardContent>
          </Card>
        </div>

        {/* Controles de filtrado y búsqueda */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar en el timeline..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-48">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filtrar por tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los elementos</SelectItem>
              <SelectItem value="worlds">Solo Mundos</SelectItem>
              <SelectItem value="adventures">Solo Aventuras</SelectItem>
              <SelectItem value="challenges">Solo Retos</SelectItem>
              <SelectItem value="scenes">Solo Escenas</SelectItem>
              <SelectItem value="dialogues">Solo Diálogos</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Contenido principal del timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Timeline principal */}
        <div className="lg:col-span-3">
          <TimelineContent 
            data={filteredData}
            expanded={expanded}
            onToggleExpanded={toggleExpanded}
            canEdit={canEdit}
            loadingStates={loadingStates}
            onEditWorld={handleEditWorld}
            onEditAdventure={handleEditAdventure}
            onEditChallenge={handleEditChallenge}
            onEditScene={handleEditScene}
            onEditDialogue={handleEditDialogue}
          />
        </div>

        {/* Sidebar con información adicional */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Progreso General</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Estado de carga de datos */}
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Datos de Aventuras Cargados</span>
                      <span>{stats.adventuresWithLoadedChallenges}/{stats.totalAdventures}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${stats.adventuresDataLoaded === 100 ? 'bg-green-600' : 'bg-blue-600'}`}
                        style={{ width: `${stats.adventuresDataLoaded}%` }}
                      ></div>
                    </div>
                    {stats.hasPendingChallenges && (
                      <p className="text-xs text-muted-foreground mt-1">
                        💡 Expande aventuras para ver sus retos
                      </p>
                    )}
                  </div>

                  {stats.totalChallenges > 0 && (
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Datos de Retos Cargados</span>
                        <span>{stats.challengesWithLoadedScenes}/{stats.totalChallenges}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${stats.challengesDataLoaded === 100 ? 'bg-green-600' : 'bg-blue-600'}`}
                          style={{ width: `${stats.challengesDataLoaded}%` }}
                        ></div>
                      </div>
                      {stats.hasPendingScenes && (
                        <p className="text-xs text-muted-foreground mt-1">
                          💡 Expande retos para ver sus escenas
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Separador */}
                <div className="border-t border-gray-200 my-3"></div>

                {/* Progreso de contenido (solo datos cargados) */}
                <div className="space-y-3">
                  <h4 className="font-medium text-sm text-gray-700">Progreso de Contenido</h4>
                  
                  {stats.totalChallenges > 0 ? (
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Retos con Escenas</span>
                        <span>{stats.challengesWithScenes}/{stats.totalChallenges}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full" 
                          style={{ width: `${stats.completionRate}%` }}
                        ></div>
                      </div>
                      {stats.completionRate < 100 && stats.totalChallenges > 0 && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {stats.totalChallenges - stats.challengesWithScenes} retos necesitan escenas
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground bg-blue-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-blue-600" />
                        <span>Expande aventuras para cargar retos y ver el progreso</span>
                      </div>
                    </div>
                  )}

                  {stats.totalScenes > 0 ? (
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span>Escenas con Diálogos</span>
                        <span>{stats.scenesWithDialogues}/{stats.totalScenes}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-600 h-2 rounded-full" 
                          style={{ 
                            width: `${stats.totalScenes > 0 ? Math.round((stats.scenesWithDialogues / stats.totalScenes) * 100) : 0}%` 
                          }}
                        ></div>
                      </div>
                      {stats.scenesWithDialogues < stats.totalScenes && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {stats.totalScenes - stats.scenesWithDialogues} escenas necesitan diálogos
                        </p>
                      )}
                    </div>
                  ) : stats.totalChallenges > 0 ? (
                    <div className="text-sm text-muted-foreground bg-purple-50 p-3 rounded-lg">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-purple-600" />
                        <span>Expande retos para cargar escenas y ver el progreso</span>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Leyenda</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span>Completo</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <span>En progreso</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <span>Pendiente de cargar</span>
                </div>
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  <span>Vacío</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* Modal de edición de mundo */}
      <WorldEditModal
        isOpen={isWorldModalOpen}
        onClose={() => setIsWorldModalOpen(false)}
        world={editingWorld}
        onSuccess={() => {
          loadTimelineData() // Recargar datos después de editar un mundo
          setIsWorldModalOpen(false)
        }}
      />
      
      {/* Modal de edición de aventura */}
      <AdventureEditModal
        isOpen={isAdventureModalOpen}
        onClose={() => setIsAdventureModalOpen(false)}
        adventure={editingAdventure}
        worlds={data.worlds}
        onSuccess={() => {
          loadTimelineData() // Recargar datos después de editar una aventura
          setIsAdventureModalOpen(false)
        }}
      />
      
      {/* Modal de edición de escena */}
      <SceneDialog
        scene={editingScene}
        challengeId={selectedChallengeForDialog}
        challengeName={selectedChallengeForDialog ? getChallengeName(selectedChallengeForDialog) : undefined}
        adventureName={selectedChallengeForDialog ? getAdventureName(selectedChallengeForDialog) : undefined}
        isOpen={isSceneDialogOpen}
        onClose={() => setIsSceneDialogOpen(false)}
        onSuccess={handleSceneDialogSuccess}
      />
      
      {/* Modal de edición de diálogo */}
      <DialogueDialog
        dialogue={editingDialogue}
        challengeId={editingDialogue ? getChallengeIdFromDialogue(editingDialogue) : ''}
        isOpen={isDialogueDialogOpen}
        onClose={() => setIsDialogueDialogOpen(false)}
        onSuccess={handleDialogueDialogSuccess}
      />
      
      {/* Modal de edición de reto */}
      <ChallengeDialog
        challenge={editingChallenge}
        adventures={data.adventures}
        mechanicTypes={data.mechanicTypes}
        isOpen={isChallengeDialogOpen}
        onClose={() => {
          setIsChallengeDialogOpen(false)
          setEditingChallenge(null) // Limpiar challenge editado
        }}
        onSuccess={handleChallengeDialogSuccess}
      />
    </div>
  )
}

// Componente para el contenido principal del timeline
interface TimelineContentProps {
  data: TimelineData
  expanded: ExpandedState
  onToggleExpanded: (key: string) => Promise<void>
  canEdit: boolean
  loadingStates: LoadingState
  onEditWorld: (world: World) => void
  onEditAdventure: (adventure: Adventure) => void
  onEditChallenge: (challenge: Challenge) => void
  onEditScene: (scene: Scene) => void
  onEditDialogue: (dialogue: Dialogue) => void
}

function TimelineContent({ data, expanded, onToggleExpanded, canEdit, loadingStates, onEditWorld, onEditAdventure, onEditChallenge, onEditScene, onEditDialogue }: TimelineContentProps) {
  return (
    <div className="space-y-8">
      {/* Mostrar mundos con su jerarquía completa */}
      {data.worlds.sort((a, b) => a.order_num - b.order_num).map((world) => (
        <WorldTimelineItem
          key={world.id}
          world={world}
          adventures={data.adventures.filter(a => String(a.world_id) === String(world.id))}
          challenges={data.challenges}
          scenes={data.scenes}
          dialogues={data.dialogues}
          characters={data.characters}
          expanded={expanded}
          onToggleExpanded={onToggleExpanded}
          canEdit={canEdit}
          loadingStates={loadingStates}
          onEditWorld={onEditWorld}
          onEditAdventure={onEditAdventure}
          onEditChallenge={onEditChallenge}
          onEditScene={onEditScene}
          onEditDialogue={onEditDialogue}
        />
      ))}
      
      {/* Aventuras huérfanas (sin mundo) */}
      {data.adventures.filter(a => !a.world_id).length > 0 && (
        <div className="border-l-4 border-amber-200 pl-6 relative">
          <div className="absolute -left-2 top-0 w-4 h-4 bg-amber-600 rounded-full"></div>
          <div className="mb-4">
            <h3 className="font-semibold text-xl flex items-center gap-2">
              <Map className="h-6 w-6 text-amber-600" />
              Aventuras Independientes
            </h3>
            <p className="text-sm text-muted-foreground">
              Aventuras que no están asociadas a ningún mundo
            </p>
          </div>
          <div className="space-y-6">
            {data.adventures.filter(a => !a.world_id).sort((a, b) => a.order_num - b.order_num).map((adventure) => (
              <AdventureTimelineItem
                key={adventure.id}
                adventure={adventure}
                challenges={data.challenges.filter(c => String(c.adventure_id) === String(adventure.id))}
                scenes={data.scenes}
                dialogues={data.dialogues}
                characters={data.characters}
                expanded={expanded}
                onToggleExpanded={onToggleExpanded}
                canEdit={canEdit}
                loadingStates={loadingStates}
                onEditAdventure={onEditAdventure}
                onEditChallenge={onEditChallenge}
                onEditScene={onEditScene}
                onEditDialogue={onEditDialogue}
              />
            ))}
          </div>
        </div>
      )}
      
      {/* Retos huérfanos (sin aventura) */}
      {data.challenges.filter(c => !c.adventure_id).length > 0 && (
        <div className="border-l-4 border-green-200 pl-6 relative">
          <div className="absolute -left-2 top-0 w-4 h-4 bg-green-600 rounded-full"></div>
          <div className="mb-4">
            <h3 className="font-semibold text-xl flex items-center gap-2">
              <Trophy className="h-6 w-6 text-green-600" />
              Retos Independientes
            </h3>
            <p className="text-sm text-muted-foreground">
              Retos que no están asociados a ninguna aventura
            </p>
          </div>
          <div className="space-y-4">
            {data.challenges.filter(c => !c.adventure_id).sort((a, b) => a.order_num - b.order_num).map((challenge) => (
              <div key={challenge.id} className="bg-gray-50 p-4 rounded-lg">
                <div className="flex items-center gap-3">
                  <Trophy className="h-5 w-5 text-green-600" />
                  <div className="flex-1">
                    <h4 className="font-medium">{challenge.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {data.scenes.filter(s => String(s.challenge_id) === String(challenge.id)).length} escenas
                    </p>
                  </div>
                  {canEdit && (
                    <Button variant="ghost" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Diálogos huérfanos (sin escena) */}
      {data.dialogues.filter(d => !d.scene_id).length > 0 && (
        <div className="border-l-4 border-purple-200 pl-6 relative">
          <div className="absolute -left-2 top-0 w-4 h-4 bg-purple-600 rounded-full"></div>
          <div className="mb-4">
            <h3 className="font-semibold text-xl flex items-center gap-2">
              <MessageSquare className="h-6 w-6 text-purple-600" />
              Diálogos Independientes
            </h3>
            <p className="text-sm text-muted-foreground">
              Diálogos que no están asociados a ninguna escena
            </p>
          </div>
          <div className="space-y-2">
            {data.dialogues.filter(d => !d.scene_id).map((dialogue, index) => (
              <div key={dialogue.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <MessageSquare className="h-4 w-4 text-purple-600" />
                <div className="flex-1">
                  <div className="font-medium">
                    Diálogo {index + 1}
                  </div>
                  <div className="text-sm text-muted-foreground truncate">
                    {dialogue.text}
                  </div>
                </div>
                {canEdit && (
                  <Button variant="ghost" size="sm">
                    <Edit className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Mensaje cuando no hay contenido */}
      {data.worlds.length === 0 && data.adventures.length === 0 && data.challenges.length === 0 && (
        <div className="text-center py-12">
          <Sparkles className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">¡Comienza tu historia!</h3>
          <p className="text-muted-foreground">
            Crea mundos, aventuras, retos y diálogos para construir tu narrativa interactiva
          </p>
        </div>
      )}
    </div>
  )
}

// Componente para mostrar un mundo en el timeline
interface WorldTimelineProps {
  world: World
  adventures: Adventure[]
  challenges: Challenge[]
  scenes: Scene[]
  dialogues: Dialogue[]
  characters: Character[]
  expanded: ExpandedState
  onToggleExpanded: (key: string) => Promise<void>
  canEdit: boolean
  loadingStates: LoadingState
  onEditWorld: (world: World) => void
  onEditAdventure: (adventure: Adventure) => void
  onEditChallenge: (challenge: Challenge) => void
  onEditScene: (scene: Scene) => void
  onEditDialogue: (dialogue: Dialogue) => void
}

function WorldTimelineItem({ 
  world, 
  adventures, 
  challenges, 
  scenes, 
  dialogues, 
  characters, 
  expanded, 
  onToggleExpanded, 
  canEdit,
  loadingStates,
  onEditWorld,
  onEditAdventure,
  onEditChallenge,
  onEditScene,
  onEditDialogue
}: WorldTimelineProps) {
  const worldKey = `world-${world.id}`
  const isExpanded = expanded[worldKey]

  return (
    <div className="border-l-4 border-indigo-200 pl-6 relative">
      <div className="absolute -left-2 top-0 w-4 h-4 bg-indigo-600 rounded-full"></div>
      
      <div className="mb-4">
        <div 
          className="flex items-center justify-between cursor-pointer hover:bg-gray-50 p-3 rounded-lg transition-colors"
          onClick={() => onToggleExpanded(worldKey)}
        >
          <div className="flex items-center gap-3">
            {isExpanded ? (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            )}
            <Globe className="h-6 w-6 text-indigo-600" />
            <div>
              <h3 className="font-semibold text-xl">{world.name}</h3>
              <p className="text-sm text-muted-foreground">{world.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-indigo-600">
              {adventures.length} aventuras
            </Badge>
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={() => onEditWorld(world)}>
                <Edit className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
      
      {isExpanded && (
        <div className="space-y-6 pl-4">
          {adventures.sort((a, b) => a.order_num - b.order_num).map((adventure, index) => (
            <div key={adventure.id} className="relative">
              {/* Línea conectora */}
              {index < adventures.length - 1 && (
                <div className="absolute left-2 top-8 w-px h-full bg-blue-200"></div>
              )}
              
              {/* Punto del timeline */}
              <div className="flex items-start gap-4">
                <div className="w-4 h-4 bg-blue-500 rounded-full mt-2 relative z-10"></div>
                <div className="flex-1">
                  <AdventureTimelineItem
                    adventure={adventure}
                    challenges={challenges.filter(c => String(c.adventure_id) === String(adventure.id))}
                    scenes={scenes}
                    dialogues={dialogues}
                    characters={characters}
                    expanded={expanded}
                    onToggleExpanded={onToggleExpanded}
                    canEdit={canEdit}
                    loadingStates={loadingStates}
                    onEditAdventure={onEditAdventure}
                    onEditChallenge={onEditChallenge}
                    onEditScene={onEditScene}
                    onEditDialogue={onEditDialogue}
                  />
                </div>
              </div>
            </div>
          ))}
          
          {adventures.length === 0 && (
            <div className="text-center py-6 text-muted-foreground">
              <Map className="h-8 w-8 mx-auto mb-2" />
              <p>No hay aventuras en este mundo</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Componente para mostrar diálogos de un reto específico
interface ChallengeDialoguesSectionProps {
  title: string
  description: string
  dialogues: Dialogue[]
  scenes: Scene[]
  characters: Character[]
  expanded: ExpandedState
  onToggleExpanded: (key: string) => Promise<void>
  canEdit: boolean
  sectionKey: string
  borderColor: string
  iconColor: string
  badgeColor: string
  challenge: Challenge
  loadingStates: LoadingState
  onEditScene: (scene: Scene) => void
  onEditDialogue: (dialogue: Dialogue) => void
}

function ChallengeDialoguesSection({
  title,
  description,
  dialogues,
  scenes,
  characters,
  expanded,
  onToggleExpanded,
  canEdit,
  sectionKey,
  borderColor,
  iconColor,
  badgeColor,
  challenge,
  loadingStates,
  onEditScene,
  onEditDialogue
}: ChallengeDialoguesSectionProps) {
  const isExpanded = expanded[sectionKey]
  
  // Verificar si las escenas se están cargando para esta sección
  const isLoading = loadingStates.scenes[challenge.id] || false

  return (
    <div className={`border-l-4 ${borderColor} pl-6 relative`}>
      <div className="absolute -left-2 top-0 w-4 h-4 bg-purple-600 rounded-full"></div>
      
      <div className="mb-4">
        <div 
          className="flex items-center justify-between cursor-pointer hover:bg-gray-50 p-3 rounded-lg transition-colors"
          onClick={() => onToggleExpanded(sectionKey)}
        >
          <div className="flex items-center gap-3">
            {isExpanded ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            )}
            <MessageCircle className={`h-5 w-5 ${iconColor}`} />
            <div>
              <h5 className="font-medium text-base">{title}</h5>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs bg-blue-50">
              {challenge.name}
            </Badge>
            {isLoading ? (
              <Badge variant="outline" className={badgeColor}>
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-600 mr-1"></div>
                Cargando...
              </Badge>
            ) : (
              <Badge variant="outline" className={badgeColor}>
                {dialogues.length > 0 ? `${dialogues.length} diálogos` : "Ver escenas para diálogos"}
              </Badge>
            )}
            <Badge variant="secondary" className="text-xs">
              {isLoading ? "... escenas" : `${scenes.length} escenas`}
            </Badge>
          </div>
        </div>
      </div>
      
      {isExpanded && (
        <div className="space-y-4 pl-4">
          {/* Mostrar indicador de carga si las escenas se están cargando */}
          <LoadingIndicator 
            isLoading={isLoading} 
            loadingText="Cargando escenas..." 
            color="border-purple-600"
          />
          
          {/* Mostrar escenas si no se están cargando */}
          {!isLoading && scenes.length > 0 && scenes.sort((a, b) => a.order_num - b.order_num).map((scene, index) => {
            const sceneDialogues = dialogues.filter(d => String(d.scene_id) === String(scene.id))
            const isLast = index === scenes.length - 1
            
            return (
              <div key={scene.id} className="relative">
                {/* Línea conectora */}
                {!isLast && (
                  <div className="absolute left-2 top-8 w-px h-full bg-gray-200"></div>
                )}
                
                <div className="flex items-start gap-4">
                  <div className="w-4 h-4 bg-purple-500 rounded-full mt-2"></div>
                  <div className="flex-1">
                    <SceneTimelineItem
                      scene={scene}
                      dialogues={sceneDialogues}
                      characters={characters}
                      expanded={expanded}
                      onToggleExpanded={onToggleExpanded}
                      canEdit={canEdit}
                      loadingStates={loadingStates}
                      onEditScene={onEditScene}
                      onEditDialogue={onEditDialogue}
                    />
                  </div>
                </div>
              </div>
            )
          })}
          
          {/* Mostrar mensaje si no hay escenas después de cargar */}
          {!isLoading && scenes.length === 0 && (
            <div className="text-center py-4 text-muted-foreground">
              <Eye className="h-6 w-6 mx-auto mb-2" />
              <p className="text-sm">No hay escenas en esta sección</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Componente para mostrar un aventura en el timeline
interface AdventureTimelineItemProps {
  adventure: Adventure
  challenges: Challenge[]
  scenes: Scene[]
  dialogues: Dialogue[]
  characters: Character[]
  expanded: ExpandedState
  onToggleExpanded: (key: string) => Promise<void>
  canEdit: boolean
  loadingStates: LoadingState
  onEditAdventure: (adventure: Adventure) => void
  onEditChallenge: (challenge: Challenge) => void
  onEditScene: (scene: Scene) => void
  onEditDialogue: (dialogue: Dialogue) => void
}

function AdventureTimelineItem({ 
  adventure, 
  challenges, 
  scenes, 
  dialogues, 
  characters, 
  expanded, 
  onToggleExpanded, 
  canEdit,
  loadingStates,
  onEditAdventure,
  onEditChallenge,
  onEditScene,
  onEditDialogue
}: AdventureTimelineItemProps) {
  const adventureKey = `adventure-${adventure.id}`
  const isExpanded = expanded[adventureKey]
  
  // Verificar si los retos se están cargando
  const isChallengesLoading = loadingStates.challenges[adventure.id] || false
  
  // Verificar si los retos han sido cargados al menos una vez
  const challengesHaveBeenLoaded = challenges.length > 0 || 
    (loadingStates.challenges[adventure.id] === false) // Se cargaron pero están vacíos

  // Crear estructura agrupada por reto
  const challengeGroups = useMemo(() => {
    const groups: Array<{
      challenge: Challenge
      scenes: Scene[]
      dialogues: Dialogue[]
      introScenes: Scene[]
      closingScenes: Scene[]
      introDialogues: Dialogue[]
      closingDialogues: Dialogue[]
    }> = []

    // Ordenar challenges por order_num para mantener la secuencia narrativa
    const sortedChallenges = [...challenges].sort((a, b) => a.order_num - b.order_num)

    sortedChallenges.forEach((challenge) => {
      const challengeScenes = scenes.filter(s => String(s.challenge_id) === String(challenge.id))
      const introScenes = challengeScenes.filter(s => s.scene_type === 'intro').sort((a, b) => a.order_num - b.order_num)
      const closingScenes = challengeScenes.filter(s => s.scene_type === 'closing').sort((a, b) => a.order_num - b.order_num)
      
      const introDialogues = dialogues.filter(d => 
        introScenes.some(s => String(s.id) === String(d.scene_id))
      )
      const closingDialogues = dialogues.filter(d => 
        closingScenes.some(s => String(s.id) === String(d.scene_id))
      )

      groups.push({
        challenge,
        scenes: challengeScenes,
        dialogues: dialogues.filter(d => challengeScenes.some(s => String(s.id) === String(d.scene_id))),
        introScenes,
        closingScenes,
        introDialogues,
        closingDialogues
      })
    })

    return groups
  }, [challenges, scenes, dialogues])

  const totalDialogues = useMemo(() => {
    // Solo contar diálogos si al menos algunos retos han sido cargados
    if (!challengesHaveBeenLoaded) {
      return 0
    }
    
    return dialogues.filter(d => 
      scenes.some(s => String(s.id) === String(d.scene_id) && challenges.some(c => String(c.id) === String(s.challenge_id)))
    ).length
  }, [dialogues, scenes, challenges, challengesHaveBeenLoaded])

  return (
    <div className="border-l-4 border-blue-200 pl-6 relative">
      <div className="absolute -left-2 top-0 w-4 h-4 bg-blue-600 rounded-full"></div>
      
      <div className="mb-4">
        <div 
          className="flex items-center justify-between cursor-pointer hover:bg-gray-50 p-3 rounded-lg transition-colors"
          onClick={() => onToggleExpanded(adventureKey)}
        >
          <div className="flex items-center gap-3">
            {isExpanded ? (
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            )}
            <Map className="h-6 w-6 text-blue-600" />
            <div>
              <h4 className="font-semibold text-lg">{adventure.name}</h4>
              <p className="text-sm text-muted-foreground">{adventure.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isChallengesLoading ? (
              <Badge variant="outline" className="text-blue-600">
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 mr-1"></div>
                Cargando...
              </Badge>
            ) : challengesHaveBeenLoaded ? (
              <Badge variant="outline" className="text-blue-600">
                {challenges.length} retos
              </Badge>
            ) : (
              <Badge variant="outline" className="text-gray-500">
                Expandir para ver retos
              </Badge>
            )}
            {challengesHaveBeenLoaded ? (
              totalDialogues > 0 ? (
                <Badge variant="secondary" className="text-xs">
                  {totalDialogues} diálogos
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-xs text-gray-500">
                  Ver escenas para cargar diálogos
                </Badge>
              )
            ) : (
              <Badge variant="secondary" className="text-xs text-gray-500">
                ... diálogos
              </Badge>
            )}
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={() => onEditAdventure(adventure)}>
                <Edit className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
      
      {isExpanded && (
        <div className="space-y-4 pl-4">
          {/* Mostrar indicador de carga si los retos se están cargando */}
          <LoadingIndicator 
            isLoading={isChallengesLoading} 
            loadingText="Cargando retos de la aventura..." 
            color="border-blue-600"
          />
          
          {/* Mostrar contenido si no se están cargando los retos */}
          {!isChallengesLoading && (
            <>
              {challengeGroups.map((group, index) => {
                const challengeGroupKey = `challenge-group-${group.challenge.id}`
                const isGroupExpanded = expanded[challengeGroupKey]
                const isChallengeLoading = loadingStates.scenes[group.challenge.id] || false
                
                return (
                  <div key={challengeGroupKey} className="relative">
                    {/* Línea conectora */}
                    {index < challengeGroups.length - 1 && (
                      <div className="absolute left-2 top-8 w-px h-full bg-gray-200"></div>
                    )}
                    
                    {/* Separador de reto expandible */}
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-4 h-4 bg-gray-400 rounded-full"></div>
                      <div className="flex-1">
                        <div 
                          className="bg-gradient-to-r from-blue-50 to-purple-50 border border-dashed border-blue-200 rounded-lg p-3 cursor-pointer hover:bg-gradient-to-r hover:from-blue-100 hover:to-purple-100 transition-colors"
                          onClick={() => onToggleExpanded(challengeGroupKey)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              {isGroupExpanded ? (
                                <ChevronDown className="h-4 w-4 text-blue-700" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-blue-700" />
                              )}
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                              <span className="text-sm font-medium text-blue-700">
                                {group.challenge.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              {isChallengeLoading ? (
                                <>
                                  <Badge variant="outline" className="text-xs text-blue-600">
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-600 mr-1"></div>
                                    Cargando...
                                  </Badge>
                                  <Badge variant="secondary" className="text-xs">
                                    ... diálogos
                                  </Badge>
                                </>
                              ) : group.scenes.length > 0 || (loadingStates.scenes[group.challenge.id] === false) ? (
                                <>
                                  <Badge variant="outline" className="text-xs text-blue-600">
                                    {group.scenes.length} escenas
                                  </Badge>
                                  <Badge variant="secondary" className="text-xs">
                                    {group.dialogues.length > 0 ? `${group.dialogues.length} diálogos` : "Ver escenas para diálogos"}
                                  </Badge>
                                </>
                              ) : (
                                <>
                                  <Badge variant="outline" className="text-xs text-gray-500">
                                    Expandir para ver
                                  </Badge>
                                  <Badge variant="secondary" className="text-xs text-gray-500">
                                    ... diálogos
                                  </Badge>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Contenido del reto (visible solo cuando está expandido) */}
                    {isGroupExpanded && (
                      <div className="pl-8 space-y-4">
                        {/* Mostrar indicador de carga si las escenas se están cargando */}
                        <LoadingIndicator 
                          isLoading={isChallengeLoading} 
                          loadingText="Cargando contenido del reto..." 
                          color="border-blue-600"
                        />
                        
                        {/* Mostrar contenido si no se están cargando las escenas */}
                        {!isChallengeLoading && (
                          <>
                            {/* Diálogos de introducción */}
                            {group.introScenes.length > 0 && (
                              <div className="flex items-start gap-4">
                                <div className="w-4 h-4 bg-purple-500 rounded-full mt-2"></div>
                                <div className="flex-1">
                                  <ChallengeDialoguesSection
                                    title="Diálogos de Introducción"
                                    description={`Diálogos introductorios para ${group.challenge.name}`}
                                    dialogues={group.introDialogues}
                                    scenes={group.introScenes}
                                    characters={characters}
                                    expanded={expanded}
                                    onToggleExpanded={onToggleExpanded}
                                    canEdit={canEdit}
                                    sectionKey={`intro-${group.challenge.id}`}
                                    borderColor="border-l-purple-500"
                                    iconColor="text-purple-600"
                                    badgeColor="text-purple-600"
                                    challenge={group.challenge}
                                    loadingStates={loadingStates}
                                    onEditScene={onEditScene}
                                    onEditDialogue={onEditDialogue}
                                  />
                                </div>
                              </div>
                            )}
                            
                            {/* Reto principal */}
                            <div className="flex items-start gap-4">
                              <div className="w-4 h-4 bg-green-500 rounded-full mt-2"></div>
                              <div className="flex-1">
                                <ChallengeTimelineItem
                                  challenge={group.challenge}
                                  scenes={group.scenes}
                                  dialogues={group.dialogues}
                                  characters={characters}
                                  expanded={expanded}
                                  onToggleExpanded={onToggleExpanded}
                                  canEdit={canEdit}
                                  groupIndex={index}
                                  loadingStates={loadingStates}
                                  onEditChallenge={onEditChallenge}
                                />
                              </div>
                            </div>
                            
                            {/* Diálogos de cierre */}
                            {group.closingScenes.length > 0 && (
                              <div className="flex items-start gap-4">
                                <div className="w-4 h-4 bg-orange-500 rounded-full mt-2"></div>
                                <div className="flex-1">
                                  <ChallengeDialoguesSection
                                    title="Diálogos de Cierre"
                                    description={`Diálogos de cierre para ${group.challenge.name}`}
                                    dialogues={group.closingDialogues}
                                    scenes={group.closingScenes}
                                    characters={characters}
                                    expanded={expanded}
                                    onToggleExpanded={onToggleExpanded}
                                    canEdit={canEdit}
                                    sectionKey={`closing-${group.challenge.id}`}
                                    borderColor="border-l-orange-500"
                                    iconColor="text-orange-600"
                                    badgeColor="text-orange-600"
                                    challenge={group.challenge}
                                    loadingStates={loadingStates}
                                    onEditScene={onEditScene}
                                    onEditDialogue={onEditDialogue}
                                  />
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
              
              {/* Mensaje cuando no hay contenido */}
              {challengeGroups.length === 0 && (
                <div className="text-center py-6 text-muted-foreground">
                  <Trophy className="h-8 w-8 mx-auto mb-2" />
                  <p>No hay retos ni diálogos en esta aventura</p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

// Componente para mostrar indicadores de carga
interface LoadingIndicatorProps {
  isLoading: boolean
  loadingText: string
  color?: string
}

function LoadingIndicator({ isLoading, loadingText, color = "border-blue-600" }: LoadingIndicatorProps) {
  if (!isLoading) return null
  
  return (
    <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
      <div className={`animate-spin rounded-full h-5 w-5 border-b-2 ${color}`}></div>
      <span className="text-sm text-muted-foreground">{loadingText}</span>
    </div>
  )
}

// Componente para mostrar un reto en el timeline
interface ChallengeTimelineItemProps {
  challenge: Challenge
  scenes: Scene[]
  dialogues: Dialogue[]
  characters: Character[]
  expanded: ExpandedState
  onToggleExpanded: (key: string) => Promise<void>
  canEdit: boolean
  groupIndex?: number
  loadingStates: LoadingState
  onEditChallenge: (challenge: Challenge) => void
}

function ChallengeTimelineItem({ 
  challenge, 
  scenes, 
  dialogues, 
  canEdit,
  groupIndex,
  loadingStates,
  onEditChallenge
}: ChallengeTimelineItemProps) {
  // Calcular estado del challenge
  const hasScenes = scenes.length > 0
  const scenesWithDialogues = scenes.filter(scene => 
    dialogues.some(dialogue => dialogue.scene_id === scene.id)
  ).length
  
  // Verificar si las escenas se están cargando
  const isChallengeLoading = loadingStates.scenes[challenge.id] || false
  
  // Verificar si las escenas han sido cargadas al menos una vez
  const scenesHaveBeenLoaded = hasScenes || 
    (loadingStates.scenes[challenge.id] === false) // Se cargaron pero están vacías

  const getStatusIcon = () => {
    if (isChallengeLoading) {
      return <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
    }
    if (!scenesHaveBeenLoaded) {
      return <AlertCircle className="h-4 w-4 text-blue-600" />
    }
    if (!hasScenes) {
      return <XCircle className="h-4 w-4 text-red-600" />
    }
    if (scenesWithDialogues === scenes.length && scenes.length > 0) {
      return <CheckCircle className="h-4 w-4 text-green-600" />
    }
    return <AlertCircle className="h-4 w-4 text-yellow-600" />
  }

  const getStatusText = () => {
    if (isChallengeLoading) return 'Cargando escenas...'
    if (!scenesHaveBeenLoaded) return 'Expandir para cargar escenas'
    if (!hasScenes) return 'Sin escenas'
    if (scenesWithDialogues === scenes.length && scenes.length > 0) return 'Completo'
    return 'En progreso'
  }

  return (
    <div className="border-l-4 border-green-200 pl-6 relative">
      <div className="absolute -left-2 top-0 w-4 h-4 bg-green-600 rounded-full"></div>
      
      <div className="bg-gray-50 p-4 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-green-600" />
            <div>
              <h5 className="font-medium text-base">{challenge.name}</h5>
              <div className="flex items-center gap-2 mt-1">
                {getStatusIcon()}
                <span className="text-sm text-muted-foreground">{getStatusText()}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {groupIndex && (
              <Badge variant="outline" className="text-xs bg-green-50">
                {challenge.name}
              </Badge>
            )}
            {isChallengeLoading ? (
              <>
                <Badge variant="outline" className="text-green-600">
                  <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-green-600 mr-1"></div>
                  Cargando...
                </Badge>
                <Badge variant="secondary">
                  ... diálogos
                </Badge>
              </>
            ) : scenesHaveBeenLoaded ? (
              <>
                <Badge variant="outline" className="text-green-600">
                  {scenes.length} escenas
                </Badge>
                <Badge variant="secondary">
                  {dialogues.filter(d => scenes.some(s => String(s.id) === String(d.scene_id))).length > 0 ? 
                    `${dialogues.filter(d => scenes.some(s => String(s.id) === String(d.scene_id))).length} diálogos` : 
                    "Ver escenas para diálogos"
                  }
                </Badge>
              </>
            ) : (
              <>
                <Badge variant="outline" className="text-gray-500">
                  Expandir para ver escenas
                </Badge>
                <Badge variant="secondary" className="text-gray-500">
                  ... diálogos
                </Badge>
              </>
            )}
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={() => onEditChallenge(challenge)}>
                <Edit className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        
        {/* Mostrar indicador de carga si las escenas se están cargando */}
        <LoadingIndicator 
          isLoading={isChallengeLoading} 
          loadingText="Cargando escenas del reto..." 
          color="border-green-600"
        />
      </div>
    </div>
  )
}

// Componente para mostrar una escena en el timeline
interface SceneTimelineItemProps {
  scene: Scene
  dialogues: Dialogue[]
  characters: Character[]
  expanded: ExpandedState
  onToggleExpanded: (key: string) => Promise<void>
  canEdit: boolean
  loadingStates: LoadingState
  onEditScene: (scene: Scene) => void
  onEditDialogue: (dialogue: Dialogue) => void
}

function SceneTimelineItem({ 
  scene, 
  dialogues, 
  characters, 
  expanded, 
  onToggleExpanded, 
  canEdit,
  loadingStates,
  onEditScene,
  onEditDialogue
}: SceneTimelineItemProps) {
  const sceneKey = `scene-${scene.id}`
  const isExpanded = expanded[sceneKey]
  
  // Verificar si los diálogos de la escena se están cargando
  const isSceneLoading = loadingStates.dialogues[scene.id] || false

  // Ordenar diálogos por order_num
  const sortedDialogues = [...dialogues].sort((a, b) => a.order_num - b.order_num)

  // Verificar si los diálogos han sido cargados al menos una vez
  const dialoguesHaveBeenLoaded = dialogues.length > 0 || 
    (loadingStates.dialogues[scene.id] === false) // Se cargaron pero están vacías

  const getStatusIcon = () => {
    if (isSceneLoading) {
      return <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600"></div>
    }
    if (!dialoguesHaveBeenLoaded) {
      return <AlertCircle className="h-4 w-4 text-blue-600" />
    }
    if (dialogues.length === 0) {
      return <XCircle className="h-4 w-4 text-red-600" />
    }
    return <CheckCircle className="h-4 w-4 text-green-600" />
  }

  const getStatusText = () => {
    if (isSceneLoading) return 'Cargando diálogos...'
    if (!dialoguesHaveBeenLoaded) return 'Clic para cargar diálogos'
    return dialogues.length === 0 ? 'Sin diálogos' : `${dialogues.length} diálogos`
  }

  return (
    <div className="border-l-4 border-purple-200 pl-6 relative">
      <div className="absolute -left-2 top-0 w-4 h-4 bg-purple-600 rounded-full"></div>
      
      <div className="mb-4">
        <div 
          className="flex items-center justify-between cursor-pointer hover:bg-gray-50 p-3 rounded-lg transition-colors"
          onClick={() => onToggleExpanded(sceneKey)}
        >
          <div className="flex items-center gap-2">
            {isExpanded ? (
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
            )}
            <Eye className="h-4 w-4 text-purple-600" />
            <div>
              <h6 className="font-medium text-sm">{scene.name || 'Escena sin nombre'}</h6>
              <div className="flex items-center gap-2 mt-1">
                {getStatusIcon()}
                <span className="text-xs text-muted-foreground">{getStatusText()}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {canEdit && (
              <Button variant="ghost" size="sm" onClick={() => onEditScene(scene)}>
                <Edit className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </div>
      
      {isExpanded && (
        <div className="space-y-3 pl-4">
          {/* Mostrar indicador de carga si los diálogos se están cargando */}
          <LoadingIndicator 
            isLoading={isSceneLoading} 
            loadingText="Cargando diálogos..." 
            color="border-purple-600"
          />
          
          {/* Mostrar diálogos si no se están cargando */}
          {!isSceneLoading && sortedDialogues.map((dialogue, index) => {
            const isLast = index === sortedDialogues.length - 1
            
            return (
              <div key={dialogue.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="p-1 rounded-full bg-orange-500 text-white text-xs font-bold w-6 h-6 flex items-center justify-center">
                    {dialogue.order_num}
                  </div>
                  {!isLast && (
                    <div className="w-px bg-gray-200 h-8 mt-1"></div>
                  )}
                </div>
                
                <div className="flex-1 pb-4">
                  <DialogueTimelineItem
                    dialogue={dialogue}
                    character={characters.find(c => c.id === dialogue.character_id)}
                    index={index + 1}
                    canEdit={canEdit}
                    onEditDialogue={onEditDialogue}
                  />
                </div>
              </div>
            )
          })}
          
          {/* Mostrar mensaje si no hay diálogos y no se están cargando */}
          {!isSceneLoading && dialogues.length === 0 && (
            <div className="text-center py-3 text-muted-foreground">
              <MessageSquare className="h-5 w-5 mx-auto mb-1" />
              <p className="text-xs">No hay diálogos en esta escena</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// Componente para mostrar un diálogo en el timeline
interface DialogueTimelineItemProps {
  dialogue: Dialogue
  character?: Character
  index: number
  canEdit: boolean
  onEditDialogue: (dialogue: Dialogue) => void
}

function DialogueTimelineItem({ dialogue, character, index, canEdit, onEditDialogue }: DialogueTimelineItemProps) {
  const truncatedText = dialogue.text.length > 100 
    ? `${dialogue.text.substring(0, 100)}...` 
    : dialogue.text

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="outline" className="text-xs">
              #{index}
            </Badge>
            {character ? (
              <div className="flex items-center gap-2">
                <Users className="h-3 w-3 text-red-600" />
                <span className="text-sm font-medium">{character.name}</span>
                {dialogue.emotion && (
                  <Badge variant="secondary" className="text-xs">
                    {dialogue.emotion}
                  </Badge>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <MessageSquare className="h-3 w-3 text-gray-600" />
                <span className="text-sm font-medium text-gray-600">Narrador</span>
              </div>
            )}
          </div>
          <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded">
            "{truncatedText}"
          </p>
        </div>
        {canEdit && (
          <Button variant="ghost" size="sm" onClick={() => onEditDialogue(dialogue)}>
            <Edit className="h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  )
}

// Continúo con los demás componentes en el siguiente archivo...
