import { useState, useEffect, useMemo } from 'react'
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Filter, 
  MessageSquare, 
  Users, 
  User,
  Theater, 
  Clock,
  Sparkles,
  Palette,
  Eye,
  Calendar,
  BarChart3,
  Layout,
  MessageCircle,
  Zap,
  Globe
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { gameContentService } from '@/services/game-content.service'
import { getCharacterAvatar } from '@/utils/character-helpers'
import { 
  Challenge, 
  Adventure, 
  Scene,
  Dialogue,
  Character
} from '@/types/game-content'
import { CharacterDialog } from '@/components/CharacterDialog'
import { DialogueDialog } from '@/components/DialogueDialog'

export default function DialoguesManagementPage() {
  const { toast } = useToast()
  const { profile } = useAuth()
  
  // Estados principales
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [characters, setCharacters] = useState<Character[]>([])
  const [scenes, setScenes] = useState<Scene[]>([])
  const [dialogues, setDialogues] = useState<Dialogue[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null)  // Estados para filtros
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [selectedChallengeFilter, setSelectedChallengeFilter] = useState<string>('')
  const [selectedSceneFilter, setSelectedSceneFilter] = useState<string>('all')
  const [selectedCharacterFilter, setSelectedCharacterFilter] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [activeTab, setActiveTab] = useState('narrative')
  const [viewMode, setViewMode] = useState<'cards' | 'timeline' | 'conversation'>('cards')
  // Estados para manejo de personajes
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null)
  const [isCharacterDialogOpen, setIsCharacterDialogOpen] = useState(false)

  // Estados para manejo de diálogos
  const [selectedDialogue, setSelectedDialogue] = useState<Dialogue | null>(null)
  const [isDialogueDialogOpen, setIsDialogueDialogOpen] = useState(false)

  // Verificar permisos del usuario
  const canEdit = profile?.role === 'superadmin'
  const canView = ['superadmin', 'admin', 'student'].includes(profile?.role || '')

  // Cargar datos iniciales
  useEffect(() => {
    if (canView) {
      loadInitialData()
    }
  }, [canView])

  const loadInitialData = async () => {
    try {
      setLoading(true)
      
      // Cargar aventuras, retos y personajes (con expresiones)
      const [adventuresResult, challengesResult, charactersResult] = await Promise.all([
        gameContentService.getAllAdventures(),
        gameContentService.getAllChallenges(),
        gameContentService.getCharactersWithExpressions()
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

      if (charactersResult.error) {
        toast({
          title: 'Error',
          description: charactersResult.error,
          variant: 'destructive',
        })
      } else {
        setCharacters(charactersResult.data || [])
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

  // Cargar narrativa por reto
  const loadNarrativeByChallenge = async (challengeId: string) => {
    try {
      setLoading(true)
        const [scenesResult, dialoguesResult] = await Promise.all([
        gameContentService.getScenes(challengeId),
        gameContentService.getDialoguesByChallenge(challengeId)
      ])
      
      if (scenesResult.error) {
        toast({
          title: 'Error',
          description: scenesResult.error,
          variant: 'destructive',
        })
        setScenes([])
      } else {
        setScenes(scenesResult.data || [])
      }

      if (dialoguesResult.error) {
        toast({
          title: 'Error',
          description: dialoguesResult.error,
          variant: 'destructive',
        })
        setDialogues([])
      } else {
        setDialogues(dialoguesResult.data || [])
      }

    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar la narrativa',
        variant: 'destructive',
      })
      setScenes([])
      setDialogues([])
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

  // Resetear selección de reto cuando cambie la aventura
  useEffect(() => {
    setSelectedChallengeFilter('')
  }, [selectedAdventure])

  // Filtrar escenas por reto seleccionado
  const filteredScenes = useMemo(() => {
    if (!selectedChallengeFilter) return []
    return scenes.filter(scene => scene.challenge_id === selectedChallengeFilter)
  }, [scenes, selectedChallengeFilter])

  // Filtrar diálogos
  const filteredDialogues = useMemo(() => {
    let filtered = dialogues

    // Filtrar por escena
    if (selectedSceneFilter !== 'all') {
      filtered = filtered.filter(dialogue => dialogue.scene_id === selectedSceneFilter)
    }

    // Filtrar por personaje
    if (selectedCharacterFilter !== 'all') {
      filtered = filtered.filter(dialogue => dialogue.character_id === selectedCharacterFilter)
    }    // Filtrar por búsqueda
    if (searchTerm) {
      filtered = filtered.filter(dialogue =>
        dialogue.text?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    return filtered.sort((a, b) => a.order_num - b.order_num)
  }, [dialogues, selectedSceneFilter, selectedCharacterFilter, searchTerm])

  // Estadísticas de diálogos
  const dialogueStats = useMemo(() => {
    const totalDialogues = dialogues.length
    const uniqueCharacters = new Set(dialogues.map(d => d.character_id)).size
    const scenesWithDialogues = new Set(dialogues.map(d => d.scene_id)).size
    const averagePerScene = scenesWithDialogues > 0 ? Math.round(totalDialogues / scenesWithDialogues) : 0

    return {
      totalDialogues,
      uniqueCharacters,
      scenesWithDialogues,
      averagePerScene
    }
  }, [dialogues])

  // Filtrar personajes por búsqueda
  const filteredCharacters = useMemo(() => {
    if (!searchTerm) {
      return characters
    }
    return characters.filter(character =>
      character.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      character.description?.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [characters, searchTerm])
  // Handlers
  const handleAdventureChange = (adventureId: string) => {
    setSelectedAdventure(adventureId)
    setSelectedChallengeFilter('')
    setSelectedChallenge(null)
    setScenes([])
    setDialogues([])
  }

  const handleChallengeChange = async (challengeId: string) => {
    setSelectedChallengeFilter(challengeId)
    
    if (!challengeId) {
      setSelectedChallenge(null)
      setScenes([])
      setDialogues([])
      return
    }

    const challenge = challenges.find(c => c.id === challengeId)
    if (challenge) {
      setSelectedChallenge(challenge)
      await loadNarrativeByChallenge(challengeId)
    }
  }

  const clearSearch = () => {
    setSelectedAdventure('all')
    setSelectedChallengeFilter('')
    setSelectedSceneFilter('all')
    setSelectedCharacterFilter('all')
    setSearchTerm('')
  }
  // Funciones auxiliares
  const getCharacterName = (characterId: string | null) => {
    if (!characterId) return 'Personaje desconocido'
    return characters.find(c => c.id === characterId)?.name || 'Personaje desconocido'
  }

  const getCharacterColor = (characterId: string | null) => {
    if (!characterId) return '#6B7280'
    return characters.find(c => c.id === characterId)?.text_color || '#6B7280'
  }

  const getAdventureName = (challengeId: string) => {
    const challenge = challenges.find(c => c.id === challengeId)
    if (!challenge) return 'Aventura desconocida'
    return adventures.find(a => a.id === challenge.adventure_id)?.name || 'Aventura desconocida'
  }

  // Handlers para personajes
  const handleCreateCharacter = () => {
    setSelectedCharacter(null)
    setIsCharacterDialogOpen(true)
  }

  const handleEditCharacter = (character: Character) => {
    setSelectedCharacter(character)
    setIsCharacterDialogOpen(true)
  }

  const handleDeleteCharacter = async (character: Character) => {
    if (!window.confirm(`¿Estás seguro de que quieres eliminar el personaje "${character.name}"?`)) {
      return
    }

    try {
      setLoading(true)
      const result = await gameContentService.deleteCharacter(character.id)
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Éxito',
          description: 'Personaje eliminado correctamente',
        })
        // Reload characters
        await loadInitialData()
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al eliminar el personaje',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCharacterDialogSuccess = async () => {
    await loadInitialData()
  }

  // Handlers para diálogos
  const handleCreateDialogue = () => {
    setSelectedDialogue(null)
    setIsDialogueDialogOpen(true)
  }

  const handleEditDialogue = (dialogue: Dialogue) => {
    setSelectedDialogue(dialogue)
    setIsDialogueDialogOpen(true)
  }

  const handleDeleteDialogue = async (dialogue: Dialogue) => {
    if (!window.confirm(`¿Estás seguro de que quieres eliminar este diálogo?`)) {
      return
    }

    try {
      setLoading(true)
      const result = await gameContentService.deleteDialogue(dialogue.id)
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })      } else {
        toast({
          title: 'Éxito',
          description: 'Diálogo eliminado correctamente',
        })
        // Recargar diálogos
        if (selectedChallengeFilter) {
          loadNarrativeByChallenge(selectedChallengeFilter)
        }
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error inesperado al eliminar el diálogo',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }
  const handleDialogueSuccess = () => {
    setIsDialogueDialogOpen(false)
    setSelectedDialogue(null)
    // Recargar diálogos
    if (selectedChallengeFilter) {
      loadNarrativeByChallenge(selectedChallengeFilter)
    }
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Narrativa</h1>
          <p className="text-muted-foreground">
            Administra los diálogos, escenas y personajes del juego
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

  if (loading && scenes.length === 0 && dialogues.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Narrativa</h1>
        </div>
        <div className="text-center">Cargando...</div>
      </div>
    )
  }
  return (
    <div className="space-y-6">
      {/* Header mejorado */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <MessageSquare className="h-8 w-8 text-purple-600" />
            Gestión de Narrativa
          </h1>
          <p className="text-muted-foreground">
            Administra diálogos, escenas y personajes que dan vida a la historia del juego
          </p>
          {selectedChallenge && (
            <div className="mt-2 flex items-center gap-2 text-sm">
              <Badge variant="outline" className="text-blue-600">
                {getAdventureName(selectedChallenge.id)}
              </Badge>
              <span className="text-muted-foreground">→</span>
              <Badge variant="outline" className="text-green-600">
                {selectedChallenge.name}
              </Badge>
            </div>
          )}        </div>
        <div className="flex gap-2">
          {canEdit && activeTab === 'characters' && (
            <Button onClick={handleCreateCharacter} className="w-full lg:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Personaje
            </Button>
          )}
          {canEdit && activeTab === 'narrative' && selectedChallenge && (
            <Button onClick={handleCreateDialogue} className="w-full lg:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Diálogo
            </Button>
          )}
        </div>
      </div>

      {/* Mensaje informativo para crear diálogos */}
      {canEdit && activeTab === 'narrative' && !selectedChallenge && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="text-center text-blue-800">
              <MessageSquare className="mx-auto h-12 w-12 text-blue-400 mb-4" />
              <h3 className="text-lg font-semibold mb-2">¿Cómo crear un nuevo diálogo?</h3>
              <div className="space-y-2 text-sm">
                <p>📍 <strong>Paso 1:</strong> Selecciona una aventura en los filtros de arriba</p>
                <p>📍 <strong>Paso 2:</strong> Selecciona un reto específico de esa aventura</p>
                <p>📍 <strong>Paso 3:</strong> Aparecerá el botón "Nuevo Diálogo" para crear contenido narrativo</p>
              </div>
              <div className="mt-4 p-3 bg-blue-100 rounded-lg">
                <p className="text-xs text-blue-700">
                  💡 <strong>Tip:</strong> Los diálogos se organizan por aventura y reto para mantener 
                  la narrativa estructurada y fácil de gestionar.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Estadísticas rápidas - solo cuando hay un reto seleccionado */}
      {selectedChallenge && dialogues.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Diálogos</p>
                  <p className="text-2xl font-bold">{dialogueStats.totalDialogues}</p>
                </div>
                <MessageCircle className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Personajes</p>
                  <p className="text-2xl font-bold">{dialogueStats.uniqueCharacters}</p>
                </div>
                <Users className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Escenas con Diálogo</p>
                  <p className="text-2xl font-bold">{dialogueStats.scenesWithDialogues}</p>
                </div>
                <Theater className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Promedio/Escena</p>
                  <p className="text-2xl font-bold">{dialogueStats.averagePerScene}</p>
                </div>
                <BarChart3 className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="narrative" className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            Narrativa por Reto
          </TabsTrigger>
          <TabsTrigger value="characters" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Personajes ({characters.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab de Narrativa por Reto - RENOVADO */}
        <TabsContent value="narrative" className="space-y-6">
          {/* Filtros principales mejorados */}
          <Card>
            <CardHeader>
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  Filtros de Selección
                </CardTitle>
                {selectedChallenge && (
                  <div className="flex gap-2">
                    <Button
                      variant={viewMode === 'cards' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setViewMode('cards')}
                    >
                      <Layout className="h-4 w-4 mr-2" />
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
                    <Button
                      variant={viewMode === 'conversation' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setViewMode('conversation')}
                    >
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Conversación
                    </Button>
                  </div>
                )}
              </div>
              <CardDescription>
                Selecciona una aventura y un reto para ver y gestionar su narrativa
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
                    value={selectedChallengeFilter} 
                    onValueChange={handleChallengeChange}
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
              </div>

              {/* Filtros adicionales cuando hay un reto seleccionado */}
              {selectedChallenge && dialogues.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Escena</label>
                    <Select value={selectedSceneFilter} onValueChange={setSelectedSceneFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Filtrar por escena" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas las escenas</SelectItem>
                        {filteredScenes.map((scene) => (
                          <SelectItem key={scene.id} value={scene.id}>
                            {scene.name || `Escena ${scene.order_num}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Personaje</label>
                    <Select value={selectedCharacterFilter} onValueChange={setSelectedCharacterFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Filtrar por personaje" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos los personajes</SelectItem>
                        {characters.map((character) => (
                          <SelectItem key={character.id} value={character.id}>
                            {character.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Búsqueda</label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                      <Input
                        placeholder="Buscar en diálogos..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedChallenge && (selectedSceneFilter !== 'all' || selectedCharacterFilter !== 'all' || searchTerm) && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">
                    Mostrando {filteredDialogues.length} de {dialogues.length} diálogos
                  </span>
                  <Button variant="outline" size="sm" onClick={clearSearch}>
                    Limpiar filtros
                  </Button>
                </div>
              )}

              {selectedChallenge && (
                <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-4 w-4 text-purple-600" />
                    <span className="font-medium text-purple-900">Reto seleccionado:</span>
                  </div>
                  <p className="text-sm text-purple-800">
                    <strong>{selectedChallenge.name}</strong>
                    {selectedChallenge.instructions && ` - ${selectedChallenge.instructions}`}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Contenido de narrativa */}
          {selectedAdventure === 'all' || !selectedChallengeFilter ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  <Globe className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-lg font-medium mb-2">Selecciona una aventura y un reto</p>
                  <p>
                    Para ver y gestionar la narrativa, primero debes seleccionar una aventura específica 
                    y luego un reto. Esto ayuda a organizar el contenido narrativo de manera eficiente.
                  </p>
                  {selectedAdventure === 'all' && (
                    <p className="mt-2 text-sm">
                      📍 <strong>Paso 1:</strong> Selecciona una aventura en los filtros de arriba
                    </p>
                  )}
                  {selectedAdventure !== 'all' && !selectedChallengeFilter && (
                    <p className="mt-2 text-sm">
                      📍 <strong>Paso 2:</strong> Ahora selecciona un reto específico
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : dialogues.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center text-muted-foreground">
                  <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-lg font-medium mb-2">Sin diálogos en este reto</p>
                  <p>
                    Este reto aún no tiene diálogos creados. Puedes usar el gestor de escenas y diálogos para crear contenido narrativo.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Theater className="h-5 w-5 text-purple-600" />
                  Narrativa del Reto
                  <Badge variant="outline">{filteredDialogues.length} diálogos</Badge>
                </CardTitle>
                <CardDescription>
                  Gestiona las escenas y diálogos de este reto
                </CardDescription>
              </CardHeader>
              <CardContent>
                {viewMode === 'cards' ? (
                  /* Vista de tarjetas creativa */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">                  {filteredDialogues.map((dialogue) => {
                      const scene = scenes.find(s => s.id === dialogue.scene_id)
                      
                      return (
                        <Card key={dialogue.id} className="hover:shadow-md transition-shadow">
                          <CardHeader className="pb-3">                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-3">
                                {(() => {
                                  const character = characters.find(c => c.id === dialogue.character_id)
                                  if (!character) {
                                    return (
                                      <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                                          <User className="h-4 w-4 text-muted-foreground" />
                                        </div>
                                        <Badge variant="outline" className="text-xs">
                                          Narrador
                                        </Badge>
                                      </div>
                                    )
                                  }

                                  // Obtener avatar según emoción usando helper
                                  const avatarUrl = getCharacterAvatar(character, dialogue.emotion || undefined)

                                  return (
                                    <div className="flex items-center gap-2">
                                      <img
                                        src={avatarUrl}
                                        alt={character.name}
                                        className="w-8 h-8 rounded-full object-cover border border-border"
                                        onError={(e) => {
                                          console.error('Error loading avatar:', e)
                                          e.currentTarget.src = '/avatars/default.png'
                                        }}
                                      />
                                      <div className="flex flex-col">
                                        <Badge variant="outline" className="text-xs">
                                          {character.name}
                                        </Badge>
                                        {dialogue.emotion && (
                                          <span className="text-xs text-muted-foreground capitalize">
                                            {dialogue.emotion}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  )
                                })()}
                              </div>
                              <span className="text-xs text-muted-foreground">#{dialogue.order_num}</span>
                            </div>
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <Theater className="h-3 w-3" />
                              {scene?.name || 'Escena desconocida'}
                            </div>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-3">
                              <p className="text-sm line-clamp-4 leading-relaxed">
                                "{dialogue.text}"
                              </p>
                                <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <Calendar className="h-3 w-3" />
                                  <span>{new Date(dialogue.created_at).toLocaleDateString()}</span>
                                </div>
                                {canEdit && (
                                  <div className="flex gap-1">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => handleEditDialogue(dialogue)}
                                      className="h-8 w-8 p-0"
                                    >
                                      <Edit className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => handleDeleteDialogue(dialogue)}
                                      className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                ) : viewMode === 'timeline' ? (
                  /* Vista de timeline */
                  <div className="space-y-6">
                    {scenes.map((scene) => {
                      const sceneDialogues = filteredDialogues.filter(d => d.scene_id === scene.id)
                      if (sceneDialogues.length === 0) return null
                      
                      return (
                        <div key={scene.id} className="border-l-4 border-purple-200 pl-6 relative">
                          <div className="absolute -left-2 top-0 w-4 h-4 bg-purple-600 rounded-full"></div>
                          <div className="mb-4">
                            <h3 className="font-semibold text-lg flex items-center gap-2">
                              <Theater className="h-5 w-5 text-purple-600" />
                              {scene.name || `Escena ${scene.order_num}`}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {sceneDialogues.length} diálogos
                            </p>
                          </div>
                            <div className="space-y-3">
                            {sceneDialogues.map((dialogue, index) => {
                              const isLast = index === sceneDialogues.length - 1
                              
                              return (
                                <div key={dialogue.id} className="flex gap-3">
                                  <div className="flex flex-col items-center">
                                    <div 
                                      className="p-1 rounded-full text-white text-xs font-bold w-6 h-6 flex items-center justify-center"
                                      style={{ backgroundColor: getCharacterColor(dialogue.character_id) }}
                                    >
                                      {dialogue.order_num}
                                    </div>
                                    {!isLast && (
                                      <div className="w-px bg-gray-200 h-8 mt-1"></div>
                                    )}
                                  </div>
                                  
                                  <div className="flex-1 pb-4">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="font-medium text-sm">
                                        {getCharacterName(dialogue.character_id)}
                                      </span>
                                      <span className="text-xs text-muted-foreground">
                                        dice:
                                      </span>
                                    </div>
                                    <p className="text-sm bg-gray-50 p-3 rounded-lg">
                                      "{dialogue.text}"
                                    </p>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  /* Vista de conversación */
                  <div className="max-w-4xl mx-auto">
                    <div className="bg-gradient-to-b from-blue-50 to-white rounded-lg p-6 space-y-4">                      {filteredDialogues.map((dialogue, index) => {
                        const isEven = index % 2 === 0
                        
                        return (
                          <div 
                            key={dialogue.id} 
                            className={`flex ${isEven ? 'justify-start' : 'justify-end'} mb-4`}
                          >
                            <div className={`max-w-xs lg:max-w-md ${
                              isEven 
                                ? 'bg-white border border-gray-200' 
                                : 'bg-blue-500 text-white'
                            } rounded-lg p-4 shadow-sm`}>
                              <div className="flex items-center gap-2 mb-2">
                                <div 
                                  className="w-2 h-2 rounded-full"
                                  style={{ backgroundColor: isEven ? getCharacterColor(dialogue.character_id) : 'white' }}
                                />
                                <span className={`text-xs font-medium ${
                                  isEven ? 'text-gray-600' : 'text-blue-100'
                                }`}>
                                  {getCharacterName(dialogue.character_id)}
                                </span>
                              </div>
                              <p className="text-sm leading-relaxed">
                                {dialogue.text}
                              </p>
                            </div>
                          </div>
                        )
                      })}
                    </div>                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>{/* Tab de Personajes - RENOVADO */}
        <TabsContent value="characters" className="space-y-6">
          {/* Estadísticas de personajes */}
          {characters.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Personajes</p>
                      <p className="text-2xl font-bold">{characters.length}</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Con Avatar</p>
                      <p className="text-2xl font-bold">
                        {characters.filter(c => c.avatar_file_path || c.computed_avatar_url).length}
                      </p>
                    </div>
                    <Eye className="h-8 w-8 text-green-600" />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Con Color</p>
                      <p className="text-2xl font-bold">
                        {characters.filter(c => c.text_color).length}
                      </p>
                    </div>
                    <Palette className="h-8 w-8 text-purple-600" />
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          <Card>
            <CardHeader>
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-purple-600" />
                    Personajes del Juego
                  </CardTitle>
                  <CardDescription>
                    {characters.length === 0 
                      ? 'No hay personajes registrados en el sistema' 
                      : `Gestiona los ${characters.length} personajes que dan vida a las historias`
                    }
                  </CardDescription>
                </div>
                {canEdit && (
                  <Button onClick={handleCreateCharacter} className="w-full lg:w-auto">
                    <Plus className="h-4 w-4 mr-2" />
                    Nuevo Personaje
                  </Button>
                )}
              </div>
              
              {/* Filtro de búsqueda mejorado */}
              {characters.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                  <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Buscar personajes por nombre o descripción..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  
                  {searchTerm && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        {filteredCharacters.length} de {characters.length} personajes
                      </span>
                      <Button variant="outline" size="sm" onClick={() => setSearchTerm('')}>
                        Limpiar
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </CardHeader>
            <CardContent>
              {characters.length === 0 ? (
                <div className="text-center py-12">
                  <div className="mx-auto w-16 h-16 bg-gradient-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center mb-4">
                    <Users className="h-8 w-8 text-purple-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No hay personajes registrados
                  </h3>
                  <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                    Los personajes son esenciales para crear diálogos dinámicos e interesantes. 
                    Crea tu primer personaje para comenzar.
                  </p>
                  {canEdit && (
                    <Button onClick={handleCreateCharacter} className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
                      <Plus className="h-4 w-4 mr-2" />
                      Crear primer personaje
                    </Button>
                  )}
                </div>
              ) : (
                /* Vista de tarjetas creativa para personajes */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredCharacters.map((character) => (
                    <Card key={character.id} className="hover:shadow-lg transition-all duration-200 hover:scale-105">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-12 h-12 rounded-full border-2 border-white shadow-md flex items-center justify-center text-white font-bold text-lg"
                              style={{ backgroundColor: character.text_color || '#6B7280' }}
                            >
                              {character.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <h3 className="font-semibold text-lg">{character.name}</h3>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="outline" className="text-xs">
                                  Activo
                                </Badge>
                                {(character.avatar_file_path || character.computed_avatar_url) && (
                                  <Badge variant="outline" className="text-xs text-green-600">
                                    <Eye className="h-3 w-3 mr-1" />
                                    Avatar
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          {canEdit && (
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditCharacter(character)}
                                title="Editar personaje"
                                className="h-8 w-8 p-0"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteCharacter(character)}
                                className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                title="Eliminar personaje"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {character.description && (
                            <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                              {character.description}
                            </p>
                          )}
                          
                          <div className="space-y-2">
                            {character.text_color && (
                              <div className="flex items-center gap-2">
                                <Palette className="h-4 w-4 text-gray-400" />
                                <span className="text-sm text-muted-foreground">Color de texto:</span>
                                <div className="flex items-center gap-2">
                                  <div 
                                    className="w-4 h-4 rounded border shadow-sm"
                                    style={{ backgroundColor: character.text_color }}
                                  />
                                  <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded">
                                    {character.text_color}
                                  </span>
                                </div>
                              </div>
                            )}
                            
                            {(character.avatar_file_path || character.computed_avatar_url) && (
                              <div className="flex items-center gap-2">
                                <Eye className="h-4 w-4 text-gray-400" />
                                <span className="text-sm text-muted-foreground">Avatar:</span>
                                <a 
                                  href={getCharacterAvatar(character)} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:underline text-sm font-medium"
                                >
                                  Ver imagen
                                </a>
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                <span>
                                  Creado {new Date(character.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Zap className="h-3 w-3" />
                                <span>ID: {character.id.slice(0, 8)}...</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog para gestionar personajes */}
      <CharacterDialog
        character={selectedCharacter}
        isOpen={isCharacterDialogOpen}
        onClose={() => setIsCharacterDialogOpen(false)}
        onSuccess={handleCharacterDialogSuccess}
      />

      {/* Dialog para gestionar diálogos */}
      <DialogueDialog
        dialogue={selectedDialogue}
        challengeId={selectedChallengeFilter || ''}
        isOpen={isDialogueDialogOpen}
        onClose={() => setIsDialogueDialogOpen(false)}
        onSuccess={handleDialogueSuccess}
      />
    </div>
  )
}
