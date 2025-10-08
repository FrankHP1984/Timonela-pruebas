/**
 * Hook personalizado para gestión de archivos huérfanos
 * Maneja estado y operaciones del sistema de limpieza
 */
import { useState, useEffect, useCallback } from 'react'
import { OrphanedFilesCleanupService, type OrphanedFile, type OrphanedFilesSummary, type CleanupOptions, type CleanupResult, type QuickOrphanedStats } from '@/services/orphaned-files-cleanup.service'

interface UseOrphanedFilesCleanupState {
  // Estado de datos
  summary: OrphanedFilesSummary[]
  orphanedFiles: OrphanedFile[]
  quickStats: QuickOrphanedStats
  
  // Estado de loading
  isLoadingSummary: boolean
  isLoadingFiles: boolean
  isLoadingCleanup: boolean
  
  // Estado de errores
  error: string | null
  
  // Resultado de la última operación
  lastCleanupResult: CleanupResult | null
}

export function useOrphanedFilesCleanup() {
  const [state, setState] = useState<UseOrphanedFilesCleanupState>({
    summary: [],
    orphanedFiles: [],
    quickStats: {
      totalFiles: 0,
      totalSizeMB: 0,
      totalCost: 0,
      bucketsWithOrphans: 0,
      summary: [],
      lastScan: undefined
    },
    isLoadingSummary: false,
    isLoadingFiles: false,
    isLoadingCleanup: false,
    error: null,
    lastCleanupResult: null
  })

  /**
   * Carga el resumen de archivos huérfanos
   */
  const loadSummary = useCallback(async () => {
    setState(prev => ({ ...prev, isLoadingSummary: true, error: null }))
    
    try {
      const quickStats = await OrphanedFilesCleanupService.getQuickStats()
      
      setState(prev => ({
        ...prev,
        summary: quickStats.summary,
        quickStats,
        isLoadingSummary: false
      }))
    } catch (error) {
      console.error('Error loading summary:', error)
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error desconocido',
        isLoadingSummary: false
      }))
    }
  }, [])

  /**
   * Carga archivos huérfanos con filtros
   */
  const loadOrphanedFiles = useCallback(async (
    bucketFilter?: string,
    daysOldMinimum: number = 0,
    limit: number = 100
  ) => {
    setState(prev => ({ ...prev, isLoadingFiles: true, error: null }))
    
    try {
      const files = await OrphanedFilesCleanupService.listOrphanedFiles(
        bucketFilter,
        daysOldMinimum,
        limit
      )
      
      setState(prev => ({
        ...prev,
        orphanedFiles: files,
        isLoadingFiles: false
      }))
    } catch (error) {
      console.error('Error loading files:', error)
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Error desconocido',
        isLoadingFiles: false
      }))
    }
  }, [])

  /**
   * Ejecuta la limpieza de archivos
   */
  const executeCleanup = useCallback(async (options: CleanupOptions): Promise<CleanupResult> => {
    setState(prev => ({ ...prev, isLoadingCleanup: true, error: null, lastCleanupResult: null }))
    
    try {
      const result = await OrphanedFilesCleanupService.cleanupOrphanedFiles(options)
      
      setState(prev => ({
        ...prev,
        lastCleanupResult: result,
        isLoadingCleanup: false
      }))

      // Si la operación fue exitosa y no fue dry run, recargar datos
      if (result.success && !options.dry_run) {
        await loadSummary()
        if (state.orphanedFiles.length > 0) {
          await loadOrphanedFiles()
        }
      }
      
      return result
    } catch (error) {
      console.error('Error executing cleanup:', error)
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido'
      
      setState(prev => ({
        ...prev,
        error: errorMessage,
        isLoadingCleanup: false
      }))
      
      throw error
    }
  }, [loadSummary, loadOrphanedFiles, state.orphanedFiles.length])

  /**
   * Simula la limpieza (dry run)
   */
  const simulateCleanup = useCallback(async (options: CleanupOptions): Promise<CleanupResult> => {
    const dryRunOptions = { ...options, dry_run: true }
    return executeCleanup(dryRunOptions)
  }, [executeCleanup])

  /**
   * Limpia errores
   */
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }))
  }, [])

  /**
   * Limpia resultado de la última operación
   */
  const clearLastResult = useCallback(() => {
    setState(prev => ({ ...prev, lastCleanupResult: null }))
  }, [])

  /**
   * Recarga todos los datos
   */
  const refreshData = useCallback(async () => {
    await Promise.all([
      loadSummary(),
      state.orphanedFiles.length > 0 ? loadOrphanedFiles() : Promise.resolve()
    ])
  }, [loadSummary, loadOrphanedFiles, state.orphanedFiles.length])

  // Cargar datos iniciales
  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  return {
    // Estado
    ...state,
    
    // Acciones
    loadSummary,
    loadOrphanedFiles,
    executeCleanup,
    simulateCleanup,
    clearError,
    clearLastResult,
    refreshData,
    
    // Helpers
    hasOrphanedFiles: state.quickStats.totalFiles > 0,
    isLoading: state.isLoadingSummary || state.isLoadingFiles || state.isLoadingCleanup
  }
}
