import { SuccessDisplay } from '@/components/SuccessDisplay'
import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'

export default function RegistrationSuccessPage() {
  const navigate = useNavigate()

  // Redirigir al dashboard después de 5 segundos
  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/complete-profile')
    }, 5000)

    return () => clearTimeout(timer)
  }, [navigate])

  return <SuccessDisplay />
}