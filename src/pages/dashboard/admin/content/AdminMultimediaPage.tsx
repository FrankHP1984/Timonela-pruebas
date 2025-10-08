import { useState, useEffect, useMemo } from 'react'
import { Image, Eye, Search, Filter, Globe, Target, File, Play, Volume2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { gameContentService } from '@/services/game-content.service'
import { 
  MultimediaResource,
  Challenge, 
  Adventure
} from '@/types/game-content'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/contexts/AuthContext'

export default function AdminMultimediaPage() {
  const { toast } = useToast()
  const { profile, isLoading } = useAuth()
  
  // Estados principales
  const [multimediaResources, setMultimediaResources] = useState<MultimediaResource[]>([])
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedChallenge, setSelectedChallenge] = useState<string>('')
  
  // Estados para filtros
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [resourceTypeFilter, setResourceTypeFilter] = useState<string>('all')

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
      loadMultimediaByChallenge(selectedChallenge)
    } else {
      setMultimediaResources([])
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

  const loadMultimediaByChallenge = async (challengeId: string) => {
    try {
      setLoading(true)
      const result = await gameContentService.getMultimediaResources(challengeId)
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
        setMultimediaResources([])
      } else {
        setMultimediaResources(result.data || [])
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar los recursos multimedia',
        variant: 'destructive',
      })
      setMultimediaResources([])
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

  // Filtrar recursos multimedia por búsqueda y tipo
  const filteredMultimediaResources = useMemo(() => {
    let filtered = multimediaResources

    if (resourceTypeFilter !== 'all') {
      filtered = filtered.filter(resource => resource.resource_type === resourceTypeFilter)
    }

    if (searchTerm) {
      filtered = filtered.filter(resource =>
        resource.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    return filtered
  }, [multimediaResources, searchTerm, resourceTypeFilter])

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
    setMultimediaResources([])
  }

  const handleChallengeChange = (challengeId: string) => {
    setSelectedChallenge(challengeId)
  }

  const getResourceIcon = (resourceType: string) => {
    switch (resourceType.toLowerCase()) {
      case 'image':
        return <Image className="h-5 w-5" />
      case 'video':
        return <Play className="h-5 w-5" />
      case 'audio':
        return <Volume2 className="h-5 w-5" />
      default:
        return <File className="h-5 w-5" />
    }
  }

  const getResourceTypes = () => {
    const types = Array.from(new Set(multimediaResources.map(r => r.resource_type).filter(Boolean)))
    return types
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
            <Image className="h-8 w-8" />
            Gestión de Multimedia
          </h1>
          <p className="text-muted-foreground">
            Visualiza los recursos multimedia (imágenes, videos, audio) utilizados en cada reto (solo lectura)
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
            Selecciona una aventura y reto para ver sus recursos multimedia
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
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Tipo de Recurso</label>
                <Select value={resourceTypeFilter} onValueChange={setResourceTypeFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filtrar por tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los tipos</SelectItem>
                    {getResourceTypes().map((type) => (
                      <SelectItem key={type} value={type}>
                        <div className="flex items-center gap-2">
                          {getResourceIcon(type)}
                          {type}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">Búsqueda</label>
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar recursos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Contenido de recursos multimedia */}
      {!selectedChallenge ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <Image className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium mb-2">Selecciona un reto</h3>
              <p>
                Para ver los recursos multimedia, primero debes seleccionar una aventura específica 
                y luego un reto. Los recursos están organizados por retos para mantener 
                el contenido estructurado.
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
            <CardTitle>Recursos Multimedia del Reto</CardTitle>
            <CardDescription>
              {filteredMultimediaResources.length} recurso(s) encontrado(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">Cargando recursos...</div>
            ) : filteredMultimediaResources.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Image className="h-12 w-12 mx-auto mb-4" />
                <p>No hay recursos multimedia para este reto</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredMultimediaResources.map((resource) => (
                  <Card key={resource.id} className="overflow-hidden">
                    <CardContent className="p-0">
                      {/* Vista previa del recurso */}
                      <div className="relative h-32 bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
                        {resource.resource_type === 'image' && resource.url ? (
                          <img
                            src={resource.url}
                            alt="Recurso multimedia"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        ) : (
                          <div className="text-gray-400">
                            {getResourceIcon(resource.resource_type)}
                          </div>
                        )}
                        <div className="absolute top-2 right-2">
                          <Badge variant="secondary" className="text-xs">
                            {resource.resource_type}
                          </Badge>
                        </div>
                      </div>
                      
                      {/* Información del recurso */}
                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="font-semibold text-lg flex items-center gap-2">
                            {getResourceIcon(resource.resource_type)}
                            {resource.resource_type} - Recurso #{resource.id.slice(-6)}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {resource.resource_type.toUpperCase()}
                            </Badge>
                          </div>
                        </div>

                        {resource.description && (
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {resource.description}
                          </p>
                        )}

                        {resource.url && (
                          <div className="text-sm">
                            <span className="font-medium text-muted-foreground">URL:</span>
                            <p className="text-xs font-mono bg-gray-100 p-2 rounded mt-1 break-all">
                              {resource.url}
                            </p>
                          </div>
                        )}

                        <div className="pt-2 border-t text-xs text-muted-foreground">
                          Creado: {new Date(resource.created_at).toLocaleDateString()}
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
            <CardTitle className="text-sm font-medium">Total Recursos</CardTitle>
            <Image className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{multimediaResources.length}</div>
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
            <CardTitle className="text-sm font-medium">Tipos de Recurso</CardTitle>
            <File className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {getResourceTypes().length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
