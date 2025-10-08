/**
 * Configuración para Supabase
 * Este archivo centraliza la configuración relacionada con Supabase
 * siguiendo el principio de responsabilidad única (SOLID)
 */

// Configuración del cliente de Supabase
export const supabaseConfig = {
  url: import.meta.env.VITE_SUPABASE_URL as string,
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  // Otras configuraciones relacionadas con Supabase pueden ir aquí
}

// Validación básica de la configuración
if (!supabaseConfig.url || !supabaseConfig.anonKey) {
  console.warn(
    'Las variables de entorno para Supabase no están configuradas correctamente.\n' +
    'Asegúrate de crear un archivo .env con las siguientes variables:\n' +
    'VITE_SUPABASE_URL=tu_url_de_supabase\n' +
    'VITE_SUPABASE_ANON_KEY=tu_clave_anon_de_supabase'
  )
}