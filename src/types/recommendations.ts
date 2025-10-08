/**
 * Tipos para el sistema de recomendaciones de aventuras
 */

export interface QuestionRecommendation {
  challenge_id: string
  challenge_name: string
  question_id: string | null
  question_text: string | null
  user_answer: string
  recommendation: string
  is_correct: boolean
  mechanic_type: string
}

export interface RecommendationsResponse {
  success: boolean
  recommendations: QuestionRecommendation[]
  total_recommendations: number
  challenges_analyzed: number
}

export interface ChallengeGroup {
  challenge_id: string
  challenge_name: string
  mechanic_type: string
  questions: QuestionRecommendation[]
  correct_count: number
  total_count: number
  score_percentage: number
}

export interface RecommendationsError {
  error: string
  details?: string
}
