import { supabase } from '@/lib/supabase/client';

/**
 * Función auxiliar para convertir cadenas vacías en null para parámetros UUID
 */
const toNullIfEmpty = (value?: string): string | null => {
  return value && value.trim() !== '' ? value : null;
};

// Interface para análisis de respuestas por pregunta
export interface StudentQuestionResponse {
  student_id: string;
  student_name: string;
  center_name: string;
  classroom_name: string;
  course: string;
  adventure_name: string;
  challenge_name: string;
  question_text: string;
  question_type: string;
  selected_option_text: string;
  answer_text: string;
  is_correct: boolean;
  answered_at: string;
  attempt_id: string;
  attempt_number: number; // Número de intento de aventura
  response_sequence: number; // Secuencia de respuesta para la misma pregunta (1 = más reciente)
}

// Interface para el análisis detallado de intentos
export interface AttemptAnalysisDetail {
  attempt_id: string;
  student_id: string;
  student_username: string;
  student_display_name: string;
  adventure_id: string;
  adventure_name: string;
  attempt_number: number;
  attempt_status: string;
  started_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  final_score: number;
  total_questions: number;
  questions_answered: number;
  correct_answers: number;
  incorrect_answers: number;
  accuracy_percentage: number;
  challenges_completed: number;
  total_challenges: number;
  doubloons_earned: number;
  question_details: any[];
}

// Interface para el análisis detallado de aventuras
export interface AdventureProgressDetail {
  adventure_id: string;
  adventure_name: string;
  world_name: string;
  total_attempts: number;
  completed_attempts: number;
  failed_attempts: number;
  in_progress_attempts: number;
  best_score: number;
  latest_attempt_date: string;
  total_questions: number;
  questions_answered: number;
  correct_answers: number;
  overall_accuracy: number;
  total_doubloons_earned: number;
  average_attempt_duration: number | null;
  completion_rate: number;
  attempts_details: any[];
  total_count: number;
}

// Interface para el rendimiento por reto/challenge
export interface ChallengePerformance {
  challenge_id: string;
  challenge_name: string;
  adventure_name: string;
  world_name: string;
  mechanic_type: string;
  total_questions: number;
  questions_answered: number;
  correct_answers: number;
  accuracy_percentage: number;
  total_responses: number;
  average_response_time: number | null;
  best_attempt_score: number;
  times_attempted: number;
  first_attempt_date: string;
  last_attempt_date: string;
  questions_breakdown: any[];
  total_count: number;
}

// Interface para patrones de respuesta del estudiante
export interface ResponsePatterns {
  student_id: string;
  student_username: string;
  student_display_name: string;
  analysis_period_start: string;
  analysis_period_end: string;
  total_responses: number;
  total_questions_attempted: number;
  unique_adventures: number;
  unique_challenges: number;
  overall_accuracy: number;
  average_response_time: number;
  most_active_hour: number;
  most_active_day_of_week: number;
  preferred_mechanic_type: string;
  strongest_subject_area: string;
  weakest_subject_area: string;
  improvement_trend: string;
  response_consistency: number;
  mechanic_performance: any[];
  time_patterns: {
    hourly_distribution: Record<string, { response_count: number; accuracy: number }>;
    daily_distribution: Record<string, { response_count: number; accuracy: number }>;
  };
  difficulty_progression: any[];
}

// Interface para análisis comparativo de estudiantes
export interface StudentComparativeAnalysis {
  student_id: string;
  student_username: string;
  student_display_name: string;
  comparison_scope_name: string;
  total_peers: number;
  student_rank: number;
  student_percentile: number;
  student_accuracy: number;
  peer_avg_accuracy: number;
  accuracy_vs_peers: string;
  student_doubloons: number;
  peer_avg_doubloons: number;
  doubloons_vs_peers: string;
  student_response_time: number;
  peer_avg_response_time: number;
  response_time_vs_peers: string;
  strengths_vs_peers: string[];
  improvement_areas: string[];
  peer_comparison_details: {
    student_metrics: {
      accuracy: number;
      total_doubloons: number;
      avg_response_time: number;
      total_questions_attempted: number; // Campo correcto que viene de SQL
    };
    peer_averages: {
      accuracy: number;
      total_doubloons: number;
      avg_response_time: number;
      sample_size: number;
    };
    rankings: {
      accuracy_rank: number;
      total_students: number;
      percentile: number;
    };
    comparison_validity: {
      has_peer_data: boolean;
      comparison_scope: string;
      adventure_filtered: boolean;
    };
  };
}

export default class StudentResponseAnalyticsService {

  /**
   * Obtiene las respuestas por pregunta de un estudiante
   */
  static async getStudentQuestionResponses(filters: {
    studentId: string;
    adventureId?: string;
    challengeId?: string;
    centerId?: string;
    classroomId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<StudentQuestionResponse[]> {
    try {
      // Validar que studentId no esté vacío
      if (!filters.studentId || filters.studentId.trim() === '') {
        console.warn('StudentId is required for getStudentQuestionResponses');
        return [];
      }

      const { data, error } = await supabase.rpc('get_student_question_responses', {
        p_student_id: toNullIfEmpty(filters.studentId),
        p_center_id: toNullIfEmpty(filters.centerId),
        p_classroom_id: toNullIfEmpty(filters.classroomId),
        p_adventure_id: toNullIfEmpty(filters.adventureId),
        p_challenge_id: toNullIfEmpty(filters.challengeId),
        p_start_date: toNullIfEmpty(filters.startDate),
        p_end_date: toNullIfEmpty(filters.endDate)
      });

      if (error) {
        console.error('Error fetching student question responses:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Error in getStudentQuestionResponses:', error);
      return [];
    }
  }

  /**
   * Obtiene la lista de intentos de un estudiante
   */
  static async getStudentAttemptsList(
    studentId: string,
    adventureId?: string
  ): Promise<AttemptAnalysisDetail[]> {
    try {
      // Validar que studentId no esté vacío
      if (!studentId || studentId.trim() === '') {
        console.warn('StudentId is required for getStudentAttemptsList');
        return [];
      }

      // Usar la función RPC optimizada que obtiene toda la información en una sola consulta
      const { data: attempts, error } = await supabase
        .rpc('get_student_attempts_optimized', {
          student_id_param: studentId,
          adventure_id_param: adventureId || null
        });

      if (error) {
        console.error('Error fetching student attempts list:', error);
        throw error;
      }

      if (!attempts || attempts.length === 0) {
        return [];
      }

      // Mapear directamente los resultados ya que vienen con toda la información
      const mappedAttempts: AttemptAnalysisDetail[] = attempts.map((attempt: any) => ({
        attempt_id: attempt.attempt_id,
        student_id: attempt.student_id,
        student_username: attempt.student_username,
        student_display_name: attempt.student_display_name,
        adventure_id: attempt.adventure_id,
        adventure_name: attempt.adventure_name,
        attempt_number: attempt.attempt_number,
        attempt_status: attempt.attempt_status,
        started_at: attempt.started_at,
        completed_at: attempt.completed_at,
        duration_seconds: attempt.duration_seconds,
        final_score: attempt.final_score || 0,
        total_questions: attempt.total_questions || 0,
        questions_answered: attempt.questions_answered || 0,
        correct_answers: attempt.correct_answers || 0,
        incorrect_answers: attempt.incorrect_answers || 0,
        accuracy_percentage: attempt.accuracy_percentage || 0,
        challenges_completed: attempt.challenges_completed || 0,
        total_challenges: attempt.total_challenges || 0,
        doubloons_earned: attempt.doubloons_earned || 0,
        question_details: []
      }));

      return mappedAttempts;
    } catch (error) {
      console.error('Error in getStudentAttemptsList:', error);
      return [];
    }
  }

  /**
   * Obtiene el análisis detallado de un intento específico
   */
  static async getStudentAttemptAnalysisDetail(attemptId: string): Promise<AttemptAnalysisDetail | null> {
    try {
      const { data, error } = await supabase.rpc('get_student_attempt_analysis', {
        attempt_id_param: attemptId
      });

      if (error) {
        console.error('Error fetching attempt analysis detail:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return null;
      }

      const attempt = data[0];
      return {
        attempt_id: attempt.attempt_id,
        student_id: attempt.student_id,
        student_username: attempt.student_username,
        student_display_name: attempt.student_display_name,
        adventure_id: attempt.adventure_id,
        adventure_name: attempt.adventure_name,
        attempt_number: attempt.attempt_number,
        attempt_status: attempt.attempt_status,
        started_at: attempt.started_at,
        completed_at: attempt.completed_at,
        duration_seconds: attempt.duration_seconds,
        final_score: attempt.final_score || 0,
        total_questions: attempt.total_questions || 0,
        questions_answered: attempt.questions_answered || 0,
        correct_answers: attempt.correct_answers || 0,
        incorrect_answers: attempt.incorrect_answers || 0,
        accuracy_percentage: attempt.accuracy_percentage || 0,
        challenges_completed: attempt.challenges_completed || 0,
        total_challenges: attempt.total_challenges || 0,
        doubloons_earned: attempt.doubloons_earned || 0,
        question_details: attempt.question_details || []
      };
    } catch (error) {
      console.error('Error in getStudentAttemptAnalysisDetail:', error);
      return null;
    }
  }

  /**
   * Obtiene el progreso detallado de un estudiante por aventuras
   */
  static async getStudentAdventureProgressDetail(
    studentId: string,
    adventureId?: string,
    pageSize: number = 10,
    pageOffset: number = 0
  ): Promise<AdventureProgressDetail[]> {
    try {
      // Validar que studentId no esté vacío
      if (!studentId || studentId.trim() === '') {
        console.warn('StudentId is required for getStudentAdventureProgressDetail');
        return [];
      }

      const { data, error } = await supabase.rpc('get_student_adventure_progress', {
        student_id_param: studentId,
        adventure_id_param: toNullIfEmpty(adventureId),
        page_size: pageSize,
        page_offset: pageOffset
      });

      if (error) {
        console.error('Error fetching student adventure progress detail:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Error in getStudentAdventureProgressDetail:', error);
      return [];
    }
  }

  /**
   * Obtiene el rendimiento detallado por reto/challenge de un estudiante
   */
  static async getStudentChallengePerformance(
    studentId: string,
    challengeId?: string,
    adventureId?: string,
    mechanicFilter?: string,
    pageSize: number = 10,
    pageOffset: number = 0
  ): Promise<ChallengePerformance[]> {
    try {
      // Validar que studentId no esté vacío
      if (!studentId || studentId.trim() === '') {
        console.warn('StudentId is required for getStudentChallengePerformance');
        return [];
      }

      const { data, error } = await supabase.rpc('get_student_challenge_performance', {
        student_id_param: studentId,
        challenge_id_param: toNullIfEmpty(challengeId),
        adventure_id_param: toNullIfEmpty(adventureId),
        mechanic_type_filter: mechanicFilter === 'all' ? null : mechanicFilter,
        page_size: pageSize,
        page_offset: pageOffset
      });

      if (error) {
        console.error('Error fetching student challenge performance:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Error in getStudentChallengePerformance:', error);
      return [];
    }
  }

  /**
   * Obtiene los patrones de respuesta de un estudiante
   */
  static async getStudentResponsePatterns(
    studentId: string,
    dateFrom?: string,
    dateTo?: string
  ): Promise<ResponsePatterns | null> {
    try {
      // Validar que studentId no esté vacío
      if (!studentId || studentId.trim() === '') {
        console.warn('StudentId is required for getStudentResponsePatterns');
        return null;
      }

      const { data, error } = await supabase.rpc('get_student_response_patterns', {
        student_id_param: studentId,
        date_from: dateFrom ? new Date(dateFrom + 'T00:00:00.000Z').toISOString() : null,
        date_to: dateTo ? new Date(dateTo + 'T23:59:59.999Z').toISOString() : null
      });

      if (error) {
        console.error('Error fetching student response patterns:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return null;
      }

      const pattern = data[0];
      
      // Validación y normalización de datos JSONB
      const validateTimePatterns = (timePatterns: any) => {
        if (!timePatterns || typeof timePatterns !== 'object') {
          return { hourly_distribution: {}, daily_distribution: {} };
        }
        
        // Los datos ya vienen en el formato correcto desde la función SQL
        return {
          hourly_distribution: timePatterns.hourly_distribution && typeof timePatterns.hourly_distribution === 'object' 
            ? timePatterns.hourly_distribution 
            : {},
          daily_distribution: timePatterns.daily_distribution && typeof timePatterns.daily_distribution === 'object'
            ? timePatterns.daily_distribution
            : {}
        };
      };

      const validateMechanicPerformance = (mechanicPerformance: any) => {
        if (!Array.isArray(mechanicPerformance)) {
          return [];
        }
        
        return mechanicPerformance.filter(item => 
          item && 
          typeof item === 'object' && 
          typeof item.mechanic_type === 'string' &&
          typeof item.questions_count === 'number' &&
          typeof item.accuracy === 'number'
        ).map(item => ({
          mechanic_type: item.mechanic_type,
          responses_count: Number(item.questions_count) || 0, // Mapear questions_count a responses_count
          accuracy: Number(item.accuracy) || 0,
          avg_response_time: Number(item.avg_response_time) || 0
        }));
      };

      const validateDifficultyProgression = (difficultyProgression: any) => {
        if (!Array.isArray(difficultyProgression)) {
          return [];
        }
        
        return difficultyProgression.filter(item =>
          item && 
          typeof item === 'object' &&
          typeof item.week_number === 'number' &&
          typeof item.accuracy === 'number' &&
          (typeof item.questions_count === 'number' || typeof item.total_responses === 'number')
        ).map(item => ({
          week_number: Number(item.week_number),
          accuracy: Number(item.accuracy) || 0,
          responses_count: Number(item.total_responses || item.questions_count) || 0 // Usar total_responses si existe, sino questions_count
        }));
      };

      return {
        student_id: pattern.student_id,
        student_username: pattern.student_username,
        student_display_name: pattern.student_display_name,
        analysis_period_start: pattern.analysis_period_start,
        analysis_period_end: pattern.analysis_period_end,
        total_responses: Number(pattern.total_responses) || 0,
        total_questions_attempted: Number(pattern.total_questions_attempted) || 0,
        unique_adventures: Number(pattern.unique_adventures) || 0,
        unique_challenges: Number(pattern.unique_challenges) || 0,
        overall_accuracy: Number(pattern.overall_accuracy) || 0,
        average_response_time: Number(pattern.average_response_time) || 0,
        most_active_hour: Number(pattern.most_active_hour) || 0,
        most_active_day_of_week: Number(pattern.most_active_day_of_week) || 0,
        preferred_mechanic_type: pattern.preferred_mechanic_type || 'N/A',
        strongest_subject_area: pattern.strongest_subject_area || 'N/A',
        weakest_subject_area: pattern.weakest_subject_area || 'N/A',
        improvement_trend: pattern.improvement_trend || 'Insufficient Data',
        response_consistency: Number(pattern.response_consistency) || 0,
        mechanic_performance: validateMechanicPerformance(pattern.mechanic_performance),
        time_patterns: validateTimePatterns(pattern.time_patterns),
        difficulty_progression: validateDifficultyProgression(pattern.difficulty_progression)
      };
    } catch (error) {
      console.error('Error in getStudentResponsePatterns:', error);
      return null;
    }
  }

  /**
   * Obtiene la lista de estudiantes para filtros
   */
  static async getStudentsList(): Promise<Array<{id: string, name: string, username: string}>> {
    try {
      const { data, error } = await supabase
        .from('students')
        .select(`
          id, 
          username,
          profiles!inner(name, last_name)
        `)
        .order('username')
        .limit(50); // Initial load limit

      if (error) {
        console.error('Error fetching students list:', error);
        throw error;
      }

      return data?.map((student: any) => ({
        id: student.id,
        name: `${student.profiles.name} ${student.profiles.last_name}`,
        username: student.username
      })) || [];
    } catch (error) {
      console.error('Error in getStudentsList:', error);
      return [];
    }
  }

  /**
   * Busca estudiantes por nombre o username
   */
  static async searchStudents(query: string, limit: number = 20): Promise<Array<{id: string, name: string, username: string, description: string}>> {
    try {
      if (!query || query.trim().length < 2) {
        return [];
      }

      const searchTerm = `%${query.trim().toLowerCase()}%`;
      
      // Use RPC function approach to handle complex OR queries across joined tables
      // This is more reliable than PostgREST's .or() with joined tables
      const { data, error } = await supabase.rpc('search_students', {
        search_term: searchTerm,
        search_limit: limit
      });

      if (error) {
        console.error('Error calling search_students RPC:', error);
        // Fallback to simpler query if RPC fails
        return await this.searchStudentsFallback(query, limit);
      }

      return data?.map((student: any) => ({
        id: student.id,
        name: student.name,
        username: student.username,
        description: `Username: ${student.username}`
      })) || [];
    } catch (error) {
      console.error('Error in searchStudents:', error);
      // Fallback to simpler query
      return await this.searchStudentsFallback(query, limit);
    }
  }

  /**
   * Fallback method for student search using simpler queries
   */
  private static async searchStudentsFallback(query: string, limit: number = 20): Promise<Array<{id: string, name: string, username: string, description: string}>> {
    try {
      const searchTerm = `%${query.trim().toLowerCase()}%`;
      
      // Search by username only as a simple fallback
      const { data, error } = await supabase
        .from('students')
        .select(`
          id, 
          username,
          profiles!inner(name, last_name)
        `)
        .ilike('username', searchTerm)
        .order('username')
        .limit(limit);

      if (error) {
        console.error('Error in fallback search:', error);
        return [];
      }

      return data?.map((student: any) => ({
        id: student.id,
        name: `${student.profiles.name} ${student.profiles.last_name}`,
        username: student.username,
        description: `Username: ${student.username}`
      })) || [];
    } catch (error) {
      console.error('Error in searchStudentsFallback:', error);
      return [];
    }
  }

  /**
   * Obtiene la lista de aventuras para el filtro
   */
  static async getAdventuresList(): Promise<Array<{id: string, name: string, world_name: string}>> {
    try {
      const { data, error } = await supabase
        .from('adventures')
        .select(`
          id, 
          name,
          worlds!inner(name)
        `)
        .eq('active', true)
        .order('name');

      if (error) {
        console.error('Error fetching adventures list:', error);
        throw error;
      }

      return data?.map((adventure: any) => ({
        id: adventure.id,
        name: adventure.name || 'Sin título',
        world_name: adventure.worlds?.name || 'Mundo desconocido'
      })) || [];
    } catch (error) {
      console.error('Error in getAdventuresList:', error);
      return [];
    }
  }

  /**
   * Obtiene la lista de desafíos para el filtro
   */
  static async getChallengesList(adventureId?: string): Promise<Array<{
    id: string, 
    name: string, 
    mechanic_type: string,
    adventure_name: string
  }>> {
    try {
      let query = supabase
        .from('challenges')
        .select(`
          id, 
          name,
          adventure_id,
          adventures(name),
          mechanic_types(name)
        `)
        .eq('active', true)
        .order('name');

      if (adventureId) {
        query = query.eq('adventure_id', adventureId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching challenges list:', error);
        throw error;
      }

      return data?.map((challenge: any) => ({
        id: challenge.id,
        name: challenge.name || 'Sin título',
        mechanic_type: challenge.mechanic_types?.name || 'Tipo desconocido',
        adventure_name: challenge.adventures?.name || 'Aventura desconocida'
      })) || [];
    } catch (error) {
      console.error('Error in getChallengesList:', error);
      return [];
    }
  }

  /**
   * Obtiene análisis comparativo de un estudiante vs sus compañeros
   */
  static async getStudentComparativeAnalysis(
    studentId: string,
    comparisonScope: 'classroom' | 'center' | 'global' = 'classroom',
    adventureId?: string
  ): Promise<StudentComparativeAnalysis | null> {
    try {
      // Validar que studentId no esté vacío
      if (!studentId || studentId.trim() === '') {
        console.warn('StudentId is required for getStudentComparativeAnalysis');
        return null;
      }

      const { data, error } = await supabase.rpc('get_student_comparative_analysis', {
        student_id_param: studentId,
        comparison_scope: comparisonScope,
        adventure_id_param: toNullIfEmpty(adventureId)
      });

      if (error) {
        console.error('Error fetching student comparative analysis:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return null;
      }

      const result = data[0];

      // Validar y limpiar arrays que pueden venir corruptos
      const validateStringArray = (arr: any): string[] => {
        if (!Array.isArray(arr)) return [];
        return arr.filter(item => typeof item === 'string' && item.trim() !== '');
      };

      return {
        ...result,
        strengths_vs_peers: validateStringArray(result.strengths_vs_peers),
        improvement_areas: validateStringArray(result.improvement_areas),
        // Asegurar que los campos numéricos sean válidos
        total_peers: Number(result.total_peers) || 0,
        student_rank: Number(result.student_rank) || 0,
        student_percentile: Number(result.student_percentile) || 0,
        student_accuracy: Number(result.student_accuracy) || 0,
        peer_avg_accuracy: Number(result.peer_avg_accuracy) || 0,
        student_doubloons: Number(result.student_doubloons) || 0,
        peer_avg_doubloons: Number(result.peer_avg_doubloons) || 0,
        student_response_time: Number(result.student_response_time) || 0,
        peer_avg_response_time: Number(result.peer_avg_response_time) || 0
      };
    } catch (error) {
      console.error('Error in getStudentComparativeAnalysis:', error);
      throw error;
    }
  }
}
