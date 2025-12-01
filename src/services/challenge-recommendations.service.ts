import {
  ChallengeRecommendationRequest,
  ChallengeRecommendationsResponse,
} from "../types/challenge-recommendations";

export class ChallengeRecommendationsService {
  private static readonly EDGE_FUNCTION_URL =
    "https://akhkhnreulhvcyeodubp.supabase.co/functions/v1/recommendacion-inteligente";

  /**
   * Obtiene recomendaciones para un reto específico
   * @param challengeId - ID del reto
   * @param userId - ID del usuario
   * @returns Recomendaciones del reto
   */
  static async getChallengeRecommendations(
    challengeId: string,
    userId: string
  ): Promise<ChallengeRecommendationsResponse> {
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

    if (!anonKey) {
      throw new Error(
        "VITE_SUPABASE_ANON_KEY not found in environment variables"
      );
    }

    try {
      const requestData: ChallengeRecommendationRequest = {
        challenge_id: challengeId,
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

  /**
   * Obtiene recomendaciones para múltiples retos de una aventura
   * @param challengeIds - Array de IDs de retos
   * @param userId - ID del usuario
   * @returns Promise que resuelve todas las recomendaciones
   */
  static async getMultipleChallengeRecommendations(
    challengeIds: string[],
    userId: string
  ): Promise<ChallengeRecommendationsResponse[]> {
    try {
      // Hacer todas las llamadas en paralelo pero con un límite para no saturar
      const batchSize = 3; // Máximo 3 retos simultáneos
      const results: ChallengeRecommendationsResponse[] = [];

      for (let i = 0; i < challengeIds.length; i += batchSize) {
        const batch = challengeIds.slice(i, i + batchSize);
        const batchPromises = batch.map((challengeId) =>
          this.getChallengeRecommendations(challengeId, userId)
        );

        const batchResults = await Promise.allSettled(batchPromises);

        batchResults.forEach((result, index) => {
          if (result.status === "fulfilled") {
            results.push(result.value);
          } else {
            console.error(
              `Error getting recommendations for challenge ${batch[index]}:`,
              result.reason
            );
            // Agregar un resultado por defecto para mantener el orden
            results.push({
              success: true,
              challenge_id: batch[index],
              challenge_name: "Reto",
              mechanic_type: "Desconocido",
              recommendations: [
                {
                  question_id: null,
                  question_text: null,
                  recommendation:
                    "No se pudieron generar recomendaciones para este reto. ¡Sigue practicando!",
                  has_enough_data: false,
                },
              ],
              total_questions: 0,
              questions_with_data: 0,
              questions_without_data: 0,
            });
          }
        });

        // Pequeña pausa entre lotes para no saturar el servidor
        if (i + batchSize < challengeIds.length) {
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      return results;
    } catch (error) {
      console.error("Error in getMultipleChallengeRecommendations:", error);
      throw error;
    }
  }
}
