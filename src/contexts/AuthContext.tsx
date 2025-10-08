import { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react'
import { User } from '@supabase/supabase-js'
import { AuthRepository } from '@/repositories/auth.repository'
import { AdditionalFormsService } from '@/services/additionalForms.service'
import type { Database } from '@/types/supabase'

type Profile = Database['public']['Tables']['profiles']['Row']
type Student = Database['public']['Tables']['students']['Row']
type Admin = Database['public']['Tables']['admins']['Row']
type Superadmin = Database['public']['Tables']['superadmins']['Row']

interface AuthContextType {
  user: User | null
  profile: Profile | null
  studentProfile: Student | null
  adminProfile: Admin | null
  superadminProfile: Superadmin | null
  isLoading: boolean
  isAdditionalFormComplete: boolean | null
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (email: string, password: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  isEmailVerified: () => Promise<boolean>
  createUserProfile: (profile: { 
    name: string; 
    last_name: string; 
    username: string;
    isClassroomMode?: boolean;
    isGroupMode?: boolean;
  }) => Promise<{ error: Error | null }>
  resendConfirmationEmail: (email: string) => Promise<{ error: Error | null }>
  checkAdditionalFormStatus: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [studentProfile, setStudentProfile] = useState<Student | null>(null)
  const [adminProfile, setAdminProfile] = useState<Admin | null>(null)
  const [superadminProfile, setSuperadminProfile] = useState<Superadmin | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAdditionalFormComplete, setIsAdditionalFormComplete] = useState<boolean | null>(null)
  const authRepository = new AuthRepository()
  const additionalFormsService = new AdditionalFormsService()

  useEffect(() => {
    // Initialize auth state
    const initializeAuth = async () => {
      try {
        const { data: sessionData } = await authRepository.getSession()
        const session = sessionData

        if (session?.user) {
          setUser(session.user)
          // Fetch user profile
          const userProfile = await authRepository.getById(session.user.id)
          setProfile(userProfile)

          // If profile exists and is a student, fetch student profile
          if (userProfile?.role === 'student') {
            const { data: studentData } = await authRepository.getStudentById(session.user.id)
            setStudentProfile(studentData)
            
            // Check additional form status for students
            await checkAdditionalFormStatus(session.user.id, userProfile)
          }

          // If profile exists and is a superadmin, fetch superadmin profile
          if (userProfile?.role === 'superadmin') {
            const { data: superadminData } = await authRepository.getSuperadminById(session.user.id)
            setSuperadminProfile(superadminData)
            setIsAdditionalFormComplete(null) // No aplica para superadmins
          }
          // If profile exists and is an admin, fetch admin profile
          if (userProfile?.role === 'admin') {
            const { data: adminData } = await authRepository.getAdminById(session.user.id)
            setAdminProfile(adminData)
            setIsAdditionalFormComplete(null) // No aplica para admins
          }

        }
      } catch (error) {
        console.error('Error initializing auth:', error)
      } finally {
        setIsLoading(false)
      }
    }

    initializeAuth()

    // Track last user ID to prevent unnecessary updates
    let lastUserId: string | null = null

    // Subscribe to auth state changes with debounce
    const { data: authListener } = authRepository.onAuthStateChange((event, session) => {
      console.log('AuthContext: Auth state change detected:', event, session?.user?.id)
      
      // Skip if it's the same user and just a token refresh
      if (session?.user && session.user.id === lastUserId && event === 'SIGNED_IN') {
        console.log('AuthContext: Skipping token refresh for same user')
        return
      }
      
      if (!session?.user) {
        console.log('AuthContext: User signed out, clearing profiles')
        lastUserId = null
        setUser(null)
        setProfile(null)
        setStudentProfile(null)
        setSuperadminProfile(null)
        setAdminProfile(null)
        setIsAdditionalFormComplete(null)
      } else {
        lastUserId = session.user.id
        // Solo actualizar el usuario si es diferente al actual
        setUser(currentUser => {
          if (currentUser?.id !== session.user.id) {
            console.log('AuthContext: New user detected, updating user state')
            return session.user
          }
          console.log('AuthContext: Same user, skipping user state update')
          return currentUser
        })
      }
    })

    return () => {
      authListener?.subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    try {
      const { data: userData, error: signInError } = await authRepository.signIn(email, password)

      if (signInError) return { error: signInError }

      if (userData) {

        // Fetch user profile
        const userProfile = await authRepository.getById(userData.id)
        setProfile(userProfile)

        // If profile exists and is a student, fetch student profile
        if (userProfile?.role === 'student') {
          const { data: studentData } = await authRepository.getStudentById(userData.id)
          setStudentProfile(studentData)
          
          // Check additional form status for students
          await checkAdditionalFormStatus(userData.id, userProfile)
        }

        // If profile exists and is a superadmin, fetch superadmin profile
        if (userProfile?.role === 'superadmin') {
          const { data: superadminData } = await authRepository.getSuperadminById(userData.id)
          setSuperadminProfile(superadminData)
          setIsAdditionalFormComplete(null) // No aplica para superadmins
        }

        // If profile exists and is an admin, fetch admin profile
        if (userProfile?.role === 'admin') {
          const { data: adminData } = await authRepository.getAdminById(userData.id)
          setAdminProfile(adminData)
          setIsAdditionalFormComplete(null) // No aplica para admins
        }
      }

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  const signUp = async (email: string, password: string) => {
    try {
      const { error } = await authRepository.signUp(email, password)
      return { error }
    } catch (error) {
      return { error: error as Error }
    }
  }

  const signOut = useCallback(async () => {
    const { error } = await authRepository.signOut()
    if (!error) {
      setUser(null)
      setProfile(null)
      setStudentProfile(null)
      setSuperadminProfile(null)
      setAdminProfile(null)
      setIsAdditionalFormComplete(null)
    }
  }, [])

  const isEmailVerified = async () => {
    const { data } = await authRepository.isEmailConfirmed()
    return !!data
  }

  const createUserProfile = async (profileData: { 
    name: string; 
    last_name: string; 
    username: string;
    isClassroomMode?: boolean;
    isGroupMode?: boolean;
  }) => {
    if (!user) return { error: new Error('No authenticated user') }

    try {
      await authRepository.registerNewUser(
        user.id,
        profileData.name,
        profileData.last_name,
        profileData.username,
        profileData.isClassroomMode || false,
        profileData.isGroupMode || false
      )

      // Refresh profile after creation
      const newProfile = await authRepository.getById(user.id)
      setProfile(newProfile)

      // If profile is a student, fetch student profile
      if (newProfile?.role === 'student') {
        const { data: studentData } = await authRepository.getStudentById(user.id)
        setStudentProfile(studentData)
        
        // Check additional form status for new students
        await checkAdditionalFormStatus(user.id, newProfile)
      }

      // If profile is a superadmin, fetch superadmin profile
      if (newProfile?.role === 'superadmin') {
        const { data: superadminData } = await authRepository.getSuperadminById(user.id)
        setSuperadminProfile(superadminData)
        setIsAdditionalFormComplete(null) // No aplica para superadmins
      }

      // If profile is an admin, fetch admin profile
      if (newProfile?.role === 'admin') {
        const { data: adminData } = await authRepository.getAdminById(user.id)
        setAdminProfile(adminData)
        setIsAdditionalFormComplete(null) // No aplica para admins
      }

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  const resendConfirmationEmail = async (email: string) => {
    const { error } = await authRepository.resendConfirmationEmail(email)
    return { error }
  }

  const checkAdditionalFormStatus = async (userId?: string, userProfile?: Profile | null) => {
    const targetUserId = userId || user?.id
    const targetProfile = userProfile || profile
    
    if (!targetUserId || !targetProfile || targetProfile.role !== 'student') {
      setIsAdditionalFormComplete(null)
      return
    }

    try {
      const result = await additionalFormsService.isFormComplete(targetUserId)
      
      if (result.error) {
        console.error('Error checking additional form status:', result.error)
        setIsAdditionalFormComplete(false)
        return
      }
      
      setIsAdditionalFormComplete(result.data ?? false)
    } catch (error) {
      console.error('Error checking additional form status:', error)
      setIsAdditionalFormComplete(false)
    }
  }

  const value = useMemo(() => ({
    user,
    profile,
    studentProfile,
    adminProfile,
    superadminProfile,
    isLoading,
    isAdditionalFormComplete,
    signIn,
    signUp,
    signOut,
    isEmailVerified,
    createUserProfile,
    resendConfirmationEmail,
    checkAdditionalFormStatus,
  }), [
    user,
    profile,
    studentProfile,
    adminProfile,
    superadminProfile,
    isLoading,
    isAdditionalFormComplete
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}