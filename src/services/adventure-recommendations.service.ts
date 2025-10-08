import { QuestionRecommendation, RecommendationsResponse, ChallengeGroup } from '../types/recommendations';

export class AdventureRecommendationsService {
  private static readonly EDGE_FUNCTION_URL = 'https://akhkhnreulhvcyeodubp.supabase.co/functions/v1/quick-worker';

  static async getRecommendations(attemptId: string): Promise<RecommendationsResponse> {
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
    
    if (!anonKey) {
      throw new Error('VITE_SUPABASE_ANON_KEY not found in environment variables');
    }

    try {
      const response = await fetch(this.EDGE_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${anonKey}`,
        },
        body: JSON.stringify({
          attempt_id: attemptId
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to get recommendations');
      }

      return data;
    } catch (error) {
      console.error('Error fetching adventure recommendations:', error);
      throw error;
    }
  }

  static groupRecommendationsByChallenge(recommendations: QuestionRecommendation[]): ChallengeGroup[] {
    const groups = recommendations.reduce((acc, recommendation) => {
      const challengeId = recommendation.challenge_id;
      if (!acc[challengeId]) {
        acc[challengeId] = {
          challenge_id: challengeId,
          challenge_name: recommendation.challenge_name,
          mechanic_type: recommendation.mechanic_type,
          questions: [],
          correct_count: 0,
          total_count: 0,
          score_percentage: 0
        };
      }
      
      acc[challengeId].questions.push(recommendation);
      acc[challengeId].total_count++;
      if (recommendation.is_correct) {
        acc[challengeId].correct_count++;
      }
      
      return acc;
    }, {} as Record<string, ChallengeGroup>);

    // Calculate score percentages and convert to array
    return Object.values(groups).map(group => ({
      ...group,
      score_percentage: group.total_count > 0 ? Math.round((group.correct_count / group.total_count) * 100) : 0
    }));
  }
}
