import { useState, useEffect, useCallback } from 'react';
import { RankingService, type RankingFilters, type UserPosition, type RecommendedMode } from '@/services/rankingService';

// =====================================
// HOOK PARA DATOS DE RANKING
// =====================================

interface UseRankingDataResult {
  data: any[];
  userPosition: UserPosition | null;
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  loadMore: () => Promise<void>;
  totalCount: number;
}

export const useRankingData = (
  mode: 'libre' | 'aula_individual' | 'aula_grupal',
  filters: RankingFilters = {},
  enabled: boolean = true,
  pageSize: number = 50
): UseRankingDataResult => {
  const [data, setData] = useState<any[]>([]);
  const [userPosition, setUserPosition] = useState<UserPosition | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentOffset, setCurrentOffset] = useState(0);
  const [totalCount, setTotalCount] = useState(0);

  const fetchData = useCallback(async (offset: number = 0, append: boolean = false) => {
    if (!enabled) return;

    setLoading(true);
    setError(null);

    try {
      // Obtener ID del usuario actual
      const userId = await RankingService.getCurrentUserId();
      
      // Obtener datos de ranking usando filtros directos (sin debounce)
      const result = await RankingService.getRankingData(
        mode,
        userId || undefined,
        filters,  // ← Usar filtros directos
        pageSize,
        offset
      );

      if (append) {
        setData(prevData => [...prevData, ...result.data]);
      } else {
        setData(result.data);
      }

      setUserPosition(result.userPosition);
      setHasMore(result.hasMore);
      
      // Obtener total count del primer elemento si está disponible
      if (result.data.length > 0 && 'totalCount' in result.data[0]) {
        setTotalCount(result.data[0].totalCount);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, [mode, filters, enabled, pageSize]); // ← Usar filtros directos

  const refetch = useCallback(async () => {
    setCurrentOffset(0);
    await fetchData(0, false);
  }, [fetchData]);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading) return;
    
    const newOffset = currentOffset + pageSize;
    setCurrentOffset(newOffset);
    await fetchData(newOffset, true);
  }, [hasMore, loading, currentOffset, pageSize, fetchData]);

  // ✅ EFECTO OPTIMIZADO - Solo se ejecuta cuando los filtros cambian
  useEffect(() => {
    if (enabled) {
      setCurrentOffset(0);  // Reset offset cuando cambian los filtros
      fetchData(0, false);  // Cargar datos desde el inicio
    }
  }, [mode, filters, enabled, fetchData]); // ← Usar filtros directos

  return {
    data,
    userPosition,
    hasMore,
    loading,
    error,
    refetch,
    loadMore,
    totalCount,
  };
};

// =====================================
// HOOK PARA MODO RECOMENDADO
// =====================================

interface UseRecommendedModeResult {
  recommendedMode: RecommendedMode | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const useRecommendedMode = (enabled: boolean = true): UseRecommendedModeResult => {
  const [recommendedMode, setRecommendedMode] = useState<RecommendedMode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRecommendedMode = useCallback(async () => {
    if (!enabled) return;

    setLoading(true);
    setError(null);

    try {
      const userId = await RankingService.getCurrentUserId();
      
      if (!userId) {
        throw new Error('Usuario no autenticado');
      }

      const mode = await RankingService.getRecommendedRankingMode(userId);
      setRecommendedMode(mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  const refetch = useCallback(async () => {
    await fetchRecommendedMode();
  }, [fetchRecommendedMode]);

  useEffect(() => {
    if (enabled) {
      fetchRecommendedMode();
    }
  }, [enabled, fetchRecommendedMode]);

  return {
    recommendedMode,
    loading,
    error,
    refetch,
  };
};

// =====================================
// HOOK PARA USUARIO ACTUAL
// =====================================

interface UseCurrentUserResult {
  userId: string | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const useCurrentUser = (): UseCurrentUserResult => {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCurrentUser = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const id = await RankingService.getCurrentUserId();
      setUserId(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error obteniendo usuario');
    } finally {
      setLoading(false);
    }
  }, []);

  const refetch = useCallback(async () => {
    await fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  return {
    userId,
    loading,
    error,
    refetch,
  };
};

// =====================================
// HOOK COMBINADO PARA LA PÁGINA DE RANKING
// =====================================

interface UseRankingPageResult {
  // Estado del usuario
  userId: string | null;
  userLoading: boolean;
  
  // Modo recomendado
  recommendedMode: RecommendedMode | null;
  modeLoading: boolean;
  
  // Datos de ranking
  rankingData: any[];
  userPosition: UserPosition | null;
  hasMore: boolean;
  rankingLoading: boolean;
  rankingError: string | null;
  
  // Acciones
  refetchAll: () => Promise<void>;
  loadMore: () => Promise<void>;
  switchMode: (mode: 'libre' | 'aula_individual' | 'aula_grupal') => void;
  applyFilters: (filters: RankingFilters) => void;
  
  // Estado actual
  currentMode: 'libre' | 'aula_individual' | 'aula_grupal';
  currentFilters: RankingFilters;
  totalCount: number;
}

export const useRankingPage = (
  initialMode: 'libre' | 'aula_individual' | 'aula_grupal' = 'libre',
  initialFilters: RankingFilters = {}
): UseRankingPageResult => {
  const [currentMode, setCurrentMode] = useState(initialMode);
  const [currentFilters, setCurrentFilters] = useState(initialFilters);

  // Hooks individuales
  const { userId, loading: userLoading } = useCurrentUser();
  
  const { recommendedMode, loading: modeLoading } = useRecommendedMode(!!userId);
  
  const {
    data: rankingData,
    userPosition,
    hasMore,
    loading: rankingLoading,
    error: rankingError,
    refetch: refetchRanking,
    loadMore,
    totalCount,
  } = useRankingData(currentMode, currentFilters, !!userId);

  // Funciones de control
  const refetchAll = useCallback(async () => {
    await refetchRanking();
  }, [refetchRanking]);

  const switchMode = useCallback((mode: 'libre' | 'aula_individual' | 'aula_grupal') => {
    setCurrentMode(mode);
  }, []);

  const applyFilters = useCallback((filters: RankingFilters) => {
    setCurrentFilters(filters);
  }, []);

  // Auto-switch al modo recomendado si está disponible
  useEffect(() => {
    if (recommendedMode && !modeLoading && currentMode === 'libre') {
      setCurrentMode(recommendedMode.mode);
    }
  }, [recommendedMode, modeLoading, currentMode]);

  return {
    userId,
    userLoading,
    recommendedMode,
    modeLoading,
    rankingData,
    userPosition,
    hasMore,
    rankingLoading,
    rankingError,
    refetchAll,
    loadMore,
    switchMode,
    applyFilters,
    currentMode,
    currentFilters,
    totalCount,
  };
};
