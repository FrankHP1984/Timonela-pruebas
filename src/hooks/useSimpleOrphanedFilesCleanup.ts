/**
 * Hook simplificado para gestión básica de archivos huérfanos
 * Solo lista y elimina, sin configuraciones complejas
 */
import { useState, useCallback } from 'react'
import { OrphanedFilesCleanupService, type OrphanedFile, type CleanupResult } from '@/services/orphaned-files-cleanup.service'

export function useSimpleOrphanedFilesCleanup() {
  const [orphanedFiles, setOrphanedFiles] = useState<OrphanedFile[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastResult, setLastResult] = useState<CleanupResult | null>(null)

  /**
   * Carga todos los archivos huérfanos del sistema
   */
  const loadAllFiles = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      // Cargar todos los archivos huérfanos sin restricciones
      const files = await OrphanedFilesCleanupService.listOrphanedFiles(
        undefined, // todos los buckets
        0, // cualquier edad
        1000 // límite alto para obtener todos
      )
      setOrphanedFiles(files)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido'
      setError(errorMessage)
      console.error('Error loading orphaned files:', err)
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Elimina todos los archivos huérfanos
   */
  const deleteAllFiles = useCallback(async (): Promise<CleanupResult> => {
    setIsDeleting(true)
    setError(null)
    setLastResult(null)
    
    try {
      const result = await OrphanedFilesCleanupService.cleanupOrphanedFiles({
        dry_run: false,
        max_files: orphanedFiles.length, // todos los archivos cargados
        max_size_mb: 10000, // límite alto
        min_age_days: 0 // cualquier edad
      })
      
      setLastResult(result)
      
      // Si fue exitoso, recargar la lista
      if (result.success && result.deleted_files > 0) {
        await loadAllFiles()
      }
      
      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido'
      setError(errorMessage)
      throw err
    } finally {
      setIsDeleting(false)
    }
  }, [orphanedFiles.length, loadAllFiles])

  /**
   * Simula la eliminación para mostrar qué se eliminará
   */
  const simulateCleanup = useCallback(async (): Promise<CleanupResult> => {
    setIsLoading(true)
    setError(null)
    
    try {
      const result = await OrphanedFilesCleanupService.cleanupOrphanedFiles({
        dry_run: true,
        max_files: orphanedFiles.length,
        max_size_mb: 10000,
        min_age_days: 0
      })
      
      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido'
      setError(errorMessage)
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [orphanedFiles.length])

  /**
   * Limpia errores y resultados
   */
  const clearState = useCallback(() => {
    setError(null)
    setLastResult(null)
  }, [])

  // Calcular estadísticas rápidas
  const stats = {
    totalFiles: orphanedFiles.length,
    totalSize: orphanedFiles.reduce((sum, file) => sum + file.file_size, 0),
    bucketsCount: new Set(orphanedFiles.map(f => f.bucket_name)).size,
    filesByBucket: orphanedFiles.reduce((acc, file) => {
      if (!acc[file.bucket_name]) {
        acc[file.bucket_name] = []
      }
      acc[file.bucket_name].push(file)
      return acc
    }, {} as Record<string, OrphanedFile[]>)
  }

  return {
    // Estado
    orphanedFiles,
    isLoading,
    isDeleting,
    error,
    lastResult,
    stats,
    
    // Acciones
    loadAllFiles,
    deleteAllFiles,
    simulateCleanup,
    clearState,
    
    // Helpers
    hasFiles: orphanedFiles.length > 0,
    isIdle: !isLoading && !isDeleting
  }
}
