import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { useNavigate } from 'react-router-dom'

export function SuccessProfileDisplay() {
  const navigate = useNavigate()

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="text-3xl font-bold text-center">¡Vamos allá!</CardTitle>
      </CardHeader>
      <CardContent className="text-center space-y-4">
        <p className="text-muted-foreground">
          Has completado tu perfil. Tu historia comienza ahora, Timonela te espera para descubrir tu propio camino.
        </p>
      </CardContent>
      <CardFooter className="flex justify-center">
        <Button
          onClick={() => navigate('/student-home')}
          className="w-full max-w-xs"
        >
          Continuar
        </Button>
      </CardFooter>
    </Card>
  )
}