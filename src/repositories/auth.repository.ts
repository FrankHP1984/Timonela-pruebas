import { supabase } from '@/lib/supabase/client'
import type { Database } from '@/types/supabase'
import { AuthError, Session, User } from '@supabase/supabase-js'
import { IRepository } from './base.repository'

// Tipos para perfiles y roles basados en la definición de la base de datos
type Profile = Database['public']['Tables']['profiles']['Row']
type ProfileUpdate = Database['public']['Tables']['profiles']['Update']
type Student = Database['public']['Tables']['students']['Row']
type Admin = Database['public']['Tables']['admins']['Row']
type SuperAdmin = Database['public']['Tables']['superadmins']['Row']

type AuthResult<T> = {
  data: T | null;
  error: Error | AuthError | null;
}

/**
 * Repositorio para gestionar la autenticación y perfiles de usuario
 * Siguiendo el principio de responsabilidad única (SOLID)
 */
export class AuthRepository implements IRepository<Profile, string> {
  private handleError<T>(error: any, context: string): AuthResult<T> {
    if (error) {
      console.error(`Error in ${context}:`, error)
      return { data: null, error }
    }
    return { data: null, error: null }
  }

  private handleSuccess<T>(data: T | null = null): AuthResult<T> {
    return { data, error: null }
  }

  async getAll(): Promise<Profile[]> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
    
    if (error) return this.handleError<Profile[]>(error, 'getAll').data || []
    
    return data || []
  }

  async getById(id: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single()
    
    return error ? null : data
  }

  async create(profile: Omit<Profile, 'id'>): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .insert([profile])
      .select()
      .single()
    
    if (error) {
      throw new Error(`Error creating profile: ${error.message}`)
    }
    
    return data
  }

  async update(id: string, profile: ProfileUpdate): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .update(profile)
      .eq('id', id)
      .select()
      .single()
    
    return error ? null : data
  }

  async delete(id: string): Promise<boolean> {
    const { error } = await supabase
      .from('profiles')
      .delete()
      .eq('id', id)
    
    return !error
  }

  // Métodos específicos de autenticación
  async getStudentById(id: string): Promise<AuthResult<Student>> {
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .eq('id', id)
      .single()
    
    return error ? this.handleError(error, 'getStudentById') : this.handleSuccess(data)
  }

  async getAdminById(id: string): Promise<AuthResult<Admin>> {
    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .eq('id', id)
      .single()
    
    return error ? this.handleError(error, 'getAdminById') : this.handleSuccess(data)
  }
  async getSuperadminById(id: string): Promise<AuthResult<SuperAdmin>> {
    const { data, error } = await supabase
      .from('superadmins')
      .select('*')
      .eq('id', id)
      .single()
    
    return error ? this.handleError(error, 'getSuperadminById') : this.handleSuccess(data)
  }

  // Ya no necesitamos updateLastLogin porque usaremos last_sign_in_at de auth.users

  async signUp(email: string, password: string): Promise<AuthResult<User>> {

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${import.meta.env.VITE_PUBLIC_URL}/registration-success?verified=true&fromEmail=${email}`
      }
    })
    
    return error ? this.handleError(error, 'signUp') : this.handleSuccess(data?.user)
  }

  async signIn(email: string, password: string): Promise<AuthResult<User>> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    
    return error ? this.handleError(error, 'signIn') : this.handleSuccess(data?.user)
  }

  async resendConfirmationEmail(email: string): Promise<AuthResult<void>> {

    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email,
      options: {
        emailRedirectTo: `${import.meta.env.VITE_PUBLIC_URL}/registration-success?verified=true&fromEmail=${email}`
      }
    })
    
    return error ? this.handleError(error, 'resendConfirmationEmail') : this.handleSuccess()
  }

  async signOut(): Promise<AuthResult<void>> {
    const { error } = await supabase.auth.signOut()
    return error ? this.handleError(error, 'signOut') : this.handleSuccess()
  }

  async getSession(): Promise<AuthResult<Session>> {
    const { data, error } = await supabase.auth.getSession()
    return error ? this.handleError(error, 'getSession') : this.handleSuccess(data?.session)
  }

  async isEmailConfirmed(): Promise<AuthResult<boolean>> {
    const { data, error } = await supabase.auth.getSession()
    
    if (error || !data.session) {
      return this.handleError(error || new Error('No session'), 'isEmailConfirmed')
    }
    // En Supabase, si email_confirmed_at existe, significa que el correo está verificado
    return this.handleSuccess(data.session.user.email_confirmed_at != null)
  }

  onAuthStateChange(callback: (event: string, session: Session | null) => void) {
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session)
    })
  }

  async resetPasswordForEmail(email: string, redirectTo?: string): Promise<AuthResult<void>> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectTo || `${import.meta.env.VITE_PUBLIC_URL}/reset-password`,
    })
    
    return error ? this.handleError(error, 'resetPasswordForEmail') : this.handleSuccess()
  }

  async updatePassword(password: string): Promise<AuthResult<void>> {
    const { error } = await supabase.auth.updateUser({
      password: password
    })
    
    return error ? this.handleError(error, 'updatePassword') : this.handleSuccess()
  }
  async registerNewUser(
    userId: string,
    name: string,
    lastName: string,
    username: string,
    isClassroomMode: boolean = false,
    isGroupMode: boolean = false
  ): Promise<AuthResult<void>> {
    const { error } = await supabase
      .rpc('register_new_user', {
        user_id: userId,
        user_name: name,
        user_last_name: lastName,
        user_username: username,
        is_classroom_mode: isClassroomMode,
        is_group_mode: isGroupMode
      })

    return error ? this.handleError(error, 'registerNewUser') : this.handleSuccess()
  }
}