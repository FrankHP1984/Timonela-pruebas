import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Plus, Search, Edit, Trash2, Eye, Globe, Settings } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { gameContentService } from '@/services/game-content.service'
import { Adventure, World } from '@/types/game-content'
import { toast } from 'sonner'
import AdventureConfigDialog from '@/components/AdventureConfigDialog'
import { AdventureEditModal } from '@/components/modals/AdventureEditModal'

export default function AdventuresManagementPage() {
  const { profile } = useAuth()
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [worlds, setWorlds] = useState<World[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedWorld, setSelectedWorld] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [editingAdventure, setEditingAdventure] = useState<Adventure | null>(null)
  const [configuringAdventure, setConfiguringAdventure] = useState<Adventure | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false)

  const canEdit = profile?.role === 'superadmin'

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [adventuresResult, worldsResult] = await Promise.all([
        gameContentService.getAllAdventures({}),
        gameContentService.getAllWorlds({})
      ])

      if (!adventuresResult.error) {
        setAdventures(adventuresResult.data || [])
      } else {
        toast.error('Error al cargar aventuras')
      }

      if (!worldsResult.error) {
        setWorlds(worldsResult.data || [])
      } else {
        toast.error('Error al cargar mundos')
      }
    } catch (error) {
      toast.error('Error al cargar los datos')
    } finally {
      setLoading(false)
    }
  }
  const filteredAdventures = adventures.filter(adventure => {
    const matchesSearch = adventure.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         adventure.description?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesWorld = !selectedWorld || selectedWorld === 'all' || adventure.world_id === selectedWorld
    const matchesStatus = !selectedStatus || selectedStatus === 'all' || 
                         (selectedStatus === 'active' && adventure.active) ||
                         (selectedStatus === 'inactive' && !adventure.active)
    
    return matchesSearch && matchesWorld && matchesStatus
  })

  const handleEdit = (adventure: Adventure) => {
    setEditingAdventure(adventure)
    setIsDialogOpen(true)
  }

  const openCreateDialog = () => {
    setEditingAdventure(null)
    setIsDialogOpen(true)
  }
  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de que deseas eliminar esta aventura?')) return
    
    try {
      const result = await gameContentService.deleteAdventure(id)
      
      if (!result.error) {
        toast.success('Aventura eliminada exitosamente')
        await loadData()
      } else {
        toast.error(result.error || 'Error al eliminar la aventura')
      }
    } catch (error) {
      toast.error('Error inesperado')
    }
  }

  const handleConfigureAdventure = (adventure: Adventure) => {
    setConfiguringAdventure(adventure)
    setIsConfigDialogOpen(true)
  }

  const handleConfigUpdated = () => {
    // Optionally reload data to show updated configuration
    loadData()
  }

  const getWorldName = (worldId: string) => {
    const world = worlds.find(w => w.id === worldId)
    return world?.name || 'Mundo no encontrado'
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Aventuras</h1>
          <p className="text-muted-foreground">
            Administra las aventuras y sus configuraciones
          </p>
        </div>
        {canEdit && (
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Nueva Aventura
          </Button>
        )}

        {/* Modal de crear/editar aventura */}
        <AdventureEditModal
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          adventure={editingAdventure}
          worlds={worlds}
          onSuccess={loadData}
        />

        {/* Adventure Configuration Dialog */}
        {configuringAdventure && (
          <AdventureConfigDialog
            adventure={configuringAdventure}
            isOpen={isConfigDialogOpen}
            onOpenChange={setIsConfigDialogOpen}
            onConfigUpdated={handleConfigUpdated}
          />
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filtros de Búsqueda</CardTitle>
          <CardDescription>
            Filtra las aventuras por nombre, mundo o estado
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o descripción..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>            <Select value={selectedWorld} onValueChange={setSelectedWorld}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filtrar por mundo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los mundos</SelectItem>
                {worlds.map(world => (
                  <SelectItem key={world.id} value={world.id}>
                    {world.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="active">Activas</SelectItem>
                <SelectItem value="inactive">Inactivas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Aventuras Registradas</CardTitle>
          <CardDescription>
            {filteredAdventures.length} aventura{filteredAdventures.length !== 1 ? 's' : ''} encontrada{filteredAdventures.length !== 1 ? 's' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <div className="text-muted-foreground">Cargando aventuras...</div>
            </div>
          ) : filteredAdventures.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground">
              <div className="text-center">
                <h3 className="text-lg font-medium mb-2">No hay aventuras</h3>
                <p>No se encontraron aventuras que coincidan con los filtros aplicados.</p>
              </div>
            </div>
          ) : (
            <Table>              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Mundo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Orden</TableHead>
                  <TableHead>Configuración</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAdventures.map((adventure) => (
                  <TableRow key={adventure.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{adventure.name}</div>
                        {adventure.description && (
                          <div className="text-sm text-muted-foreground mt-1">
                            {adventure.description.length > 60 
                              ? `${adventure.description.substring(0, 60)}...`
                              : adventure.description
                            }
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Globe className="h-4 w-4 mr-2 text-muted-foreground" />
                        {getWorldName(adventure.world_id)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={adventure.active ? 'default' : 'secondary'}>
                        {adventure.active ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </TableCell>                    <TableCell>
                      {adventure.order_num}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={adventure.config ? 'default' : 'outline'} className="text-xs">
                          {adventure.config?.max_attempts === null ? 'Ilimitados' : 
                           adventure.config?.max_attempts ? `Max ${adventure.config.max_attempts}` : 
                           'Sin configurar'}
                        </Badge>
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleConfigureAdventure(adventure)}
                            className="h-6 w-6 p-0"
                          >
                            <Settings className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end space-x-2">
                        {canEdit ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(adventure)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(adventure.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
