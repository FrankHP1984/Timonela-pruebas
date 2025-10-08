import { supabase } from '../lib/supabase/client'

// Interfaces para la nueva estructura optimizada
export interface ChatboxCategory {
  id: string
  label: string
  description?: string
  order_num: number
  active: boolean
  created_at?: string
  updated_at?: string
}

export interface ChatboxOption {
  id: string
  category_id: string
  challenge_id?: string
  world_id?: string
  question: string
  answer: string
  order_num: number
  active: boolean
  created_at?: string
  updated_at?: string
}

export interface ChatboxCategoryWithOptions extends ChatboxCategory {
  options: ChatboxOption[]
}

export interface ChatboxInteraction {
  id?: string
  challenge_id?: string
  world_id?: string
  category_id?: string
  option_id?: string
  user_id?: string
  interaction_type: 'chatbox_opened' | 'category_selected' | 'option_selected' | 'help_requested'
  interaction_time?: string
  session_id?: string
}

export interface ChatboxFilters {
  challengeId?: string
  worldId?: string
  active?: boolean
}

/**
 * Servicio para la gestión del chatbox conversacional mejorado
 * Nuevo enfoque: Categories como agrupadores, Options específicas por contexto
 */
export class ChatboxService {
  
  /**
   * Obtiene las categorías con opciones para un contexto específico (reto o mundo)
   */
  async getChatboxContent(challengeId?: string, worldId?: string): Promise<ChatboxCategoryWithOptions[]> {
    try {
      // NUEVA LÓGICA: Primero obtener todas las categorías activas
      const categories = await this.getAllCategories()
      
      // Luego obtener opciones específicas del contexto para cada categoría
      const categoriesWithOptions = await Promise.all(
        categories.map(async (category) => {
          const options = await this.getOptionsByContext(category.id, challengeId, worldId)
          return { ...category, options }
        })
      )

      // Filtrar solo categorías que tienen opciones en este contexto
      return categoriesWithOptions.filter(cat => cat.options.length > 0)

    } catch (error) {
      console.error('Error in getChatboxContent:', error)
      return []
    }
  }

  /**
   * Obtiene opciones de una categoría específica filtradas por contexto
   */
  private async getOptionsByContext(categoryId: string, challengeId?: string, worldId?: string): Promise<ChatboxOption[]> {
    let query = supabase
      .from('chatbox_options')
      .select('*')
      .eq('category_id', categoryId)
      .eq('active', true)

    // Filtrar por contexto específico
    if (challengeId) {
      query = query.eq('challenge_id', challengeId)
    } else if (worldId) {
      query = query.eq('world_id', worldId)
    }

    const { data, error } = await query.order('order_num', { ascending: true })

    if (error) {
      console.error('Error fetching options by context:', error)
      return []
    }

    return data || []
  }

  /**
   * Obtiene todas las categorías activas (sin filtro de contexto)
   */
  async getAllCategories(): Promise<ChatboxCategory[]> {
    const { data, error } = await supabase
      .from('chatbox_categories')
      .select('*')
      .eq('active', true)
      .order('order_num', { ascending: true })

    if (error) {
      console.error('Error fetching categories:', error)
      return []
    }

    return data || []
  }

  /**
   * Obtiene todas las opciones de una categoría específica
   */
  async getAllOptions(categoryId?: string, challengeId?: string, worldId?: string): Promise<ChatboxOption[]> {
    let query = supabase
      .from('chatbox_options')
      .select('*')

    if (categoryId) {
      query = query.eq('category_id', categoryId)
    }

    if (challengeId) {
      query = query.eq('challenge_id', challengeId)
    } else if (worldId) {
      query = query.eq('world_id', worldId)
    }

    const { data, error } = await query
      .eq('active', true)
      .order('order_num', { ascending: true })

    if (error) {
      console.error('Error fetching options:', error)
      return []
    }

    return data || []
  }

  /**
   * Obtiene categorías con opciones filtradas por contexto - MÉTODO PRINCIPAL PARA ADMIN
   */
  async getAllCategoriesWithOptions(filters?: ChatboxFilters): Promise<ChatboxCategoryWithOptions[]> {
    try {
      // Obtener todas las categorías
      const categories = await this.getAllCategories()
      
      // Para cada categoría, obtener las opciones del contexto especificado
      const categoriesWithOptions = await Promise.all(
        categories.map(async (category) => {
          const options = await this.getOptionsByContext(
            category.id, 
            filters?.challengeId, 
            filters?.worldId
          )
          return { ...category, options }
        })
      )

      return categoriesWithOptions

    } catch (error) {
      console.error('Error in getAllCategoriesWithOptions:', error)
      return []
    }
  }

  // === CRUD PARA CATEGORÍAS ===

  /**
   * Crea una nueva categoría
   */
  async createCategory(category: Omit<ChatboxCategory, 'id' | 'created_at' | 'updated_at'>): Promise<ChatboxCategory | null> {
    try {
      const { data, error } = await supabase
        .from('chatbox_categories')
        .insert({
          ...category,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (error) {
        console.error('Error creating category:', error)
        return null
      }

      return data
    } catch (error) {
      console.error('Error in createCategory:', error)
      return null
    }
  }

  /**
   * Actualiza una categoría
   */
  async updateCategory(id: string, updates: Partial<ChatboxCategory>): Promise<ChatboxCategory | null> {
    try {
      const { data, error } = await supabase
        .from('chatbox_categories')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        console.error('Error updating category:', error)
        return null
      }

      return data
    } catch (error) {
      console.error('Error in updateCategory:', error)
      return null
    }
  }

  /**
   * Elimina una categoría
   */
  async deleteCategory(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('chatbox_categories')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Error deleting category:', error)
        return false
      }

      return true
    } catch (error) {
      console.error('Error in deleteCategory:', error)
      return false
    }
  }

  // === CRUD PARA OPCIONES ===

  /**
   * Crea una nueva opción
   */
  async createOption(option: Omit<ChatboxOption, 'id' | 'created_at' | 'updated_at'>): Promise<ChatboxOption | null> {
    try {
      const { data, error } = await supabase
        .from('chatbox_options')
        .insert({
          ...option,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select()
        .single()

      if (error) {
        console.error('Error creating option:', error)
        return null
      }

      return data
    } catch (error) {
      console.error('Error in createOption:', error)
      return null
    }
  }

  /**
   * Actualiza una opción
   */
  async updateOption(id: string, updates: Partial<ChatboxOption>): Promise<ChatboxOption | null> {
    try {
      const { data, error } = await supabase
        .from('chatbox_options')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single()

      if (error) {
        console.error('Error updating option:', error)
        return null
      }

      return data
    } catch (error) {
      console.error('Error in updateOption:', error)
      return null
    }
  }

  /**
   * Elimina una opción
   */
  async deleteOption(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('chatbox_options')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('Error deleting option:', error)
        return false
      }

      return true
    } catch (error) {
      console.error('Error in deleteOption:', error)
      return false
    }
  }

  // === ESTADÍSTICAS ===

  /**
   * Obtiene estadísticas del chatbox
   */
  async getChatboxStats(): Promise<{
    totalCategories: number
    totalOptions: number
    activeOptions: number
    totalInteractionsToday: number
    totalInteractionsWeek: number
    totalInteractionsMonth: number
    categoriesWithMostUsage: Array<{ label: string; count: number }>
    optionsWithMostUsage: Array<{ question: string; count: number }>
  }> {
    try {
      // Obtener estadísticas básicas
      const [categoriesResult, optionsResult, activeOptionsResult] = await Promise.all([
        supabase.from('chatbox_categories').select('id', { count: 'exact' }),
        supabase.from('chatbox_options').select('id', { count: 'exact' }),
        supabase.from('chatbox_options').select('id', { count: 'exact' }).eq('active', true)
      ])

      const today = new Date()
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)

      // Obtener interacciones por período
      const [todayResult, weekResult, monthResult] = await Promise.all([
        supabase.from('chatbox_interactions')
          .select('id', { count: 'exact' })
          .gte('interaction_time', today.toISOString().split('T')[0]),
        supabase.from('chatbox_interactions')
          .select('id', { count: 'exact' })
          .gte('interaction_time', weekAgo.toISOString()),
        supabase.from('chatbox_interactions')
          .select('id', { count: 'exact' })
          .gte('interaction_time', monthAgo.toISOString())
      ])

      return {
        totalCategories: categoriesResult.count || 0,
        totalOptions: optionsResult.count || 0,
        activeOptions: activeOptionsResult.count || 0,
        totalInteractionsToday: todayResult.count || 0,
        totalInteractionsWeek: weekResult.count || 0,
        totalInteractionsMonth: monthResult.count || 0,
        categoriesWithMostUsage: [], // TODO: Implementar consulta compleja
        optionsWithMostUsage: [] // TODO: Implementar consulta compleja
      }
    } catch (error) {
      console.error('Error getting chatbox stats:', error)
      return {
        totalCategories: 0,
        totalOptions: 0,
        activeOptions: 0,
        totalInteractionsToday: 0,
        totalInteractionsWeek: 0,
        totalInteractionsMonth: 0,
        categoriesWithMostUsage: [],
        optionsWithMostUsage: []
      }
    }
  }

  // === LOGGING DE INTERACCIONES ===

  /**
   * Registra una interacción genérica
   */
  async logInteraction(interaction: Omit<ChatboxInteraction, 'id' | 'interaction_time'>): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('chatbox_interactions')
        .insert({
          ...interaction,
          interaction_time: new Date().toISOString()
        })

      if (error) {
        console.error('Error logging interaction:', error)
        return false
      }

      return true
    } catch (error) {
      console.error('Error in logInteraction:', error)
      return false
    }
  }

  /**
   * Registra apertura del chatbox
   */
  async logChatboxOpened(challengeId?: string, worldId?: string, userId?: string, sessionId?: string): Promise<boolean> {
    return this.logInteraction({
      challenge_id: challengeId,
      world_id: worldId,
      user_id: userId,
      interaction_type: 'chatbox_opened',
      session_id: sessionId
    })
  }

  /**
   * Registra selección de categoría
   */
  async logCategorySelected(categoryId: string, challengeId?: string, worldId?: string, userId?: string, sessionId?: string): Promise<boolean> {
    return this.logInteraction({
      challenge_id: challengeId,
      world_id: worldId,
      category_id: categoryId,
      user_id: userId,
      interaction_type: 'category_selected',
      session_id: sessionId
    })
  }

  /**
   * Registra selección de opción
   */
  async logOptionSelected(optionId: string, categoryId: string, challengeId?: string, worldId?: string, userId?: string, sessionId?: string): Promise<boolean> {
    return this.logInteraction({
      challenge_id: challengeId,
      world_id: worldId,
      category_id: categoryId,
      option_id: optionId,
      user_id: userId,
      interaction_type: 'option_selected',
      session_id: sessionId
    })
  }

  /**
   * Registra solicitud de ayuda
   */
  async logHelpRequested(challengeId?: string, worldId?: string, userId?: string, sessionId?: string): Promise<boolean> {
    return this.logInteraction({
      challenge_id: challengeId,
      world_id: worldId,
      user_id: userId,
      interaction_type: 'help_requested',
      session_id: sessionId
    })
  }
}

export const chatboxService = new ChatboxService()
