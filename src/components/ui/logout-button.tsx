import { Button } from './button'
import { X } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

export function LogoutButton() {
  const { signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <Button
      variant="primary"
      size="sm"
      onClick={handleSignOut}
      title="Cerrar sesión"
    >
      <X className="h-5 w-5" />
    </Button>
  )
}
