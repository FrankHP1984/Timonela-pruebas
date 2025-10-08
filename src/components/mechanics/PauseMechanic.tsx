import { useState, useEffect } from 'react'
import { Challenge, ChallengeQuestion, MultimediaResource } from '../../types/game-content'
import { MechanicResults } from './MechanicRenderer'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { Badge } from '../ui/badge'

interface PauseMechanicProps {
  challenge: Challenge
  questions: ChallengeQuestion[]
  multimediaResources?: MultimediaResource[]
  onComplete: (results: MechanicResults) => void
  onProgress?: (progress: number) => void
  onMultimediaModalOpen?: () => void
}

export default function PauseMechanic({
  challenge,
  questions: _questions, // No se usan en pause pero se reciben por consistencia con otras mecánicas
  onComplete,
  onProgress
}: PauseMechanicProps) {
  const [isCompleting, setIsCompleting] = useState(false)

  useEffect(() => {
    // Progreso inicial inmediato - solo se ejecuta una vez al montar el componente
    if (onProgress) onProgress(25)
  }, []) // Sin dependencias para que solo se ejecute una vez
  const handleComplete = async () => {
    if (isCompleting) return

    setIsCompleting(true)

    // Progreso gradual y contemplativo
    if (onProgress) {
      onProgress(50)
      setTimeout(() => {
        onProgress(75)
      }, 800)
      setTimeout(() => {
        onProgress(100)
      }, 1600)
    }

    setTimeout(() => {
      const results: MechanicResults = {
        challengeId: challenge.id,
        mechanicType: 'pause',
        answers: [], // No hay respuestas en pausas narrativas
        score: 1, // 1.0 (100%) por completar la pausa narrativa
        totalQuestions: 0, // Las pausas no tienen preguntas
        timeSpent: 3, // Tiempo de pausa reflexiva
        rewardEarned: challenge.reward_amount || 10
      }

      setIsCompleting(false)
      onComplete(results)
    }, 2000) // Reducido de 3000 a 2000ms para mayor fluidez
  }

  // Timeout de seguridad para evitar que el componente se quede en estado de carga
  useEffect(() => {
    if (isCompleting) {
      const safetyTimeout = setTimeout(() => {
        setIsCompleting(false)
      }, 10000)

      return () => clearTimeout(safetyTimeout)
    }
  }, [isCompleting])
  return (
    <div className=" w-full flex items-center justify-center p-4 h-full overflow-y-auto">
      {/* Modal estilo PauseMechanic con layout fijo */}
      <Card className="bg-black/30 backdrop-blur-xs rounded-2xl shadow-2xl max-w-4xl w-full h-full flex flex-col">
        {/* Header fijo */}
        <div className="flex-shrink-0 p-8 pb-4">
          <div className="text-left flex gap-2">
            <div className="text-sm text-purple-300 font-medium">
              Momento de reflexión
            </div>
            <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 border-yellow-300 flex items-center gap-1">
              <span className="text-xs">🪙</span>
              {challenge.reward_amount || 10}
            </Badge>
          </div>
        </div>
        <div className="flex-shrink-0 p-8 pb-4">
          <div className="text-center">
            {/* Título */}
            <h2 className="text-2xl font-bold text-amber-100 text-center leading-relaxed font-timonela-title">
              {challenge.name}
            </h2>
          </div>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto p-8 py-6">


          {/* Contenido narrativo principal */}
          {challenge.instructions && (
            <div className="mb-6">



              <div className="prose prose-lg prose-purple mx-auto text-center max-w-2xl">



                {challenge.instructions.split('\n').map((paragraph, index) => (
                  <h3 key={index} className="text-purple-300 self-stretch text-center justify-start text-2xl font-bold font-timonela-title">
                    {paragraph.trim()}
                  </h3>
                ))}



                <div className="text-center pt-4">
                  <p className="text-sm text-purple-300 italic font-medium">
                    💫 Tómate el tiempo que necesites para absorber este momento...
                  </p>
                </div>
              </div>
            </div>
          )}


        </div>

        {/* Botón fijo en la parte inferior */}
        <div className="flex-shrink-0 p-8 pt-4">
          <div className="flex justify-center">          
            <Button
            onClick={handleComplete}
            disabled={isCompleting}
            variant="primary">
            {isCompleting ? (
              <>Integrando la experiencia...</>
            ) : (
              <>🌱 Continuar mi Viaje</>
            )}
          </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
