import { supabase } from '@/lib/supabase/client';

// =====================================
// TIPOS PARA LAS RESPUESTAS DE LA API
// =====================================

export interface RankingFilters {
  course?: string;
  center?: string;
  stage?: string;
  province?: string;
}

export interface UserPosition {
  position: number;
  totalParticipants: number;
  userDoubloons: number;
  modeSpecificInfo: Record<string, any>;
}

export interface RecommendedMode {
  mode: 'libre' | 'aula_individual' | 'aula_grupal';
  hasClassroom: boolean;
  hasCenter: boolean;
  isGroupAccount: boolean;
  classroomInfo: Record<string, any>;
  reasoning: string;
}

export interface LibreUser {
  position: number;
  studentId: string;
  username: string;
  displayName: string;
  doubloons: number;
  centerName: string;
  course: string;
  educationalStage: string;
  province: string;
  totalCount: number;
}

export interface AulaIndividualUser {
  position: number;
  studentId: string;
  username: string;
  displayName: string;
  doubloons: number;
  centerName: string;
  course: string;
  educationalStage: string;
  province: string;
  totalCount: number;
  isCurrentUser: boolean;
}

export interface AulaGrupalUser {
  position: number;
  studentId: string;
  username: string;
  doubloons: number;
  educationalStage: string;
  centerName: string;
  course: string;
  province: string;
  totalCount: number;
  isCurrentUser: boolean;
}

// =====================================
// SERVICIOS DE RANKING
// =====================================

export class RankingService {
  /**
   * Obtiene el ranking libre (global) con filtros y paginación
   */
  static async getRankingLibre(
    filters: RankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<LibreUser[]> {
    try {
      const { data, error } = await supabase.rpc('get_ranking_libre', {
        filter_course: filters.course || null,
        filter_center: filters.center || null,
        filter_stage: filters.stage || null,
        filter_province: filters.province || null,
        page_size: pageSize,
        page_offset: pageOffset,
      });

      if (error) {
        console.error('Error fetching ranking libre:', error);
        throw error;
      }

      return data?.map((row: any) => ({
        position: row.position_rank,
        studentId: row.student_id,
        username: row.username,
        displayName: row.display_name,
        doubloons: row.doubloons,
        centerName: row.center_name,
        course: row.course,
        educationalStage: row.educational_stage,
        province: row.province,
        totalCount: row.total_count,
      })) || [];
    } catch (error) {
      console.error('Error in getRankingLibre:', error);
      return [];
    }
  }

  /**
   * Obtiene el ranking de aula individual
   */
  static async getRankingAulaIndividual(
    userId: string,
    filters: RankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<AulaIndividualUser[]> {
    try {
      const { data, error } = await supabase.rpc('get_ranking_aula_individual', {
        user_id: userId,
        filter_course: filters.course || null,
        filter_center: filters.center || null,
        filter_stage: filters.stage || null,
        filter_province: filters.province || null,
        page_size: pageSize,
        page_offset: pageOffset,
      });

      if (error) {
        console.error('Error fetching ranking aula individual:', error);
        throw error;
      }

      return data?.map((row: any) => ({
        position: row.position_rank,
        studentId: row.student_id,
        username: row.username,
        displayName: row.display_name,
        doubloons: row.doubloons,
        centerName: row.center_name,
        course: row.course,
        educationalStage: row.educational_stage,
        province: row.province,
        totalCount: row.total_count,
        isCurrentUser: row.is_current_user,
      })) || [];
    } catch (error) {
      console.error('Error in getRankingAulaIndividual:', error);
      return [];
    }
  }

  /**
   * Obtiene el ranking de aula grupal
   */
  static async getRankingAulaGrupal(
    userId: string,
    filters: RankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<AulaGrupalUser[]> {
    try {
      const { data, error } = await supabase.rpc('get_ranking_aula_grupal', {
        user_id: userId,
        filter_course: filters.course || null,
        filter_center: filters.center || null,
        filter_stage: filters.stage || null,
        page_size: pageSize,
        page_offset: pageOffset,
      });

      if (error) {
        console.error('Error fetching ranking aula grupal:', error);
        throw error;
      }

      return data?.map((row: any) => ({
        position: row.position_rank,
        studentId: row.student_id,
        username: row.username,
        doubloons: row.doubloons,
        educationalStage: row.educational_stage,
        centerName: row.center_name,
        course: row.course,
        province: row.province,
        totalCount: row.total_count,
        isCurrentUser: row.is_current_user,
      })) || [];
    } catch (error) {
      console.error('Error in getRankingAulaGrupal:', error);
      return [];
    }
  }

  /**
   * Obtiene la posición del usuario en un ranking específico
   */
  static async getUserPositionInRanking(
    userId: string,
    rankingMode: 'libre' | 'aula_individual' | 'aula_grupal',
    filters: RankingFilters = {}
  ): Promise<UserPosition | null> {
    try {
      const { data, error } = await supabase.rpc('get_user_position_in_ranking', {
        user_id: userId,
        ranking_mode: rankingMode,
        filter_course: filters.course || null,
        filter_center: filters.center || null,
        filter_stage: filters.stage || null,
        filter_province: filters.province || null,
      });

      if (error) {
        console.error('Error fetching user position:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return null;
      }

      const row = data[0];
      return {
        position: row.user_position,
        totalParticipants: row.total_participants,
        userDoubloons: row.user_doubloons,
        modeSpecificInfo: row.mode_specific_info || {},
      };
    } catch (error) {
      console.error('Error in getUserPositionInRanking:', error);
      return null;
    }
  }

  /**
   * Obtiene el modo de ranking recomendado para un usuario
   */
  static async getRecommendedRankingMode(userId: string): Promise<RecommendedMode | null> {
    try {
      const { data, error } = await supabase.rpc('get_user_recommended_ranking_mode', {
        user_id: userId,
      });

      if (error) {
        console.error('Error fetching recommended mode:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return null;
      }

      const row = data[0];
      return {
        mode: row.recommended_mode,
        hasClassroom: row.has_classroom,
        hasCenter: row.has_center,
        isGroupAccount: row.is_group_account || false,
        classroomInfo: row.classroom_info || {},
        reasoning: row.reasoning,
      };
    } catch (error) {
      console.error('Error in getRecommendedRankingMode:', error);
      return null;
    }
  }

  /**
   * Utility function para obtener el usuario actual desde Supabase Auth
   */
  static async getCurrentUserId(): Promise<string | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return null;
      }

      // Buscar el student_id en la tabla students usando el id del usuario
      const { data: studentData, error } = await supabase
        .from('students')
        .select('id')
        .eq('id', user.id)
        .single();

      if (error || !studentData) {
        console.error('Error getting student ID:', error);
        return null;
      }

      return studentData.id;
    } catch (error) {
      console.error('Error getting current user ID:', error);
      return null;
    }
  }

  /**
   * Función helper para obtener datos de ranking con manejo de errores
   */
  static async getRankingData(
    mode: 'libre' | 'aula_individual' | 'aula_grupal',
    userId?: string,
    filters: RankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<{
    data: LibreUser[] | AulaIndividualUser[] | AulaGrupalUser[];
    userPosition: UserPosition | null;
    hasMore: boolean;
  }> {
    try {
      let data: any[] = [];
      let userPosition: UserPosition | null = null;

      // Obtener datos según el modo
      switch (mode) {
        case 'libre':
          data = await this.getRankingLibre(filters, pageSize, pageOffset);
          break;
        case 'aula_individual':
          if (!userId) throw new Error('User ID required for aula individual ranking');
          data = await this.getRankingAulaIndividual(userId, filters, pageSize, pageOffset);
          break;
        case 'aula_grupal':
          if (!userId) throw new Error('User ID required for aula grupal ranking');
          data = await this.getRankingAulaGrupal(userId, filters, pageSize, pageOffset);
          break;
      }

      // Obtener posición del usuario si está disponible
      if (userId) {
        userPosition = await this.getUserPositionInRanking(userId, mode, filters);
      }

      // Determinar si hay más datos disponibles
      const hasMore = data.length === pageSize;

      return {
        data,
        userPosition,
        hasMore,
      };
    } catch (error) {
      console.error(`Error getting ranking data for mode ${mode}:`, error);
      return {
        data: [],
        userPosition: null,
        hasMore: false,
      };
    }
  }
}
