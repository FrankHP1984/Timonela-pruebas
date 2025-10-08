import { AdditionalFormsRepository } from '@/repositories/additionalForms.repository'
import type { Database } from '@/types/supabase'

type AdditionalForm = Database['public']['Tables']['additional_forms']['Row']
type AdditionalFormUpdate = Database['public']['Tables']['additional_forms']['Update']

type ServiceResult<T> = {
  data?: T | null
  error?: Error
}

export interface AdditionalFormData {
  // Paso 1: Identidad personal
  gender?: string
  
  // Paso 2: Habilidades y estado personal
  abilities?: string[]
  abilities_other?: string
  personal_state?: string
  personal_state_other?: string
  
  // Paso 3: Orientación y toma de decisiones  
  influence_of_others?: string
  guidance_needs?: string[]
  guidance_needs_other?: string
  
  // Paso 4: Temas de interés
  interest_topics?: string[]
}

/**
 * Servicio para gestionar formularios adicionales de estudiantes
 */
export class AdditionalFormsService {
  private additionalFormsRepository: AdditionalFormsRepository

  constructor() {
    this.additionalFormsRepository = new AdditionalFormsRepository()
  }

  /**
   * Obtener formulario adicional por ID de estudiante
   */
  async getAdditionalForm(studentId: string): Promise<ServiceResult<AdditionalForm | null>> {
    try {
      const data = await this.additionalFormsRepository.getByStudentId(studentId)
      return { data }
    } catch (error) {
      return { 
        error: new Error(`Error al obtener formulario adicional: ${error instanceof Error ? error.message : 'Error desconocido'}`) 
      }
    }
  }

  /**
   * Crear o actualizar formulario adicional
   */
  async saveAdditionalForm(
    studentId: string, 
    formData: AdditionalFormUpdate
  ): Promise<ServiceResult<void>> {
    try {
      // Verificar si ya existe un formulario
      const existing = await this.additionalFormsRepository.getByStudentId(studentId)
      
      if (existing) {
        // Actualizar formulario existente
        await this.additionalFormsRepository.update(studentId, formData)
      } else {
        // Crear nuevo formulario - asegurar que student_id esté incluido
        const insertData = {
          ...formData,
          student_id: studentId
        }
        await this.additionalFormsRepository.create(studentId, insertData)
      }
      
      return { data: undefined }
    } catch (error) {
      return { 
        error: new Error(`Error al guardar formulario adicional: ${error instanceof Error ? error.message : 'Error desconocido'}`) 
      }
    }
  }

  /**
   * Verificar si el formulario adicional está completo
   */
  async isFormComplete(studentId: string): Promise<ServiceResult<boolean>> {
    try {
      const data = await this.additionalFormsRepository.getByStudentId(studentId)
      
      if (!data) {
        return { data: false }
      }

      // Verificar campos obligatorios mínimos
      const isComplete = !!(
        data.gender &&
        data.abilities && data.abilities.length > 0 &&
        data.personal_state &&
        data.influence_of_others &&
        data.guidance_needs && data.guidance_needs.length > 0 &&
        data.interest_topics && data.interest_topics.length > 0
      )

      return { data: isComplete }
    } catch (error) {
      return { 
        error: new Error(`Error al verificar completitud del formulario: ${error instanceof Error ? error.message : 'Error desconocido'}`) 
      }
    }
  }

  /**
   * Guardar progreso parcial del formulario
   */
  async savePartialProgress(
    studentId: string, 
    stepData: Partial<AdditionalFormUpdate>
  ): Promise<ServiceResult<void>> {
    try {
      // Obtener datos existentes
      const existing = await this.additionalFormsRepository.getByStudentId(studentId)
      
      // Combinar datos existentes con nuevos datos
      const mergedData: AdditionalFormUpdate = {
        ...existing,
        ...stepData
      }

      return await this.saveAdditionalForm(studentId, mergedData)
    } catch (error) {
      return { 
        error: new Error(`Error al guardar progreso parcial: ${error instanceof Error ? error.message : 'Error desconocido'}`) 
      }
    }
  }

  /**
   * Obtener opciones disponibles para cada campo
   */
  getFieldOptions() {
    return {
      gender: ['Masculino', 'Femenino', 'Otro / Prefiero no contestar'],
      
      abilities: ['Creativo', 'Resolutivo', 'Trabajo en equipo', 'Práctico', 'Teórico'],
      
      personal_state: ['Motivado', 'Desorientado', 'Estresado', 'Indiferente'],
      
      influence_of_others: ['Mucho', 'Poco', 'Nada'],
      
      guidance_needs: [
        'Información para elegir estudios',
        'Conocerme mejor', 
        'Elegir itinerarios',
        'Ayuda prelaboral o profesional',
        'Relacionarme con los demás'
      ],
      
      interest_topics: [
        'Orientación profesional / Estudios posteriores',
        'Acoso escolar',
        'Adicciones a las tecnologías',
        'Dinámicas de cohesión grupal',
        'Consumo de sustancias (alcohol, tabaco, drogas)',
        'Habilidades sociales',
        'Adicciones al juego online',
        'Autoconocimiento / Autoestima',
        'Inteligencia artificial: uso y abuso',
        'Educación y gestión emocional',
        'Viaje al mar de las emociones',
        'Mindfulness',
        'Prevención del suicidio',
        'Búsqueda de empleo',
        'Economía personal',
        'Trastornos alimenticios',
        'Técnicas y hábitos de estudio',
        'La isla de las técnicas de estudio',
        'Estrategias de aprendizaje',
        'Homofobia',
        'Emprendimiento',
        'Sexualidad y salud sexual',
        'Violencia de género',
        'Diversidad cultural y étnica',
        'Racismo y xenofobia',
        'Competencias interculturales'
      ]
    }
  }
}
