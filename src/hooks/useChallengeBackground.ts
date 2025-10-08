import { ChallengeBackgroundStorageService } from '../lib/supabase/challenge-storage'

/**
 * Hook para obtener la URL del fondo de un reto
 * Centraliza la lógica de conversión de paths a URLs públicas
 */
export const useChallengeBackground = () => {
  /**
   * Convierte el valor de background_image_url a una URL utilizable
   * @param backgroundImageUrl - Path de storage, URL completa, o null
   * @returns URL completa o fallback por defecto
   */
  const getChallengeBackgroundUrl = (backgroundImageUrl: string | null | undefined): string => {
    if (!backgroundImageUrl) return '/bg/conceptArtEspacio.webp'
    
    // Si es una URL completa, usarla directamente
    if (backgroundImageUrl.startsWith('http') || backgroundImageUrl.startsWith('blob:')) {
      return backgroundImageUrl
    }
    
    // Si es un path de storage, generar la URL pública
    return ChallengeBackgroundStorageService.getPublicUrl(backgroundImageUrl)
  }

  return { getChallengeBackgroundUrl }
}
