import { supabase } from '@/lib/supabase/client';

// =====================================
// TIPOS DE DATOS PARA ORIENTACIÓN
// =====================================

export interface OrientationDemographicData {
  student_id: string
  username: string
  display_name: string
  gender: string
  center_name: string
  classroom_name: string
  course: string
  educational_stage: string
  registration_date: string
  // Campos de additional_forms
  abilities: string[]
  abilities_other: string
  personal_state: string
  personal_state_other: string
  influence_of_others: string
  guidance_needs: string[]
  guidance_needs_other: string
  interest_topics: string[]
  // Campos legacy para compatibilidad
  academic_interests: string[]
  preferred_subjects: string[]
  total_count: number
}

export interface OrientationAcademicProgress {
  student_id: string
  username: string
  display_name: string
  center_name: string
  classroom_name: string
  course: string
  educational_stage: string
  total_doubloons: number
  adventures_completed: number
  adventures_attempted: number
  success_rate: number
  avg_attempt_score: number
  performance_level: string
  last_adventure_date: string | null
  academic_strengths: string[] // Campo "abilities" de additional_forms
  areas_for_improvement: string[] // Campo "guidance_needs" de additional_forms
  learning_pace: string
  total_count: number
}

export interface OrientationActivityPattern {
  student_id: string
  username: string
  display_name: string
  center_name: string
  classroom_name: string
  last_login: string | null
  days_since_last_login: number | null
  total_sessions: number
  // avg_session_duration: string // Campo no disponible sin tabla de sesiones
  activity_frequency: string
  // preferred_time_slot: string // Campo no disponible sin datos de hora
  engagement_trend: string
  total_attempts_period: number
  total_count: number
}

export interface OrientationStudentProfile {
  student_id: string
  username: string
  display_name: string
  gender: string
  center_name: string
  classroom_name: string
  course: string
  learning_style: string
  learning_pace: string
  academic_interests: string[]
  preferred_subjects: string[]
  academic_strengths: string[]
  areas_for_improvement: string[]
  // has_disabilities: boolean // Campo no disponible en la base de datos actual
  // accessibility_needs: string[] // Campo no disponible en la base de datos actual
  total_doubloons: number
  performance_level: string
  total_count: number
}

export interface OrientationRiskIndicator {
  student_id: string
  username: string
  display_name: string
  center_name: string
  classroom_name: string
  risk_level: string
  risk_factors: string[]
  days_inactive: number | null
  low_performance: boolean
  incomplete_adventures: number
  failed_attempts_ratio: number
  needs_attention: boolean
  recommended_actions: string[]
  total_count: number
}

export interface OrientationEngagementMetrics {
  center_name: string
  total_students: number
  active_students: number
  engagement_rate: number
  avg_doubloons_per_student: number
  total_adventure_attempts: number
  avg_attempts_per_student: number
  completion_rate: number
  students_by_performance: Record<string, number>
  activity_distribution: Record<string, number>
  risk_distribution: Record<string, number>
}

export interface OrientationComparativeAnalysis {
  entity_name: string
  entity_type: string
  total_students: number
  avg_doubloons: number
  completion_rate: number
  engagement_rate: number
  risk_students_count: number
  ranking_position: number
}

// =====================================
// SERVICIO PRINCIPAL
// =====================================

export class OrientationStatisticsService {
  
  /**
   * Obtiene estadísticas demográficas de estudiantes
   */
  static async getDemographicStats(
    centerId?: string,
    filterStage?: string,
    filterCourse?: string,
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<OrientationDemographicData[]> {
    try {
      const { data, error } = await supabase.rpc('get_orientation_demographic_stats', {
        center_id_param: centerId || null,
        filter_stage: filterStage || null,
        filter_course: filterCourse || null,
        page_size: pageSize,
        page_offset: pageOffset
      })

      if (error) {
        console.error('Error fetching demographic stats:', error)
        throw new Error(`Error al obtener estadísticas demográficas: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('Service error in getDemographicStats:', error)
      throw error
    }
  }

  /**
   * Obtiene progreso académico de estudiantes
   */
  static async getAcademicProgress(
    centerId?: string,
    filterStage?: string,
    filterCourse?: string,
    performanceLevel?: string,
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<OrientationAcademicProgress[]> {
    try {
      const { data, error } = await supabase.rpc('get_orientation_academic_progress', {
        center_id_param: centerId || null,
        filter_stage: filterStage || null,
        filter_course: filterCourse || null,
        performance_level_filter: performanceLevel || null,
        page_size: pageSize,
        page_offset: pageOffset
      })

      if (error) {
        console.error('Error fetching academic progress:', error)
        throw new Error(`Error al obtener progreso académico: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('Service error in getAcademicProgress:', error)
      throw error
    }
  }

  /**
   * Obtiene patrones de actividad de estudiantes
   */
  static async getActivityPatterns(
    centerId?: string,
    dateStart?: string,
    dateEnd?: string,
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<OrientationActivityPattern[]> {
    try {
      const { data, error } = await supabase.rpc('get_orientation_activity_patterns', {
        center_id_param: centerId || null,
        date_start: dateStart || null,
        date_end: dateEnd || null,
        page_size: pageSize,
        page_offset: pageOffset
      })

      if (error) {
        console.error('Error fetching activity patterns:', error)
        throw new Error(`Error al obtener patrones de actividad: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('Service error in getActivityPatterns:', error)
      throw error
    }
  }

  /**
   * Obtiene perfiles detallados de estudiantes
   */
  static async getStudentProfiles(
    centerId?: string,
    filterLearningStyle?: string,
    filterHasDisabilities?: string,
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<OrientationStudentProfile[]> {
    try {
      const { data, error } = await supabase.rpc('get_orientation_student_profiles', {
        center_id_param: centerId || null,
        filter_learning_style: filterLearningStyle || null,
        filter_has_disabilities: filterHasDisabilities || null,
        page_size: pageSize,
        page_offset: pageOffset
      })

      if (error) {
        console.error('Error fetching student profiles:', error)
        throw new Error(`Error al obtener perfiles de estudiantes: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('Service error in getStudentProfiles:', error)
      throw error
    }
  }

  /**
   * Obtiene indicadores de riesgo de estudiantes
   */
  static async getRiskIndicators(
    centerId?: string,
    riskLevel?: string,
    pageSize: number = 50,
    pageOffset: number = 0
  ): Promise<OrientationRiskIndicator[]> {
    try {
      const { data, error } = await supabase.rpc('get_orientation_risk_indicators', {
        center_id_param: centerId || null,
        risk_level_filter: riskLevel || null,
        page_size: pageSize,
        page_offset: pageOffset
      })

      if (error) {
        console.error('Error fetching risk indicators:', error)
        throw new Error(`Error al obtener indicadores de riesgo: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('Service error in getRiskIndicators:', error)
      throw error
    }
  }

  /**
   * Obtiene métricas de engagement
   */
  static async getEngagementMetrics(
    centerId?: string,
    daysPeriod: number = 30
  ): Promise<OrientationEngagementMetrics[]> {
    try {
      const { data, error } = await supabase.rpc('get_orientation_engagement_metrics', {
        center_id_param: centerId || null,
        days_period: daysPeriod
      })

      if (error) {
        console.error('Error fetching engagement metrics:', error)
        throw new Error(`Error al obtener métricas de engagement: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('Service error in getEngagementMetrics:', error)
      throw error
    }
  }

  /**
   * Obtiene análisis comparativo
   */
  static async getComparativeAnalysis(
    centerId?: string,
    comparisonType: string = 'centers'
  ): Promise<OrientationComparativeAnalysis[]> {
    try {
      const { data, error } = await supabase.rpc('get_orientation_comparative_analysis', {
        center_id_param: centerId || null,
        comparison_type: comparisonType
      })

      if (error) {
        console.error('Error fetching comparative analysis:', error)
        throw new Error(`Error al obtener análisis comparativo: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('Service error in getComparativeAnalysis:', error)
      throw error
    }
  }

  // =====================================
  // MÉTODOS AUXILIARES
  // =====================================

  /**
   * Obtiene lista de centros para filtros
   */
  static async getCenters(): Promise<{ id: string; name: string }[]> {
    try {
      const { data, error } = await supabase
        .from('centers')
        .select('id, name')
        .order('name')

      if (error) {
        console.error('Error fetching centers:', error)
        throw new Error(`Error al obtener centros: ${error.message}`)
      }

      return data || []
    } catch (error) {
      console.error('Service error in getCenters:', error)
      throw error
    }
  }

  /**
   * Obtiene lista de etapas educativas para filtros
   */
  static async getEducationalStages(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('classrooms')
        .select('educational_stage')
        .not('educational_stage', 'is', null)

      if (error) {
        console.error('Error fetching educational stages:', error)
        throw new Error(`Error al obtener etapas educativas: ${error.message}`)
      }

      const stages = [...new Set(data?.map(item => item.educational_stage) || [])]
      return stages.sort()
    } catch (error) {
      console.error('Service error in getEducationalStages:', error)
      throw error
    }
  }

  /**
   * Obtiene lista de cursos para filtros
   */
  static async getCourses(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('classrooms')
        .select('course')
        .not('course', 'is', null)

      if (error) {
        console.error('Error fetching courses:', error)
        throw new Error(`Error al obtener cursos: ${error.message}`)
      }

      const courses = [...new Set(data?.map(item => item.course) || [])]
      return courses.sort()
    } catch (error) {
      console.error('Service error in getCourses:', error)
      throw error
    }
  }

  /**
   * Exporta datos a CSV
   */
  static exportToCSV<T extends Record<string, any>>(
    data: T[],
    filename: string,
    columns?: { key: keyof T; label: string }[]
  ): void {
    try {
      if (!data.length) {
        throw new Error('No hay datos para exportar')
      }

      const keys = columns?.map(col => col.key) || Object.keys(data[0]) as (keyof T)[]
      const headers = columns?.map(col => col.label) || keys.map(key => String(key))

      const csvContent = [
        headers.join(','),
        ...data.map(row => 
          keys.map(key => {
            const value = row[key]
            if (Array.isArray(value)) {
              return `"${value.join('; ')}"`
            }
            return `"${String(value || '').replace(/"/g, '""')}"`
          }).join(',')
        )
      ].join('\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      
      link.setAttribute('href', url)
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    } catch (error) {
      console.error('Error exporting to CSV:', error)
      throw error
    }
  }
}
