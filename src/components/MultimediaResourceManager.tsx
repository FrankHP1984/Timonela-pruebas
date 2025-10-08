import React, { useState, useEffect } from 'react'
import { Plus, Edit, Trash2, Search, Video, Image, Music } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { gameContentService } from '@/services/game-content.service'
import { MultimediaResource, Challenge } from '@/types/game-content'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { MultimediaResourceDialog } from './MultimediaResourceDialog'

interface MultimediaResourceManagerProps {
  challengeId: string
  challenge?: Challenge // Agregamos el challenge completo para validaciones
}

export const MultimediaResourceManager: React.FC<MultimediaResourceManagerProps> = ({
  challengeId,
  challenge
}) => {
  const [resources, setResources] = useState<MultimediaResource[]>([])
  const [filteredResources, setFilteredResources] = useState<MultimediaResource[]>([])
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [resourceTypeFilter, setResourceTypeFilter] = useState<string>('all')
  const [selectedResource, setSelectedResource] = useState<MultimediaResource | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const { toast } = useToast()
  const { profile } = useAuth()
  // Verificar permisos del usuario
  const canEdit = profile?.role === 'superadmin'

  useEffect(() => {
    loadResources()
  }, [challengeId])

  useEffect(() => {
    filterResources()
  }, [resources, searchTerm, resourceTypeFilter])

  const loadResources = async () => {
    setLoading(true)
    try {
      const result = await gameContentService.getMultimediaResources(challengeId)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        setResources(result.data || [])
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar los recursos multimedia",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }
  const filterResources = () => {
    let filtered = resources

    if (searchTerm) {
      filtered = filtered.filter(resource =>
        resource.description?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (resourceTypeFilter !== 'all') {
      filtered = filtered.filter(resource => resource.resource_type === resourceTypeFilter)
    }

    setFilteredResources(filtered)
  }
  const handleEdit = (resource: MultimediaResource) => {
    setSelectedResource(resource)
    setIsDialogOpen(true)
  }

  const handleCreate = () => {
    if (!canEdit) {
      toast({
        title: "Error",
        description: "No tienes permisos para crear recursos multimedia",
        variant: "destructive"
      })
      return
    }

    // Validación preventiva para mecánicas que no soportan multimedia
    if (challenge?.mechanic_type?.supports_multimedia === false) {
      toast({
        title: '🚫 Esta mecánica no soporta recursos multimedia',
        description: `La mecánica "${challenge.mechanic_type.name}" no está diseñada para tener archivos multimedia. Para agregar recursos, cambia a una mecánica que los soporte.`,
        variant: 'destructive',
      })
      return
    }

    setSelectedResource(null)
    setIsDialogOpen(true)
  }

  const handleDelete = async (resourceId: string) => {
    if (!canEdit) {
      toast({
        title: "Error",
        description: "No tienes permisos para eliminar recursos multimedia",
        variant: "destructive"
      })
      return
    }

    if (!confirm('¿Estás seguro de que quieres eliminar este recurso?')) {
      return
    }

    try {
      const result = await gameContentService.deleteMultimediaResource(resourceId)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive"
        })
      } else {
        toast({
          title: "Éxito",
          description: "Recurso eliminado correctamente"
        })
        loadResources()
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al eliminar el recurso",
        variant: "destructive"
      })
    }
  }

  const handleDialogSuccess = () => {
    setIsDialogOpen(false)
    setSelectedResource(null)
    loadResources()
    toast({
      title: "Éxito",
      description: selectedResource ? "Recurso actualizado correctamente" : "Recurso creado correctamente"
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
        return <Image className="h-4 w-4" />    }
  }

  return (
    <div className="space-y-4">
      {/* Filtros compactos para panel lateral */}
      <div className="space-y-3">
        {/* Barra de búsqueda compacta */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />          <Input
            placeholder="Buscar recursos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 text-sm"
          />
        </div>

        {/* Selector de tipo compacto */}
        <Select value={resourceTypeFilter} onValueChange={setResourceTypeFilter}>
          <SelectTrigger className="text-sm">
            <SelectValue placeholder="Tipo de recurso" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los tipos</SelectItem>
            <SelectItem value="video">Video</SelectItem>
            <SelectItem value="audio">Audio</SelectItem>
            <SelectItem value="image">Imagen</SelectItem>
          </SelectContent>        </Select>

        {/* Mensaje informativo para mecánicas que no soportan multimedia */}
        {challenge?.mechanic_type?.supports_multimedia === false && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2 text-amber-700">
              <span className="text-sm">ℹ️</span>
              <h4 className="font-semibold text-sm">Esta mecánica no requiere recursos multimedia</h4>
            </div>
            <div className="text-xs text-amber-700">
              <p>La mecánica "{challenge.mechanic_type.name}" está configurada para funcionar sin archivos multimedia.</p>
              <div className="bg-white/60 rounded p-2 mt-2">
                <p className="text-xs font-medium text-amber-800">
                  💡 Para agregar recursos, cambia a una mecánica que los soporte.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Botón Nuevo Recurso compacto */}
        {canEdit && (
          <Button onClick={handleCreate} className="w-full" size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Recurso
          </Button>
        )}
      </div>

      {/* Lista compacta de recursos para panel lateral */}
      <div className="space-y-2">
        {loading ? (
          <div className="text-center py-8 text-sm text-muted-foreground">
            Cargando recursos...
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted-foreground">
            No se encontraron recursos
          </div>
        ) : (
          filteredResources.map((resource) => (
            <div key={resource.id} className="border rounded-lg p-3 space-y-2">
              {/* Header del recurso */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getResourceTypeIcon(resource.resource_type)}
                  <span className="text-sm font-medium">
                    {resource.resource_type.charAt(0).toUpperCase() + resource.resource_type.slice(1)}
                  </span>
                </div>
                {canEdit && (
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(resource)}
                      className="h-6 w-6 p-0"
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(resource.id)}
                      className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Descripción */}
              {resource.description && (
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {resource.description}
                </p>
              )}

              {/* URL del archivo */}
              {resource.url ? (
                <a
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-600 hover:underline block truncate"
                >
                  Ver archivo →
                </a>
              ) : (
                <span className="text-xs text-muted-foreground">Sin archivo</span>
              )}
            </div>
          ))
        )}
      </div>

      {/* Dialog para crear/editar recursos */}
      <MultimediaResourceDialog
        resource={selectedResource}
        challengeId={challengeId}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSuccess={handleDialogSuccess}
      />
    </div>
  )
}
