import { useState, useEffect } from 'react'
import { Plus, Globe, Edit, Trash2, Eye, EyeOff, Search, ArrowUpDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { GameContentService } from '@/services/game-content.service'
import { World, WorldFilters } from '@/types/game-content'
import { useAuth } from '@/contexts/AuthContext'
import { SupabaseStorageService } from '@/lib/supabase/storage'
import { WorldEditModal } from '@/components/modals/WorldEditModal'

export default function WorldsManagementPage() {
  const { profile } = useAuth()
  const [worlds, setWorlds] = useState<World[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>(undefined)
  const [sortBy, setSortBy] = useState<'name' | 'order_num' | 'created_at'>('order_num')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')
  
  // Estados para el modal de crear/editar
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingWorld, setEditingWorld] = useState<World | null>(null)

  const gameContentService = new GameContentService()

  // Verificar permisos
  const userRole = profile?.role
  const canEdit = userRole === 'superadmin'
  const canView = userRole === 'superadmin' || userRole === 'admin'

  useEffect(() => {
    if (!canView) {
      toast.error('No tienes permisos para ver esta página')
      return
    }
    loadWorlds()
  }, [searchTerm, activeFilter, sortBy, sortDirection, canView])

  const loadWorlds = async () => {
    setLoading(true)
    try {      const filters: WorldFilters = {
        search: searchTerm || undefined,
        active: activeFilter,
        orderBy: sortBy,
        orderDirection: sortDirection
      }

      const result = await gameContentService.getAllWorlds(filters)
      if (result.error) {
        toast.error(result.error)
      } else {
        setWorlds(result.data || [])
      }
    } catch (error) {
      toast.error('Error al cargar los mundos')
    } finally {
      setLoading(false)
    }
  }
    const handleDeleteWorld = async (world: World) => {
    if (!canEdit) {
      toast.error('Solo los superadministradores pueden eliminar mundos')
      return
    }

    if (!confirm(`¿Estás seguro de que quieres eliminar el mundo "${world.name}"? Esta acción no se puede deshacer.`)) {
      return
    }

    try {
      // First delete the image from storage if it exists
      if (world.menu_image && !world.menu_image.startsWith('http')) {
        console.log('🗑️ Deleting world image from storage:', world.menu_image)
        SupabaseStorageService.deleteImage(world.menu_image).catch(error => {
          console.warn('Failed to delete world image from storage:', error)
          // Don't block world deletion if image cleanup fails
        })
      }

      // Also delete the audio from storage if it exists
      if (world.background_audio && !world.background_audio.startsWith('http')) {
        console.log('🎵 Deleting world audio from storage:', world.background_audio)
        SupabaseStorageService.deleteAudio(world.background_audio).catch(error => {
          console.warn('Failed to delete world audio from storage:', error)
          // Don't block world deletion if audio cleanup fails
        })
      }

      // Then delete the world from database
      const result = await gameContentService.deleteWorld(world.id)
      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Mundo eliminado correctamente')
        loadWorlds()
      }
    } catch (error) {
      toast.error('Error al eliminar el mundo')
    }
  }

  const openCreateDialog = () => {
    if (!canEdit) {
      toast.error('Solo los superadministradores pueden crear mundos')
      return
    }
    setEditingWorld(null)
    setIsDialogOpen(true)
  }

  const openEditDialog = (world: World) => {
    if (!canEdit) {
      toast.error('Solo los superadministradores pueden editar mundos')
      return
    }
    setEditingWorld(world)
    setIsDialogOpen(true)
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Globe className="h-8 w-8" />
            Gestión de Mundos
          </h1>
          <p className="text-muted-foreground">
            {canEdit ? 'Gestiona los mundos del juego' : 'Visualiza los mundos del juego (solo lectura)'}
          </p>
        </div>
        {canEdit && (
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Mundo
          </Button>
        )}
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
                <Input
                  placeholder="Buscar mundos..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={activeFilter?.toString() || 'all'} onValueChange={(value) => setActiveFilter(value === 'all' ? undefined : value === 'true')}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="true">Activos</SelectItem>
                <SelectItem value="false">Inactivos</SelectItem>
              </SelectContent>
            </Select>
            <Select value={`${sortBy}-${sortDirection}`} onValueChange={(value) => {
              const [field, direction] = value.split('-')
              setSortBy(field as any)
              setSortDirection(direction as any)
            }}>
              <SelectTrigger className="w-48">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="order_num-asc">Orden (A-Z)</SelectItem>
                <SelectItem value="order_num-desc">Orden (Z-A)</SelectItem>
                <SelectItem value="name-asc">Nombre (A-Z)</SelectItem>
                <SelectItem value="name-desc">Nombre (Z-A)</SelectItem>
                <SelectItem value="created_at-desc">Más recientes</SelectItem>
                <SelectItem value="created_at-asc">Más antiguos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de mundos */}
      {loading ? (
        <div className="text-center py-8">Cargando mundos...</div>
      ) : worlds.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <Globe className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No hay mundos</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? 'No se encontraron mundos con los filtros aplicados.' : 'Aún no hay mundos creados.'}
            </p>
            {canEdit && !searchTerm && (
              <Button onClick={openCreateDialog}>
                <Plus className="h-4 w-4 mr-2" />
                Crear primer mundo
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {worlds.map((world) => (
            <Card key={world.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Globe className="h-5 w-5" />
                      {world.name}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant={world.active ? "default" : "secondary"}>
                        {world.active ? (
                          <>
                            <Eye className="h-3 w-3 mr-1" />
                            Activo
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3 mr-1" />
                            Inactivo
                          </>
                        )}
                      </Badge>
                      <Badge variant="outline">
                        Orden: {world.order_num}
                      </Badge>
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(world)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteWorld(world)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {world.description && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {world.description}
                  </p>
                )}                {world.menu_image && (
                  <div className="aspect-video bg-muted rounded-md mb-3 overflow-hidden">
                    <img 
                      src={world.menu_image.startsWith('http') 
                        ? world.menu_image 
                        : SupabaseStorageService.getPublicUrl(world.menu_image)
                      } 
                      alt={world.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        console.error('Error loading image:', world.menu_image)
                        e.currentTarget.style.display = 'none'
                      }}
                    />
                  </div>
                )}
                <div className="text-xs text-muted-foreground">
                  Creado: {new Date(world.created_at).toLocaleDateString()}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Modal de crear/editar mundo */}
      <WorldEditModal
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        world={editingWorld}
        onSuccess={loadWorlds}
      />
    </div>
  )
}
