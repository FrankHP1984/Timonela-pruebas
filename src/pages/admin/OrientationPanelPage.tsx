import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Users, 
  TrendingUp, 
  Activity, 
  AlertTriangle, 
  Target,
  BarChart3,
  RefreshCw,
  Download
} from 'lucide-react'

import { OrientationStatisticsService } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'
import { OrientationAcademicProgressPage } from './OrientationAcademicProgressPage'
import { OrientationActivityPatternsPage } from './OrientationActivityPatternsPage'
import { OrientationComparativeAnalysisPage } from './OrientationComparativeAnalysisPage'
import { OrientationDemographicsPage } from './OrientationDemographicsPage'
import { OrientationEngagementMetricsPage } from './OrientationEngagementMetricsPage'
import { OrientationRiskIndicatorsPage } from './OrientationRiskIndicatorsPage'
import { OrientationStudentProfilesPage } from './OrientationStudentProfilesPage'
import { OrientationExportModal } from '@/components/OrientationExportModal'

interface OrientationPanelPageProps {
  userRole: 'admin' | 'superadmin' | 'tutor'
  centerId?: string
}

export const OrientationPanelPage: React.FC<OrientationPanelPageProps> = ({
  userRole,
  centerId
}) => {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [centers, setCenters] = useState<{ id: string; name: string }[]>([])
  const [selectedCenter, setSelectedCenter] = useState<string>(centerId || '')
  const [overviewStats, setOverviewStats] = useState<any>(null)
  const [activeTab, setActiveTab] = useState('demographics')
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)

  // Cargar datos iniciales
  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      setIsLoading(true)
      
      // Cargar centros disponibles
      const centersData = await OrientationStatisticsService.getCenters()
      setCenters(centersData)
      
      // Cargar estadísticas de resumen
      await loadOverviewStats()
      
    } catch (error) {
      console.error('Error loading initial data:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar los datos iniciales del panel de orientación',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadOverviewStats = async () => {
    try {
      const engagementData = await OrientationStatisticsService.getEngagementMetrics(
        selectedCenter || undefined
      )
      
      if (engagementData.length > 0) {
        setOverviewStats(engagementData[0])
      }
    } catch (error) {
      console.error('Error loading overview stats:', error)
    }
  }

  const handleCenterChange = (centerId: string) => {
    setSelectedCenter(centerId)
    loadOverviewStats()
  }

  const handleRefresh = () => {
    loadInitialData()
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Panel de Orientación y Tutoría</h1>
          <p className="text-muted-foreground">
            Análisis integral del rendimiento y bienestar estudiantil
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Selector de centro */}
          {userRole === 'superadmin' && centers.length > 0 && (
            <select
              value={selectedCenter}
              onChange={(e) => handleCenterChange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Todos los centros</option>
              {centers.map(center => (
                <option key={center.id} value={center.id}>
                  {center.name}
                </option>
              ))}
            </select>
          )}
          
          <Button
            onClick={() => setIsExportModalOpen(true)}
            variant="outline"
            size="sm"
          >
            <Download className="h-4 w-4 mr-2" />
            Exportar Tab Actual
          </Button>
          
          <Button
            onClick={handleRefresh}
            variant="outline"
            size="sm"
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </div>

      {/* Estadísticas de resumen */}
      {overviewStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Estudiantes Totales</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overviewStats.total_students}</div>
              <p className="text-xs text-muted-foreground">
                {overviewStats.active_students} activos ({overviewStats.engagement_rate}%)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rendimiento Promedio</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {Math.round(overviewStats.avg_doubloons_per_student)}
              </div>
              <p className="text-xs text-muted-foreground">
                doblones por estudiante
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tasa de Finalización</CardTitle>
              <Target className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overviewStats.completion_rate}%</div>
              <p className="text-xs text-muted-foreground">
                aventuras completadas
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Intentos Totales</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overviewStats.total_adventure_attempts}</div>
              <p className="text-xs text-muted-foreground">
                {overviewStats.avg_attempts_per_student} por estudiante
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Pestañas principales */}
      <Tabs defaultValue="demographics" className="space-y-4" onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-7">
          <TabsTrigger value="demographics" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Demografía</span>
          </TabsTrigger>
          <TabsTrigger value="academic" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Académico</span>
          </TabsTrigger>
          <TabsTrigger value="activity" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            <span className="hidden sm:inline">Actividad</span>
          </TabsTrigger>
          <TabsTrigger value="profiles" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Perfiles</span>
          </TabsTrigger>
          <TabsTrigger value="risk" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span className="hidden sm:inline">Riesgo</span>
          </TabsTrigger>
          <TabsTrigger value="engagement" className="flex items-center gap-2">
            <Target className="h-4 w-4" />
            <span className="hidden sm:inline">Engagement</span>
          </TabsTrigger>
          <TabsTrigger value="comparative" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Comparativo</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="demographics">
          <OrientationDemographicsPage 
            centerId={selectedCenter}
            userRole={userRole}
          />
        </TabsContent>

        <TabsContent value="academic">
          <OrientationAcademicProgressPage 
            centerId={selectedCenter}
            userRole={userRole}
          />
        </TabsContent>

        <TabsContent value="activity">
          <OrientationActivityPatternsPage 
            centerId={selectedCenter}
            userRole={userRole}
          />
        </TabsContent>

        <TabsContent value="profiles">
          <OrientationStudentProfilesPage 
            centerId={selectedCenter}
            userRole={userRole}
          />
        </TabsContent>

        <TabsContent value="risk">
          <OrientationRiskIndicatorsPage 
            centerId={selectedCenter}
            userRole={userRole}
          />
        </TabsContent>

        <TabsContent value="engagement">
          <OrientationEngagementMetricsPage 
            centerId={selectedCenter}
            userRole={userRole}
          />
        </TabsContent>

        <TabsContent value="comparative">
          <OrientationComparativeAnalysisPage 
            centerId={selectedCenter}
            userRole={userRole}
          />
        </TabsContent>
      </Tabs>

      {/* Información de métricas y cálculos */}
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader>
          <CardTitle className="text-lg">Información de Métricas y Cálculos</CardTitle>
          <CardDescription>
            Cómo se calculan los indicadores y métricas del panel de orientación
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-blue-700 mb-2">📊 Métricas de Rendimiento</h4>
                <div className="text-sm space-y-2 text-muted-foreground">
                  <div>
                    <span className="font-medium">Tasa de Éxito:</span> 
                    <span className="ml-1">(Aventuras Completadas / Aventuras Intentadas) × 100</span>
                  </div>
                  <div>
                    <span className="font-medium">Nivel de Rendimiento:</span>
                    <ul className="ml-4 mt-1 space-y-1">
                      <li>• <span className="text-green-600">Alto:</span> ≥2,000 doblones</li>
                      <li>• <span className="text-yellow-600">Medio:</span> 500-1,999 doblones</li>
                      <li>• <span className="text-red-600">Bajo:</span> &lt;500 doblones</li>
                    </ul>
                  </div>
                  <div>
                    <span className="font-medium">Puntuación Promedio:</span> 
                    <span className="ml-1">Media de scores en intentos de aventuras</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-purple-700 mb-2">🎯 Indicadores de Actividad</h4>
                <div className="text-sm space-y-2 text-muted-foreground">
                  <div>
                    <span className="font-medium">Frecuencia de Actividad:</span>
                    <ul className="ml-4 mt-1 space-y-1">
                      <li>• <span className="text-green-600">Muy activo:</span> Login en últimos 7 días</li>
                      <li>• <span className="text-blue-600">Activo:</span> Login en últimos 14 días</li>
                      <li>• <span className="text-yellow-600">Poco activo:</span> Login en últimos 30 días</li>
                      <li>• <span className="text-red-600">Inactivo:</span> Sin login en 30+ días</li>
                    </ul>
                  </div>
                  <div>
                    <span className="font-medium">Tendencia de Engagement:</span>
                    <span className="ml-1">Comparación de actividad últimos 7 vs 14 días</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-orange-700 mb-2">⚡ Ritmo de Aprendizaje</h4>
                <div className="text-sm space-y-2 text-muted-foreground">
                  <div>
                    <span className="font-medium">Clasificación por Estado Personal:</span>
                    <ul className="ml-4 mt-1 space-y-1">
                      <li>• <span className="text-green-600">Rápido:</span> Estado "Motivado"</li>
                      <li>• <span className="text-red-600">Lento:</span> Estado "Desorientado"</li>
                      <li>• <span className="text-gray-600">Normal:</span> Otros estados</li>
                    </ul>
                  </div>
                  <div>
                    <span className="font-medium">Estilo de Aprendizaje:</span>
                    <span className="ml-1">Inferido de habilidades registradas (Teórico/Práctico/Mixto)</span>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-medium text-red-700 mb-2">⚠️ Indicadores de Riesgo</h4>
                <div className="text-sm space-y-2 text-muted-foreground">
                  <div>
                    <span className="font-medium">Nivel de Riesgo:</span>
                    <ul className="ml-4 mt-1 space-y-1">
                      <li>• <span className="text-red-600">Alto:</span> Sin login 30+ días Y &lt;100 doblones</li>
                      <li>• <span className="text-yellow-600">Medio:</span> Sin login 14+ días O &lt;300 doblones</li>
                      <li>• <span className="text-green-600">Bajo:</span> Actividad regular y rendimiento adecuado</li>
                    </ul>
                  </div>
                  <div>
                    <span className="font-medium">Ratio de Fallos:</span>
                    <span className="ml-1">(Intentos con score &lt;50 / Total intentos) × 100</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <Badge variant="secondary" className="mb-2">Fuentes de Datos</Badge>
            <p className="text-sm text-muted-foreground">
              Los cálculos se basan en datos de: <span className="font-medium">student_adventure_attempts</span> (actividad y puntuaciones), 
              <span className="font-medium">student_doubloons</span> (rendimiento), <span className="font-medium">additional_forms</span> (perfil personal), 
              <span className="font-medium">auth.users</span> (actividad de login) y relaciones con centros y aulas.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Modal de exportación */}
      <OrientationExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        exportType={activeTab as any}
        centerId={selectedCenter}
        userRole={userRole}
      />
    </div>
  )
}
