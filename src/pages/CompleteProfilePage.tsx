import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { ProfileForm } from '@/components/ProfileForm'
import { FormContainer } from '@/components/ui/form-container'
import { AuthPageContainer } from '@/components/ui/auth-page-container'
import { ROUTES } from '@/constants/routes'

export default function CompleteProfilePage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  
  const handleProfileComplete = () => {
    // Redirigir según el rol del usuario
    if (!profile?.role) return

    // Obtener la ruta de retorno de los query params
    const params = new URLSearchParams(location.search)
    const returnTo = params.get('returnTo')

    // Si hay una ruta de retorno y el usuario tiene el rol correcto, usarla
    if (returnTo) {
      navigate(returnTo, { replace: true })
      return
    }    // Si no hay ruta de retorno, usar la ruta por defecto según el rol
    switch (profile.role) {
      case 'student':
        navigate(ROUTES.HOME.STUDENT)
        break
      case 'superadmin':
        navigate(ROUTES.DASHBOARD.SUPERADMIN)
        break
      case 'admin':
        navigate(ROUTES.DASHBOARD.ADMIN)
        break
      default:
        navigate(ROUTES.ERROR.INVALID_ROLE)
    }
  }
  
  // Si no hay usuario autenticado, redirigir al login
  if (!user) {
    navigate('/login')
    return null
  }
  
  return (
    <AuthPageContainer variant='banner'>
      <FormContainer
        title="Completa tu perfil"
        subtitle="Solo un paso más para comenzar tu aventura"
      >
        <ProfileForm 
          email={user.email || ''}
          onComplete={handleProfileComplete}
        />
      </FormContainer>
    </AuthPageContainer>
  )
}