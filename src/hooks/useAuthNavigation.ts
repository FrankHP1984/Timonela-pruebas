import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { ROUTES } from '@/constants/routes'

export function useAuthNavigation() {
  const navigate = useNavigate()
  const { user, profile, studentProfile, isAdditionalFormComplete } = useAuth()

  const navigateByRole = () => {
    if (!user) {
      navigate(ROUTES.AUTH.LOGIN)
      return
    }

    if (!profile) {
      navigate(ROUTES.PROFILE.COMPLETE)
      return
    }

    switch (profile.role) {      case 'student':        if (!studentProfile) {
          navigate(ROUTES.PROFILE.COMPLETE)
        } else if (isAdditionalFormComplete === false) {
          navigate(ROUTES.PROFILE.ADDITIONAL_FORMS)
        } else {
          navigate(ROUTES.HOME.STUDENT)
        }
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

  const navigateToLogin = (message?: string) => {
    navigate(ROUTES.AUTH.LOGIN, { 
      state: message ? { message } : undefined,
      replace: true 
    })
  }

  const navigateToProfile = () => {
    navigate(ROUTES.PROFILE.VIEW)
  }

  const navigateToCompleteProfile = () => {
    navigate(ROUTES.PROFILE.COMPLETE)
  }

  const navigateToAdditionalForms = () => {
    navigate(ROUTES.PROFILE.ADDITIONAL_FORMS)
  }

  const navigateToVerifyEmail = () => {
    navigate(ROUTES.AUTH.VERIFY_EMAIL)
  }

  return {
    navigateByRole,
    navigateToLogin,
    navigateToProfile,
    navigateToCompleteProfile,
    navigateToAdditionalForms,
    navigateToVerifyEmail
  }
}