import { RegisterForm } from '@/components/RegisterForm'
import { AuthPageContainer } from '@/components/ui/auth-page-container'

export default function RegisterPage() {
  return (
    <AuthPageContainer variant='standard'>
      <RegisterForm />
    </AuthPageContainer>
  )
}