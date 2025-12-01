import {
  AnswersRecommendationRequest,
  AnswersRecommendationsResponse,
} from "../types/challenge-recommendations";

export class AnswersRecommendationsService {
  private static readonly EDGE_FUNCTION_URL =
    "https://akhkhnreulhvcyeodubp.supabase.co/functions/v1/answers";

  /**
   * Obtiene recomendaciones para un reto específico
   * @param adventureId - ID de la aventura
   * @param userId - ID del usuario
   * @returns Recomendaciones del reto
   */
  static async getAnswersRecommendations(
    adventureId: string,
    userId: string
  ): Promise<AnswersRecommendationsResponse> {
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!anonKey) {
      throw new Error(
        "VITE_SUPABASE_ANON_KEY not found in environment variables"
      );
    }

    try {
      const requestData: AnswersRecommendationRequest = {
        adventure_id: adventureId,
        user_id: userId,
      };

      const response = await fetch(this.EDGE_FUNCTION_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${anonKey}`,
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error || `HTTP error! status: ${response.status}`
        );
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(
          data.error || "Failed to get challenge recommendations"
        );
      }

      return data;
    } catch (error) {
      console.error("Error fetching challenge recommendations:", error);
      throw error;
    }
  }
}
