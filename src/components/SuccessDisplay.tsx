import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useNavigate } from 'react-router-dom'

export function SuccessDisplay() {
  const navigate = useNavigate()

  const handleContinue = () => {
    navigate('/complete-profile')
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          <CardTitle className="text-2xl font-bold text-center">
            ¡Te has registrado con éxito!
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-muted-foreground">
            Tu viaje con Timonela acaba de comenzar. Prepárate para explorar islas, desafíos y
            descubrir todo lo que llevas dentro.
          </p>
          <Button 
            className="w-full" 
            variant="default"
            onClick={handleContinue}
          >
            Continuar
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}