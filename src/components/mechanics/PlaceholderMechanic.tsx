import { useState, useEffect } from 'react'
import { Challenge, ChallengeQuestion } from '../../types/game-content'
import { MechanicResults } from './MechanicRenderer'
import { Dialog, DialogContent } from '../ui/dialog'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { Badge } from '../ui/badge'
import { X } from 'lucide-react'

interface PlaceholderMechanicProps {
  challenge: Challenge
  questions: ChallengeQuestion[]
  onComplete: (results: MechanicResults) => void
  onProgress?: (progress: number) => void
  mechanicType: string
}

export default function PlaceholderMechanic({ 
  challenge, 
  questions, 
  onComplete, 
  onProgress,
  mechanicType
}: PlaceholderMechanicProps) {
  const [isCompleting, setIsCompleting] = useState(false)

  const getMechanicDescription = () => {
    switch (mechanicType.toLowerCase()) {
      case 'reflection':
        return {
          title: 'Mecánica de Reflexión',
          description: 'En esta mecánica escribirías tus pensamientos y reflexiones sobre el tema.',
          icon: '📝'
        }
      case 'point_and_click':
        return {
          title: 'Mecánica de Punto y click',
          description: 'Aquí arrastrarías elementos a sus posiciones correctas en la pantalla.',
          icon: '🎯'
        }
      case 'point_and_drag':
        return {
          title: 'Mecánica de Punto y Arrastra',
          description: 'Aquí arrastrarías elementos a sus posiciones correctas en la pantalla.',
          icon: '🎯'
        }
      default:
        return {
          title: `Mecánica: ${mechanicType}`,
          description: 'Esta mecánica personalizada tendría su propia lógica de juego.',
          icon: '🎮'
        }
    }
  }
  const handleComplete = async () => {
    if (isCompleting) return
    
    setIsCompleting(true)
    
    // Simular progreso
    if (onProgress) {
      onProgress(50)
      setTimeout(() => onProgress(100), 500)
    }
    
    // Simular delay realista
    setTimeout(() => {
      const totalReward = challenge.reward_amount || 20
      
      const results: MechanicResults = {
        challengeId: challenge.id,
        mechanicType: mechanicType,
        answers: [], // Sin respuestas específicas para placeholder
        score: 100, // Completado automáticamente
        totalQuestions: questions.length || 1,
        timeSpent: 2, // 2 segundos simulados
        rewardEarned: totalReward
      }

      // Restablecer isCompleting antes de llamar a onComplete
      setIsCompleting(false)
      onComplete(results)
    }, 1000)
  }

  // Asegurarse de que isCompleting se restablezca incluso si hay algún problema
  useEffect(() => {
    if (isCompleting) {
      // Timeout de seguridad: si después de 5 segundos sigue en estado "isCompleting",
      // lo resetea para evitar que el botón quede permanentemente deshabilitado
      const safetyTimeout = setTimeout(() => {
        setIsCompleting(false)
      }, 5000)
      
      return () => clearTimeout(safetyTimeout)
    }
  }, [isCompleting])

  const mechanicInfo = getMechanicDescription()

  return (
    <Dialog open={true}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden p-0">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-purple-500 to-pink-600 text-white">
          <div className="flex items-center gap-3">
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
              {mechanicInfo.title}
            </Badge>
            <Badge variant="secondary" className="bg-yellow-500/20 text-yellow-200 border-yellow-300/30 flex items-center gap-1">
              <span className="text-xs">🪙</span>
              {challenge.reward_amount || 20}
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-white hover:bg-white/20 p-1 h-auto"
            onClick={() => {
              // TODO: Manejar cierre con confirmación
            }}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Contenido principal */}
        <div className="p-6 space-y-6">
          {/* Nombre del reto */}
          <Card className="p-6 bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
            <h2 className="text-xl font-bold text-gray-800 text-center leading-relaxed">
              {challenge.name}
            </h2>
          </Card>

          {/* Descripción de la mecánica */}
          <div className="text-center space-y-4">
            <div className="text-6xl mb-4">{mechanicInfo.icon}</div>
            <h3 className="text-2xl font-bold text-gray-800">{mechanicInfo.title}</h3>
            <p className="text-lg text-gray-600 leading-relaxed max-w-md mx-auto">
              {mechanicInfo.description}
            </p>
              {challenge.instructions && (
              <Card className={`p-6 mt-6 ${
                mechanicType.toLowerCase() === 'pause' 
                  ? 'bg-gradient-to-br from-indigo-50 to-purple-50 border-purple-200' 
                  : 'bg-blue-50 border-blue-200'
              }`}>
                {mechanicType.toLowerCase() === 'pause' ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-purple-700 justify-center">
                      <span className="text-xl">🧘‍♀️</span>
                      <h4 className="font-semibold">Momento de Reflexión</h4>
                    </div>
                    <div className="text-purple-800 leading-relaxed text-center max-w-lg mx-auto">
                      {challenge.instructions.split('\n').map((line, index) => (
                        <p key={index} className="mb-2">{line}</p>
                      ))}
                    </div>
                    <div className="text-center text-sm text-purple-600 italic">
                      Tómate el tiempo que necesites para absorber este momento...
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-blue-800">
                    <strong>Instrucciones:</strong> {challenge.instructions}
                  </p>
                )}
              </Card>
            )}
          </div>          {/* Información adicional */}
          {mechanicType.toLowerCase() === 'pause' ? (
            <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-lg p-4 space-y-3">
              <div className="text-center">
                <h4 className="font-semibold text-purple-700 mb-2">🌟 Pausa Narrativa</h4>
                <div className="text-sm text-purple-600 space-y-1">
                  <p>Este es un momento para conectar con la historia</p>
                  <p>No hay respuestas correctas o incorrectas</p>
                  <div className="flex justify-center items-center gap-2 mt-3">
                    <span className="text-xs">🪙</span>
                    <span className="font-medium">{challenge.reward_amount || 10} doblones al continuar</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Preguntas/Elementos:</span>
                <span>{questions.length || 1}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Recompensa total:</span>
                <span>{challenge.reward_amount || 20} doblones</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600">
                <span>Estado:</span>
                <span className="text-orange-600">Implementación pendiente</span>
              </div>
            </div>
          )}          {/* Botón continuar */}
          <div className="flex justify-center pt-4">
            <Button
              onClick={handleComplete}
              disabled={isCompleting}
              className={`px-8 py-3 text-lg font-semibold rounded-xl shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 ${
                mechanicType.toLowerCase() === 'pause'
                  ? 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white'
                  : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
              }`}
            >
              {isCompleting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {mechanicType.toLowerCase() === 'pause' ? 'Absorbiendo...' : 'Completando...'}
                </>
              ) : (
                mechanicType.toLowerCase() === 'pause' 
                  ? '🌱 Continuar mi Viaje' 
                  : 'Continuar (Simulado)'
              )}
            </Button>
          </div>
        </div>

        {/* Personaje placeholder */}
        <div className="absolute bottom-4 right-4 w-20 h-20 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center opacity-80">
          <span className="text-2xl">{mechanicInfo.icon}</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
