import { UserManagementRepository } from '@/repositories/user-management.repository'

type ServiceResult<T> = {
  data?: T | null
  error: Error | null
}

/**
 * Servicio para la gestión de usuarios
 * Actúa como intermediario entre el repositorio y los componentes
 * Siguiendo el principio de segregación de interfaces (SOLID)
 */
export class UserManagementService {
  private userManagementRepository: UserManagementRepository

  constructor() {
    this.userManagementRepository = new UserManagementRepository()
  }

  private handleRepositoryError(error: any, context: string): Error {
    console.error(`Error in ${context}:`, error)
    return error instanceof Error ? error : new Error(`Error desconocido en ${context}`)
  }

  async getUsersByPage(page: number, pageSize: number, searchTerm: string | null = null): Promise<ServiceResult<any[]>> {
    try {
      const result = await this.userManagementRepository.getUsersByPage(page, pageSize, searchTerm)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'getUsersByPage') }
    }  }
  async changeUserRole(userId: string, newRole: 'superadmin' | 'admin' | 'student', newUsername: string): Promise<ServiceResult<void>> {
    try {
      const result = await this.userManagementRepository.changeUserRole(userId, newRole, newUsername)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'changeUserRole') }
    }
  }

  async changeStudentMode(studentId: string, isClassroomMode: boolean, isGroupMode: boolean = false): Promise<ServiceResult<void>> {
    try {
      const result = await this.userManagementRepository.changeStudentMode(studentId, isClassroomMode, isGroupMode)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'changeStudentMode') }
    }
  }
}