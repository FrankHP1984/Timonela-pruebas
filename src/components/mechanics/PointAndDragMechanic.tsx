import { useState, useEffect } from 'react'
import { Challenge, ChallengeQuestion, MultimediaResource } from '../../types/game-content'
import { MechanicResults } from './MechanicRenderer'
import { Dialog, DialogContent } from '../ui/dialog'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { useSoundEffect } from '../../hooks/useSound'

interface PointAndDragMechanicProps {
  challenge: Challenge
  questions: ChallengeQuestion[]
  multimediaResources?: MultimediaResource[]
  onComplete: (results: MechanicResults) => void
  onProgress?: (progress: number) => void
  onMultimediaModalOpen?: () => void
}

interface DragItem {
  id: string
  content?: string
  imageUrl?: string
  correctTargetId?: string
  currentTargetId?: string
  position?: { x: number, y: number } // Para posiciones aleatorias
  alignment?: string // Para alineación aleatoria persistente
}

interface DropTarget {
  id: string
  label?: string
  imageUrl?: string
  position?: { x: number, y: number }
  alignment?: string // Para alineación aleatoria persistente
}

export default function PointAndDragMechanic({
  challenge,
  questions,
  onComplete,
  onProgress
}: PointAndDragMechanicProps) {

  const [gameStarted, setGameStarted] = useState(false)
  const [startTime, setStartTime] = useState<number>(0)
  const [dragItems, setDragItems] = useState<DragItem[]>([])
  const [allDragItems, setAllDragItems] = useState<DragItem[]>([])
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [dropTargets, setDropTargets] = useState<DropTarget[]>([])
  const [allDropTargets, setAllDropTargets] = useState<DropTarget[]>([])
  const [answers, setAnswers] = useState<{ [key: string]: any[] }>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [draggedItem, setDraggedItem] = useState<string | null>(null)
  const [isLoadingResources, setIsLoadingResources] = useState(true)
  const [_loadedImages, setLoadedImages] = useState<Set<string>>(new Set())

  // Hook para efectos de sonido
  const { playSoundEffect } = useSoundEffect()

  const totalQuestions = questions.length
  const currentQuestion = questions[currentQuestionIndex] || null

  // Función para precargar imágenes
  const preloadImage = (url: string): Promise<void> => {
    return new Promise((resolve) => {
      const img = new Image()
      img.onload = () => {
        setLoadedImages(prev => new Set(prev).add(url))
        resolve()
      }
      img.onerror = () => {
        console.warn(`Failed to load image: ${url}`)
        setLoadedImages(prev => new Set(prev).add(url)) // Marcar como "cargada" aunque haya fallado
        resolve() // No rechazar para no bloquear el flujo
      }
      img.src = url
    })
  }

  // Función para verificar si todas las imágenes están cargadas
  const checkAllImagesLoaded = async () => {
    const allImageUrls: string[] = []
    
    // Recopilar todas las URLs de imágenes
    dragItems.forEach(item => {
      if (item.imageUrl) allImageUrls.push(item.imageUrl)
    })
    dropTargets.forEach(target => {
      if (target.imageUrl) allImageUrls.push(target.imageUrl)
    })

    // Si no hay imágenes, marcar como listo inmediatamente
    if (allImageUrls.length === 0) {
      setIsLoadingResources(false)
      return
    }

    // Precargar todas las imágenes
    try {
      await Promise.all(allImageUrls.map(url => preloadImage(url)))
      setIsLoadingResources(false)
    } catch (error) {
      console.warn('Error preloading images:', error)
      setIsLoadingResources(false) // Continuar aunque haya errores
    }
  }
  // Generar posiciones aleatorias para arrastrables (lado izquierdo)
  const generateDragPositions = (items: DragItem[]) => {
    const positions: { x: number; y: number }[] = []
    const minDistance = 80
    return items.map(() => {
      let position: { x: number; y: number }
      let attempts = 0
      const maxAttempts = 30
      do {
        position = {
          x: Math.random() * 40 + 5, // 5% a 45% del ancho
          y: Math.random() * 60 + 20 // 20% a 80% del alto (evita el header)
        }
        attempts++
      } while (
        attempts < maxAttempts &&
        positions.some(p => Math.hypot(position.x - p.x, position.y - p.y) < minDistance)
      )
      positions.push(position)
      return position
    })
  }

  // Generar posiciones para zonas de destino (distribución vertical espacial)
  const generateDropPositions = (count: number) => {
    const positions: { x: number; y: number }[] = []
    const spaceBetween = 70 / Math.max(1, count - 1) // Distribuir verticalmente en 70% del espacio

    for (let i = 0; i < count; i++) {
      // Posición Y: distribución vertical equitativa
      const baseY = 15 + (i * spaceBetween) // Empezar en 15% y distribuir

      // Posición X: variación aleatoria en el lado derecho para efecto espacial
      const baseX = 60 + Math.random() * 25 // 60% a 85% del ancho
      const xVariation = (Math.random() - 0.5) * 15 // Variación de ±7.5%

      const position = {
        x: Math.min(90, Math.max(55, baseX + xVariation)), // Mantener en límites seguros
        y: Math.min(85, Math.max(10, baseY + (Math.random() - 0.5) * 8)) // Pequeña variación Y
      }

      positions.push(position)
    }
    return positions
  }

  // Configurar los elementos arrastrables y las zonas objetivo al cargar o cambiar de pregunta
  useEffect(() => {
    if (currentQuestion?.configuration) {
      setIsLoadingResources(true) // Iniciar loading
      setLoadedImages(new Set()) // Limpiar imágenes cargadas
      
      // Si la pregunta tiene opciones definidas, configurar los items arrastrables
      const itemsConfig = currentQuestion.configuration.drag_items || []
      const targetsConfig = currentQuestion.configuration.drop_targets || []
      // Generar posiciones para arrastrables y zonas
      const dragPositions = generateDragPositions(itemsConfig)
      const dropPositions = generateDropPositions(targetsConfig.length)
      const alignments = ['self-start', 'self-center', 'self-end'];
      // Configurar elementos arrastrables con alineación aleatoria persistente
      const items: DragItem[] = itemsConfig.map((item: any, idx: number) => ({
        id: item.id || `item-${Math.random().toString(36).substr(2, 9)}`,
        content: item.content || '',
        imageUrl: item.image_url,
        correctTargetId: item.correct_target_id,
        currentTargetId: undefined,
        position: dragPositions[idx],
        alignment: alignments[Math.floor(Math.random() * alignments.length)]
      }))
      // Configurar zonas de destino con alineación aleatoria persistente
      const targets: DropTarget[] = targetsConfig.map((target: any, idx: number) => ({
        id: target.id || `target-${Math.random().toString(36).substr(2, 9)}`,
        label: target.label || '',
        imageUrl: target.image_url,
        position: dropPositions[idx],
        alignment: alignments[Math.floor(Math.random() * alignments.length)]
      }))
      setDragItems(items)
      setDropTargets(targets)

      // Precargar todas las imágenes después de configurar los elementos
      setTimeout(async () => {
        await checkAllImagesLoaded()
      }, 100) // Pequeño delay para asegurar que los estados se actualicen
    }
  }, [currentQuestion])

  useEffect(() => {
    setAllDragItems(prev => [
      ...prev,
      ...dragItems.filter(item => !prev.some(i => i.id === item.id))
    ])
    setAllDropTargets(prev => [
      ...prev,
      ...dropTargets.filter(target => !prev.some(t => t.id === target.id))
    ])
  }, [dragItems, dropTargets])

  // Actualizar progreso
  useEffect(() => {
    if (onProgress && totalQuestions > 0) {
      const progress = ((currentQuestionIndex) / totalQuestions) * 100
      onProgress(progress)
    }
  }, [currentQuestionIndex, totalQuestions, onProgress])


  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1)
      // Actualizar progreso
      if (onProgress) {
        const newProgress = ((currentQuestionIndex + 1) / totalQuestions) * 75 + 25
        onProgress(newProgress)
      }
    }
  }


  // Manejar inicio de arrastre
  const handleDragStart = (itemId: string) => {
    setDraggedItem(itemId)
  }

  // Manejar evento de soltar
  const handleDrop = (targetId: string) => {
    if (!draggedItem) return

    // Reproducir sonido de soltar elemento
    playSoundEffect('click-2', 0.6)

    // Actualizar el estado de los elementos arrastrables


    setDragItems(prevDragItems => {
      return prevDragItems.map(item => {
        if (item.id === draggedItem) {
          return {
            ...item,
            currentTargetId: targetId
          }
        }
        return item
      })
    })

    setAllDragItems(prevAllDragItems => {
      return prevAllDragItems.map(globalItem => {
        if (globalItem.id === draggedItem) {
          return {
            ...globalItem,
            currentTargetId: targetId
          }
        }
        return globalItem
      })
    })

    // Limpiar el estado de arrastre actual
    setDraggedItem(null)

    // Guardar respuesta
    if (currentQuestion) {
      const updatedAnswers = [...(answers[currentQuestion.id] || [])]
      const existingAnswerIndex = updatedAnswers.findIndex(a => a.itemId === draggedItem)

      const answerData = {
        itemId: draggedItem,
        targetId: targetId
      }

      if (existingAnswerIndex >= 0) {
        updatedAnswers[existingAnswerIndex] = answerData
      } else {
        updatedAnswers.push(answerData)
      }
      console.log('Updated answers for question:', currentQuestion.id, updatedAnswers)
      setAnswers(prev => ({
        ...prev,
        [currentQuestion.id]: updatedAnswers
      }))
    }
  }

  // Verificar si todas las respuestas actuales son válidas
  const areAllItemsPlaced = () => {
    return dragItems.every(item => item.currentTargetId !== undefined)
  }

  // Envío automático cuando todos los elementos están colocados
  useEffect(() => {
    if (gameStarted && areAllItemsPlaced() && dragItems.length > 0 && !isSubmitting) {
      // Pequeño delay para que el usuario vea el resultado visual
      setTimeout(() => {
        if (currentQuestionIndex < totalQuestions - 1) {
          handleNext()
        } else {
          handleSubmit()
        }
      }, 500)
    }
  }, [dragItems, gameStarted, isSubmitting])

  const startGame = () => {
    setGameStarted(true)
    setStartTime(Date.now())
    if (onProgress) onProgress(10)
  }

  const handleSubmit = async () => {
    console.log('=== SUBMITTING POINT & DRAG ANSWERS ===')
    console.log('Current answers:', answers)
    if (isSubmitting) return
    setIsSubmitting(true)

    // Calcular tiempo de resolución
    const timeSpent = startTime > 0 ? Math.round((Date.now() - startTime) / 1000) : 0

    // Actualizar progreso al 100%
    if (onProgress) {
      onProgress(100)
    }

    // LÓGICA CORREGIDA: Todo o nada como Quiz y Point & Click
    let correctAnswers = 0
    let totalAnswers = 0
    const answersArray: any[] = []

    Object.entries(answers).forEach(([questionId, questionAnswers]) => {
      const question = questions.find(q => q.id === questionId)
      if (!question) return
      console.log('Processing question:', questionId, 'with answers:', questionAnswers)
      questionAnswers.forEach(answer => {
        const item = allDragItems.find(i => i.id === answer.itemId)
        console.log("Processing answer for item:", item, "targetId:", answer.targetId)
        const target = allDropTargets.find(t => t.id === answer.targetId)
        if (!item) return

        const isCorrect = item.correctTargetId === answer.targetId
        totalAnswers++
        if (isCorrect) {
          correctAnswers++
        }

        // Construir respuesta individual compatible con el sistema
        answersArray.push({
          questionId: questionId,
          answerId: answer.targetId, // Para selected_option_id
          answerText: `${item.content || `Item ${item.id}`} → ${target?.label || `Target ${answer.targetId}`}`,
          isCorrect: isCorrect,
          answerData: {
            item_id: item.id,
            item_content: item.content,
            target_id: answer.targetId,
            target_label: target?.label,
            correct_target_id: item.correctTargetId,
            drag_timestamp: Date.now()
          }
        })
      })
    })

    // CÁLCULO DE SCORE SIMPLIFICADO
    // Score = elementos correctamente colocados / total elementos (escala 0-1)

    const correctPlacements = correctAnswers // Elementos correctamente colocados
    const totalElements = totalAnswers // Total de elementos arrastrables

    // Calcular score como proporción (0-1)
    const score = totalElements > 0 ? correctPlacements / totalElements : 0

    // RECOMPENSA TODO O NADA: Solo si TODAS las asignaciones son correctas
    const allCorrect = totalAnswers > 0 && correctAnswers === totalAnswers
    const rewardEarned = allCorrect ? (challenge.reward_amount || 0) : 0

    // Construir resultados
    const results: MechanicResults = {
      challengeId: challenge.id,
      mechanicType: 'point_and_drag',
      answers: answersArray, // Array plano de respuestas individuales
      score,
      totalQuestions,
      timeSpent,
      rewardEarned
    }

    console.log('=== POINT & DRAG SCORE DEBUG ===')
    console.log('Total elements:', totalElements)
    console.log('Correct placements:', correctPlacements)
    console.log('Score calculation (0-1):', correctPlacements, '/', totalElements, '=', score.toFixed(3))
    console.log('All correct for reward:', allCorrect)
    console.log('Reward earned:', rewardEarned)
    console.log('Time spent:', timeSpent, 'seconds')
    console.log('=====================================')

    // Completar directamente sin mostrar modal interno
    setIsSubmitting(false)
    onComplete(results)
  }
  // Si no hay preguntas, mostrar mensaje
  if (totalQuestions === 0 || !currentQuestion) {
    return (
      <Dialog open={true}>
        <DialogContent className="sm:max-w-2xl">
          <div className="flex flex-col items-center p-8 text-center">
            <div className="text-xl font-bold text-red-500 mb-4">
              Error de configuración
            </div>
            <p>No hay preguntas disponibles para esta actividad.</p>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  // Pantalla de carga para recursos
  if (isLoadingResources) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <div className="text-white text-lg font-medium bg-black/40 px-4 py-2 rounded-lg">
            Cargando recursos...
          </div>
        </div>
      </div>
    )
  }

  // Modal de instrucciones (antes de comenzar el juego)
  if (!gameStarted) {
    return (
      <Dialog open={true}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto n p-0">
          {/* Header fijo */}
          <div className="flex-shrink-0 p-8 pb-4">
            <div className="text-left flex gap-2">
              <div className="text-sm text-purple-500 font-medium">
                {totalQuestions} Pregunta(s) | {dragItems.length} elemento(s)
              </div>
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 border-yellow-300 flex items-center gap-1">
                <span className="text-xs">🪙</span>
                {challenge.reward_amount || 10}
              </Badge>
            </div>
          </div>

          {/* Contenido */}
          <div className="h-full p-6 space-y-6">
            <div className="h-full overflow-y-auto p-8 py-6 space-y-6">
              {/* Pregunta actual */}
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-indigo-900 text-center leading-relaxed font-timonela-title">
                  {challenge.name}
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto ">
                <h3 className="text-purple-800 self-stretch text-center justify-start text-xl font-bold font-timonela-title mb-6">
                  {challenge.instructions || ""}
                </h3>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-4">
                  <p className="text-sm text-yellow-800 font-timonela-title tracking-wider">
                    Consejo:
                    Arrastra cada elemento desde el lado izquierdo hacia la zona correcta en el lado derecho.
                    ¡Solo obtienes doblones si todas las asignaciones son correctas!
                  </p>
                </div>

              </div>
              <div className="text-center">
                <Button
                  onClick={startGame}
                  variant={'primary'}
                >
                  ¡Comenzar Actividad! 🚀
                </Button>
              </div>

            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }


  // ÁREA DE JUEGO PRINCIPAL
  return (
    <div className=" w-full flex items-center justify-center p-4 h-full  overflow-y-auto">
      <div className=" w-full h-full flex flex-col">

        {/* Header de la pregunta - SIEMPRE VISIBLE */}


        <div className="flex-shrink-0 p-8 pb-4">
          <div className="text-left flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-2">
            <div className='flex gap-2'>
              <div className="text-sm text-purple-300 font-medium">
                Pregunta {currentQuestionIndex + 1}/{totalQuestions}
              </div>
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 border-yellow-300 flex items-center gap-1 h-fit">
                <span className="text-xs">🪙</span>
                {challenge.reward_amount || 10}
              </Badge>
            </div>
            <h3 className='text-white self-stretch text-center justify-start text-xl md:text-2xl w-full font-bold font-timonela-title mb-6 mt-4 sm:mt-0 sm:w-3/4' style={{ WebkitTextStroke: '1px black' }}>
              {currentQuestion?.question || ''}
            </h3>
          </div>

        </div>

        {/* Área de juego */}
        <div className=" w-full flex flex-col justify-between items-center  h-full">
          <div className='flex w-full h-full  md:gap-12'>
            <div className='flex flex-1/2 flex-col items-center gap-8'>
              {/* Elementos arrastrables disponibles flotando (lado izquierdo) */}
              {dragItems
                .filter((item) => !item.currentTargetId)
                .map((item) => (
                  <div
                    key={item.id}
                    className={`cursor-move px-4 py-2 hover:scale-105 transition-all duration-200 flex flex-col justify-center items-center gap-2 max-w-full md:max-w-4/5 ${item.alignment}`}
                    draggable
                    onDragStart={() => handleDragStart(item.id)}
                    tabIndex={0} // Soporte para teclado
                    role="button" // Accesibilidad
                    aria-label={`Arrastrar elemento: ${item.content}`}
                  >
                    {item.imageUrl && (
                      <img
                        src={item.imageUrl}
                        alt={item.content || 'Elemento'}
                        className="w-20 h-20 object-cover  transition-all duration-700 animate-[pulse_2.5s_ease-in-out_infinite]"
                      />
                    )}
                    <span
                      className="font-bold font-timonela-title text-white text-xl md:text-3xl hover:filter hover:drop-shadow-[0_0_6px_#fde68a]"
                      style={{ WebkitTextStroke: '1px black' }}
                    >
                      {item.content || 'Elemento'}
                    </span>
                  </div>
                ))}
            </div>

            <div className='flex flex-1/2 flex-col items-center justify-around gap-8'>
              {/* Zonas de destino flotando (distribución vertical espacial) */}
              {dropTargets.map((target) => {
                return (
                  <div
                    key={target.id}
                    className={`flex flex-col items-center justify-center transition-all duration-200 max-w-full md:max-w-4/5 ${target.alignment} `}
                    onDragOver={(e) => e.preventDefault()}
                    onDragLeave={(e) =>
                      e.currentTarget.classList.remove('bg-blue-100', 'border-blue-500')
                    }
                    onDrop={() => handleDrop(target.id)}
                  >
                    <div className="text-center font-medium mb-2 flex flex-col items-center gap-2">
                      {target.imageUrl && (
                        <img
                          src={target.imageUrl}
                          alt={target.label || 'Zona de destino'}
                          className="w-20 h-20 object-cover  transition-all duration-700 animate-[pulse_2.5s_ease-in-out_infinite]"
                        />
                      )}
                      {target.label && (
                        <span
                          className="font-bold font-timonela-title text-white text-xl md:text-3xl   hover:filter animate-[glow-pulse_3s_ease-in-out_infinite]"
                          style={{ WebkitTextStroke: '1px black' }} // Contorno de texto para mejor visibilidad
                        >
                          {target.label}
                        </span>
                      )}
                      {!target.label && !target.imageUrl && (
                        <span
                          className="font-bold font-timonela-title text-white text-xl md:text-3xl  hover:filter animate-[glow-pulse_3s_ease-in-out_infinite]"
                          style={{ WebkitTextStroke: '1px black' }} // Contorno de texto para mejor visibilidad
                        >
                          Zona
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 justify-center w-full">
                      {dragItems
                        .filter((item) => item.currentTargetId === target.id)
                        .map((item) => (
                          <div
                            key={item.id}
                            className="px-3 py-2 flex items-center gap-2 cursor-move shadow-sm border border-blue-300 hover:scale-105 transition-all duration-200"
                            draggable
                            onDragStart={() => handleDragStart(item.id)}
                          >
                            {item.imageUrl && (
                              <img
                                src={item.imageUrl}
                                alt={item.content || 'Elemento'}
                                className="w-6 h-6 object-cover transition-all duration-700 animate-[pulse_2.5s_ease-in-out_infinite]"
                              />
                            )}
                            <span
                              className="font-bold font-timonela-title text-white text-xl hover:filter hover:drop-shadow-[0_0_6px_#fde68a]"
                              style={{ WebkitTextStroke: '1px black' }} // Contorno de texto para mejor visibilidad
                            >{item.content || 'Elemento'}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mensaje cuando todos los elementos están colocados */}
            {/*             {dragItems.filter((item) => !item.currentTargetId).length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20 z-20 pointer-events-none">
                <p className="text-gray-700 text-center bg-white/95 rounded-lg px-6 py-3 shadow-lg border border-gray-200">
                  ✅ ¡Completado! Procesando resultados...
                </p>
              </div>
            )} */}
          </div>
        </div>

      </div>

    </div>
  )
}
