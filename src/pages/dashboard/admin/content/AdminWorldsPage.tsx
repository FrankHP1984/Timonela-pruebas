import { useState, useEffect } from 'react'
import { Globe, Eye, EyeOff, Search, ArrowUpDown } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { GameContentService } from '@/services/game-content.service'
import { World, WorldFilters } from '@/types/game-content'
import { useAuth } from '@/contexts/AuthContext'
import { SupabaseStorageService } from '@/lib/supabase/storage'

export default function AdminWorldsPage() {
  const { profile, isLoading } = useAuth()
  const [worlds, setWorlds] = useState<World[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>(undefined)
  const [sortBy, setSortBy] = useState<'name' | 'order_num' | 'created_at'>('order_num')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')

  const gameContentService = new GameContentService()

  // Verificar permisos - admin solo puede ver
  const userRole = profile?.role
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
    try {
      const filters: WorldFilters = {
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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Globe className="h-8 w-8" />
            Mundos Educativos
          </h1>
          <p className="text-muted-foreground">
            Visualiza los mundos disponibles en el sistema (solo lectura)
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
                  {/* Admin no tiene botones de edición */}
                </div>
              </CardHeader>
              <CardContent>
                {world.description && (
                  <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                    {world.description}
                  </p>
                )}
                {world.menu_image && (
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

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Mundos</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{worlds.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mundos Activos</CardTitle>
            <Globe className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {worlds.filter(w => w.active).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mundos Inactivos</CardTitle>
            <Globe className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {worlds.filter(w => !w.active).length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
