/**
 * Contexto para compartir estadísticas de archivos huérfanos
 * Evita múltiples llamadas API duplicadas
 */
import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { OrphanedFilesCleanupService } from '@/services/orphaned-files-cleanup.service'

interface OrphanedFilesStats {
  totalFiles: number
  totalSizeMB: number
  totalCost: number
  bucketsWithOrphans: number
  isLoading: boolean
  error: string | null
  lastUpdated: Date | null
}

interface OrphanedFilesContextType {
  stats: OrphanedFilesStats
  refetch: () => Promise<void>
  isRefetching: boolean
}

const OrphanedFilesContext = createContext<OrphanedFilesContextType | undefined>(undefined)

interface OrphanedFilesProviderProps {
  children: ReactNode
  refreshInterval?: number
}

export function OrphanedFilesProvider({ 
  children, 
  refreshInterval = 60000 // 1 minuto por defecto
}: OrphanedFilesProviderProps) {
  const [stats, setStats] = useState<OrphanedFilesStats>({
    totalFiles: 0,
    totalSizeMB: 0,
    totalCost: 0,
    bucketsWithOrphans: 0,
    isLoading: true,
    error: null,
    lastUpdated: null
  })
  
  const [isRefetching, setIsRefetching] = useState(false)

  const fetchStats = async () => {
    try {
      setIsRefetching(true)
      setStats(prev => ({ ...prev, isLoading: true, error: null }))
      
      const quickStats = await OrphanedFilesCleanupService.getQuickStats()
      
      setStats({
        totalFiles: quickStats.totalFiles,
        totalSizeMB: quickStats.totalSizeMB,
        totalCost: quickStats.totalCost,
        bucketsWithOrphans: quickStats.bucketsWithOrphans,
        isLoading: false,
        error: null,
        lastUpdated: new Date()
      })
    } catch (error) {
      console.error('Error fetching orphaned files stats:', error)
      setStats(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Error desconocido',
        lastUpdated: new Date()
      }))
    } finally {
      setIsRefetching(false)
    }
  }

  useEffect(() => {
    fetchStats()

    // Configurar intervalo de refresco
    if (refreshInterval > 0) {
      const interval = setInterval(fetchStats, refreshInterval)
      return () => clearInterval(interval)
    }
  }, [refreshInterval])

  return (
    <OrphanedFilesContext.Provider value={{ stats, refetch: fetchStats, isRefetching }}>
      {children}
    </OrphanedFilesContext.Provider>
  )
}

export function useOrphanedFilesContext() {
  const context = useContext(OrphanedFilesContext)
  if (context === undefined) {
    throw new Error('useOrphanedFilesContext must be used within an OrphanedFilesProvider')
  }
  return context
}
