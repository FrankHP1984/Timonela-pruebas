import { useState, useEffect, useMemo } from 'react'
import { Search, FileText, Plus, Edit, Trash2, Filter, Video, Image, Music } from 'lucide-react'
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { gameContentService } from '@/services/game-content.service'
import { 
  Challenge, 
  Adventure, 
  MultimediaResource 
} from '@/types/game-content'
import { MultimediaResourceDialog } from '@/components/MultimediaResourceDialog'

export default function MultimediaManagementPage() {
  const { toast } = useToast()
  const { profile } = useAuth()
  
  // Estados principales
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [resources, setResources] = useState<MultimediaResource[]>([])
  const [filteredResources, setFilteredResources] = useState<MultimediaResource[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null)
  const [selectedResource, setSelectedResource] = useState<MultimediaResource | null>(null)
  const [isResourceDialogOpen, setIsResourceDialogOpen] = useState(false)
  
  // Estados para filtros
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedAdventure, setSelectedAdventure] = useState<string>('all')
  const [selectedChallengeFilter, setSelectedChallengeFilter] = useState<string>('all')
  const [selectedResourceType, setSelectedResourceType] = useState<string>('all')

  // Verificar permisos del usuario
  const canEdit = profile?.role === 'superadmin'
  const canView = ['superadmin', 'admin', 'student'].includes(profile?.role || '')

  // Cargar datos iniciales
  useEffect(() => {
    if (canView) {
      loadInitialData()
    }
  }, [canView])

  // Filtrar recursos cuando cambien los filtros
  useEffect(() => {
    filterResources()
  }, [resources, searchTerm, selectedChallengeFilter, selectedResourceType])

  const loadInitialData = async () => {
    try {
      setLoading(true)
      
      // Cargar aventuras y retos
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

  // Cargar recursos por reto
  const loadResourcesByChallenge = async (challengeId: string) => {
    try {
      setLoading(true)
      const result = await gameContentService.getMultimediaResources(challengeId)
      
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
        setResources([])
      } else {
        setResources(result.data || [])
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al cargar los recursos multimedia',
        variant: 'destructive',
      })
      setResources([])
    } finally {
      setLoading(false)
    }
  }

  // Filtrar recursos
  const filterResources = () => {
    let filtered = resources

    if (searchTerm) {
      filtered = filtered.filter(resource =>
        resource.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        resource.url?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (selectedResourceType !== 'all') {
      filtered = filtered.filter(resource => resource.resource_type === selectedResourceType)
    }

    setFilteredResources(filtered)
  }

  // Filtrar retos por aventura
  const filteredChallenges = useMemo(() => {
    if (selectedAdventure === 'all') {
      return challenges
    }
    return challenges.filter(challenge => challenge.adventure_id === selectedAdventure)
  }, [challenges, selectedAdventure])

  // Handlers
  const handleAdventureChange = (adventureId: string) => {
    setSelectedAdventure(adventureId)
    setSelectedChallengeFilter('all')
    setSelectedChallenge(null)
    setResources([])
    setFilteredResources([])
  }

  const handleChallengeChange = async (challengeId: string) => {
    setSelectedChallengeFilter(challengeId)
    
    if (challengeId === 'all') {
      setSelectedChallenge(null)
      setResources([])
      setFilteredResources([])
      return
    }

    const challenge = challenges.find(c => c.id === challengeId)
    if (challenge) {
      setSelectedChallenge(challenge)
      await loadResourcesByChallenge(challengeId)
    }
  }
  const handleCreateResource = () => {
    if (!selectedChallenge) {
      toast({
        title: 'Error',
        description: 'Debes seleccionar un reto para crear un recurso multimedia',
        variant: 'destructive',
      })
      return
    }

    // Validación preventiva para mecánicas que no soportan multimedia
    if (selectedChallenge.mechanic_type?.supports_multimedia === false) {
      toast({
        title: '🚫 Esta mecánica no soporta recursos multimedia',
        description: `La mecánica "${selectedChallenge.mechanic_type.name}" no está diseñada para tener archivos multimedia. Para agregar recursos, cambia a una mecánica que los soporte.`,
        variant: 'destructive',
      })
      return
    }

    setSelectedResource(null)
    setIsResourceDialogOpen(true)
  }

  const handleEditResource = (resource: MultimediaResource) => {
    setSelectedResource(resource)
    setIsResourceDialogOpen(true)
  }

  const handleDeleteResource = async (resourceId: string) => {
    if (!canEdit) return

    if (!confirm('¿Estás seguro de que quieres eliminar este recurso multimedia?')) {
      return
    }

    try {
      const result = await gameContentService.deleteMultimediaResource(resourceId)
      if (result.error) {
        toast({
          title: 'Error',
          description: result.error,
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Éxito',
          description: 'Recurso multimedia eliminado correctamente',
        })
        if (selectedChallenge) {
          await loadResourcesByChallenge(selectedChallenge.id)
        }
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Error al eliminar el recurso multimedia',
        variant: 'destructive',
      })
    }
  }

  const handleResourceSuccess = async () => {
    setIsResourceDialogOpen(false)
    setSelectedResource(null)
    
    if (selectedChallenge) {
      await loadResourcesByChallenge(selectedChallenge.id)
    }
    
    toast({
      title: 'Éxito',
      description: selectedResource ? 'Recurso multimedia actualizado correctamente' : 'Recurso multimedia creado correctamente',
    })
  }

  const getResourceTypeIcon = (type: string) => {
    switch (type) {
      case 'video':
        return <Video className="h-4 w-4" />
      case 'audio':
        return <Music className="h-4 w-4" />
      case 'image':
        return <Image className="h-4 w-4" />
      default:
        return <Image className="h-4 w-4" />
    }
  }

  const getResourceTypeBadge = (type: string) => {
    const typeLabels: Record<string, string> = {
      'video': 'Video',
      'audio': 'Audio',
      'image': 'Imagen'
    }

    const typeColors: Record<string, string> = {
      'video': 'bg-red-100 text-red-800',
      'audio': 'bg-green-100 text-green-800',
      'image': 'bg-blue-100 text-blue-800'
    }

    return (
      <Badge className={`${typeColors[type] || 'bg-gray-100 text-gray-800'} flex items-center gap-1`}>
        {getResourceTypeIcon(type)}
        {typeLabels[type] || type}
      </Badge>
    )
  }

  const clearFilters = () => {
    setSearchTerm('')
    setSelectedResourceType('all')
  }

  if (!canView) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recursos Multimedia</h1>
          <p className="text-muted-foreground">
            Administra imágenes, videos y archivos de audio del juego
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

  if (loading && resources.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recursos Multimedia</h1>
        </div>
        <div className="text-center">Cargando...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recursos Multimedia</h1>
          <p className="text-muted-foreground">
            Administra imágenes, videos y archivos de audio del juego
          </p>
        </div>
        {canEdit && selectedChallenge && (
          <Button onClick={handleCreateResource} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Nuevo Recurso
          </Button>
        )}
      </div>

      {/* Filtros principales */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros de Selección
          </CardTitle>
          <CardDescription>
            Selecciona una aventura y un reto para ver y gestionar sus recursos multimedia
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
              <Select value={selectedChallengeFilter} onValueChange={handleChallengeChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un reto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los retos</SelectItem>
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
            <div className="p-4 bg-muted rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <FileText className="h-4 w-4" />
                <span className="font-medium">Reto seleccionado:</span>
              </div>
              <p className="text-sm text-muted-foreground">
                <strong>{selectedChallenge.name}</strong>
                {selectedChallenge.instructions && ` - ${selectedChallenge.instructions}`}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabla de recursos multimedia */}
      {selectedChallenge ? (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <div>
                <CardTitle>Recursos Multimedia del Reto</CardTitle>
                <CardDescription>
                  {resources.length === 0 
                    ? 'No hay recursos multimedia para este reto' 
                    : `${filteredResources.length} de ${resources.length} recursos`
                  }
                </CardDescription>
              </div>
            </div>
            
            {/* Filtros de tabla */}
            {resources.length > 0 && (
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Buscar recursos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={selectedResourceType} onValueChange={setSelectedResourceType}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Tipo de recurso" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los tipos</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="audio">Audio</SelectItem>
                    <SelectItem value="image">Imagen</SelectItem>
                  </SelectContent>
                </Select>
                
                {(searchTerm || selectedResourceType !== 'all') && (
                  <Button variant="outline" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                )}
              </div>
            )}
          </CardHeader>
          <CardContent>
            {resources.length === 0 ? (
              <div className="text-center py-8">
                <Image className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-muted-foreground mb-4">
                  Este reto aún no tiene recursos multimedia
                </p>
                {canEdit && (
                  <Button onClick={handleCreateResource}>
                    Crear primer recurso
                  </Button>
                )}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Archivo</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Descripción</TableHead>
                      <TableHead>Estado</TableHead>
                      {canEdit && <TableHead className="text-right">Acciones</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={canEdit ? 5 : 4} className="text-center py-8">
                          Cargando recursos...
                        </TableCell>
                      </TableRow>
                    ) : filteredResources.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={canEdit ? 5 : 4} className="text-center py-8 text-gray-500">
                          No se encontraron recursos multimedia
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredResources.map((resource) => (
                        <TableRow key={resource.id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              {getResourceTypeIcon(resource.resource_type)}
                              <div>
                                <div className="truncate max-w-xs" title={resource.url || ''}>
                                  URL: {resource.url ? 'Configurada' : 'Sin configurar'}
                                </div>
                                {resource.url && (
                                  <a 
                                    href={resource.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-xs text-blue-600 hover:underline"
                                  >
                                    Ver archivo
                                  </a>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {getResourceTypeBadge(resource.resource_type)}
                          </TableCell>
                          <TableCell className="max-w-xs">
                            <div className="truncate" title={resource.description || ''}>
                              {resource.description || 'Sin descripción'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="default">
                              Activo
                            </Badge>
                          </TableCell>
                          {canEdit && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEditResource(resource)}
                                  title="Editar recurso"
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleDeleteResource(resource.id)}
                                  className="text-red-600 hover:text-red-700"
                                  title="Eliminar recurso"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-muted-foreground">
              <Image className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <p className="text-lg font-medium mb-2">Selecciona un reto</p>
              <p>
                Para ver y gestionar recursos multimedia, primero selecciona una aventura y luego un reto específico.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog para crear/editar recursos multimedia */}
      {selectedChallenge && (
        <MultimediaResourceDialog
          resource={selectedResource}
          challengeId={selectedChallenge.id}
          isOpen={isResourceDialogOpen}
          onClose={() => setIsResourceDialogOpen(false)}
          onSuccess={handleResourceSuccess}
        />
      )}
    </div>
  )
}
