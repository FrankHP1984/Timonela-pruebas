import { MechanicTypesRepository } from '@/repositories/mechanic-types.repository'
import { MechanicType } from '@/types/game-content'

export interface ServiceResult<T> {
  data?: T | null
  error?: string | null
}

/**
 * Servicio para la gestión de tipos de mecánicas
 * Actúa como intermediario entre el repositorio y los componentes
 * Siguiendo el principio de segregación de interfaces (SOLID)
 */
export class MechanicTypesService {
  private mechanicTypesRepository: MechanicTypesRepository

  constructor() {
    this.mechanicTypesRepository = new MechanicTypesRepository()
  }

  async getAllMechanicTypes(): Promise<ServiceResult<MechanicType[]>> {
    try {
      const result = await this.mechanicTypesRepository.getAllMechanicTypes()
      
      if (result.error) {
        return { error: result.error }
      }

      return { data: result.data || [] }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getAllMechanicTypes').message }
    }
  }

  async getMechanicTypeById(id: string): Promise<ServiceResult<MechanicType>> {
    try {
      const result = await this.mechanicTypesRepository.getMechanicTypeById(id)
      
      if (result.error) {
        return { error: result.error }
      }

      if (!result.data) {
        return { error: 'Tipo de mecánica no encontrado' }
      }

      return { data: result.data }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getMechanicTypeById').message }
    }
  }

  private handleRepositoryError(error: any, context: string): Error {
    if (error instanceof Error) {
      return error
    }
    return new Error(`Error en ${context}: ${error?.message || 'Error desconocido'}`)
  }
}
