import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, Video, Music, Image as ImageIcon } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import ReactPlayer from '@meetingmaker/react-player'
import { MultimediaResource } from '@/types/game-content'
interface MultimediaResourcesModalProps {
  resources: MultimediaResource[]
  isOpen: boolean
  onClose: () => void
  initialResourceIndex?: number
}

export const MultimediaResourcesModal: React.FC<MultimediaResourcesModalProps> = ({
  resources,
  isOpen,
  onClose,
  initialResourceIndex = 0
}) => {
  const [currentIndex, setCurrentIndex] = useState(initialResourceIndex)

  if (resources.length === 0) {
    return null
  }

  const currentResource = resources[currentIndex]

  const handlePrevious = () => {
    setCurrentIndex(prev => prev > 0 ? prev - 1 : resources.length - 1)
  }

  const handleNext = () => {
    setCurrentIndex(prev => prev < resources.length - 1 ? prev + 1 : 0)
  }

  const getResourceTypeIcon = (type: string) => {
    switch (type) {
      case 'video':
        return <Video className="h-4 w-4" />
      case 'audio':
        return <Music className="h-4 w-4" />
      case 'image':
        return <ImageIcon className="h-4 w-4" />
      default:
        return <ImageIcon className="h-4 w-4" />
    }
  }

  const getResourceTypeBadge = (type: string) => {
    const typeLabels: Record<string, string> = {
      'video': 'Video',
      'audio': 'Audio', 
      'image': 'Imagen'
    }
    
    const typeColors: Record<string, string> = {
      'video': 'bg-red-100 text-red-800',
      'audio': 'bg-green-100 text-green-800',
      'image': 'bg-blue-100 text-blue-800'
    }

    return (
      <Badge className={`${typeColors[type] || 'bg-gray-100 text-gray-800'} flex items-center gap-1`}>
        {getResourceTypeIcon(type)}
        {typeLabels[type] || type}
      </Badge>
    )
  }

  const renderResourceContent = (resource: MultimediaResource) => {
    if (!resource.url) {
      return (
        <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
          <p className="text-gray-500">Recurso sin URL disponible</p>
        </div>
      )
    }

    // Detectar diferentes tipos de URLs
    const isSoundCloud = resource.url.includes('soundcloud.com')
    const isYouTube = resource.url.includes('youtube.com') || resource.url.includes('youtu.be')
    
    // Función para extraer ID de YouTube
    const getYouTubeId = (url: string) => {
      const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
      const match = url.match(regExp)
      return (match && match[2].length === 11) ? match[2] : null
    }

    switch (resource.resource_type) {
      case 'video':
        // Manejar YouTube con iframe directo (más confiable)
        if (isYouTube) {
          const videoId = getYouTubeId(resource.url)
          if (!videoId) {
            return (
              <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
                <p className="text-gray-500">URL de YouTube inválida</p>
              </div>
            )
          }
          
          return (
            <div className="w-full h-96 bg-black rounded-lg overflow-hidden">
              <iframe
                width="100%"
                height="100%"
                src={`https://www.youtube.com/embed/${videoId}`}
                title="YouTube video player"
                frameBorder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="rounded"
              />
            </div>
          )
        }
        
        // Para otros videos
        return (
          <div className="w-full h-96 bg-black rounded-lg overflow-hidden">
            <ReactPlayer
              url={resource.url}
              width="100%"
              height="100%"
              controls
              playing={false}
            />
          </div>
        )
      case 'audio':
        // SoundCloud y otros tipos de audio
        if (isSoundCloud) {
          return (
            <div className="w-full h-96 bg-black rounded-lg overflow-hidden flex items-center justify-center">
              <div className="w-full max-w-2xl">
                <ReactPlayer
                  url={resource.url}
                  width="100%"
                  height="166px"
                  controls
                  playing={false}
                  style={{
                    backgroundColor: 'transparent'
                  }}
                />
              </div>
            </div>
          )
        }
        
        // Para otros tipos de audio (archivos directos, etc.)
        return (
          <div className="w-full h-96 bg-black rounded-lg overflow-hidden flex items-center justify-center">
            <div className="w-full max-w-2xl">
              <ReactPlayer
                url={resource.url}
                width="100%"
                height="100px"
                controls
                playing={false}
                style={{
                  backgroundColor: '#000'
                }}
              />
              {/* Información adicional para audio */}
              {resource.description && (
                <div className="mt-4 p-3 bg-gray-800 rounded-lg">
                  <p className="text-white text-sm">{resource.description}</p>
                </div>
              )}
            </div>
          </div>
        )
      case 'image':
        return (
          <img
            src={resource.url}
            alt={resource.description || 'Recurso multimedia'}
            className="w-full h-96 rounded-lg object-contain bg-gray-100"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
              e.currentTarget.nextElementSibling?.classList.remove('hidden')
            }}
          />
        )
      default:
        return (
          <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
            <p className="text-gray-500">Tipo de recurso no soportado</p>
          </div>
        )
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <span>Recursos Multimedia</span>
              {getResourceTypeBadge(currentResource.resource_type)}
            </DialogTitle>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              {resources.length > 1 && (
                <span>{currentIndex + 1} de {resources.length}</span>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Contenido principal del recurso */}
          <div className="relative">
            {renderResourceContent(currentResource)}
            
            {/* Error fallback para imágenes */}
            <div className="hidden w-full h-96 bg-gray-100 rounded-lg items-center justify-center">
              <div className="text-center">
                <ImageIcon className="h-16 w-16 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-500">Error al cargar la imagen</p>
              </div>
            </div>
          </div>

          {/* Descripción */}
          {currentResource.description && (
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium mb-2">Descripción</h4>
              <p className="text-gray-700">{currentResource.description}</p>
            </div>
          )}

          {/* Navegación (solo si hay múltiples recursos) */}
          {resources.length > 1 && (
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevious}
                className="flex items-center gap-2"
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>

              {/* Indicadores de posición */}
              <div className="flex items-center gap-2">
                {resources.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentIndex(index)}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      index === currentIndex 
                        ? 'bg-blue-600' 
                        : 'bg-gray-300 hover:bg-gray-400'
                    }`}
                  />
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleNext}
                className="flex items-center gap-2"
              >
                Siguiente
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          {/* Lista de recursos (miniatura) */}
          {resources.length > 1 && (
            <div className="border-t pt-4">
              <h4 className="font-medium mb-3">Todos los recursos</h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {resources.map((resource, index) => (
                  <button
                    key={resource.id}
                    onClick={() => setCurrentIndex(index)}
                    className={`p-3 rounded-lg border-2 transition-colors text-left ${
                      index === currentIndex
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      {getResourceTypeIcon(resource.resource_type)}
                      <span className="text-xs font-medium">
                        {resource.resource_type}
                      </span>
                    </div>
                    {resource.description && (
                      <p className="text-xs text-gray-600 line-clamp-2">
                        {resource.description}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
