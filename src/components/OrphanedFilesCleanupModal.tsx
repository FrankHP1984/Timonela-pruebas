/**
 * Modal para gestión y limpieza de archivos huérfanos
 * Proporciona interfaz completa para el sistema de limpieza
 */
import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Trash2,
  FileX,
  HardDrive,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  RefreshCw,
  Info,
  Loader2
} from 'lucide-react'
import { useOrphanedFilesCleanup } from '@/hooks/useOrphanedFilesCleanup'
import type { CleanupOptions } from '@/services/orphaned-files-cleanup.service'

interface OrphanedFilesCleanupModalProps {
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

const BUCKET_NAMES = {
  'world-images': 'Imágenes de Mundos',
  'world-audios': 'Audios de Mundos',
  'challenge-backgrounds': 'Fondos de Desafíos',
  'character-avatars': 'Avatares de Personajes',
  'loading-images': 'Imágenes de Carga',
  'drag-drop-images': 'Imágenes Drag & Drop',
  'point-click-objects': 'Objetos Point & Click'
}

export function OrphanedFilesCleanupModal({
  trigger,
  open,
  onOpenChange
}: OrphanedFilesCleanupModalProps) {
  const {
    summary,
    orphanedFiles,
    quickStats,
    isLoadingSummary,
    isLoadingFiles,
    isLoadingCleanup,
    error,
    lastCleanupResult,
    loadOrphanedFiles,
    executeCleanup,
    simulateCleanup,
    clearError,
    clearLastResult,
    refreshData,
    hasOrphanedFiles
  } = useOrphanedFilesCleanup()

  const [cleanupOptions, setCleanupOptions] = useState<CleanupOptions>({
    bucket_name: undefined,
    min_age_days: 7,
    max_files: 50,
    max_size_mb: 100,
    dry_run: false
  })

  const [selectedTab, setSelectedTab] = useState('overview')
  const [showConfirmation, setShowConfirmation] = useState(false)

  // Limpiar errores al cambiar de tab
  useEffect(() => {
    clearError()
  }, [selectedTab, clearError])

  const handleSimulate = async () => {
    try {
      await simulateCleanup(cleanupOptions)
      setSelectedTab('results')
    } catch (error) {
      // El error ya se maneja en el hook
    }
  }

  const handleExecuteCleanup = async () => {
    if (!showConfirmation) {
      setShowConfirmation(true)
      return
    }

    try {
      await executeCleanup({ ...cleanupOptions, dry_run: false })
      setShowConfirmation(false)
      setSelectedTab('results')
    } catch (error) {
      setShowConfirmation(false)
    }
  }

  const handleLoadFiles = () => {
    loadOrphanedFiles(
      cleanupOptions.bucket_name,
      cleanupOptions.min_age_days,
      100
    )
    setSelectedTab('files')
  }

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 4
    }).format(amount)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trash2 className="h-5 w-5" />
            Limpieza de Archivos Huérfanos
          </DialogTitle>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {error}
              <Button
                variant="outline"
                size="sm"
                className="ml-2"
                onClick={clearError}
              >
                Cerrar
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Resumen</TabsTrigger>
            <TabsTrigger value="files">Archivos</TabsTrigger>
            <TabsTrigger value="cleanup">Limpieza</TabsTrigger>
            <TabsTrigger value="results">Resultados</TabsTrigger>
          </TabsList>

          {/* Tab: Resumen */}
          <TabsContent value="overview" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Estado del Sistema</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={refreshData}
                disabled={isLoadingSummary}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingSummary ? 'animate-spin' : ''}`} />
                Actualizar
              </Button>
            </div>

            {/* Estadísticas rápidas */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <FileX className="h-4 w-4 text-orange-500" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Archivos Huérfanos</p>
                      <p className="text-2xl font-bold">{quickStats.totalFiles}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <HardDrive className="h-4 w-4 text-blue-500" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Tamaño Total</p>
                      <p className="text-2xl font-bold">{quickStats.totalSizeMB.toFixed(1)} MB</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-4 w-4 text-green-500" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Costo Estimado</p>
                      <p className="text-2xl font-bold">{formatCurrency(quickStats.totalCost)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center space-x-2">
                    <Trash2 className="h-4 w-4 text-red-500" />
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Buckets Afectados</p>
                      <p className="text-2xl font-bold">{quickStats.bucketsWithOrphans}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Desglose por bucket */}
            <Card>
              <CardHeader>
                <CardTitle>Desglose por Bucket</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingSummary ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mr-2" />
                    Cargando...
                  </div>
                ) : (
                  <div className="space-y-3">
                    {summary.map((bucket) => (
                      <div key={bucket.bucket_name} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <h4 className="font-medium">
                            {BUCKET_NAMES[bucket.bucket_name as keyof typeof BUCKET_NAMES] || bucket.bucket_name}
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {bucket.total_files} archivos • {bucket.total_size_mb.toFixed(1)} MB
                          </p>
                        </div>
                        <div className="text-right">
                          <Badge variant={bucket.total_files > 0 ? "destructive" : "secondary"}>
                            {bucket.total_files > 0 ? 'Requiere limpieza' : 'Limpio'}
                          </Badge>
                          {bucket.total_files > 0 && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {formatCurrency(bucket.estimated_monthly_cost_usd)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {hasOrphanedFiles && (
              <div className="flex gap-2">
                <Button onClick={handleLoadFiles} variant="outline">
                  <Eye className="h-4 w-4 mr-2" />
                  Ver Archivos
                </Button>
                <Button onClick={() => setSelectedTab('cleanup')}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Configurar Limpieza
                </Button>
              </div>
            )}
          </TabsContent>

          {/* Tab: Archivos */}
          <TabsContent value="files" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Archivos Huérfanos ({orphanedFiles.length})</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLoadFiles}
                disabled={isLoadingFiles}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingFiles ? 'animate-spin' : ''}`} />
                Actualizar
              </Button>
            </div>

            <ScrollArea className="h-96">
              {isLoadingFiles ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  Cargando archivos...
                </div>
              ) : orphanedFiles.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No hay archivos huérfanos para mostrar
                </div>
              ) : (
                <div className="space-y-2">
                  {orphanedFiles.map((file, index) => (
                    <div key={`${file.bucket_name}-${file.file_path}-${index}`} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{file.file_path}</p>
                        <p className="text-sm text-muted-foreground">
                          {BUCKET_NAMES[file.bucket_name as keyof typeof BUCKET_NAMES] || file.bucket_name} • 
                          {formatBytes(file.file_size)} • 
                          {file.days_old} días
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline">{file.mime_type}</Badge>
                        <p className="text-sm text-muted-foreground mt-1">
                          {formatCurrency(file.estimated_cost_mb)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          {/* Tab: Limpieza */}
          <TabsContent value="cleanup" className="space-y-4">
            <h3 className="text-lg font-semibold">Configuración de Limpieza</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bucket">Bucket (opcional)</Label>
                <select
                  id="bucket"
                  className="w-full p-2 border rounded-md"
                  value={cleanupOptions.bucket_name || ''}
                  onChange={(e) => setCleanupOptions(prev => ({
                    ...prev,
                    bucket_name: e.target.value || undefined
                  }))}
                >
                  <option value="">Todos los buckets</option>
                  {Object.entries(BUCKET_NAMES).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="min_age">Edad mínima (días)</Label>
                <Input
                  id="min_age"
                  type="number"
                  value={cleanupOptions.min_age_days}
                  onChange={(e) => setCleanupOptions(prev => ({
                    ...prev,
                    min_age_days: parseInt(e.target.value) || 7
                  }))}
                  min="1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_files">Máximo archivos</Label>
                <Input
                  id="max_files"
                  type="number"
                  value={cleanupOptions.max_files}
                  onChange={(e) => setCleanupOptions(prev => ({
                    ...prev,
                    max_files: parseInt(e.target.value) || 50
                  }))}
                  min="1"
                  max="200"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_size">Máximo tamaño (MB)</Label>
                <Input
                  id="max_size"
                  type="number"
                  value={cleanupOptions.max_size_mb}
                  onChange={(e) => setCleanupOptions(prev => ({
                    ...prev,
                    max_size_mb: parseInt(e.target.value) || 100
                  }))}
                  min="1"
                  max="1000"
                />
              </div>
            </div>

            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                <strong>Importante:</strong> Se recomienda ejecutar primero una simulación para revisar 
                qué archivos serán eliminados. La eliminación es irreversible.
              </AlertDescription>
            </Alert>

            <div className="flex gap-2">
              <Button
                onClick={handleSimulate}
                disabled={isLoadingCleanup}
                variant="outline"
              >
                {isLoadingCleanup ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Eye className="h-4 w-4 mr-2" />
                )}
                Simular Limpieza
              </Button>

              {!showConfirmation ? (
                <Button
                  onClick={handleExecuteCleanup}
                  disabled={isLoadingCleanup}
                  variant="destructive"
                >
                  {isLoadingCleanup ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 mr-2" />
                  )}
                  Ejecutar Limpieza
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button
                    onClick={() => setShowConfirmation(false)}
                    variant="outline"
                    disabled={isLoadingCleanup}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleExecuteCleanup}
                    disabled={isLoadingCleanup}
                    variant="destructive"
                  >
                    {isLoadingCleanup ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                    )}
                    Confirmar Eliminación
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tab: Resultados */}
          <TabsContent value="results" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">Resultados de la Operación</h3>
              {lastCleanupResult && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearLastResult}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Limpiar
                </Button>
              )}
            </div>

            {lastCleanupResult ? (
              <div className="space-y-4">
                {/* Resumen del resultado */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {lastCleanupResult.success ? (
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-500" />
                      )}
                      {lastCleanupResult.success ? 'Operación Exitosa' : 'Operación Fallida'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-blue-600">{lastCleanupResult.processed_files}</p>
                        <p className="text-sm text-muted-foreground">Procesados</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-green-600">{lastCleanupResult.deleted_files}</p>
                        <p className="text-sm text-muted-foreground">Eliminados</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-red-600">{lastCleanupResult.failed_files}</p>
                        <p className="text-sm text-muted-foreground">Fallaron</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-purple-600">
                          {formatBytes(lastCleanupResult.total_size_deleted)}
                        </p>
                        <p className="text-sm text-muted-foreground">Espacio Liberado</p>
                      </div>
                    </div>

                    {lastCleanupResult.message && (
                      <Alert className="mt-4">
                        <Info className="h-4 w-4" />
                        <AlertDescription>{lastCleanupResult.message}</AlertDescription>
                      </Alert>
                    )}
                  </CardContent>
                </Card>

                {/* Lista de archivos eliminados o simulados */}
                {(lastCleanupResult.deleted_files_list?.length > 0 || (lastCleanupResult.files_to_delete?.length || 0) > 0) && (
                  <Card>
                    <CardHeader>
                      <CardTitle>
                        {lastCleanupResult.files_to_delete ? 'Archivos para Eliminar (Simulación)' : 'Archivos Eliminados'}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-64">
                        <div className="space-y-2">
                          {(lastCleanupResult.files_to_delete || lastCleanupResult.deleted_files_list)?.map((file, index) => (
                            <div key={index} className="flex items-center justify-between p-2 border rounded">
                              <div>
                                <p className="font-medium">{file.file_path}</p>
                                <p className="text-sm text-muted-foreground">
                                  {file.bucket_name} • {formatBytes(file.file_size)}
                                </p>
                              </div>
                              <Badge variant={lastCleanupResult.files_to_delete ? "secondary" : "destructive"}>
                                {lastCleanupResult.files_to_delete ? 'Para eliminar' : 'Eliminado'}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>
                )}

                {/* Errores si los hay */}
                {lastCleanupResult.errors?.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-red-600">Errores Encontrados</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {lastCleanupResult.errors.map((error, index) => (
                          <Alert key={index} variant="destructive">
                            <AlertTriangle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                          </Alert>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No hay resultados para mostrar. Ejecuta una operación primero.
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
