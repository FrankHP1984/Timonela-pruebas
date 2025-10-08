import { supabase } from '@/lib/supabase/client'
import type { Database } from '@/types/supabase'

type AdditionalForm = Database['public']['Tables']['additional_forms']['Row']
type AdditionalFormInsert = Database['public']['Tables']['additional_forms']['Insert']
type AdditionalFormUpdate = Database['public']['Tables']['additional_forms']['Update']

export class AdditionalFormsRepository {
  
  /**
   * Obtener formulario adicional por ID de estudiante
   */
  async getByStudentId(studentId: string): Promise<AdditionalForm | null> {
    const { data, error } = await supabase
      .from('additional_forms')
      .select('*')
      .eq('student_id', studentId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No existe el registro
        return null
      }
      throw error
    }

    return data
  }

  /**
   * Crear nuevo formulario adicional
   */
  async create(studentId: string, formData: AdditionalFormInsert): Promise<void> {
    const { error } = await supabase
      .from('additional_forms')
      .insert({
        ...formData,
        student_id: studentId
      })

    if (error) {
      throw error
    }
  }

  /**
   * Actualizar formulario adicional existente
   */
  async update(studentId: string, formData: AdditionalFormUpdate): Promise<void> {
    const { error } = await supabase
      .from('additional_forms')
      .update({
        ...formData,
        updated_at: new Date().toISOString()
      })
      .eq('student_id', studentId)

    if (error) {
      throw error
    }
  }

  /**
   * Eliminar formulario adicional
   */
  async delete(studentId: string): Promise<void> {
    const { error } = await supabase
      .from('additional_forms')
      .delete()
      .eq('student_id', studentId)

    if (error) {
      throw error
    }
  }

  /**
   * Verificar si existe un formulario para el estudiante
   */
  async exists(studentId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('additional_forms')
      .select('student_id')
      .eq('student_id', studentId)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return false
      }
      throw error
    }

    return !!data
  }
}
