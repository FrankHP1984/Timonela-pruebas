import { LoginForm } from '@/components/LoginForm'
import { AuthPageContainer } from '@/components/ui/auth-page-container'

export default function LoginPage() {
  return (
    <AuthPageContainer variant="standard">
      <LoginForm />
    </AuthPageContainer>
  )
}