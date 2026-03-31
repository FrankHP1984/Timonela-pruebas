import { LoadingSpinner } from '../ui/loading-spinner'
import { SupabaseStorageService } from '@/lib/supabase/storage'
import { useState, useEffect } from 'react'

interface MechanicLoadingFallbackProps {
  mechanicName?: string
  showChallengeName?: boolean
  challengeName?: string
  loadingImageUrl?: string | null
  imageTimeout?: number // Tiempo máximo para esperar la imagen (ms)
}

// Helper para obtener la URL de la imagen de carga
const getLoadingImageUrl = (imageUrl: string | null): string | null => {
  if (!imageUrl) return null
  
  // Si es una URL externa (comienza con http)
  if (imageUrl.startsWith('http')) {
    return imageUrl
  }
  
  // Si es una ruta de storage de Supabase
  return SupabaseStorageService.getPublicUrl(imageUrl)
}

// Hook para manejar la carga de imagen con timeout
const useImageLoading = (imageUrl: string | null, timeout: number = 2000) => {
  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'error' | 'timeout'>('loading')
  const [shouldShowImage, setShouldShowImage] = useState(false)

  useEffect(() => {
    if (!imageUrl) {
      setImageStatus('error')
      return
    }

    setImageStatus('loading')
    setShouldShowImage(false)

    // Crear timeout para no esperar indefinidamente
    const timeoutId = setTimeout(() => {
      if (imageStatus === 'loading') {
        setImageStatus('timeout')
        console.warn(`Loading image timeout after ${timeout}ms:`, imageUrl)
      }
    }, timeout)

    // Precargar imagen
    const img = new Image()
    
    img.onload = () => {
      clearTimeout(timeoutId)
      setImageStatus('loaded')
      setShouldShowImage(true)
    }
    
    img.onerror = () => {
      clearTimeout(timeoutId)
      setImageStatus('error')
      console.error('Failed to load loading image:', imageUrl)
    }
    
    img.src = imageUrl

    return () => {
      clearTimeout(timeoutId)
      img.onload = null
      img.onerror = null
    }
  }, [imageUrl, timeout, imageStatus])

  return { imageStatus, shouldShowImage }
}

export function MechanicLoadingFallback({ 
  mechanicName = 'mecánica',
  showChallengeName = false,
  challengeName,
  loadingImageUrl,
  imageTimeout = 2000 // Default: 2 segundos
}: MechanicLoadingFallbackProps) {
  const imageUrl = getLoadingImageUrl(loadingImageUrl || null)
  const { imageStatus, shouldShowImage } = useImageLoading(imageUrl, imageTimeout)
  
  // Determinar el estilo del fondo
  const getBackgroundStyle = () => {
    if (shouldShowImage && imageUrl) {
      return {
        backgroundImage: `url(${imageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }
    }
    return {}
  }

  // Determinar si mostrar overlay
  const showOverlay = shouldShowImage && imageUrl

  return (
    <div 
      className="min-h-[400px] w-full flex flex-col items-center justify-center text-white relative transition-all duration-500"
      style={getBackgroundStyle()}
    >
      {/* Overlay para mejorar legibilidad del texto */}
      {showOverlay && (
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-500" />
      )}
      
      {/* Indicador de estado de imagen (solo para debug, remover en producción) */}
      {process.env.NODE_ENV === 'development' && imageUrl && (
        <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 rounded text-xs">
          {imageStatus === 'loading' && '📥 Cargando imagen...'}
          {imageStatus === 'loaded' && '✅ Imagen cargada'}
          {imageStatus === 'error' && '❌ Error imagen'}
          {imageStatus === 'timeout' && '⏰ Timeout imagen'}
        </div>
      )}
      
      {/* Contenido */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Spinner principal */}
        <LoadingSpinner 
          variant="default" 
          size="lg" 
          className="border-white mb-6"
        />
        
        {/* Título principal */}
        <h2 className="text-xl font-semibold mb-2 text-center">
          Cargando {mechanicName}...
        </h2>
        
        {/* Nombre del reto si se proporciona */}
        {showChallengeName && challengeName && (
          <p className="text-lg opacity-90 mb-4 text-center font-medium">
            {challengeName}
          </p>
        )}
        
        {/* Mensaje motivacional con estado de imagen */}
        <p className="text-sm opacity-80 text-center max-w-md px-4">
          {imageStatus === 'loading' && imageUrl 
            ? 'Preparando tu experiencia visual...'
            : 'Preparando tu experiencia de juego. ¡En un momento podrás continuar tu aventura!'
          }
        </p>
        
        {/* Indicador de progreso de imagen */}
        {imageStatus === 'loading' && imageUrl && (
          <div className="mt-2 w-32 h-1 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-white/60 rounded-full animate-pulse"></div>
          </div>
        )}
        
        {/* Indicador visual adicional */}
        <div className="mt-6 flex space-x-1">
          <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  )
}

// Versión simplificada para casos donde queremos fallback rápido
export function SimpleMechanicLoadingFallback({ 
  mechanicName = 'mecánica',
  showChallengeName = false,
  challengeName,
  loadingImageUrl 
}: MechanicLoadingFallbackProps) {
  const imageUrl = getLoadingImageUrl(loadingImageUrl || null)
  
  return (
    <div className="min-h-[400px] w-full flex flex-col items-center justify-center text-white relative">
      {/* Fondo con imagen (sin esperar la carga) */}
      {imageUrl && (
        <div 
          className="absolute inset-0 opacity-0 animate-fade-in"
          style={{
            backgroundImage: `url(${imageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            animationDelay: '500ms',
            animationDuration: '1s',
            animationFillMode: 'forwards'
          }}
        />
      )}
      
      {/* Overlay que aparece cuando la imagen se carga */}
      {imageUrl && (
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm opacity-0 animate-fade-in" 
             style={{ animationDelay: '1s', animationDuration: '500ms', animationFillMode: 'forwards' }} />
      )}
      
      {/* Contenido siempre visible */}
      <div className="relative z-10 flex flex-col items-center">
        <LoadingSpinner 
          variant="default" 
          size="lg" 
          className="border-white mb-6"
        />
        
        <h2 className="text-xl font-semibold mb-2 text-center">
          Cargando {mechanicName}...
        </h2>
        
        {showChallengeName && challengeName && (
          <p className="text-lg opacity-90 mb-4 text-center font-medium">
            {challengeName}
          </p>
        )}
        
        <p className="text-sm opacity-80 text-center max-w-md px-4">
          Preparando tu experiencia de juego. ¡En un momento podrás continuar tu aventura!
        </p>
        
        <div className="mt-6 flex space-x-1">
          <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 bg-white rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  )
}

// Fallbacks específicos por mecánica
export const QuizLoadingFallback = ({ loadingImageUrl }: { loadingImageUrl?: string | null }) => (
  <MechanicLoadingFallback mechanicName="cuestionario" loadingImageUrl={loadingImageUrl} />
)

export const ReflectionLoadingFallback = ({ loadingImageUrl }: { loadingImageUrl?: string | null }) => (
  <MechanicLoadingFallback mechanicName="reflexión" loadingImageUrl={loadingImageUrl} />
)

export const PointAndClickLoadingFallback = ({ loadingImageUrl }: { loadingImageUrl?: string | null }) => (
  <MechanicLoadingFallback mechanicName="interacción" loadingImageUrl={loadingImageUrl} />
)

export const PointAndDragLoadingFallback = ({ loadingImageUrl }: { loadingImageUrl?: string | null }) => (
  <MechanicLoadingFallback mechanicName="arrastrar y soltar" loadingImageUrl={loadingImageUrl} />
)

export const PauseLoadingFallback = ({ loadingImageUrl }: { loadingImageUrl?: string | null }) => (
  <MechanicLoadingFallback mechanicName="pausa contemplativa" loadingImageUrl={loadingImageUrl} />
)
