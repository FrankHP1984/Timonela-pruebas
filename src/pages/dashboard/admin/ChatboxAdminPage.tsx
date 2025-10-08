import { useAuth } from '@/contexts/AuthContext'
import { Navigate } from 'react-router-dom'
import ChatboxAdmin from '@/components/admin/ChatboxAdmin'
import { Card} from '@/components/ui/card'
import { MessageCircle } from 'lucide-react'

export default function ChatboxAdminPage() {
  const { profile } = useAuth()

  // Verificar permisos de administrador
  if (!profile || !['admin', 'superadmin'].includes(profile.role)) {
    return <Navigate to="/dashboard" replace />
  }



  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-blue-100 rounded-lg">
                <MessageCircle className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Administración de Chatbox
                </h1>
                <p className="text-gray-600">
                  Sistema de ayuda contextual para estudiantes
                </p>
              </div>
            </div>
            <div className="text-sm text-gray-500">
              {profile.role === 'superadmin' ? 'Superadministrador' : 'Administrador'}
            </div>
          </div>
        </div>
      </div>

      {/* Componente principal de administración */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card className="shadow-lg p-4">
          <ChatboxAdmin />
        </Card>
      </div>
    </div>
  )
}
