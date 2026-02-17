import { ReactNode } from 'react'
import { Button } from '../ui/button'
import { X, MessageCircle } from 'lucide-react'
import { Challenge } from '../../types/game-content'
import DoblonIndicator from '../DoblonIndicator'
import ProgressBar from '../ui/ProgressBar'
import NameBox from '../nameBox'
import { useAuth } from '../../contexts/AuthContext'

interface MechanicLayoutProps {
  challenge: Challenge
  children: ReactNode
  progress: number
  progressText: string
  rewardAmount?: number
  onClose?: () => void
  onChatOpen?: () => void
}

export default function MechanicLayout({
  // challenge,  // Commented out unused parameter
  children,
  progress,
  progressText,
  rewardAmount = 0,
  onClose,
  onChatOpen
}: MechanicLayoutProps) {
  const { profile } = useAuth()

  const handleClose = () => {
    if (onClose) {
      onClose()
    } else {
      // TODO: Manejar cierre con confirmación por defecto
      console.log('Cerrando mecánica...')
    }
  }

  const handleChatOpen = () => {
    if (onChatOpen) {
      onChatOpen()
    } else {
      // TODO: Abrir chatbot de ayuda por defecto
      console.log('Abriendo chat de ayuda...')
    }
  }

  return (
    <div className="w-full min-h-screen min-h-[100svh] flex flex-col bg-transparent">
      {/* Header común */}
      <header className="flex justify-between items-center shadow-lg p-4 relative">
        {/* Logo */}
        <div>
          <img src="/logo/logo.png" alt="Timonela" className="h-12" />
        </div>

        {/* Stats centrales */}
        <div className="flex items-center space-x-4">
          <DoblonIndicator amount={rewardAmount} />
          <div className="flex flex-col items-center">
            <ProgressBar progress={progress}>
              {progressText}
            </ProgressBar>
            <div className="rotate-6 mt-2">
              <NameBox name={profile?.name || 'Estudiante'} />
            </div>
          </div>
        </div>

        {/* Botón cerrar */}
        <Button
          variant="ghost"
          size="sm"
          className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-full transition-all duration-200"
          onClick={handleClose}
        >
          <X className="h-5 w-5" />
        </Button>
      </header>

      {/* Área principal de la mecánica */}
      <main className="flex-1 overflow-auto flex items-center justify-center p-4 md:p-8">
        {children}
      </main>

      {/* Footer común */}
      <footer className="p-4 flex  justify-end">
        <Button
          variant="ghost"
          size="sm"
          className="bg-blue-500/80 hover:bg-blue-600/80 text-white p-3 rounded-full shadow-lg transition-all duration-200 hover:scale-105"
          onClick={handleChatOpen}
          title="Ayuda del reto"
        >
          <MessageCircle className="h-6 w-6" />
        </Button>
      </footer>
    </div>
  )
}
