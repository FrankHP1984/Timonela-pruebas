import { useAuth } from '@/contexts/AuthContext'
import { DashboardLayout } from '@/components/ui/dashboard-layout'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'

export default function StudentsManagementPage() {
  const { isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  // Este es un placeholder. En la implementación real, estos datos vendrán de una API
  const students = [
    { id: '1', name: 'Ana García', progress: '75%', lastActivity: '2025-04-24' },
    { id: '2', name: 'Juan Pérez', progress: '45%', lastActivity: '2025-04-23' },
    { id: '3', name: 'María López', progress: '90%', lastActivity: '2025-04-25' },
  ]

  return (
    <DashboardLayout title="Mis Estudiantes">
      <div className="space-y-6">
        {/* Barra de búsqueda y filtros */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Input
            type="search"
            placeholder="Buscar estudiante..."
            className="max-w-md"
          />
        </div>

        {/* Tabla de estudiantes */}
        <div className="bg-card text-card-foreground rounded-lg border shadow-sm">
          <div className="p-4 sm:p-6">
            <h2 className="text-xl font-semibold mb-4">Estudiantes Asignados</h2>
            
            <ScrollArea className="w-full">
              <div className="min-w-full overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="py-3 px-4 text-left font-medium">Nombre</th>
                      <th className="py-3 px-4 text-left font-medium hidden sm:table-cell">Progreso</th>
                      <th className="py-3 px-4 text-left font-medium hidden md:table-cell">Última actividad</th>
                      <th className="py-3 px-4 text-left font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student.id} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-4">{student.name}</td>
                        <td className="py-3 px-4 hidden sm:table-cell">
                          <div className="flex items-center gap-2">
                            <div className="w-full bg-muted rounded-full h-2">
                              <div 
                                className="bg-primary rounded-full h-2" 
                                style={{ width: student.progress }}
                              />
                            </div>
                            <span className="text-xs">{student.progress}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell">
                          {new Date(student.lastActivity).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          <button className="text-primary hover:underline text-sm font-medium">
                            Ver detalles
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Estadísticas rápidas */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
            <h3 className="text-sm font-medium text-muted-foreground">Total Estudiantes</h3>
            <p className="text-2xl font-bold mt-2">{students.length}</p>
          </div>
          
          <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
            <h3 className="text-sm font-medium text-muted-foreground">Promedio Progreso</h3>
            <p className="text-2xl font-bold mt-2">70%</p>
          </div>

          <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
            <h3 className="text-sm font-medium text-muted-foreground">Activos Hoy</h3>
            <p className="text-2xl font-bold mt-2">2</p>
          </div>

          <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
            <h3 className="text-sm font-medium text-muted-foreground">Necesitan Atención</h3>
            <p className="text-2xl font-bold mt-2">1</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

