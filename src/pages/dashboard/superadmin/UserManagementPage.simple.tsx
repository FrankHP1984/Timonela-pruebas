// Página placeholder simple para User Management
export default function UserManagementPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Gestión de Usuarios</h1>
        <p className="text-muted-foreground">
          Administra los usuarios y roles del sistema
        </p>
      </div>

      <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-6">
        <h2 className="text-xl font-semibold mb-4">Usuarios del Sistema</h2>
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          <div className="text-center">
            <h3 className="text-lg font-medium mb-2">Gestión de Usuarios</h3>
            <p>La gestión completa de usuarios estará disponible en una próxima actualización.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
