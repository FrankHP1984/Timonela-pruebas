import { useAuth } from '@/contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import { AdditionalFormsWizard } from '@/components/additionalForms/AdditionalFormsWizard'
import { ROUTES } from '@/constants/routes'

export default function CompleteAdditionalFormPage() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  
  const handleFormComplete = () => {
    // Redirigir según el rol del usuario después de completar el formulario
    if (!profile?.role) return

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

  // Si no hay perfil, redirigir a completar perfil
  if (!profile) {
    navigate('/complete-profile')
    return null
  }
  
  return (
    <AdditionalFormsWizard onComplete={handleFormComplete} />
  )
}
