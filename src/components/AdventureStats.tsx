import { Card, CardContent } from '@/components/ui/card'
import { useAdventureSession } from '@/hooks/useAdventureSession'

interface AdventureStatsProps {
  session: ReturnType<typeof useAdventureSession>['session']
  getSessionStats: ReturnType<typeof useAdventureSession>['getSessionStats']
}

/**
 * Componente para mostrar estadísticas en tiempo real de la aventura
 */
export default function AdventureStats({ session, getSessionStats }: AdventureStatsProps) {
  const stats = getSessionStats()
  
  if (!session || !stats) {
    return null
  }

  return (
    <Card className="absolute top-20 left-4 bg-black/40 border-white/20 text-white z-10">
      <CardContent className="p-3">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="text-center">
            <div className="text-xs text-white/70">Doblones</div>
            <div className="font-bold text-yellow-400">{session.totalDoubloons}</div>
          </div>
          
          <div className="text-center">
            <div className="text-xs text-white/70">Score</div>
            <div className="font-bold text-blue-400">{session.totalScore}</div>
          </div>
          
          <div className="text-center">
            <div className="text-xs text-white/70">Respuestas</div>
            <div className="font-bold text-green-400">{stats.totalAnswers}</div>
          </div>
          
          <div className="text-center">
            <div className="text-xs text-white/70">Correctas</div>
            <div className="font-bold text-green-400">{stats.correctAnswers}</div>
          </div>
        </div>
          {/* Indicador de progreso */}
        <div className="mt-2">
          <div className="flex justify-between text-xs text-white/70 mb-1">
            <span>Progreso</span>
            <span>
              {Math.round(stats.duration / 60000)}m {Math.round((stats.duration % 60000) / 1000)}s
            </span>
          </div>
          <div className="h-1 bg-white/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-400 to-green-400 transition-all duration-300"
              style={{ width: `${Math.min(100, (stats.totalAnswers / 10) * 100)}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
