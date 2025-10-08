/**
 * Este archivo contiene los tipos generados para la base de datos Supabase.
 * Idealmente, estos tipos deberían generarse automáticamente usando la CLI de Supabase
 * con el comando: supabase gen types typescript --local > src/types/supabase.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {      // Tabla de perfiles de usuario
      profiles: {
        Row: {
          id: string
          name: string
          last_name: string
          role: 'superadmin' | 'student' | 'admin'
          last_login?: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          name: string
          last_name: string
          role: 'superadmin' | 'student' | 'admin'
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          last_name?: string
          role?: 'superadmin' | 'student' | 'admin'
          last_login?: string | null
          created_at?: string
          updated_at?: string
        }
      },// Tabla de estudiantes
      students: {
        Row: {
          id: string
          username: string
          mode: 'classroom' | 'free'
          is_group_account: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          mode: 'classroom' | 'free'
          is_group_account?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          mode?: 'classroom' | 'free'
          is_group_account?: boolean
          created_at?: string
          updated_at?: string
        }
      },// Tabla de superadministradores
      superadmins: {
        Row: {
          id: string
          username: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          created_at?: string
          updated_at?: string
        }
      },
      // Tabla de administradores
      admins: {
        Row: {
          id: string
          username: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          username?: string
          created_at?: string
          updated_at?: string
        }
      },
      // Mantener la tabla users existente para compatibilidad
      users: {
        Row: {
          id: string
          created_at: string
          email: string
          name: string | null
        }
        Insert: {
          id?: string
          created_at?: string
          email: string
          name?: string | null
        }
        Update: {
          id?: string
          created_at?: string
          email?: string
          name?: string | null
        }
      },      // Tabla de centros educativos
      centers: {
        Row: {
          id: string
          name: string
          type: 'publico' | 'concertado' | 'privado'
          locality: string
          province: string
          country: string
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          name: string
          type: 'publico' | 'concertado' | 'privado'
          locality: string
          province: string
          country?: string
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          name?: string
          type?: 'publico' | 'concertado' | 'privado'
          locality?: string
          province?: string
          country?: string
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      },
      // Tabla de aulas
      classrooms: {
        Row: {
          id: string
          center_id: string
          course: string
          group_name: string
          educational_stage: 'eso' | 'bachillerato' | 'fp_basico' | 'fp_medio' | 'fp_superior'
          created_at: string
          updated_at: string
          created_by: string | null
        }
        Insert: {
          id?: string
          center_id: string
          course: string
          group_name: string
          educational_stage: 'eso' | 'bachillerato' | 'fp_basico' | 'fp_medio' | 'fp_superior'
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
        Update: {
          id?: string
          center_id?: string
          course?: string
          group_name?: string
          educational_stage?: 'eso' | 'bachillerato' | 'fp_basico' | 'fp_medio' | 'fp_superior'
          created_at?: string
          updated_at?: string
          created_by?: string | null
        }
      },
      // Tabla de asignación de usuarios a aulas
      classroom_users: {
        Row: {
          id: string
          classroom_id: string
          user_id: string
          user_mode: 'individual' | 'group'
          assigned_at: string
          assigned_by: string | null
        }
        Insert: {
          id?: string
          classroom_id: string
          user_id: string
          user_mode?: 'individual' | 'group'
          assigned_at?: string
          assigned_by?: string | null
        }
        Update: {
          id?: string
          classroom_id?: string
          user_id?: string
          user_mode?: 'individual' | 'group'
          assigned_at?: string
          assigned_by?: string | null
        }      },
      // Tabla de tipos de mecánicas del juego
      mechanic_types: {
        Row: {
          id: string
          name: string
          description: string | null
          supports_questions: boolean
          supports_multimedia: boolean
          allowed_question_types: string[]
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          supports_questions?: boolean
          supports_multimedia?: boolean
          allowed_question_types?: string[]
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          supports_questions?: boolean
          supports_multimedia?: boolean
          allowed_question_types?: string[]
          created_by?: string | null
          created_at?: string
        }
      },
      
      // Tabla de mundos
      worlds: {
        Row: {
          id: string
          name: string
          description: string | null
          menu_image: string | null
          order_num: number
          active: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          menu_image?: string | null
          order_num: number
          active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          menu_image?: string | null
          order_num?: number
          active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      },
      
      // Tabla de aventuras
      adventures: {
        Row: {
          id: string
          world_id: string
          name: string
          description: string | null
          order_num: number
          active: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          world_id: string
          name: string
          description?: string | null
          order_num: number
          active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          world_id?: string
          name?: string
          description?: string | null
          order_num?: number
          active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      },
      
      // Tabla de personajes
      characters: {
        Row: {
          id: string
          name: string
          description: string | null
          avatar_file_path: string | null
          avatar_file_size: number | null
          avatar_file_type: string | null
          text_color: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          avatar_file_path?: string | null
          avatar_file_size?: number | null
          avatar_file_type?: string | null
          text_color?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          avatar_file_path?: string | null
          avatar_file_size?: number | null
          avatar_file_type?: string | null
          text_color?: string | null
          created_by?: string | null
          created_at?: string
        }
      },
      
      // Tabla de retos/challenges
      challenges: {
        Row: {
          id: string
          adventure_id: string
          mechanic_type_id: string
          name: string
          order_num: number
          reward_amount: number
          instructions: string | null
          game_configuration: Json | null
          background_image_url: string | null
          active: boolean
          created_by: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          adventure_id: string
          mechanic_type_id: string
          name: string
          order_num: number
          reward_amount?: number
          instructions?: string | null
          game_configuration?: Json | null
          background_image_url?: string | null
          active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          adventure_id?: string
          mechanic_type_id?: string
          name?: string
          order_num?: number
          reward_amount?: number
          instructions?: string | null
          game_configuration?: Json | null
          background_image_url?: string | null
          active?: boolean
          created_by?: string | null
          created_at?: string
          updated_at?: string
        }
      },
      
      // Tabla de recursos multimedia
      multimedia_resources: {
        Row: {
          id: string
          challenge_id: string
          resource_type: 'video' | 'audio' | 'image'
          url: string
          description: string | null
        }
        Insert: {
          id?: string
          challenge_id: string
          resource_type: 'video' | 'audio' | 'image'
          url: string
          description?: string | null
        }
        Update: {
          id?: string
          challenge_id?: string
          resource_type?: 'video' | 'audio' | 'image'
          url?: string
          description?: string | null
        }
      },
      
      // Tabla de escenas
      scenes: {
        Row: {
          id: string
          challenge_id: string
          scene_type: 'intro' | 'closing'
          name: string | null
          environment_description: string | null
          order_num: number
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          challenge_id: string
          scene_type: 'intro' | 'closing'
          name?: string | null
          environment_description?: string | null
          order_num: number
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          challenge_id?: string
          scene_type?: 'intro' | 'closing'
          name?: string | null
          environment_description?: string | null
          order_num?: number
          created_by?: string | null
          created_at?: string
        }
      },
      
      // Tabla de diálogos
      dialogues: {
        Row: {
          id: string
          scene_id: string
          character_id: string
          emotion: string | null
          context_description: string | null
          text: string
          order_num: number
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          scene_id: string
          character_id: string
          emotion?: string | null
          context_description?: string | null
          text: string
          order_num: number
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          scene_id?: string
          character_id?: string
          emotion?: string | null
          context_description?: string | null
          text?: string
          order_num?: number
          created_by?: string | null
          created_at?: string
        }
      },
      
      // Tabla de preguntas de retos
      challenge_questions: {
        Row: {
          id: string
          challenge_id: string
          question: string
          question_type: 'multiple_choice' | 'drag_drop' | 'open_text' | 'point_click'
          order_num: number
          required: boolean
          configuration: Json | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          challenge_id: string
          question: string
          question_type: 'multiple_choice' | 'drag_drop' | 'open_text' | 'point_click'
          order_num: number
          required?: boolean
          configuration?: Json | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          challenge_id?: string
          question?: string
          question_type?: 'multiple_choice' | 'drag_drop' | 'open_text' | 'point_click'
          order_num?: number
          required?: boolean
          configuration?: Json | null
          created_by?: string | null
          created_at?: string
        }
      },
      
      // Tabla de opciones de respuesta
      answer_options: {
        Row: {
          id: string
          question_id: string
          option_text: string | null
          is_correct: boolean
          order_num: number | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          question_id: string
          option_text?: string | null
          is_correct?: boolean
          order_num?: number | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          question_id?: string
          option_text?: string | null
          is_correct?: boolean
          order_num?: number | null
          created_by?: string | null
          created_at?: string
        }
      },
      
      // Tabla de configuración de aventuras
      adventure_config: {
        Row: {
          id: string
          adventure_id: string
          max_attempts: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          adventure_id: string
          max_attempts?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          adventure_id?: string
          max_attempts?: number | null
          created_at?: string
          updated_at?: string
        }
      },
      
      // Tabla de intentos de aventura por estudiante
      student_adventure_attempts: {
        Row: {
          id: string
          student_id: string
          adventure_id: string
          attempt_number: number
          status: 'in_progress' | 'completed' | 'failed'
          started_at: string
          completed_at: string | null
          score: number | null
        }
        Insert: {
          id?: string
          student_id: string
          adventure_id: string
          attempt_number: number
          status?: 'in_progress' | 'completed' | 'failed'
          started_at?: string
          completed_at?: string | null
          score?: number | null
        }
        Update: {
          id?: string
          student_id?: string
          adventure_id?: string
          attempt_number?: number
          status?: 'in_progress' | 'completed' | 'failed'
          started_at?: string
          completed_at?: string | null
          score?: number | null
        }
      },
      
      // Tabla de formularios adicionales de estudiantes
      additional_forms: {
        Row: {
          student_id: string
          gender: string | null
          abilities: string[] | null
          abilities_other: string | null
          personal_state: string | null
          personal_state_other: string | null
          influence_of_others: string | null
          guidance_needs: string[] | null
          guidance_needs_other: string | null
          interest_topics: string[] | null
          created_at: string
          updated_at: string
        }
        Insert: {
          student_id: string
          gender?: string | null
          abilities?: string[] | null
          abilities_other?: string | null
          personal_state?: string | null
          personal_state_other?: string | null
          influence_of_others?: string | null
          guidance_needs?: string[] | null
          guidance_needs_other?: string | null
          interest_topics?: string[] | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          student_id?: string
          gender?: string | null
          abilities?: string[] | null
          abilities_other?: string | null
          personal_state?: string | null
          personal_state_other?: string | null
          influence_of_others?: string | null
          guidance_needs?: string[] | null
          guidance_needs_other?: string | null
          interest_topics?: string[] | null
          created_at?: string
          updated_at?: string
        }
      },
      // Añade más tablas según sea necesario
    }
    Views: {
      // Define aquí tus vistas si las tienes
    }
    Functions: {
      // Define aquí tus funciones si las tienes
    }
    Enums: {
      // Define aquí tus enumeraciones si las tienes
    }
  }
}