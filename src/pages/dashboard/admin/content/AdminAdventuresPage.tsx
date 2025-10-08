import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { Search, Eye, Globe } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { gameContentService } from '@/services/game-content.service'
import { Adventure, World } from '@/types/game-content'
import { toast } from 'sonner'

export default function AdminAdventuresPage() {
  const { profile, isLoading } = useAuth()
  const [adventures, setAdventures] = useState<Adventure[]>([])
  const [worlds, setWorlds] = useState<World[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedWorld, setSelectedWorld] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')

  // Verificar permisos - admin solo puede ver
  const userRole = profile?.role
  const canView = userRole === 'superadmin' || userRole === 'admin'

  useEffect(() => {
    if (!canView) {
      toast.error('No tienes permisos para ver esta página')
      return
    }
    loadData()
  }, [canView])

  const loadData = async () => {
    try {
      setLoading(true)
      const [adventuresResult, worldsResult] = await Promise.all([
        gameContentService.getAllAdventures(),
        gameContentService.getAllWorlds()
      ])

      if (adventuresResult.error) {
        toast.error(adventuresResult.error)
      } else {
        setAdventures(adventuresResult.data || [])
      }

      if (worldsResult.error) {
        toast.error(worldsResult.error)
      } else {
        setWorlds(worldsResult.data || [])
      }
    } catch (error) {
      toast.error('Error al cargar los datos')
    } finally {
      setLoading(false)
    }
  }

  // Filtrar aventuras
  const filteredAdventures = adventures.filter(adventure => {
    const matchesSearch = !searchTerm || adventure.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         adventure.description?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesWorld = selectedWorld === 'all' || adventure.world_id === selectedWorld
    const matchesStatus = !selectedStatus || selectedStatus === 'all' || 
                         (selectedStatus === 'active' && adventure.active) ||
                         (selectedStatus === 'inactive' && !adventure.active)
    
    return matchesSearch && matchesWorld && matchesStatus
  })

  const getWorldName = (worldId: string) => {
    const world = worlds.find(w => w.id === worldId)
    return world?.name || 'Mundo no encontrado'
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
            <Globe className="h-8 w-8" />
            Aventuras Educativas
          </h1>
          <p className="text-muted-foreground">
            Visualiza las aventuras disponibles en el sistema (solo lectura)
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

      <Card>
        <CardHeader>
          <CardTitle>Filtros de Búsqueda</CardTitle>
          <CardDescription>
            Filtra las aventuras por nombre, mundo o estado
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar aventuras..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <Select value={selectedWorld} onValueChange={setSelectedWorld}>
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtrar por mundo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los mundos</SelectItem>
                {worlds.map((world) => (
                  <SelectItem key={world.id} value={world.id}>
                    {world.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-full sm:w-40">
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
          <CardTitle>Lista de Aventuras</CardTitle>
          <CardDescription>
            {filteredAdventures.length} aventura(s) encontrada(s)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">Cargando aventuras...</div>
          ) : filteredAdventures.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No se encontraron aventuras con los filtros aplicados
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Mundo</TableHead>
                  <TableHead>Orden</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Configuración</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAdventures.map((adventure) => (
                  <TableRow key={adventure.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">{adventure.name}</div>
                        {adventure.description && (
                          <div className="text-sm text-muted-foreground line-clamp-1">
                            {adventure.description}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {getWorldName(adventure.world_id)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {adventure.order_num}
                    </TableCell>
                    <TableCell>
                      <Badge variant={adventure.active ? 'default' : 'secondary'}>
                        {adventure.active ? 'Activa' : 'Inactiva'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={adventure.config ? 'default' : 'outline'} className="text-xs">
                          {adventure.config?.max_attempts === null ? 'Ilimitados' : 
                           adventure.config?.max_attempts ? `Max ${adventure.config.max_attempts}` : 
                           'Sin configurar'}
                        </Badge>
                        {/* Admin no tiene botón de configurar */}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Aventuras</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{adventures.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aventuras Activas</CardTitle>
            <Globe className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {adventures.filter(a => a.active).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aventuras Inactivas</CardTitle>
            <Globe className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {adventures.filter(a => !a.active).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mundo con más aventuras</CardTitle>
            <Globe className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-bold">
              {adventures.length > 0 ? 
                Object.entries(adventures.reduce((acc, adv) => {
                  const worldName = getWorldName(adv.world_id)
                  acc[worldName] = (acc[worldName] || 0) + 1
                  return acc
                }, {} as Record<string, number>)).sort(([,a], [,b]) => b - a)[0]?.[0] || 'N/A'
                : 'N/A'
              }
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
