import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/supabase'

// Estas variables de entorno deben configurarse en un archivo .env
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Creamos y exportamos el cliente de Supabase
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)