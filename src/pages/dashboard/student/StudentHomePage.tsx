import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { useSoundEffect } from '@/hooks/useSound'
import { useBackgroundAudio } from '@/hooks/useBackgroundAudio'
import { useEffect } from 'react'
import { LogoutButton } from '@/components/ui/logout-button'

export default function StudentHomePage() {
  const { isLoading } = useAuth()  // Commented out unused profile
  const navigate = useNavigate()

  // Hook para efectos de sonido
  const { playSoundEffect } = useSoundEffect()
  
  // Audio de fondo para la página de home
  const backgroundAudio = useBackgroundAudio('/sounds/temas/Main menu.mp3', {
    volume: 0.4,
    loop: true,
    autoplay: true
  })
  
  // Debug en desarrollo
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      ;(window as any).debugHomeAudio = {
        ...backgroundAudio,
        forcePlay: backgroundAudio.play,
        forceStop: backgroundAudio.stop
      }
      console.log('Home audio debug info:', backgroundAudio.debug)
    }
  }, [backgroundAudio])

  if (isLoading) {
    return (
      <div className="min-h-screen min-h-[100svh] flex items-center justify-center p-4 bg-background">
        <p>Cargando...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen min-h-[100svh] flex flex-col items-center justify-center p-6 bg-background relative">
      {/* Botón de logout en la parte superior derecha */}
      <div className="absolute top-4 right-4">
        <LogoutButton />
      </div>
      
      <div className="flex flex-col items-center max-w-lg w-full space-y-8 text-center">
        {/* Logo de Timonela y amigos */}
        <div className="w-full max-w-sm md:max-w-md lg:max-w-lg mx-auto">
          <img 
            src="/banners/timonelaYamigos.png" 
            alt="Timonela y amigos" 
            className="w-full h-auto object-contain"
          />
        </div>
        
        {/* Botones de acción */}
        <div className="w-full space-y-4">
          <Button 
            variant="primary" 
            className="w-full" 
            onClick={() => {
              playSoundEffect('click-1', 0.7)
              navigate(ROUTES.DASHBOARD.STUDENT)
            }}
          >
            Comenzar a jugar
          </Button>
          
          <Button 
            variant="secondary" 
            className="w-full"
            onClick={() => {
              playSoundEffect('click-2', 0.6)
              navigate(ROUTES.DASHBOARD.STUDENT_RANKING)
            }}
          >
            Ver Ranking
          </Button>
        </div>
      </div>
    </div>
  )
}

