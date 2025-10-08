/**
 * Badge de notificación para archivos huérfanos
 * Se puede usar en navbar, headers o cualquier lugar que necesite mostrar alertas
 */
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { AlertTriangle, FileX } from 'lucide-react'
import { useOrphanedFilesQuickStats } from '@/hooks/useOrphanedFilesQuickStats'

interface OrphanedFilesNotificationBadgeProps {
  autoRefresh?: boolean
  refreshInterval?: number
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'destructive' | 'warning' | 'outline'
  showIcon?: boolean
  showTooltip?: boolean
  className?: string
  onClick?: () => void
}

export function OrphanedFilesNotificationBadge({
  autoRefresh = true,
  refreshInterval = 300000, // 5 minutos
  size = 'sm',
  variant = 'warning',
  showIcon = true,
  showTooltip = true,
  className = '',
  onClick
}: OrphanedFilesNotificationBadgeProps) {
  const { 
    totalFiles, 
    totalSizeMB, 
    totalCost, 
    bucketsWithOrphans, 
    isLoading
  } = useOrphanedFilesQuickStats(autoRefresh ? refreshInterval : undefined)

  // No mostrar nada si no hay archivos huérfanos
  if (!totalFiles && !isLoading) {
    return null
  }

  const formatBytes = (mb: number): string => {
    if (mb < 1) return `${(mb * 1024).toFixed(0)} KB`
    if (mb < 1024) return `${mb.toFixed(1)} MB`
    return `${(mb / 1024).toFixed(1)} GB`
  }

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 3
    }).format(amount)
  }

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return 'px-2 py-1 text-xs'
      case 'md':
        return 'px-3 py-1 text-sm'
      case 'lg':
        return 'px-4 py-2 text-base'
      default:
        return 'px-2 py-1 text-xs'
    }
  }

  const getVariantClasses = () => {
    switch (variant) {
      case 'warning':
        return 'bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200'
      case 'destructive':
        return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200'
      case 'default':
        return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200'
      case 'outline':
        return 'bg-transparent border-orange-300 text-orange-700 hover:bg-orange-50'
      default:
        return 'bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200'
    }
  }

  const badgeContent = (
    <Badge
      className={`
        cursor-pointer transition-colors duration-200 border
        ${getSizeClasses()} 
        ${getVariantClasses()} 
        ${className}
      `}
      onClick={onClick}
    >
      <div className="flex items-center gap-1">
        {showIcon && (
          isLoading ? (
            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current" />
          ) : (
            <FileX className="h-3 w-3" />
          )
        )}
        <span className="font-medium">
          {isLoading ? '...' : totalFiles}
        </span>
        {!isLoading && size !== 'sm' && (
          <span className="text-xs opacity-75">archivos</span>
        )}
      </div>
    </Badge>
  )

  if (!showTooltip) {
    return badgeContent
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {badgeContent}
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4 text-orange-500" />
              Archivos Huérfanos Detectados
            </div>
            {!isLoading && (
              <div className="text-sm space-y-1">
                <div>📁 <strong>{totalFiles}</strong> archivos sin referencias</div>
                <div>💾 <strong>{formatBytes(totalSizeMB)}</strong> de espacio ocupado</div>
                <div>💰 <strong>{formatCurrency(totalCost)}</strong>/mes en costos de storage</div>
                <div>🗂️ <strong>{bucketsWithOrphans}</strong> buckets afectados</div>
              </div>
            )}
            <div className="text-xs font-medium text-orange-600 mt-2">
              Haz clic para gestionar la limpieza
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
