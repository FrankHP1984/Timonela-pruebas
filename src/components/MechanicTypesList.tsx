import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2, AlertCircle, Settings, Eye } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { MechanicTypesService } from '@/services/mechanic-types.service'
import { MechanicType } from '@/types/game-content'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface MechanicTypesListProps {
  onMechanicTypeSelect?: (mechanicType: MechanicType) => void
}

export function MechanicTypesList({ onMechanicTypeSelect }: MechanicTypesListProps) {
  const { profile } = useAuth()
  const [mechanicTypes, setMechanicTypes] = useState<MechanicType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const mechanicTypesService = new MechanicTypesService()

  useEffect(() => {
    loadMechanicTypes()
  }, [])

  const loadMechanicTypes = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const result = await mechanicTypesService.getAllMechanicTypes()
      
      if (result.error) {
        setError(result.error)
        return
      }
      
      setMechanicTypes(result.data || [])
    } catch (err) {
      setError('Error al cargar los tipos de mecánicas')
      console.error('Error loading mechanic types:', err)
    } finally {
      setLoading(false)
    }
  }

  const canViewMechanicTypes = profile?.role === 'superadmin' || profile?.role === 'admin'
  const isReadOnly = profile?.role === 'admin' // Admin puede ver pero no editar

  if (!canViewMechanicTypes) {
    return (
      <div className="flex items-center justify-center h-64">
        <Alert className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No tienes permisos para ver los tipos de mecánicas.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Cargando tipos de mecánicas...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  if (mechanicTypes.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        <div className="text-center">
          <Settings className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-medium mb-2">No hay tipos de mecánicas</h3>
          <p>No se han encontrado tipos de mecánicas en el sistema.</p>
        </div>
      </div>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }
  return (
    <div className="space-y-4">
      {/* Header con información de permisos */}
      <div className="flex items-center justify-end">
        <div className="flex items-center gap-2">
          {isReadOnly && (
            <Badge variant="secondary" className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              Solo lectura
            </Badge>
          )}
          <Badge variant="outline">
            {mechanicTypes.length} tipo{mechanicTypes.length !== 1 ? 's' : ''}
          </Badge>
        </div>
      </div>

      {/* Lista de tipos de mecánicas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {mechanicTypes.map((mechanicType) => (
          <Card 
            key={mechanicType.id} 
            className={`transition-all hover:shadow-md ${
              onMechanicTypeSelect ? 'cursor-pointer hover:border-primary' : ''
            }`}
            onClick={() => onMechanicTypeSelect?.(mechanicType)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{mechanicType.name}</CardTitle>
                <Settings className="h-4 w-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mechanicType.description && (
                  <CardDescription className="text-sm">
                    {mechanicType.description}
                  </CardDescription>
                )}
                
                <div className="flex flex-col gap-2 text-xs text-muted-foreground">
                  <div>
                    <span className="font-medium">Creado:</span> {formatDate(mechanicType.created_at)}
                  </div>
                  {mechanicType.created_by && (
                    <div>
                      <span className="font-medium">ID Creador:</span> {mechanicType.created_by.slice(0, 8)}...
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Información adicional para administradores */}
      {isReadOnly && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Como administrador, puedes visualizar los tipos de mecánicas pero no puedes crear, editar o eliminar. 
            Solo los superadministradores tienen permisos de edición.
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
