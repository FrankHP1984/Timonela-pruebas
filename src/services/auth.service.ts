import { AuthRepository } from '@/repositories/auth.repository'
import { AuthError, User } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase'

type Profile = Database['public']['Tables']['profiles']['Row']
type ProfileUpdate = Database['public']['Tables']['profiles']['Update']
type Student = Database['public']['Tables']['students']['Row']

type ServiceResult<T> = {
  data?: T | null
  error: Error | AuthError | null
}

/**
 * Servicio para gestionar la autenticación y perfiles de usuario
 * Actúa como intermediario entre los repositorios y los componentes/contextos
 * Siguiendo el principio de segregación de interfaces (SOLID)
 */
export class AuthService {
  private authRepository: AuthRepository

  constructor() {
    this.authRepository = new AuthRepository()
  }

  private handleRepositoryError(error: any, context: string): Error {
    console.error(`Error in ${context}:`, error)
    return error instanceof Error ? error : new Error(`Error desconocido en ${context}`)
  }

  async signUp(email: string, password: string): Promise<ServiceResult<User>> {
    try {
      const result = await this.authRepository.signUp(email, password)
      return { data: result.data, error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'signUp') }
    }
  }

  async isEmailVerified(): Promise<boolean> {
    try {
      const result = await this.authRepository.isEmailConfirmed()
      return result.data || false
    } catch (err) {
      console.error('Error al verificar estado del email:', err)
      return false
    }
  }

  async createUserProfile(userData: {
    name: string
    last_name: string
    username?: string
  }): Promise<ServiceResult<void>> {
    try {
      const { data:session } = await this.authRepository.getSession()
      if (!session?.user) {
        return { error: new Error('Debes iniciar sesión para crear tu perfil') }
      }

      if (!userData.username) {
        return { error: new Error('El nombre de usuario es requerido') }
      }

      const result = await this.authRepository.registerNewUser(
        session.user.id,
        userData.name,
        userData.last_name,
        userData.username
      )

      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'createUserProfile') }
    }
  }

  async signIn(email: string, password: string): Promise<ServiceResult<void>> {
    try {
      const result = await this.authRepository.signIn(email, password)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'signIn') }
    }
  }

  async signOut(): Promise<ServiceResult<void>> {
    try {
      const result = await this.authRepository.signOut()
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'signOut') }
    }
  }

  async resendConfirmationEmail(email: string): Promise<ServiceResult<void>> {
    try {
      const result = await this.authRepository.resendConfirmationEmail(email)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'resendConfirmationEmail') }
    }
  }

  async getProfileById(id: string): Promise<Profile | null> {
    return await this.authRepository.getById(id)
  }

  async getStudentById(id: string): Promise<Student | null> {
    const result = await this.authRepository.getStudentById(id)
    return result.data
  }

  async updateProfile(id: string, profileData: ProfileUpdate): Promise<Profile | null> {
    return await this.authRepository.update(id, profileData)
  }

  // Ya no necesitamos updateLastLogin porque usaremos last_sign_in_at de auth.users

  async getSession() {
    return await this.authRepository.getSession()
  }

  async resetPasswordForEmail(email: string, redirectTo?: string): Promise<ServiceResult<void>> {
    try {
      const result = await this.authRepository.resetPasswordForEmail(email, redirectTo)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'resetPasswordForEmail') }
    }
  }

  async updatePassword(password: string): Promise<ServiceResult<void>> {
    try {
      const result = await this.authRepository.updatePassword(password)
      return { error: result.error }
    } catch (err) {
      return { error: this.handleRepositoryError(err, 'updatePassword') }
    }
  }

  onAuthStateChange(callback: Function) {
    return this.authRepository.onAuthStateChange((event: string, session: any) => callback(event, session))
  }
}