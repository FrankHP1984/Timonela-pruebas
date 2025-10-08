/**
 * Badge de notificación compacto para navbar/header
 * Versión minimalista para mostrar en la barra de navegación
 */
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { AlertTriangle, Loader2 } from 'lucide-react'
import { useOrphanedFilesQuickStats } from '@/hooks/useOrphanedFilesQuickStats'

interface OrphanedFilesNavBadgeProps {
  onClick?: () => void
  refreshInterval?: number
  className?: string
}

export function OrphanedFilesNavBadge({ 
  onClick,
  refreshInterval = 60000, // 1 minuto por defecto para el navbar
  className = ''
}: OrphanedFilesNavBadgeProps) {
  const { 
    totalFiles, 
    totalSizeMB, 
    bucketsWithOrphans, 
    isLoading, 
    error 
  } = useOrphanedFilesQuickStats(refreshInterval)

  // Si está cargando, mostrar indicador sutil
  if (isLoading) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={`${className} cursor-pointer`} onClick={onClick}>
              <Badge variant="secondary" className="h-5 w-5 p-0 flex items-center justify-center">
                <Loader2 className="h-3 w-3 animate-spin" />
              </Badge>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>Verificando archivos huérfanos...</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  // Si hay error, mostrar indicador de error
  if (error) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={`${className} cursor-pointer`} onClick={onClick}>
              <Badge variant="destructive" className="h-5 w-5 p-0 flex items-center justify-center">
                <AlertTriangle className="h-3 w-3" />
              </Badge>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>Error al verificar archivos huérfanos</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  // Si no hay archivos huérfanos, no mostrar nada o mostrar indicador verde muy sutil
  if (totalFiles === 0) {
    return null // O podrías mostrar un punto verde muy pequeño si prefieres
  }

  // Determinar el color según la cantidad de archivos
  const getBadgeStyle = () => {
    if (totalFiles < 10) {
      return {
        className: 'bg-yellow-500 text-white hover:bg-yellow-600',
        pulse: false
      }
    }
    if (totalFiles < 50) {
      return {
        className: 'bg-orange-500 text-white hover:bg-orange-600',
        pulse: true
      }
    }
    return {
      className: 'bg-red-500 text-white hover:bg-red-600',
      pulse: true
    }
  }

  const badgeStyle = getBadgeStyle()

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={`${className} cursor-pointer`} onClick={onClick}>
            <div className="relative">
              <Badge 
                className={`h-6 min-w-[24px] px-2 text-xs font-bold ${badgeStyle.className} ${badgeStyle.pulse ? 'animate-pulse' : ''}`}
              >
                {totalFiles > 99 ? '99+' : totalFiles}
              </Badge>
              
              {/* Indicador de pulsación para casos críticos */}
              {badgeStyle.pulse && (
                <div className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-400 animate-ping opacity-75"></div>
              )}
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <div className="space-y-1">
            <div className="font-semibold text-orange-600">
              🗑️ Archivos huérfanos detectados
            </div>
            <div className="text-sm space-y-1">
              <div>📁 {totalFiles} archivos</div>
              <div>💾 {totalSizeMB.toFixed(1)} MB</div>
              <div>🗂️ {bucketsWithOrphans} buckets afectados</div>
              <div className="text-xs text-muted-foreground border-t pt-1">
                Haz clic para gestionar
              </div>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
