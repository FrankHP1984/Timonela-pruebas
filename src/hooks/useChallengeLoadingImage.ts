import { LoadingImageStorageService } from '@/lib/supabase/loading-image-storage'

/**
 * Hook para manejar imágenes de loading de retos
 */
export const useChallengeLoadingImage = () => {
  /**
   * Obtiene la URL de la imagen de loading del reto
   * @param loadingImageUrl - URL o path de la imagen de loading
   * @returns URL completa para usar como fondo
   */
  const getChallengeLoadingImageUrl = (loadingImageUrl: string | null): string => {
    if (!loadingImageUrl) {
      // Fallback a imagen por defecto cuando no hay loading image
      return '/bg/conceptArtEspacio.webp'
    }
    
    // Si es una URL blob: (temporal), usarla directamente
    if (loadingImageUrl.startsWith('blob:')) {
      return loadingImageUrl
    }
    
    // Si es una URL completa (http/https), usarla directamente
    if (loadingImageUrl.startsWith('http')) {
      return loadingImageUrl
    }
    
    // Si es un path de storage, generar la URL pública
    return LoadingImageStorageService.getPublicUrl(loadingImageUrl)
  }

  return {
    getChallengeLoadingImageUrl
  }
}
