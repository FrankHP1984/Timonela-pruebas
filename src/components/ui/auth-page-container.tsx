import { ReactNode } from 'react'
import { LogoutButton } from './logout-button'
import { useAuth } from '@/contexts/AuthContext'

interface AuthPageContainerProps {
  children: ReactNode,
   variant?: 'banner' | 'standard' // Puedes expandir esto para diferentes variantes si es necesario
}

export function AuthPageContainer({ children, variant }: AuthPageContainerProps) {
  const { user } = useAuth()

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background relative"
              style={{
          backgroundImage: variant === "standard" ? 'url(/bg/portada.webp)' : "none",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
    >
      {/* Capa semitransparente gris para variant standard */}
      {variant === "standard" && (
        <div className="absolute inset-0 bg-gray-900/20 z-0" />
      )}
      
      {/* Botón de logout en la esquina superior derecha - solo si el usuario está autenticado */}
      {user && (
        <div className="absolute top-4 right-4 z-10">
          <LogoutButton />
        </div>
      )}
      

      <div className="w-full max-w-7xl grid md:grid-cols-5 gap-8 items-center p-4 relative z-1">
        <div className="w-full md:col-span-2 flex justify-center">
          <div className="w-full max-w-md">
            {children}
          </div>
        </div>
        <div className="hidden md:col-span-3 md:flex flex-col items-center justify-center">
          
          {
            variant === "banner" && (
                          <img 
              src="/banners/timonelaYamigos.png" 
              alt="Timonela y amigos" 
              className="w-full h-auto object-contain"
            />
            )
          }
        </div>
      </div>
    </div>
  )
}