import { supabase } from '@/lib/supabase/client'
import { IRepository } from './base.repository'

type User = {
  id: string
  name: string
  last_name: string
  role: 'superadmin' | 'admin' | 'student'
  username: string
  created_at: string
  updated_at: string
}

type UserManagementResult<T> = {
  data: T | null
  error: Error | null
}

/**
 * Repositorio para la gestión de usuarios
 * Siguiendo el principio de responsabilidad única (SOLID)
 */
export class UserManagementRepository implements IRepository<User, string> {
  private handleError<T>(error: any, context: string): UserManagementResult<T> {
    if (error) {
      console.error(`Error in ${context}:`, error)
      return { data: null, error }
    }
    return { data: null, error: null }
  }

  private handleSuccess<T>(data: T | null = null): UserManagementResult<T> {
    return { data, error: null }
  }

  async getAll(): Promise<User[]> {
    const { data, error } = await supabase.rpc('get_user_management')
    if (error) return []
    return data || []
  }

  async getById(id: string): Promise<User | null> {
    const { data, error } = await supabase.rpc('get_user_management')
    if (error) return null
    return data?.find((user: User) => user.id === id) || null
  }

  async getUsersByPage(page: number, pageSize: number, searchTerm: string | null): Promise<UserManagementResult<User[]>> {
    try {
      const { data, error } = await supabase.rpc('get_user_management', {
        search_term: searchTerm,
        page,
        page_size: pageSize
      })

      if (error) throw error
      return this.handleSuccess(data || [])
    } catch (error) {
      return this.handleError(error, 'getUsersByPage')
    }
  }
  async changeUserRole(userId: string, newRole: 'superadmin' | 'admin' | 'student', newUsername: string): Promise<UserManagementResult<void>> {
    try {
      const { error } = await supabase.rpc('change_user_role', {
        target_user_id: userId,
        new_role: newRole,
        new_username: newUsername
      })

      if (error) throw error
      return this.handleSuccess()
    } catch (error) {
      return this.handleError(error, 'changeUserRole')
    }
  }

  async changeStudentMode(studentId: string, isClassroomMode: boolean, isGroupMode: boolean = false): Promise<UserManagementResult<void>> {
    try {
      const { error } = await supabase.rpc('change_student_mode', {
        target_student_id: studentId,
        is_classroom_mode: isClassroomMode,
        is_group_mode: isGroupMode
      })

      if (error) throw error
      return this.handleSuccess()
    } catch (error) {
      return this.handleError(error, 'changeStudentMode')
    }
  }

  // Estos métodos son requeridos por la interfaz IRepository pero no se usan en este contexto
  async create(): Promise<User> {
    throw new Error('Method not implemented.')
  }

  async update(): Promise<User | null> {
    throw new Error('Method not implemented.')
  }

  async delete(): Promise<boolean> {
    throw new Error('Method not implemented.')
  }
}