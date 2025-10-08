/**
 * Hook para obtener estadísticas rápidas de archivos huérfanos
 * Si hay un contexto disponible, lo usa para evitar llamadas duplicadas
 */
import { useState, useEffect } from 'react'
import { OrphanedFilesCleanupService, type QuickOrphanedStats } from '@/services/orphaned-files-cleanup.service'
import { useOrphanedFilesContext } from '@/contexts/OrphanedFilesContext'

interface LocalQuickOrphanedStats extends QuickOrphanedStats {
  isLoading: boolean
  error: string | null
}

export function useOrphanedFilesQuickStats(refreshInterval?: number) {
  // Intentar usar el contexto si está disponible
  try {
    const context = useOrphanedFilesContext()
    return {
      totalFiles: context.stats.totalFiles,
      totalSizeMB: context.stats.totalSizeMB,
      totalCost: context.stats.totalCost,
      bucketsWithOrphans: context.stats.bucketsWithOrphans,
      isLoading: context.stats.isLoading,
      error: context.stats.error,
      refetch: context.refetch
    }
  } catch {
    // Si no hay contexto disponible, usar hook independiente
  }

  const [stats, setStats] = useState<LocalQuickOrphanedStats>({
    totalFiles: 0,
    totalSizeMB: 0,
    totalCost: 0,
    bucketsWithOrphans: 0,
    summary: [],
    isLoading: true,
    error: null
  })

  const fetchStats = async () => {
    try {
      setStats(prev => ({ ...prev, isLoading: true, error: null }))
      
      const quickStats = await OrphanedFilesCleanupService.getQuickStats()
      
      setStats({
        totalFiles: quickStats.totalFiles,
        totalSizeMB: quickStats.totalSizeMB,
        totalCost: quickStats.totalCost,
        bucketsWithOrphans: quickStats.bucketsWithOrphans,
        summary: quickStats.summary,
        lastScan: quickStats.lastScan,
        isLoading: false,
        error: null
      })
    } catch (error) {
      console.error('Error fetching orphaned files stats:', error)
      setStats(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error desconocido'
      }))
    }
  }

  useEffect(() => {
    fetchStats()

    // Si se especifica un intervalo de refresco, configurar el timer
    if (refreshInterval && refreshInterval > 0) {
      const interval = setInterval(fetchStats, refreshInterval)
      return () => clearInterval(interval)
    }
  }, [refreshInterval])

  return {
    ...stats,
    refetch: fetchStats
  }
}
