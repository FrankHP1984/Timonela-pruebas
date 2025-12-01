/**
 * Tipos para el nuevo sistema de recomendaciones por reto
 */

export interface ChallengeRecommendationRequest {
  challenge_id: string;
  user_id: string;
}

export interface AnswersRecommendationRequest {
  adventure_id: string;
  user_id: string;
}

export interface ChallengeQuestionRecommendation {
  question_id: string | null;
  question_text: string | null;
  recommendation: string;
  has_enough_data: boolean;
}

export interface ChallengeRecommendationsResponse {
  success: boolean;
  challenge_id: string;
  challenge_name: string;
  mechanic_type: string;
  recommendations: ChallengeQuestionRecommendation[];
  total_questions: number;
  questions_with_data: number;
  questions_without_data: number;
}

export interface AnswersRecommendationsResponse {
  prompt: string;
  success: boolean;
  adventure_id: string;
  aiRecommendations: string;
}

export interface ChallengeRecommendationsError {
  error: string;
  details?: string;
}

// Tipos para el hook de recomendaciones cacheadas
export interface CachedRecommendations {
  [challengeId: string]: ChallengeRecommendationsResponse;
}

export interface RecommendationsHookState {
  loading: boolean;
  error: string | null;
  cachedRecommendations: CachedRecommendations;
}
