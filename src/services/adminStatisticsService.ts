import { supabase } from '@/lib/supabase/client';

// =====================================
// TIPOS E INTERFACES
// =====================================

export interface AdminRankingFilters {
  course?: string;
  center?: string;
  stage?: string;
  province?: string;
  classroom?: string;
  username?: string;
}

export interface AdminGlobalRankingUser {
  position: number;
  studentId: string;
  username: string;
  displayName: string;
  doubloons: number;
  centerName: string;
  centerId: string;
  classroomName: string;
  classroomId: string;
  course: string;
  educationalStage: string;
  province: string;
  isGroupAccount: boolean;
  lastActivity: string | null;
  registrationDate: string;
  totalCount: number;
}

export interface AdminCenterRankingUser {
  position: number;
  studentId: string;
  username: string;
  displayName: string;
  doubloons: number;
  classroomName: string;
  classroomId: string;
  course: string;
  educationalStage: string;
  isGroupAccount: boolean;
  lastActivity: string | null;
  registrationDate: string;
  totalCount: number;
}

export interface AdminClassroomRankingUser {
  position: number;
  studentId: string;
  username: string;
  displayName: string;
  doubloons: number;
  isGroupAccount: boolean;
  lastActivity: string | null;
  registrationDate: string;
  adventuresCompleted: number;
  totalCount: number;
}

export interface AdminCenterStatistics {
  centerName: string;
  totalStudents: number;
  totalClassrooms: number;
  totalDoubloons: number;
  averageDoubloons: number;
  topStudentName: string;
  topStudentDoubloons: number;
  studentsByStage: Record<string, number>;
  doubloonsByClassroom: Record<string, number>;
  activitySummary: {
    active_last_week: number;
    active_last_month: number;
    never_logged_in: number;
    average_session_time: string;
  };
}

export interface AdminGlobalStatistics {
  totalStudents: number;
  totalCenters: number;
  totalClassrooms: number;
  totalDoubloons: number;
  averageDoubloons: number;
  studentsByProvince: Record<string, number>;
  studentsByStage: Record<string, number>;
  topCenters: Array<{
    center_name: string;
    total_doubloons: number;
    student_count: number;
  }>;
  activityOverview: {
    active_today: number;
    active_this_week: number;
    active_this_month: number;
    total_group_accounts: number;
    total_individual_accounts: number;
  };
  growthMetrics: {
    new_students_last_30_days: number;
    new_centers_last_30_days: number;
    doubloons_earned_last_30_days: number;
  };
}

export interface AdminStudentProgress {
  studentId: string;
  username: string;
  displayName: string;
  centerName: string;
  classroomName: string;
  course: string;
  educationalStage: string;
  totalDoubloons: number;
  adventuresCompleted: number;
  adventuresTotal: number;
  completionPercentage: number;
  lastActivity: string | null;
  daysSinceLastActivity: number | null;
  isGroupAccount: boolean;
  totalCount: number;
}

export interface AdminDoubloonsDistribution {
  rangeLabel: string;
  studentCount: number;
  percentage: number;
  totalDoubloonsInRange: number;
}

// =====================================
// SERVICIO PRINCIPAL
// =====================================

export class AdminStatisticsService {
  
  /**
   * Obtiene el ranking global administrativo con filtros y paginación
   */
  static async getGlobalRanking(
    filters: AdminRankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<AdminGlobalRankingUser[]> {
    try {
      const { data, error } = await supabase.rpc('get_admin_ranking_global', {
        filter_course: filters.course || null,
        filter_center: filters.center || null,
        filter_stage: filters.stage || null,
        filter_province: filters.province || null,
        page_size: pageSize,
        page_offset: pageOffset,
      });

      if (error) {
        console.error('Error fetching admin global ranking:', error);
        throw error;
      }

      return data?.map((row: any) => ({
        position: row.position_rank,
        studentId: row.student_id,
        username: row.username,
        displayName: row.display_name,
        doubloons: row.doubloons,
        centerName: row.center_name,
        centerId: row.center_id,
        classroomName: row.classroom_name,
        classroomId: row.classroom_id,
        course: row.course,
        educationalStage: row.educational_stage,
        province: row.province,
        isGroupAccount: row.is_group_account,
        lastActivity: row.last_activity,
        registrationDate: row.registration_date,
        totalCount: row.total_count,
      })) || [];
    } catch (error) {
      console.error('Error in getGlobalRanking:', error);
      return [];
    }
  }

  /**
   * Obtiene el ranking por centro específico
   */
  static async getCenterRanking(
    centerId: string,
    filters: AdminRankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<AdminCenterRankingUser[]> {
    try {
      const { data, error } = await supabase.rpc('get_admin_ranking_by_center', {
        center_id_param: centerId,
        filter_course: filters.course || null,
        filter_stage: filters.stage || null,
        filter_classroom: filters.classroom || null,
        page_size: pageSize,
        page_offset: pageOffset,
      });

      if (error) {
        console.error('Error fetching admin center ranking:', error);
        throw error;
      }

      return data?.map((row: any) => ({
        position: row.position_rank,
        studentId: row.student_id,
        username: row.username,
        displayName: row.display_name,
        doubloons: row.doubloons,
        classroomName: row.classroom_name,
        classroomId: row.classroom_id,
        course: row.course,
        educationalStage: row.educational_stage,
        isGroupAccount: row.is_group_account,
        lastActivity: row.last_activity,
        registrationDate: row.registration_date,
        totalCount: row.total_count,
      })) || [];
    } catch (error) {
      console.error('Error in getCenterRanking:', error);
      return [];
    }
  }

  /**
   * Obtiene el ranking por aula específica
   */
  static async getClassroomRanking(
    classroomId: string,
    filters: AdminRankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<AdminClassroomRankingUser[]> {
    try {
      const { data, error } = await supabase.rpc('get_admin_ranking_by_classroom', {
        classroom_id_param: classroomId,
        filter_username: filters.username || null,
        page_size: pageSize,
        page_offset: pageOffset,
      });

      if (error) {
        console.error('Error fetching admin classroom ranking:', error);
        throw error;
      }

      return data?.map((row: any) => ({
        position: row.position_rank,
        studentId: row.student_id,
        username: row.username,
        displayName: row.display_name,
        doubloons: row.doubloons,
        isGroupAccount: row.is_group_account,
        lastActivity: row.last_activity,
        registrationDate: row.registration_date,
        adventuresCompleted: row.adventures_completed,
        totalCount: row.total_count,
      })) || [];
    } catch (error) {
      console.error('Error in getClassroomRanking:', error);
      return [];
    }
  }

  /**
   * Obtiene estadísticas detalladas de un centro
   */
  static async getCenterStatistics(centerId: string): Promise<AdminCenterStatistics | null> {
    try {
      const { data, error } = await supabase.rpc('get_admin_center_statistics', {
        center_id_param: centerId,
      });

      if (error) {
        console.error('Error fetching center statistics:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return null;
      }

      const row = data[0];
      return {
        centerName: row.center_name,
        totalStudents: row.total_students,
        totalClassrooms: row.total_classrooms,
        totalDoubloons: row.total_doubloons,
        averageDoubloons: parseFloat(row.average_doubloons),
        topStudentName: row.top_student_name,
        topStudentDoubloons: row.top_student_doubloons,
        studentsByStage: row.students_by_stage || {},
        doubloonsByClassroom: row.doubloons_by_classroom || {},
        activitySummary: row.activity_summary || {
          active_last_week: 0,
          active_last_month: 0,
          never_logged_in: 0,
          average_session_time: '0 min',
        },
      };
    } catch (error) {
      console.error('Error in getCenterStatistics:', error);
      return null;
    }
  }

  /**
   * Obtiene estadísticas globales del sistema
   */
  static async getGlobalStatistics(): Promise<AdminGlobalStatistics | null> {
    try {
      const { data, error } = await supabase.rpc('get_admin_global_statistics');

      if (error) {
        console.error('Error fetching global statistics:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return null;
      }

      const row = data[0];
      return {
        totalStudents: row.total_students,
        totalCenters: row.total_centers,
        totalClassrooms: row.total_classrooms,
        totalDoubloons: row.total_doubloons,
        averageDoubloons: parseFloat(row.average_doubloons),
        studentsByProvince: row.students_by_province || {},
        studentsByStage: row.students_by_stage || {},
        topCenters: row.top_centers || [],
        activityOverview: row.activity_overview || {
          active_today: 0,
          active_this_week: 0,
          active_this_month: 0,
          total_group_accounts: 0,
          total_individual_accounts: 0,
        },
        growthMetrics: row.growth_metrics || {
          new_students_last_30_days: 0,
          new_centers_last_30_days: 0,
          doubloons_earned_last_30_days: 0,
        },
      };
    } catch (error) {
      console.error('Error in getGlobalStatistics:', error);
      return null;
    }
  }

  /**
   * Obtiene el progreso detallado de estudiantes
   */
  static async getStudentProgress(
    centerId?: string,
    filters: AdminRankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<AdminStudentProgress[]> {
    try {
      const { data, error } = await supabase.rpc('get_admin_student_progress', {
        center_id_param: centerId || null,
        filter_course: filters.course || null,
        filter_stage: filters.stage || null,
        filter_username: filters.username || null,
        page_size: pageSize,
        page_offset: pageOffset,
      });

      if (error) {
        console.error('Error fetching student progress:', error);
        throw error;
      }

      return data?.map((row: any) => ({
        studentId: row.student_id,
        username: row.username,
        displayName: row.display_name,
        centerName: row.center_name,
        classroomName: row.classroom_name,
        course: row.course,
        educationalStage: row.educational_stage,
        totalDoubloons: row.total_doubloons,
        adventuresCompleted: row.adventures_completed,
        adventuresTotal: row.adventures_total,
        completionPercentage: parseFloat(row.completion_percentage),
        lastActivity: row.last_activity,
        daysSinceLastActivity: row.days_since_last_activity,
        isGroupAccount: row.is_group_account,
        totalCount: row.total_count,
      })) || [];
    } catch (error) {
      console.error('Error in getStudentProgress:', error);
      return [];
    }
  }

  /**
   * Obtiene la distribución de doblones por rangos
   */
  static async getDoubloonsDistribution(): Promise<AdminDoubloonsDistribution[]> {
    try {
      const { data, error } = await supabase.rpc('get_admin_doubloons_distribution');

      if (error) {
        console.error('Error fetching doubloons distribution:', error);
        throw error;
      }

      return data?.map((row: any) => ({
        rangeLabel: row.range_label,
        studentCount: row.student_count,
        percentage: parseFloat(row.percentage),
        totalDoubloonsInRange: row.total_doubloons_in_range,
      })) || [];
    } catch (error) {
      console.error('Error in getDoubloonsDistribution:', error);
      return [];
    }
  }

  /**
   * Función helper para obtener datos de ranking con manejo de errores
   */
  static async getAdminRankingData(
    mode: 'global' | 'center' | 'classroom',
    targetId?: string,
    filters: AdminRankingFilters = {},
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<{
    data: AdminGlobalRankingUser[] | AdminCenterRankingUser[] | AdminClassroomRankingUser[];
    hasMore: boolean;
  }> {
    try {
      let data: any[] = [];

      // Obtener datos según el modo
      switch (mode) {
        case 'global':
          data = await this.getGlobalRanking(filters, pageSize, pageOffset);
          break;
        case 'center':
          if (!targetId) throw new Error('Center ID required for center ranking');
          data = await this.getCenterRanking(targetId, filters, pageSize, pageOffset);
          break;
        case 'classroom':
          if (!targetId) throw new Error('Classroom ID required for classroom ranking');
          data = await this.getClassroomRanking(targetId, filters, pageSize, pageOffset);
          break;
      }

      // Determinar si hay más datos disponibles
      const hasMore = data.length === pageSize;

      return {
        data,
        hasMore,
      };
    } catch (error) {
      console.error(`Error getting admin ranking data for mode ${mode}:`, error);
      return {
        data: [],
        hasMore: false,
      };
    }
  }
}
