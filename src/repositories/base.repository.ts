/**
 * Repositorio base que define las operaciones comunes para todos los repositorios
 * Siguiendo el principio de inversión de dependencias (SOLID)
 */

export interface IRepository<T, K> {
  getAll(): Promise<T[]>
  getById(id: K): Promise<T | null>
  create(item: Omit<T, 'id'>): Promise<T>
  update(id: K, item: Partial<T>): Promise<T | null>
  delete(id: K): Promise<boolean>
}

/**
 * Clase base abstracta que proporciona funcionalidades comunes para todos los repositorios
 */
export abstract class BaseRepository {
  /**
   * Maneja errores de manera consistente en todos los repositorios
   */
  protected handleError(error: any, operation: string): { error: string } {
    console.error(`Error en ${operation}:`, error)
    return {
      error: error.message || `Error en la operación ${operation}`
    }
  }

  /**
   * Obtiene el usuario actual autenticado
   */
  protected async getCurrentUser() {
    const { supabase } = await import('../lib/supabase/client')
    const { data: { user } } = await supabase.auth.getUser()
    return user
  }
}