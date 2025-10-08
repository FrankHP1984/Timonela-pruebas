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
      console.log('🔍 ChatboxService.getChatboxContent called with:', { challengeId, worldId })
      
      // NUEVA LÓGICA: Primero obtener todas las categorías activas
      const categories = await this.getAllCategories()
      console.log('📁 Found categories:', categories.length)
      
      // Luego obtener opciones específicas del contexto para cada categoría
      const categoriesWithOptions = await Promise.all(
        categories.map(async (category) => {
          const options = await this.getOptionsByContext(category.id, challengeId, worldId)
          console.log(`📋 Category "${category.label}" has ${options.length} options`)
          return { ...category, options }
        })
      )

      // Filtrar solo categorías que tienen opciones en este contexto
      const result = categoriesWithOptions.filter(cat => cat.options.length > 0)
      console.log('✅ Final result: categories with options:', result.length)
      
      return result

    } catch (error) {
      console.error('❌ Error in getChatboxContent:', error)
      return []
    }
  }

  /**
   * Obtiene opciones de una categoría específica filtradas por contexto
   * Prioriza opciones específicas del reto, luego las del mundo
   */
  private async getOptionsByContext(categoryId: string, challengeId?: string, worldId?: string): Promise<ChatboxOption[]> {
    const allOptions: ChatboxOption[] = []

    console.log(`🔍 Getting options for category ${categoryId}, challenge: ${challengeId}, world: ${worldId}`)

    // 1. Buscar opciones específicas del reto (si tenemos challengeId)
    if (challengeId) {
      const { data: challengeOptions, error: challengeError } = await supabase
        .from('chatbox_options')
        .select('*')
        .eq('category_id', categoryId)
        .eq('challenge_id', challengeId)
        .is('world_id', null) // Asegurar que es específica del reto
        .eq('active', true)
        .order('order_num', { ascending: true })

      if (!challengeError && challengeOptions) {
        console.log(`📝 Found ${challengeOptions.length} challenge-specific options`)
        allOptions.push(...challengeOptions)
      } else if (challengeError) {
        console.error('Error fetching challenge options:', challengeError)
      }
    }

    // 2. Buscar opciones del mundo (si tenemos worldId)
    if (worldId) {
      const { data: worldOptions, error: worldError } = await supabase
        .from('chatbox_options')
        .select('*')
        .eq('category_id', categoryId)
        .eq('world_id', worldId)
        .is('challenge_id', null) // Asegurar que es específica del mundo
        .eq('active', true)
        .order('order_num', { ascending: true })

      if (!worldError && worldOptions) {
        console.log(`🌍 Found ${worldOptions.length} world-specific options`)
        // Agregar opciones del mundo que no se repitan con las del reto
        const uniqueWorldOptions = worldOptions.filter(worldOption => 
          !allOptions.some(challengeOption => challengeOption.id === worldOption.id)
        )
        allOptions.push(...uniqueWorldOptions)
      } else if (worldError) {
        console.error('Error fetching world options:', worldError)
      }
    }

    // 3. Ordenar todas las opciones por order_num
    const sortedOptions = allOptions.sort((a, b) => a.order_num - b.order_num)
    console.log(`✅ Returning ${sortedOptions.length} total options for category ${categoryId}`)
    
    return sortedOptions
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
}

export const chatboxService = new ChatboxService()
