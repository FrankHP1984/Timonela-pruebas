/**
 * Modal simplificado para limpieza de archivos huérfanos
 * Lista directa de todos los archivos con botón de eliminar
 */
import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  Trash2,
  FileX,
  HardDrive,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw
} from 'lucide-react'
import { useSimpleOrphanedFilesCleanup } from '@/hooks/useSimpleOrphanedFilesCleanup'

interface SimpleOrphanedFilesCleanupModalProps {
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

export function SimpleOrphanedFilesCleanupModal({
  trigger,
  open,
  onOpenChange
}: SimpleOrphanedFilesCleanupModalProps) {
  const {
    orphanedFiles,
    isLoading,
    isDeleting,
    error,
    lastResult,
    loadAllFiles,
    deleteAllFiles,
    clearState
  } = useSimpleOrphanedFilesCleanup()

  const [showConfirmation, setShowConfirmation] = useState(false)

  const handleDeleteAll = async () => {
    try {
      await deleteAllFiles()
      setShowConfirmation(false)
    } catch (err) {
      setShowConfirmation(false)
    }
  }

  useEffect(() => {
    if (open) {
      loadAllFiles()
    }
  }, [open, loadAllFiles])

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  // Agrupar archivos por bucket
  const filesByBucket = orphanedFiles.reduce((acc, file) => {
    if (!acc[file.bucket_name]) {
      acc[file.bucket_name] = []
    }
    acc[file.bucket_name].push(file)
    return acc
  }, {} as Record<string, any[]>)

  // Calcular totales
  const totalFiles = orphanedFiles.length
  const totalSize = orphanedFiles.reduce((sum, file) => sum + file.file_size, 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trash2 className="h-5 w-5" />
            Archivos Huérfanos en el Sistema
          </DialogTitle>
          <div className="space-y-3 mt-2">
            <p className="text-sm text-muted-foreground">
              Se muestran solo archivos eliminables. Los archivos de sistema (.emptyFolderPlaceholder, .gitkeep, etc.) están filtrados por seguridad.
            </p>
            
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-medium">Reglas de Validación para Eliminación:</p>
                  <ul className="text-sm space-y-1 ml-4">
                    <li>• <strong>Tiempo mínimo:</strong> Solo se pueden eliminar archivos con más de 24 horas de antigüedad</li>
                    <li>• <strong>Verificación de referencias:</strong> Se confirma que no están referenciados en la base de datos</li>
                    <li>• <strong>Filtros por bucket:</strong> Cada tipo de archivo tiene validaciones específicas</li>
                    <li>• <strong>Archivos de sistema:</strong> Se excluyen automáticamente archivos de configuración</li>
                  </ul>
                  <p className="text-xs text-muted-foreground mt-2">
                    Si un archivo no aparece para eliminar, puede ser porque es muy reciente (&lt;24h) o aún está siendo usado.
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          </div>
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
                onClick={() => clearState()}
              >
                Cerrar
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {lastResult && (
          <Alert variant={lastResult.success ? "default" : "destructive"}>
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              {lastResult.success ? (
                <>
                  ✅ Eliminación completada: {lastResult.deleted_files} archivos eliminados, 
                  {formatBytes(lastResult.total_size_deleted)} liberados
                  {lastResult.failed_files > 0 && `, ${lastResult.failed_files} fallos`}
                </>
              ) : (
                `❌ Error en la eliminación: ${lastResult.errors?.[0] || 'Error desconocido'}`
              )}
              <Button
                variant="outline"
                size="sm"
                className="ml-2"
                onClick={() => clearState()}
              >
                Cerrar
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-4">
          {/* Resumen rápido */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{totalFiles}</div>
                <div className="text-xs text-muted-foreground">Archivos</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{formatBytes(totalSize)}</div>
                <div className="text-xs text-muted-foreground">Tamaño Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{Object.keys(filesByBucket).length}</div>
                <div className="text-xs text-muted-foreground">Buckets</div>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={loadAllFiles}
                disabled={isLoading || isDeleting}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Actualizar
              </Button>
              
              {totalFiles > 0 && !showConfirmation && (
                <Button
                  variant="destructive"
                  onClick={() => setShowConfirmation(true)}
                  disabled={isLoading || isDeleting}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Eliminar Todos
                </Button>
              )}
              
              {showConfirmation && (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowConfirmation(false)}
                    disabled={isDeleting}
                  >
                    Cancelar
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => setShowConfirmation(true)}
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                    )}
                    Confirmar Eliminación
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Información detallada sobre validaciones */}
          {totalFiles > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Información sobre Validaciones de Seguridad
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h4 className="font-medium mb-2">Validaciones por Bucket:</h4>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      <li>• <strong>world-images:</strong> Verificación en tabla worlds.menu_image</li>
                      <li>• <strong>character-avatars:</strong> Verificación en characters y character_expressions</li>
                      <li>• <strong>challenge-backgrounds:</strong> Verificación en challenges.background_image_url</li>
                      <li>• <strong>drag-drop-images:</strong> Verificación en configuraciones JSON de preguntas</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-medium mb-2">Criterios de Seguridad:</h4>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      <li>• <strong>Edad mínima:</strong> 24 horas desde creación</li>
                      <li>• <strong>Verificación doble:</strong> SQL + Storage API</li>
                      <li>• <strong>Exclusión automática:</strong> Archivos de sistema</li>
                      <li>• <strong>Límites:</strong> Máximo 50 archivos por operación</li>
                    </ul>
                  </div>
                </div>
                <div className="mt-3 p-2 bg-blue-50 rounded text-xs text-blue-700">
                  💡 <strong>Tip:</strong> Si un archivo huérfano no aparece aquí, probablemente es muy reciente (&lt;24h) 
                  o aún está siendo referenciado en alguna tabla de la base de datos.
                </div>
              </CardContent>
            </Card>
          )}

          {/* Lista de archivos por bucket */}
          <ScrollArea className="h-96">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                Cargando archivos huérfanos...
              </div>
            ) : totalFiles === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-4 text-green-500" />
                <h3 className="text-lg font-semibold">¡Sistema Limpio!</h3>
                <p>No se encontraron archivos huérfanos en el storage</p>
              </div>
            ) : (
              <div className="space-y-4">
                {Object.entries(filesByBucket).map(([bucketName, files]) => {
                  const bucketSize = files.reduce((sum, file) => sum + file.file_size, 0)
                  
                  return (
                    <Card key={bucketName}>
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <HardDrive className="h-4 w-4" />
                            {BUCKET_NAMES[bucketName as keyof typeof BUCKET_NAMES] || bucketName}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="destructive">{files.length} archivos</Badge>
                            <Badge variant="outline">{formatBytes(bucketSize)}</Badge>
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {files.map((file, index) => (
                            <div 
                              key={`${file.bucket_name}-${file.file_path}-${index}`} 
                              className="flex items-center justify-between p-2 border rounded text-sm"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="font-medium truncate">{file.file_path}</p>
                                <p className="text-xs text-muted-foreground">
                                  {file.mime_type} • {file.days_old} días • 
                                  Creado: {new Date(file.created_at).toLocaleDateString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 ml-2">
                                <Badge variant="outline" className="text-xs">
                                  {formatBytes(file.file_size)}
                                </Badge>
                                <FileX className="h-4 w-4 text-red-500" />
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>

      {/* Modal de Confirmación */}
      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Eliminación</DialogTitle>
            <DialogDescription>
              ¿Estás seguro de que quieres eliminar todos los {orphanedFiles.length} archivos huérfanos?
              Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmation(false)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAll}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Eliminando...
                </>
              ) : (
                'Eliminar Todo'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
