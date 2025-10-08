import { useState, useCallback } from 'react';
import { ChallengeRecommendationsService } from '../services/challenge-recommendations.service';
import { 
  CachedRecommendations, 
  RecommendationsHookState,
  ChallengeRecommendationsResponse 
} from '../types/challenge-recommendations';

export function useAdventureRecommendations() {
  const [state, setState] = useState<RecommendationsHookState>({
    loading: false,
    error: null,
    cachedRecommendations: {}
  });

  /**
   * Precargar recomendaciones para todos los retos de una aventura
   * Optimizado: hace UNA llamada por reto en lugar de por pregunta
   */
  const preloadAdventureRecommendations = useCallback(async (
    challengeIds: string[], 
    userId: string
  ): Promise<CachedRecommendations> => {
    setState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const recommendations = await ChallengeRecommendationsService
        .getMultipleChallengeRecommendations(challengeIds, userId);
      
      // Crear cache indexado por challenge_id
      const cachedRecommendations: CachedRecommendations = {};
      recommendations.forEach(rec => {
        cachedRecommendations[rec.challenge_id] = rec;
      });

      setState(prev => ({
        ...prev,
        loading: false,
        cachedRecommendations: {
          ...prev.cachedRecommendations,
          ...cachedRecommendations
        }
      }));

      return cachedRecommendations;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        error: errorMessage 
      }));
      throw error;
    }
  }, []);

  /**
   * Obtener recomendaciones de un reto específico del cache
   */
  const getChallengeRecommendations = useCallback((
    challengeId: string
  ): ChallengeRecommendationsResponse | null => {
    return state.cachedRecommendations[challengeId] || null;
  }, [state.cachedRecommendations]);

  /**
   * Obtener recomendaciones de un reto específico, cargándolas si no están en cache
   */
  const getChallengeRecommendationsWithFallback = useCallback(async (
    challengeId: string,
    userId: string
  ): Promise<ChallengeRecommendationsResponse> => {
    // Verificar si ya están en cache
    const cached = state.cachedRecommendations[challengeId];
    if (cached) {
      return cached;
    }

    // Si no están en cache, cargarlas
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const recommendations = await ChallengeRecommendationsService
        .getChallengeRecommendations(challengeId, userId);
      
      setState(prev => ({
        ...prev,
        loading: false,
        cachedRecommendations: {
          ...prev.cachedRecommendations,
          [challengeId]: recommendations
        }
      }));

      return recommendations;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        error: errorMessage 
      }));
      throw error;
    }
  }, [state.cachedRecommendations]);

  /**
   * Limpiar cache de recomendaciones
   */
  const clearCache = useCallback(() => {
    setState(prev => ({ 
      ...prev, 
      cachedRecommendations: {},
      error: null 
    }));
  }, []);

  /**
   * Verificar si las recomendaciones están cargadas para todos los retos
   */
  const areRecommendationsLoaded = useCallback((challengeIds: string[]): boolean => {
    return challengeIds.every(id => state.cachedRecommendations[id] !== undefined);
  }, [state.cachedRecommendations]);

  return {
    // Estado
    loading: state.loading,
    error: state.error,
    cachedRecommendations: state.cachedRecommendations,
    
    // Métodos
    preloadAdventureRecommendations,
    getChallengeRecommendations,
    getChallengeRecommendationsWithFallback,
    clearCache,
    areRecommendationsLoaded
  };
}
