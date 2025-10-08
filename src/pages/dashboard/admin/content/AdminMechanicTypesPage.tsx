import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Cog, Eye, Search } from 'lucide-react'

interface MechanicType {
  id: string
  name: string
  description: string
  is_active: boolean
  allowed_question_types: string[]
  created_at: string
  updated_at: string
}

export default function AdminMechanicTypesPage() {
  const { isLoading } = useAuth()
  const [mechanicTypes, setMechanicTypes] = useState<MechanicType[]>([])
  const [filteredMechanicTypes, setFilteredMechanicTypes] = useState<MechanicType[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoadingData, setIsLoadingData] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchMechanicTypes()
  }, [])

  useEffect(() => {
    const filtered = mechanicTypes.filter(mechanic =>
      mechanic.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mechanic.description.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredMechanicTypes(filtered)
  }, [mechanicTypes, searchTerm])

  const fetchMechanicTypes = async () => {
    try {
      setIsLoadingData(true)
      setError(null)
      
      // TODO: Implementar servicio real
      // Datos de ejemplo
      const mockMechanicTypes: MechanicType[] = [
        {
          id: '1',
          name: 'Selección Múltiple',
          description: 'Permite a los estudiantes elegir una respuesta correcta de varias opciones disponibles',
          is_active: true,
          allowed_question_types: ['multiple_choice', 'single_choice'],
          created_at: '2024-01-15T10:00:00Z',
          updated_at: '2024-01-15T10:00:00Z'
        },
        {
          id: '2',
          name: 'Drag & Drop',
          description: 'Los estudiantes arrastran elementos y los sueltan en la ubicación correcta',
          is_active: true,
          allowed_question_types: ['drag_drop', 'ordering'],
          created_at: '2024-01-15T10:00:00Z',
          updated_at: '2024-01-15T10:00:00Z'
        },
        {
          id: '3',
          name: 'Texto Libre',
          description: 'Los estudiantes escriben sus respuestas en un campo de texto',
          is_active: true,
          allowed_question_types: ['open_text', 'short_answer'],
          created_at: '2024-01-15T10:00:00Z',
          updated_at: '2024-01-15T10:00:00Z'
        },
        {
          id: '4',
          name: 'Matching',
          description: 'Emparejar elementos de dos columnas diferentes',
          is_active: false,
          allowed_question_types: ['matching', 'pairing'],
          created_at: '2024-01-15T10:00:00Z',
          updated_at: '2024-01-15T10:00:00Z'
        }
      ]
      
      setMechanicTypes(mockMechanicTypes)
    } catch (err) {
      setError('Error al cargar los tipos de mecánicas')
      console.error('Error fetching mechanic types:', err)
    } finally {
      setIsLoadingData(false)
    }
  }

  if (isLoading || isLoadingData) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tipos de Mecánicas</h1>
        <p className="text-muted-foreground">
          Visualiza los tipos de mecánicas disponibles para los retos (solo lectura)
        </p>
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
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar tipos de mecánicas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
        </div>
      )}

      {/* Lista de tipos de mecánicas */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredMechanicTypes.length === 0 ? (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            {searchTerm ? 'No se encontraron tipos de mecánicas que coincidan con la búsqueda' : 'No hay tipos de mecánicas disponibles'}
          </div>
        ) : (
          filteredMechanicTypes.map((mechanic) => (
            <Card key={mechanic.id} className="overflow-hidden">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Cog className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">{mechanic.name}</CardTitle>
                  </div>
                  <Badge variant={mechanic.is_active ? 'default' : 'secondary'}>
                    {mechanic.is_active ? 'Activo' : 'Inactivo'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {mechanic.description}
                  </p>
                  
                  <div>
                    <h4 className="text-sm font-medium mb-2">Tipos de pregunta compatibles:</h4>
                    <div className="flex flex-wrap gap-1">
                      {mechanic.allowed_question_types.map((type) => (
                        <Badge key={type} variant="outline" className="text-xs">
                          {type.replace('_', ' ')}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  
                  <div className="pt-2 border-t text-xs text-muted-foreground">
                    Creado: {new Date(mechanic.created_at).toLocaleDateString()}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Mecánicas</CardTitle>
            <Cog className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{mechanicTypes.length}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mecánicas Activas</CardTitle>
            <Cog className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {mechanicTypes.filter(m => m.is_active).length}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mecánicas Inactivas</CardTitle>
            <Cog className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {mechanicTypes.filter(m => !m.is_active).length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
