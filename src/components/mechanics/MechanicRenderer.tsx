import { Challenge, ChallengeQuestion, MultimediaResource } from '../../types/game-content'
import { lazy, Suspense } from 'react'
import { 
  ReflectionLoadingFallback,
  PointAndClickLoadingFallback,
  PointAndDragLoadingFallback,
  PauseLoadingFallback,
  MechanicLoadingFallback 
} from './MechanicLoadingFallback'

const QuizMechanic = lazy(() => import('./QuizMechanic'))
const ReflectionMechanic = lazy(() => import('./ReflectionMechanic'))
const PointAndDragMechanic = lazy(() => import('./PointAndDragMechanic'))
const PointAndClickMechanic = lazy(() => import('./PointAndClickMechanic'))
const PauseMechanic = lazy(() => import('./PauseMechanic'))
const PlaceholderMechanic = lazy(() => import('./PlaceholderMechanic'))

interface MechanicRendererProps {
  challenge: Challenge
  questions: ChallengeQuestion[]
  multimediaResources?: MultimediaResource[]
  onComplete: (results: MechanicResults) => void
  onProgress?: (progress: number) => void
  onOpenMultimediaModal?: () => void
}

export interface MechanicResults {
  challengeId: string
  mechanicType: string
  answers: any[]
  score: number
  totalQuestions: number
  timeSpent: number
  rewardEarned: number
}

export interface MechanicResults {
  challengeId: string
  mechanicType: string
  answers: any[]
  score: number
  totalQuestions: number
  timeSpent: number
  rewardEarned: number
}

export default function MechanicRenderer({
  challenge,
  questions,
  multimediaResources = [],
  onComplete,
  onProgress,
  onOpenMultimediaModal
}: MechanicRendererProps) {
  // Helper para crear fallbacks con información del reto
  const createFallbackWithChallengeInfo = (mechanicName: string) => (
    <MechanicLoadingFallback 
      mechanicName={mechanicName}
      showChallengeName={true}
      challengeName={challenge.name}
      loadingImageUrl={challenge.loading_image_url}
    />
  )

  const getMechanicComponent = () => {
    const mechanicType = challenge.mechanic_type?.name || 'unknown'

    // Analizar tipos de preguntas para determinar la mecánica más apropiada
    const questionTypes = questions.map(q => q.question_type)
    const hasOpenTextQuestions = questionTypes.includes('open_text')
    const hasDragDropQuestions = questionTypes.includes('drag_drop')
    const hasPointClickQuestions = questionTypes.includes('point_click')

    // Si tiene preguntas de texto abierto, usar ReflectionMechanic
    // (ReflectionMechanic maneja mejor las respuestas abiertas)
    if (hasOpenTextQuestions) {
      return (
        <Suspense fallback={<ReflectionLoadingFallback loadingImageUrl={challenge.loading_image_url} />}>
          <ReflectionMechanic
            challenge={challenge}
            questions={questions.filter(q => q.question_type === 'open_text')}
            onComplete={onComplete}
            onProgress={onProgress}
          />
        </Suspense>
      )
    }

    // Si tiene preguntas de drag & drop, usar PointAndDragMechanic
    if (hasDragDropQuestions) {
      return (
        <Suspense fallback={<PointAndDragLoadingFallback loadingImageUrl={challenge.loading_image_url} />}>
          <PointAndDragMechanic
            challenge={challenge}
            questions={questions.filter(q => q.question_type === 'drag_drop')}
            multimediaResources={multimediaResources}
            onComplete={onComplete}
            onProgress={onProgress}
            onMultimediaModalOpen={onOpenMultimediaModal}
          />
        </Suspense>
      )
    }

    // Si tiene preguntas de point & click, usar PointAndClickMechanic
    if (hasPointClickQuestions) {
      return (
        <Suspense fallback={<PointAndClickLoadingFallback loadingImageUrl={challenge.loading_image_url} />}>
          <PointAndClickMechanic
            challenge={challenge}
            questions={questions.filter(q => q.question_type === 'point_click')}
            multimediaResources={multimediaResources}
            onComplete={onComplete}
            onProgress={onProgress}
            onMultimediaModalOpen={onOpenMultimediaModal}
          />
        </Suspense>
      )
    }

    // Fallback al mechanic_type original para compatibilidad
    switch (mechanicType.toLowerCase()) {
      case 'quiz':
        return (
          <Suspense fallback={createFallbackWithChallengeInfo('cuestionario')}>
            <QuizMechanic
              challenge={challenge}
              questions={questions}
              multimediaResources={multimediaResources}
              onComplete={onComplete}
              onProgress={onProgress}
              onOpenMultimediaModal={onOpenMultimediaModal}
            />
          </Suspense>
        )
      case 'reflection':
        return (
          <Suspense fallback={<ReflectionLoadingFallback loadingImageUrl={challenge.loading_image_url} />}>
            <ReflectionMechanic
              challenge={challenge}
              questions={questions}
              multimediaResources={multimediaResources}
              onComplete={onComplete}
              onProgress={onProgress}
              onMultimediaModalOpen={onOpenMultimediaModal}
            />
          </Suspense>
        )
      case 'point_and_drag':
        return (
          <Suspense fallback={<PointAndDragLoadingFallback loadingImageUrl={challenge.loading_image_url} />}>
            <PointAndDragMechanic
              challenge={challenge}
              questions={questions}
              multimediaResources={multimediaResources}
              onComplete={onComplete}
              onProgress={onProgress}
              onMultimediaModalOpen={onOpenMultimediaModal}
            />
          </Suspense>
        )

      case 'point_click':
        return (
          <Suspense fallback={<PointAndClickLoadingFallback loadingImageUrl={challenge.loading_image_url} />}>
            <PointAndClickMechanic
              challenge={challenge}
              questions={questions}
              multimediaResources={multimediaResources}
              onComplete={onComplete}
              onProgress={onProgress}
              onMultimediaModalOpen={onOpenMultimediaModal}
            />          
          </Suspense>
        )
      case 'pause':
        return (
          <Suspense fallback={<PauseLoadingFallback loadingImageUrl={challenge.loading_image_url} />}>
            <PauseMechanic
              challenge={challenge}
              questions={questions}
              multimediaResources={multimediaResources}
              onComplete={onComplete}
              onProgress={onProgress}
              onMultimediaModalOpen={onOpenMultimediaModal}
            />
          </Suspense>
        )
      default:
        return (
          <Suspense fallback={createFallbackWithChallengeInfo(`"${mechanicType}"`)}>
            <PlaceholderMechanic
              challenge={challenge}
              questions={questions}
              onComplete={onComplete}
              onProgress={onProgress}
              mechanicType={mechanicType}
            />
          </Suspense>
        )
    }
  }

  return (
/*     <div className="w-full  max-w-4xl h-full">
    </div> */
    <>
      {getMechanicComponent()}
    </>
  )
}
