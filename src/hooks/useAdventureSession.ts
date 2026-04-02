import { useState, useCallback, useRef } from 'react'
import { userAnswersService, UserAnswer, AdventureFinalizationResult } from '@/services/user-answers.service'

export interface LocalAnswer extends UserAnswer {
  id: string
  timestamp: number
  user_id: string
  attempt_id: string
  doubloons_earned?: number
}

export interface ChallengeAttemptInfo {
  firstAttemptPassed: boolean
  totalAttempts: number
}

export interface AdventureSession {
  studentId: string
  adventureId: string
  attemptId: string | null
  answers: LocalAnswer[]
  totalScore: number
  totalDoubloons: number
  mechanicsCompleted: number // Contador de mecánicas completadas para calcular promedio
  challengeAttempts: Record<string, ChallengeAttemptInfo> // Tracking de intentos por reto
  startTime: number
  isFinalized: boolean
}

/**
 * Hook para manejar una sesión de aventura con acumulación local
 * Acumula respuestas y doblones en memoria hasta finalizar la aventura
 */
export function useAdventureSession(studentId: string, adventureId: string) {
  const [session, setSession] = useState<AdventureSession | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Referencia para generar IDs únicos
  const counterRef = useRef(0)

  const generateId = useCallback(() => {
    counterRef.current += 1
    return `local_${Date.now()}_${counterRef.current}`
  }, [])
  /**
   * Inicia una nueva sesión de aventura
   */
  const startSession = useCallback((attemptId: string) => {
    const newSession: AdventureSession = {
      studentId,
      adventureId,
      attemptId,
      answers: [],
      totalScore: 0,
      totalDoubloons: 0,
      mechanicsCompleted: 0,
      challengeAttempts: {}, // Inicializar tracking vacío
      startTime: Date.now(),
      isFinalized: false
    }
    
    setSession(newSession)
    setError(null)
    
    console.log('Adventure session started:', newSession)
    return newSession
  }, [studentId, adventureId])
  /**
   * Añade una respuesta a la sesión local
   */
  const addAnswer = useCallback((answer: UserAnswer, doubloons: number = 0) => {
    if (!session || !session.attemptId) {
      setError('No hay sesión activa')
      return
    }

    const localAnswer: LocalAnswer = {
      ...answer,
      id: generateId(),
      timestamp: Date.now(),
      user_id: session.studentId,
      attempt_id: session.attemptId,
      doubloons_earned: doubloons
    }

    setSession(prev => {
      if (!prev) return prev
      
      return {
        ...prev,
        answers: [...prev.answers, localAnswer],
        // CORREGIDO: No acumular score aquí - se acumula por mecánica en addMechanicInteraction
        // totalScore: prev.totalScore + (answer.is_correct ? 1 : 0),
        totalDoubloons: prev.totalDoubloons + doubloons
      }
    })

    console.log('Answer added to session:', localAnswer, 'Doubloons:', doubloons)
  }, [session, generateId])
  /**
   * Añade una interacción de mecánica a la sesión local
   * CORREGIDO: Siempre acumula doblones Y score por reto completado, independientemente de si soporta preguntas
   */
  const addMechanicInteraction = useCallback((
    challengeId: string,
    mechanicType: string,
    supportsQuestions: boolean,
    doubloons: number = 0,
    mechanicScore: number = 0,
    interactionData?: any
  ) => {
    if (!session || !session.attemptId) {
      setError('No hay sesión activa')
      return
    }

    // PASO 1: SIEMPRE acumular doblones Y score por reto completado (todo o nada)
    if (doubloons > 0 || mechanicScore > 0) {
      setSession(prev => {
        if (!prev) return prev
        return {
          ...prev,
          totalScore: prev.totalScore + mechanicScore,
          totalDoubloons: prev.totalDoubloons + doubloons,
          mechanicsCompleted: prev.mechanicsCompleted + 1 // Contar mecánica completada
        }
      })
      console.log(`Reto completado: +${mechanicScore} puntos, +${doubloons} doblones (Score acumulado: ${session.totalScore + mechanicScore}, Mecánicas: ${session.mechanicsCompleted + 1}, Doblones totales: ${session.totalDoubloons + doubloons})`)
    }

    // PASO 2: Solo agregar respuesta de interacción si la mecánica NO soporta preguntas
    // (Para mecánicas como Pause que no tienen preguntas asociadas)
    if (!supportsQuestions) {
      const mechanicAnswer: UserAnswer = {
        question_id: null, // Sin pregunta asociada
        selected_option_id: undefined,
        answer_text: mechanicType, // Tipo de mecánica
        is_correct: true, // Interacción completada exitosamente
        answer_data: {
          challenge_id: challengeId,
          mechanic_type: mechanicType,
          interaction_data: interactionData,
          timestamp: Date.now()
        }
      }

      // Usar addAnswer sin doblones (ya acumulados arriba)
      addAnswer(mechanicAnswer, 0)

      console.log('Mechanic interaction added as answer (supports_questions: false):', mechanicAnswer)
    } else {
      console.log('Mechanic supports questions - doblones acumulados, respuestas individuales ya guardadas por separado')
    }
  }, [session, addAnswer])

  /**
   * Actualiza el score total manualmente
   */
  const updateScore = useCallback((points: number) => {
    if (!session) {
      setError('No hay sesión activa')
      return
    }

    setSession(prev => {
      if (!prev) return prev
      
      return {
        ...prev,
        totalScore: prev.totalScore + points
      }
    })
  }, [session])

  /**
   * Actualiza los doblones totales manualmente
   */
  const updateDoubloons = useCallback((doubloons: number) => {
    if (!session) {
      setError('No hay sesión activa')
      return
    }

    setSession(prev => {
      if (!prev) return prev
      
      return {
        ...prev,
        totalDoubloons: prev.totalDoubloons + doubloons
      }
    })
  }, [session])

  /**
   * Finaliza la aventura y persiste todos los datos
   */
  const finalizeAdventure = useCallback(async (success: boolean = true): Promise<AdventureFinalizationResult | null> => {
    if (!session || !session.attemptId) {
      setError('No hay sesión activa para finalizar')
      return null
    }

    if (session.isFinalized) {
      setError('La sesión ya ha sido finalizada')
      return null
    }    setIsLoading(true)
    setError(null)

    try {
      // 1. Guardar todas las respuestas (incluyendo interacciones de mecánicas)
      if (session.answers.length > 0) {        
        const answersToSave: UserAnswer[] = session.answers.map(answer => ({
          question_id: answer.question_id,
          selected_option_id: answer.selected_option_id,
          answer_text: answer.answer_text,
          is_correct: answer.is_correct,
          answer_data: answer.answer_data,
          element_id: answer.element_id  // ← CORREGIDO: Incluir element_id
        }))

        console.log('=== SAVING ANSWERS DEBUG ===')
        console.log('Total answers to save:', answersToSave.length)
        answersToSave.forEach((answer, index) => {
          console.log(`Answer ${index + 1}:`, {
            question_id: answer.question_id,
            element_id: answer.element_id,
            is_correct: answer.is_correct,
            answer_text: answer.answer_text
          })
        })
        console.log('==============================')

        const answerResult = await userAnswersService.saveAdventureAnswers(
          session.studentId,
          session.attemptId,
          answersToSave
        )

        if (answerResult.error) {
          console.error('Error saving answers:', answerResult.error)
          // Continuamos con la finalización aunque falle guardar respuestas
        }
      }

      // 2. Finalizar el intento de aventura
      // Calcular score promedio antes de guardar
      const averageScore = session.mechanicsCompleted > 0 
        ? session.totalScore / session.mechanicsCompleted 
        : 0

      // Convertir a escala 0-100 para la base de datos (int)
      const scoreForDatabase = Math.round(averageScore * 100)

      console.log('=== SCORE CALCULATION DEBUG ===')
      console.log('Total score accumulated:', session.totalScore)
      console.log('Mechanics completed:', session.mechanicsCompleted)
      console.log('Average score (0-1):', averageScore.toFixed(3))
      console.log('Score for database (0-100):', scoreForDatabase)
      console.log('Percentage equivalent:', scoreForDatabase + '%')
      console.log('Total doubloons:', session.totalDoubloons)
      console.log('====================================')

      const finalizationResult = await userAnswersService.finalizeAdventureAttempt(
        session.studentId,
        session.adventureId,
        scoreForDatabase, // Enviar como entero 0-100
        session.totalDoubloons,
        success
      )

      if (finalizationResult.error) {
        setError(finalizationResult.error)
        return null
      }

      // 4. Marcar sesión como finalizada
      setSession(prev => {
        if (!prev) return prev
        return {
          ...prev,
          isFinalized: true
        }
      })

      console.log('Adventure finalized successfully:', finalizationResult.data)
      return finalizationResult.data || null

    } catch (err) {
      console.error('Error finalizing adventure:', err)
      setError('Error al finalizar aventura')
      return null
    } finally {
      setIsLoading(false)
    }
  }, [session])

  /**
   * Registra un intento de reto
   * @param challengeId - ID del reto
   * @param passed - Si el reto fue superado (score >= 1.0)
   */
  const registerChallengeAttempt = useCallback((challengeId: string, passed: boolean) => {
    console.log(`📝 registerChallengeAttempt called:`)
    console.log(`   challengeId: ${challengeId}`)
    console.log(`   passed: ${passed}`)
    console.log(`   session exists:`, !!session)
    
    if (!session) {
      console.log(`   ❌ ERROR: No hay sesión activa`)
      setError('No hay sesión activa')
      return
    }

    const currentAttempts = session.challengeAttempts[challengeId]
    console.log(`   currentAttempts BEFORE:`, currentAttempts)

    setSession(prev => {
      if (!prev) return prev

      const currentAttempts = prev.challengeAttempts[challengeId]
      
      // Primer intento de este reto
      if (!currentAttempts) {
        const newAttempt = {
          firstAttemptPassed: passed,
          totalAttempts: 1
        }
        console.log(`   ✅ PRIMER INTENTO - Guardando:`, newAttempt)
        return {
          ...prev,
          challengeAttempts: {
            ...prev.challengeAttempts,
            [challengeId]: newAttempt
          }
        }
      }

      // Intentos subsecuentes
      const updatedAttempt = {
        ...currentAttempts,
        // Si pasa el reto en un intento subsecuente, actualizar firstAttemptPassed
        firstAttemptPassed: currentAttempts.firstAttemptPassed || passed,
        totalAttempts: currentAttempts.totalAttempts + 1
      }
      console.log(`   ⚠️ INTENTO SUBSECUENTE - Guardando:`, updatedAttempt)
      return {
        ...prev,
        challengeAttempts: {
          ...prev.challengeAttempts,
          [challengeId]: updatedAttempt
        }
      }
    })

    console.log(`   ✅ Challenge attempt registered successfully`)
  }, [session])

  /**
   * Obtiene información de intentos de un reto
   * @param challengeId - ID del reto
   * @returns Información de intentos o null si es el primer intento
   */
  const getChallengeAttemptInfo = useCallback((challengeId: string): ChallengeAttemptInfo | null => {
    if (!session) return null
    return session.challengeAttempts[challengeId] || null
  }, [session])

  /**
   * Calcula la recompensa ajustada según intentos previos
   * @param challengeId - ID del reto
   * @param baseReward - Recompensa base del reto
   * @param currentAttemptPassed - Si el intento actual fue superado
   * @returns Recompensa ajustada
   */
  const calculateAdjustedReward = useCallback((challengeId: string, baseReward: number, currentAttemptPassed: boolean): number => {
    const attemptInfo = getChallengeAttemptInfo(challengeId)

    console.log(`💰 calculateAdjustedReward called:`)
    console.log(`   challengeId: ${challengeId}`)
    console.log(`   baseReward: ${baseReward}`)
    console.log(`   currentAttemptPassed: ${currentAttemptPassed}`)
    console.log(`   attemptInfo:`, attemptInfo)

    // Primer intento
    if (!attemptInfo) {
      const reward = currentAttemptPassed ? baseReward : 0
      console.log(`   ✅ PRIMER INTENTO → reward = ${reward} (100%)`)
      return reward
    }

    // Ya pasó el reto antes → 25% redondeado arriba
    if (attemptInfo.firstAttemptPassed) {
      if (currentAttemptPassed) {
        const quarterReward = Math.ceil(baseReward * 0.25)
        console.log(`   🔄 YA PASÓ ANTES, REPITE → reward = ${quarterReward} (25% of ${baseReward})`)
        return quarterReward
      } else {
        console.log(`   ❌ YA PASÓ ANTES, AHORA FALLA → reward = 0`)
        return 0
      }
    }

    // Falló antes, ahora pasa → 50% redondeado arriba
    if (currentAttemptPassed) {
      const halfReward = Math.ceil(baseReward * 0.5)
      console.log(`   ⚠️ FALLÓ ANTES, AHORA PASA → reward = ${halfReward} (50% of ${baseReward})`)
      return halfReward
    }

    // Sigue fallando → 0 doblones
    console.log(`   ❌ SIGUE FALLANDO → reward = 0`)
    return 0
  }, [getChallengeAttemptInfo])

  /**
   * Limpia la sesión actual
   */
  const clearSession = useCallback(() => {
    setSession(null)
    setError(null)
    counterRef.current = 0
  }, [])
  /**
   * Obtiene estadísticas de la sesión actual
   */
  const getSessionStats = useCallback(() => {
    if (!session) return null

    // Separar respuestas de preguntas y de interacciones de mecánicas
    const questionAnswers = session.answers.filter(a => a.question_id)
    const mechanicInteractions = session.answers.filter(a => !a.question_id)

    return {
      totalAnswers: questionAnswers.length,
      correctAnswers: questionAnswers.filter(a => a.is_correct).length,
      totalInteractions: mechanicInteractions.length,
      totalScore: session.totalScore, // Suma acumulada
      averageScore: session.mechanicsCompleted > 0 ? session.totalScore / session.mechanicsCompleted : 0, // Promedio
      totalDoubloons: session.totalDoubloons,
      mechanicsCompleted: session.mechanicsCompleted,
      duration: Date.now() - session.startTime,
      isFinalized: session.isFinalized
    }
  }, [session])

  return {
    session,
    isLoading,
    error,
    startSession,
    addAnswer,
    addMechanicInteraction,
    updateScore,
    updateDoubloons,
    finalizeAdventure,
    clearSession,
    getSessionStats,
    registerChallengeAttempt,
    calculateAdjustedReward
  }
}
