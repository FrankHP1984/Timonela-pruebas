import { useState, useEffect, useMemo } from 'react'
import { MessageSquare, Eye, Search, Filter, Users, Theater } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { gameContentService } from '@/services/game-content.service'
import { 
  Challenge, 
  Adventure, 
  Scene,
  Dialogue,
  Character
} from '@/types/game-content'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export default function AdminDialoguesPage() {
  const { toast } = useToast()
  const { profile, isLoading } = useAuth()
  
  // Estados principales
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [characters, setCharacters] = useState<Character[]>([])
  const [scenes, setScenes] = useState<Scene[]>([])
  const [dialogues, setDialogues] = useState<Dialogue[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null)
  
  // Estados para filtros
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [selectedChallengeFilter, setSelectedChallengeFilter] = useState<string>('')
  const [selectedSceneFilter, setSelectedSceneFilter] = useState<string>('all')
  const [selectedCharacterFilter, setSelectedCharacterFilter] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  
  // Tab activo
  const [activeTab, setActiveTab] = useState<'narrative' | 'characters'>('narrative')

  // Verificar permisos - admin solo puede ver
  const userRole = profile?.role
  const canView = userRole === 'superadmin' || userRole === 'admin'

  useEffect(() => {
    if (canView) {
      loadInitialData()
    }
  }, [canView])

  const loadInitialData = async () => {
    try {
      setLoading(true)
      
      // Cargar aventuras, retos y personajes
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

  // Filtrar diálogos
  const filteredDialogues = useMemo(() => {
    let filtered = dialogues

    if (selectedSceneFilter !== 'all') {
      filtered = filtered.filter(d => d.scene_id === selectedSceneFilter)
    }

    if (selectedCharacterFilter !== 'all') {
      filtered = filtered.filter(d => d.character_id === selectedCharacterFilter)
    }

    if (searchTerm) {
      filtered = filtered.filter(d => 
        d.text.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    return filtered
  }, [dialogues, selectedSceneFilter, selectedCharacterFilter, searchTerm])

  // Filtrar personajes para búsqueda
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

  // Funciones auxiliares
  const getAdventureName = (challengeId: string) => {
    const challenge = challenges.find(c => c.id === challengeId)
    return adventures.find(a => a.id === challenge?.adventure_id)?.name || 'Aventura desconocida'
  }

  const getCharacterName = (characterId: string | null) => {
    if (!characterId) return 'Personaje desconocido'
    return characters.find(c => c.id === characterId)?.name || 'Personaje desconocido'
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
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <MessageSquare className="h-8 w-8 text-purple-600" />
            Gestión de Narrativa
          </h1>
          <p className="text-muted-foreground">
            Visualiza diálogos, escenas y personajes que dan vida a la historia del juego (solo lectura)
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

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'narrative' | 'characters')} className="w-full">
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

        {/* Tab de Narrativa por Reto */}
        <TabsContent value="narrative" className="space-y-6">
          {/* Filtros principales */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filtros de Selección
              </CardTitle>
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
                    value={selectedChallengeFilter} 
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
                <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border mt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Theater className="h-4 w-4 text-purple-600" />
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
                  <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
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
          ) : (
            <>
              {/* Filtros de diálogos */}
              {scenes.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Filtros de Diálogos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <Select value={selectedSceneFilter} onValueChange={setSelectedSceneFilter}>
                        <SelectTrigger>
                          <SelectValue placeholder="Filtrar por escena" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todas las escenas</SelectItem>
                          {scenes.map((scene) => (
                            <SelectItem key={scene.id} value={scene.id}>
                              {scene.name || `Escena ${scene.order_num}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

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

                      <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Buscar en diálogos..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-8"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Lista de diálogos */}
              <Card>
                <CardHeader>
                  <CardTitle>Diálogos del Reto</CardTitle>
                  <CardDescription>
                    {filteredDialogues.length} diálogo(s) encontrado(s)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {filteredDialogues.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-4" />
                      <p>No hay diálogos para mostrar</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredDialogues.map((dialogue) => (
                        <Card key={dialogue.id}>
                          <CardContent className="p-4">
                            <div className="flex items-start gap-3">
                              <div className="flex-shrink-0">
                                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold">
                                  {dialogue.order_num}
                                </div>
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="font-medium">{getCharacterName(dialogue.character_id)}</span>
                                  {dialogue.emotion && (
                                    <Badge variant="outline" className="text-xs">
                                      {dialogue.emotion}
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm leading-relaxed mb-2">"{dialogue.text}"</p>
                                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                  <span>Escena: {scenes.find(s => s.id === dialogue.scene_id)?.name || 'Desconocida'}</span>
                                  <span>Creado: {new Date(dialogue.created_at).toLocaleDateString()}</span>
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
            </>
          )}
        </TabsContent>

        {/* Tab de Personajes */}
        <TabsContent value="characters" className="space-y-6">
          {/* Búsqueda de personajes */}
          <Card>
            <CardHeader>
              <CardTitle>Búsqueda de Personajes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar personajes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </CardContent>
          </Card>

          {/* Lista de personajes */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCharacters.map((character) => (
              <Card key={character.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        {character.name}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="default">
                          Personaje
                        </Badge>
                        {character.computed_avatar_url && (
                          <Badge variant="outline" className="text-xs text-green-600">
                            <Eye className="h-3 w-3 mr-1" />
                            Avatar
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {character.description && (
                      <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                        {character.description}
                      </p>
                    )}
                    
                    <div className="text-xs text-muted-foreground">
                      Creado: {new Date(character.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Diálogos</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dialogues.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Personajes</CardTitle>
            <Users className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{characters.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Escenas</CardTitle>
            <Theater className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{scenes.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Retos con Narrativa</CardTitle>
            <Theater className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {selectedChallenge ? 1 : 0}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
