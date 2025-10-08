import { supabase } from '@/lib/supabase/client'
import { BaseRepository } from './base.repository'
import { MechanicType } from '@/types/game-content'

export interface MechanicTypesResult<T> {
  data?: T
  error?: string
}

/**
 * Repositorio para la gestión de tipos de mecánicas
 * Siguiendo el principio de responsabilidad única (SOLID)
 */
export class MechanicTypesRepository extends BaseRepository {
  
  async getAllMechanicTypes(): Promise<MechanicTypesResult<MechanicType[]>> {
    try {
      const { data, error } = await supabase
        .from('mechanic_types')
        .select('*')
        .order('name')

      if (error) throw error
      return { data: data as MechanicType[] }
    } catch (error) {
      return this.handleMechanicTypesError(error, 'getAllMechanicTypes')
    }
  }

  async getMechanicTypeById(id: string): Promise<MechanicTypesResult<MechanicType>> {
    try {
      const { data, error } = await supabase
        .from('mechanic_types')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error
      return { data: data as MechanicType }
    } catch (error) {
      return this.handleMechanicTypesError(error, 'getMechanicTypeById')
    }
  }

  private handleMechanicTypesError(error: any, operation: string): MechanicTypesResult<never> {
    console.error(`Error en ${operation}:`, error)
    return {
      error: error.message || `Error en la operación ${operation}`
    }
  }
}
