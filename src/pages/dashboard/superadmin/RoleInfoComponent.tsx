import React from 'react'

interface RolePermissionProps {
  role: string
  permissions: string[]
}

const RolePermission: React.FC<RolePermissionProps> = ({ role, permissions }) => {
  return (
    <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4">
      <h3 className="text-md font-semibold mb-2">{role}</h3>
      <ul className="list-disc pl-5 space-y-1 text-sm">
        {permissions.map((permission, index) => (
          <li key={index} className="text-muted-foreground">{permission}</li>
        ))}
      </ul>
    </div>
  )
}

export default function RoleInfoComponent() {  const rolePermissions = [
    {
      role: "SuperAdministrador",
      permissions: [
        "Acceso completo al sistema",
        "Gestión de todos los usuarios",
        "Asignación de roles (SuperAdministrador, Administrador, Estudiante)",
        "Creación de administradores",
        "Visualización de todos los perfiles"
      ]
    },
    {
      role: "Administrador",
      permissions: [
        "Acceso a su propio perfil",
        "Visualización de perfiles de estudiantes",
        "No puede asignar roles",
        "No puede crear otros administradores"
      ]
    },
    {
      role: "Estudiante",
      permissions: [
        "Acceso a su propio perfil",
        "Acceso a recursos educativos",
        "No puede ver perfiles de otros usuarios"
      ]
    }
  ]

  return (
    <div className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 sm:p-6">
      <h2 className="text-xl font-semibold mb-4">Información de Roles</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rolePermissions.map((rp) => (
          <RolePermission
            key={rp.role}
            role={rp.role}
            permissions={rp.permissions}
          />
        ))}
      </div>
    </div>
  )
}