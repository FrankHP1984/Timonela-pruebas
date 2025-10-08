/**
 * Badge de notificación para archivos huérfanos
 * Muestra el número de archivos huérfanos como alerta visual
 */
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { FileX, AlertTriangle, Loader2, CheckCircle2 } from 'lucide-react'
import { useOrphanedFilesQuickStats } from '@/hooks/useOrphanedFilesQuickStats'

interface OrphanedFilesBadgeProps {
  refreshInterval?: number // en milisegundos, opcional
  showDetails?: boolean // si mostrar detalles en el tooltip
  variant?: 'default' | 'compact' // variante del badge
  className?: string
}

export function OrphanedFilesBadge({ 
  refreshInterval = 30000, // 30 segundos por defecto
  showDetails = true,
  variant = 'default',
  className = ''
}: OrphanedFilesBadgeProps) {
  const { 
    totalFiles, 
    totalSizeMB, 
    totalCost, 
    bucketsWithOrphans, 
    isLoading, 
    error 
  } = useOrphanedFilesQuickStats(refreshInterval)

  if (isLoading) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="secondary" className={`${className} cursor-help`}>
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              {variant === 'compact' ? '...' : 'Cargando...'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>Verificando archivos huérfanos...</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  if (error) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="destructive" className={`${className} cursor-help`}>
              <AlertTriangle className="h-3 w-3 mr-1" />
              {variant === 'compact' ? '!' : 'Error'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>Error al verificar archivos: {error}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  // Si no hay archivos huérfanos
  if (totalFiles === 0) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="secondary" className={`${className} cursor-help bg-green-100 text-green-800 hover:bg-green-200`}>
              <CheckCircle2 className="h-3 w-3 mr-1" />
              {variant === 'compact' ? '0' : 'Storage Limpio'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent>
            <p>✅ No hay archivos huérfanos en el sistema</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  // Determinar el color del badge según la cantidad de archivos
  const getBadgeVariant = () => {
    if (totalFiles < 10) return 'secondary'
    if (totalFiles < 50) return 'default'
    return 'destructive'
  }

  const getBadgeColor = () => {
    if (totalFiles < 10) return 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
    if (totalFiles < 50) return 'bg-orange-100 text-orange-800 hover:bg-orange-200'
    return 'bg-red-100 text-red-800 hover:bg-red-200'
  }

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 4
    }).format(amount)
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant={getBadgeVariant()} 
            className={`${className} cursor-help ${getBadgeColor()}`}
          >
            <FileX className="h-3 w-3 mr-1" />
            {variant === 'compact' ? totalFiles : `${totalFiles} archivos huérfanos`}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-sm">
          <div className="space-y-2">
            <div className="font-semibold text-orange-600">
              ⚠️ Archivos huérfanos detectados
            </div>
            
            {showDetails && (
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Total de archivos:</span>
                  <span className="font-medium">{totalFiles}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tamaño total:</span>
                  <span className="font-medium">{totalSizeMB.toFixed(1)} MB</span>
                </div>
                <div className="flex justify-between">
                  <span>Buckets afectados:</span>
                  <span className="font-medium">{bucketsWithOrphans}</span>
                </div>
                <div className="flex justify-between">
                  <span>Costo estimado:</span>
                  <span className="font-medium">{formatCurrency(totalCost)}</span>
                </div>
                <div className="pt-1 border-t text-xs text-muted-foreground">
                  Haz clic en "Gestionar Archivos" para limpiar
                </div>
              </div>
            )}
            
            {!showDetails && (
              <div className="text-sm text-muted-foreground">
                {totalSizeMB.toFixed(1)} MB • {bucketsWithOrphans} buckets afectados
              </div>
            )}
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
