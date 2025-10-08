import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus, Search, Building, Edit } from 'lucide-react'
import { CenterManagementService } from '@/services/center-management.service'
import { Center, CreateCenterData, CENTER_TYPES, CenterType } from '@/types/centers'

export default function AdminCentersPage() {
  const { isLoading } = useAuth()
  const [centers, setCenters] = useState<Center[]>([])
  const [filteredCenters, setFilteredCenters] = useState<Center[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoadingCenters, setIsLoadingCenters] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCenter, setEditingCenter] = useState<Center | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Form state
  const [formData, setFormData] = useState<CreateCenterData>({
    name: '',
    type: 'publico',
    locality: '',
    province: '',
    country: 'España'
  })

  const centerService = new CenterManagementService()

  useEffect(() => {
    fetchCenters()
  }, [])

  useEffect(() => {
    // Filtrar centros basado en el término de búsqueda
    const filtered = centers.filter(center =>
      center.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      center.locality.toLowerCase().includes(searchTerm.toLowerCase()) ||
      center.province.toLowerCase().includes(searchTerm.toLowerCase())
    )
    setFilteredCenters(filtered)
  }, [centers, searchTerm])

  const fetchCenters = async () => {
    setIsLoadingCenters(true)
    try {
      const result = await centerService.getAllCenters()
      if (result.error) {
        setError(result.error)
      } else {
        setCenters(result.data || [])
      }
    } catch (err) {
      setError('Error al cargar los centros')
    } finally {
      setIsLoadingCenters(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      let result
      if (editingCenter) {
        result = await centerService.updateCenter(editingCenter.id, formData)
      } else {
        result = await centerService.createCenter(formData)
      }

      if (result.error) {
        setError(result.error)
      } else {
        setSuccessMessage(editingCenter ? 'Centro actualizado correctamente' : 'Centro creado correctamente')
        setIsModalOpen(false)
        resetForm()
        await fetchCenters()
      }
    } catch (err) {
      setError('Error al guardar el centro')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleEdit = (center: Center) => {
    setEditingCenter(center)
    setFormData({
      name: center.name,
      type: center.type,
      locality: center.locality,
      province: center.province,
      country: center.country
    })
    setIsModalOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'publico',
      locality: '',
      province: '',
      country: 'España'
    })
    setEditingCenter(null)
    setError(null)
  }

  const openCreateModal = () => {
    resetForm()
    setIsModalOpen(true)
  }

  if (isLoading || isLoadingCenters) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header con búsqueda y botón de crear */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="w-full sm:w-auto flex-1 max-w-md">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar centros..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateModal} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Crear Centro
            </Button>
          </DialogTrigger>
          
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingCenter ? 'Editar Centro' : 'Crear Nuevo Centro'}
              </DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Nombre del centro *
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ej: IES San Juan"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Tipo de centro *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as CenterType })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                >
                  {Object.entries(CENTER_TYPES).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Localidad *
                </label>
                <Input
                  value={formData.locality}
                  onChange={(e) => setFormData({ ...formData, locality: e.target.value })}
                  placeholder="Ej: Madrid"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Provincia *
                </label>
                <Input
                  value={formData.province}
                  onChange={(e) => setFormData({ ...formData, province: e.target.value })}
                  placeholder="Ej: Madrid"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  País *
                </label>
                <Input
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  placeholder="Ej: España"
                  required
                />
              </div>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Guardando...' : editingCenter ? 'Actualizar' : 'Crear'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Mensajes */}
      {successMessage && (
        <div className="text-sm text-green-600 bg-green-50 p-3 rounded-md">
          {successMessage}
          <button
            onClick={() => setSuccessMessage(null)}
            className="ml-2 text-green-800 hover:text-green-900"
          >
            ×
          </button>
        </div>
      )}

      {error && !isModalOpen && (
        <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-2 text-red-800 hover:text-red-900"
          >
            ×
          </button>
        </div>
      )}

      {/* Lista de centros */}
      <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
        <div className="p-4 sm:p-6">
          <h2 className="text-xl font-semibold mb-4">
            Centros Registrados ({filteredCenters.length})
          </h2>
          
          {filteredCenters.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchTerm ? 'No se encontraron centros que coincidan con la búsqueda' : 'No hay centros registrados'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-3 px-4 text-left font-medium">Nombre</th>
                    <th className="py-3 px-4 text-left font-medium">Tipo</th>
                    <th className="py-3 px-4 text-left font-medium">Localidad</th>
                    <th className="py-3 px-4 text-left font-medium hidden md:table-cell">Provincia</th>
                    <th className="py-3 px-4 text-left font-medium hidden lg:table-cell">País</th>
                    <th className="py-3 px-4 text-left font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCenters.map((center) => (
                    <tr key={center.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4 font-medium">{center.name}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-medium ${
                          center.type === 'publico' ? 'bg-blue-100 text-blue-800' :
                          center.type === 'concertado' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {CENTER_TYPES[center.type]}
                        </span>
                      </td>
                      <td className="py-3 px-4">{center.locality}</td>
                      <td className="py-3 px-4 hidden md:table-cell">{center.province}</td>
                      <td className="py-3 px-4 hidden lg:table-cell">{center.country}</td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(center)}
                            className="text-primary hover:text-primary/80 p-1"
                            title="Editar"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Estadísticas básicas */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-medium text-muted-foreground">Total Centros</h3>
          </div>
          <p className="text-2xl font-bold mt-2">{centers.length}</p>
        </div>
        
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-medium text-muted-foreground">Centros Públicos</h3>
          </div>
          <p className="text-2xl font-bold mt-2">{centers.filter(c => c.type === 'publico').length}</p>
        </div>

        <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
          <div className="flex items-center gap-2">
            <Building className="h-4 w-4 text-green-600" />
            <h3 className="text-sm font-medium text-muted-foreground">Centros Privados</h3>
          </div>
          <p className="text-2xl font-bold mt-2">{centers.filter(c => c.type === 'privado').length}</p>
        </div>
      </div>
    </div>
  )
}
