import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Trophy, 
  Building, 
  GraduationCap,
  Activity,
  RefreshCw,
  Download,
  ExternalLink,
  Info
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AdminStatisticsService, type AdminGlobalStatistics, type AdminDoubloonsDistribution, type AdminGlobalRankingUser, type AdminCenterStatistics, type AdminClassroomRankingUser } from '@/services/adminStatisticsService';
import { CenterManagementService } from '@/services/center-management.service';
import { type Center } from '@/types/centers';
import { toast } from 'sonner';
import { AdminStatisticsExportModal } from '@/components/AdminStatisticsExportModal';

// =====================================
// COMPONENTE DE TARJETA DE MÉTRICA
// =====================================

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

function MetricCard({ title, value, icon: Icon, trend, className = '' }: MetricCardProps) {
  const getTooltipContent = (title: string) => {
    switch (title) {
      case 'Total Estudiantes':
        return 'Número total de estudiantes registrados en la plataforma. Incluye cuentas individuales y grupales activas e inactivas.';
      case 'Centros Educativos':
        return 'Cantidad de centros educativos registrados en el sistema. Cada centro puede tener múltiples aulas.';
      case 'Total Aulas':
        return 'Número total de aulas creadas en todos los centros. Cada aula puede contener múltiples estudiantes.';
      case 'Doblones Totales':
        return 'Suma total de doblones acumulados por todos los estudiantes. Los doblones se ganan completando aventuras y desafíos.';
      default:
        return title;
    }
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Card className={`${className} cursor-help hover:shadow-md transition-shadow`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    {title}
                    <Info className="h-3 w-3" />
                  </p>
                  <p className="text-2xl font-bold">{value}</p>
                  {trend && (
                    <p className={`text-xs flex items-center mt-1 ${
                      trend.isPositive ? 'text-green-600' : 'text-red-600'
                    }`}>
                      <TrendingUp className={`h-3 w-3 mr-1 ${
                        trend.isPositive ? '' : 'rotate-180'
                      }`} />
                      {trend.value > 0 ? '+' : ''}{trend.value}% (últimos 30 días)
                    </p>
                  )}
                </div>
                <Icon className="h-8 w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs">
          <p>{getTooltipContent(title)}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// =====================================
// COMPONENTE DE DISTRIBUCIÓN DE DOBLONES
// =====================================

interface DoubloonsDistributionProps {
  data: AdminDoubloonsDistribution[];
}

function DoubloonsDistribution({ data }: DoubloonsDistributionProps) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Distribución de Doblones
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No hay datos disponibles</p>
        </CardContent>
      </Card>
    );
  }

  const maxCount = Math.max(...data.map(d => d.studentCount));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          Distribución de Doblones
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p>Muestra cómo se distribuyen los doblones entre TODOS los estudiantes registrados por rangos. 
                Incluye estudiantes sin actividad (0 doblones) para mostrar la adopción real de la plataforma.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {data.map((range, index) => (
            <div key={index} className="space-y-2">
              <div className="flex justify-between items-center">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-sm font-medium cursor-help hover:text-primary">
                        {range.rangeLabel}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-xs">
                      <p>Rango de doblones: {range.rangeLabel}. 
                      Los estudiantes en este rango han acumulado entre estos valores de doblones.</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <div className="flex items-center gap-2">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="text-sm text-muted-foreground cursor-help">
                          {range.studentCount} estudiantes ({range.percentage}%)
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Número de estudiantes en este rango y su porcentaje respecto al total de estudiantes registrados (incluye inactivos).</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge variant="outline" className="cursor-help">
                          {range.totalDoubloonsInRange.toLocaleString()} 🪙
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Suma total de doblones acumulados por todos los estudiantes en este rango.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(range.studentCount / maxCount) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================
// COMPONENTE DE TOP CENTROS
// =====================================

interface TopCentersProps {
  centers: Array<{
    center_name: string;
    total_doubloons: number;
    student_count: number;
  }>;
}

function TopCenters({ centers }: TopCentersProps) {
  if (!centers || centers.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Top Centros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No hay datos disponibles</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          Top Centros por Doblones
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p>Ranking de centros educativos ordenados por la suma total de doblones de todos sus estudiantes. 
                Refleja el rendimiento global de cada centro.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {centers.slice(0, 5).map((center, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold cursor-help ${
                        index === 0 ? 'bg-yellow-500' :
                        index === 1 ? 'bg-gray-400' :
                        index === 2 ? 'bg-amber-600' : 'bg-blue-500'
                      }`}>
                        {index + 1}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p>Posición #{index + 1} en el ranking de centros</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <div>
                  <p className="font-medium">{center.center_name}</p>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="text-sm text-muted-foreground cursor-help hover:text-primary">
                          {center.student_count} estudiantes
                        </p>
                      </TooltipTrigger>
                      <TooltipContent side="top">
                        <p>Número total de estudiantes registrados en este centro educativo</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge variant="secondary" className="cursor-help">
                      {center.total_doubloons.toLocaleString()} 🪙
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    <p>Suma total de doblones acumulados por todos los estudiantes de este centro</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================
// COMPONENTE DE TOP ESTUDIANTES
// =====================================

interface TopStudentsProps {
  students: AdminGlobalRankingUser[];
  loading?: boolean;
}

function TopStudents({ students, loading }: TopStudentsProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Top 10 Estudiantes Globales
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg animate-pulse">
                <div className="w-8 h-8 bg-muted rounded-full"></div>
                <div className="flex-1">
                  <div className="h-4 bg-muted rounded w-24 mb-1"></div>
                  <div className="h-3 bg-muted rounded w-16"></div>
                </div>
                <div className="h-6 w-16 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!students || students.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Top 10 Estudiantes Globales
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No hay datos disponibles</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Top 10 Estudiantes Globales
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-xs">
                <p>Ranking global de los 10 estudiantes con más doblones acumulados en toda la plataforma. 
                Incluye tanto cuentas individuales como grupales.</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {students.slice(0, 10).map((student, index) => (
            <div key={student.studentId} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs cursor-help ${
                      index === 0 ? 'bg-yellow-500' :
                      index === 1 ? 'bg-gray-400' :
                      index === 2 ? 'bg-amber-600' : 'bg-blue-500'
                    }`}>
                      {index + 1}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    <p>Posición #{index + 1} en el ranking global de estudiantes</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <div className="flex-1 min-w-0">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <p className="font-medium truncate cursor-help hover:text-primary">{student.displayName}</p>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p>Nombre del estudiante o cuenta grupal</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <p className="text-sm text-muted-foreground truncate cursor-help hover:text-primary">
                        {student.centerName || 'Sin centro'} - {student.classroomName || 'Sin aula'}
                      </p>
                    </TooltipTrigger>
                    <TooltipContent side="top">
                      <p>Centro educativo y aula a la que pertenece el estudiante</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge variant="secondary" className="cursor-help">
                      {student.doubloons.toLocaleString()} 🪙
                    </Badge>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    <p>Total de doblones acumulados por este estudiante</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================
// COMPONENTE DE ESTADÍSTICAS DE CENTROS
// =====================================

interface CenterStatsProps {
  centerStats: (AdminCenterStatistics & { centerId: string })[];
  loading?: boolean;
}

function CenterStatistics({ centerStats, loading }: CenterStatsProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Estadísticas por Centro
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="p-4 border rounded-lg animate-pulse">
                <div className="h-5 bg-muted rounded w-32 mb-3"></div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-4 bg-muted rounded w-20"></div>
                  <div className="h-4 bg-muted rounded w-24"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!centerStats || centerStats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            Estadísticas por Centro
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No hay datos disponibles</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building className="h-5 w-5" />
          Top 5 Centros por Doblones
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {centerStats.map((center) => (
            <div key={center.centerId} className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">{center.centerName}</h4>
                <Badge variant="outline">{center.totalDoubloons.toLocaleString()} 🪙</Badge>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Estudiantes</p>
                  <p className="font-medium">{center.totalStudents}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Aulas</p>
                  <p className="font-medium">{center.totalClassrooms}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Promedio</p>
                  <p className="font-medium">{Math.round(center.averageDoubloons)} 🪙</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Top Estudiante</p>
                  <p className="font-medium truncate" title={center.topStudentName}>
                    {center.topStudentName} ({center.topStudentDoubloons} 🪙)
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================
// COMPONENTE DE RANKINGS POR AULA
// =====================================

interface ClassroomRankingsProps {
  classroomRankings: Array<{
    classroomId: string;
    classroomName: string;
    centerName: string;
    course: string;
    students: AdminClassroomRankingUser[];
    totalDoubloons: number;
  }>;
  loading?: boolean;
}

function ClassroomRankings({ classroomRankings, loading }: ClassroomRankingsProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5" />
            Rankings por Aula
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="border rounded-lg p-4 animate-pulse">
                <div className="h-5 bg-muted rounded w-40 mb-4"></div>
                <div className="space-y-3">
                  {[...Array(3)].map((_, j) => (
                    <div key={j} className="flex items-center gap-3">
                      <div className="w-6 h-6 bg-muted rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-muted rounded w-24 mb-1"></div>
                        <div className="h-3 bg-muted rounded w-16"></div>
                      </div>
                      <div className="h-6 w-16 bg-muted rounded"></div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!classroomRankings || classroomRankings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5" />
            Rankings por Aula
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No hay datos disponibles</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5" />
          Top 5 Aulas por Doblones
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {classroomRankings.map((classroom) => (
            <div key={classroom.classroomId} className="border rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-lg">{classroom.classroomName}</h4>
                  <p className="text-sm text-muted-foreground">
                    {classroom.centerName} • {classroom.course}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    {classroom.students.length} estudiantes
                  </Badge>
                  <Badge variant="secondary">
                    {classroom.totalDoubloons.toLocaleString()} 🪙 total
                  </Badge>
                </div>
              </div>
              
              <div className="space-y-2">
                {classroom.students.slice(0, 5).map((student, index) => (
                  <div key={student.studentId} className="flex items-center gap-3 p-2 bg-muted/30 rounded-lg">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white font-bold text-xs ${
                      index === 0 ? 'bg-yellow-500' :
                      index === 1 ? 'bg-gray-400' :
                      index === 2 ? 'bg-amber-600' : 'bg-blue-500'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{student.displayName}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{student.adventuresCompleted} aventuras</span>
                        {student.isGroupAccount && (
                          <Badge variant="secondary" className="text-xs px-1 py-0">Grupal</Badge>
                        )}
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {student.doubloons.toLocaleString()} 🪙
                    </Badge>
                  </div>
                ))}
                
                {classroom.students.length > 5 && (
                  <p className="text-xs text-muted-foreground text-center pt-2">
                    y {classroom.students.length - 5} estudiantes más...
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// =====================================
// COMPONENTE PRINCIPAL
// =====================================

export default function AdminStatisticsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [globalStats, setGlobalStats] = useState<AdminGlobalStatistics | null>(null);
  const [doubloonsDistribution, setDoubloonsDistribution] = useState<AdminDoubloonsDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Nuevos estados para rankings
  const [topStudents, setTopStudents] = useState<AdminGlobalRankingUser[]>([]);
  const [centerStats, setCenterStats] = useState<(AdminCenterStatistics & { centerId: string })[]>([]);
  const [classroomRankings, setClassroomRankings] = useState<Array<{
    classroomId: string;
    classroomName: string;
    centerName: string;
    course: string;
    students: AdminClassroomRankingUser[];
    totalDoubloons: number;
  }>>([]);
  const [loadingRankings, setLoadingRankings] = useState(false);

  // Estados para el modal de exportación
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportType, setExportType] = useState<'global' | 'rankings' | 'distribution' | 'growth'>('global');

  // Función para generar rutas según el rol del usuario
  const getStatisticsRoute = (page: string) => {
    const baseRole = user?.role === 'superadmin' ? 'superadmin' : 'admin';
    return `/dashboard/${baseRole}/statistics/${page}`;
  };

  const fetchGlobalStatistics = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const [statsData, distributionData] = await Promise.all([
        AdminStatisticsService.getGlobalStatistics(),
        AdminStatisticsService.getDoubloonsDistribution()
      ]);

      setGlobalStats(statsData);
      setDoubloonsDistribution(distributionData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
      toast.error('Error al cargar las estadísticas');
    } finally {
      setLoading(false);
    }
  };

  const fetchRankingStatistics = async () => {
    if (loadingRankings) return;
    
    setLoadingRankings(true);
    try {
      // Cargar top estudiantes globales
      const topStudentsData = await AdminStatisticsService.getGlobalRanking({}, 10, 0);
      setTopStudents(topStudentsData);

      // Cargar centros y sus estadísticas
      const centerService = new CenterManagementService();
      const centersResult = await centerService.getAllCenters();
      
      if (centersResult.data) {
        // Obtener estadísticas de TODOS los centros
        const centerStatsPromises = centersResult.data.map(async (center: Center) => {
          const stats = await AdminStatisticsService.getCenterStatistics(center.id);
          return stats ? { ...stats, centerId: center.id } : null;
        });

        const centerStatsResults = await Promise.all(centerStatsPromises);
        const validCenterStats = centerStatsResults.filter(Boolean) as (AdminCenterStatistics & { centerId: string })[];
        
        // Ordenar por total de doblones (descendente) y tomar los top 5
        const topCenterStats = validCenterStats
          .sort((a, b) => b.totalDoubloons - a.totalDoubloons)
          .slice(0, 5);
        
        setCenterStats(topCenterStats);

        // Cargar aulas y sus rankings (obtener de todos los centros)
        const classroomPromises = centersResult.data.map(async (center: Center) => {
          const classroomsResult = await centerService.getClassroomsByCenter(center.id);
          if (classroomsResult.data) {
            return classroomsResult.data.map(classroom => ({
              ...classroom,
              centerName: center.name
            }));
          }
          return [];
        });

        const allClassrooms = (await Promise.all(classroomPromises)).flat();
        
        // Obtener estadísticas de todas las aulas
        const classroomRankingPromises = allClassrooms.map(async (classroom) => {
          const students = await AdminStatisticsService.getClassroomRanking(classroom.id, {}, 10, 0);
          const totalDoubloons = students.reduce((sum, student) => sum + student.doubloons, 0);
          return {
            classroomId: classroom.id,
            classroomName: classroom.group_name,
            centerName: classroom.centerName,
            course: classroom.course,
            students: students,
            totalDoubloons: totalDoubloons
          };
        });

        const classroomRankingsData = await Promise.all(classroomRankingPromises);
        
        // Filtrar aulas con estudiantes y ordenar por total de doblones (descendente)
        const topClassroomRankings = classroomRankingsData
          .filter(cr => cr.students.length > 0)
          .sort((a, b) => b.totalDoubloons - a.totalDoubloons)
          .slice(0, 5); // Top 5 aulas
        
        setClassroomRankings(topClassroomRankings);
      }
    } catch (err) {
      console.error('Error loading ranking statistics:', err);
    } finally {
      setLoadingRankings(false);
    }
  };

  useEffect(() => {
    fetchGlobalStatistics();
  }, []);

  useEffect(() => {
    if (activeTab === 'rankings') {
      fetchRankingStatistics();
    }
  }, [activeTab]);

  const handleRefresh = () => {
    fetchGlobalStatistics();
    if (activeTab === 'rankings') {
      fetchRankingStatistics();
    }
  };

  const handleExportClick = () => {
    // Determinar el tipo de exportación basado en la pestaña activa
    let exportTypeToUse: 'global' | 'rankings' | 'distribution' | 'growth' = 'global';
    
    switch (activeTab) {
      case 'overview':
        exportTypeToUse = 'global';
        break;
      case 'distribution':
        exportTypeToUse = 'distribution';
        break;
      case 'activity':
        exportTypeToUse = 'growth';
        break;
      case 'rankings':
        exportTypeToUse = 'rankings';
        break;
      default:
        exportTypeToUse = 'global';
    }
    
    setExportType(exportTypeToUse);
    setIsExportModalOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Cargando estadísticas...</p>
        </div>
      </div>
    );
  }

  if (error || !globalStats) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center space-y-4">
            <p className="text-red-600">Error: {error || 'No se pudieron cargar los datos'}</p>
            <Button onClick={handleRefresh} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Reintentar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Estadísticas del Sistema</h1>
            <p className="text-muted-foreground">
              Vista general del rendimiento y métricas de la plataforma
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Actualizar
            </Button>
            <Button onClick={handleExportClick} variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
          </div>
        </div>

      {/* Métricas principales */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Estudiantes"
          value={globalStats.totalStudents.toLocaleString()}
          icon={Users}
          trend={{
            value: globalStats.growthMetrics.new_students_last_30_days,
            isPositive: globalStats.growthMetrics.new_students_last_30_days >= 0
          }}
        />
        <MetricCard
          title="Centros Educativos"
          value={globalStats.totalCenters.toLocaleString()}
          icon={Building}
          trend={{
            value: globalStats.growthMetrics.new_centers_last_30_days,
            isPositive: globalStats.growthMetrics.new_centers_last_30_days >= 0
          }}
        />
        <MetricCard
          title="Total Aulas"
          value={globalStats.totalClassrooms.toLocaleString()}
          icon={GraduationCap}
        />
        <MetricCard
          title="Doblones Totales"
          value={`${globalStats.totalDoubloons.toLocaleString()} 🪙`}
          icon={Trophy}
          trend={{
            value: globalStats.growthMetrics.doubloons_earned_last_30_days,
            isPositive: globalStats.growthMetrics.doubloons_earned_last_30_days > 0
          }}
        />
      </div>

      {/* Tabs con contenido detallado */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Vista General</TabsTrigger>
          <TabsTrigger value="distribution">Distribución</TabsTrigger>
          <TabsTrigger value="activity">Actividad</TabsTrigger>
          <TabsTrigger value="rankings">Rankings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <TopCenters centers={globalStats.topCenters} />
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Historial de Logins
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Métricas basadas en los últimos logins registrados en auth.users.last_sign_in_at. 
                        No refleja actividad real en la plataforma sino únicamente inicios de sesión.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-sm cursor-help hover:text-primary">Con login hoy</span>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p>Estudiantes que han iniciado sesión hoy (basado en last_sign_in_at)</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <Badge>{globalStats.activityOverview.active_today}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-sm cursor-help hover:text-primary">Con login esta semana</span>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p>Estudiantes que han iniciado sesión en los últimos 7 días (basado en last_sign_in_at)</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <Badge>{globalStats.activityOverview.active_this_week}</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-sm cursor-help hover:text-primary">Con login este mes</span>
                        </TooltipTrigger>
                        <TooltipContent side="left">
                          <p>Estudiantes que han iniciado sesión en los últimos 30 días (basado en last_sign_in_at)</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <Badge>{globalStats.activityOverview.active_this_month}</Badge>
                  </div>
                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="text-sm cursor-help hover:text-primary">Cuentas grupales</span>
                          </TooltipTrigger>
                          <TooltipContent side="left">
                            <p>Estudiantes registrados como cuentas grupales (varios estudiantes comparten una cuenta)</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <Badge variant="secondary">{globalStats.activityOverview.total_group_accounts}</Badge>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="text-sm cursor-help hover:text-primary">Cuentas individuales</span>
                          </TooltipTrigger>
                          <TooltipContent side="left">
                            <p>Estudiantes con cuenta individual (un estudiante por cuenta)</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <Badge variant="secondary">{globalStats.activityOverview.total_individual_accounts}</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Análisis de Distribución</h3>
            <Button 
              onClick={() => {
                setExportType('distribution');
                setIsExportModalOpen(true);
              }} 
              variant="outline" 
              size="sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar Distribución
            </Button>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <DoubloonsDistribution data={doubloonsDistribution} />
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Distribución por Etapa
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Distribución de estudiantes por etapa educativa (Primaria, Secundaria, Bachillerato, etc.). 
                        Basado en la configuración de las aulas.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(globalStats.studentsByStage).map(([stage, count]) => (
                    <div key={stage} className="flex justify-between items-center">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="text-sm font-medium capitalize cursor-help hover:text-primary">{stage}</span>
                          </TooltipTrigger>
                          <TooltipContent side="left">
                            <p>Etapa educativa: {stage}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge variant="outline" className="cursor-help">{count} estudiantes</Badge>
                          </TooltipTrigger>
                          <TooltipContent side="right">
                            <p>Número de estudiantes registrados en esta etapa educativa</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium">Métricas de Actividad y Crecimiento</h3>
            <Button 
              onClick={() => {
                setExportType('growth');
                setIsExportModalOpen(true);
              }} 
              variant="outline" 
              size="sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar Métricas
            </Button>
          </div>
          
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Métricas de Crecimiento
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Métricas de crecimiento de la plataforma en los últimos 30 días. 
                        Incluye nuevos registros y actividad generada.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="p-4 bg-green-50 rounded-lg cursor-help hover:bg-green-100 transition-colors">
                          <p className="text-sm text-green-800">Nuevos estudiantes (30 días)</p>
                          <p className="text-2xl font-bold text-green-900">
                            +{globalStats.growthMetrics.new_students_last_30_days}
                          </p>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Número de estudiantes registrados en los últimos 30 días. 
                        Incluye tanto cuentas individuales como grupales.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="p-4 bg-blue-50 rounded-lg cursor-help hover:bg-blue-100 transition-colors">
                          <p className="text-sm text-blue-800">Nuevos centros (30 días)</p>
                          <p className="text-2xl font-bold text-blue-900">
                            +{globalStats.growthMetrics.new_centers_last_30_days}
                          </p>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Número de centros educativos registrados en los últimos 30 días.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="p-4 bg-yellow-50 rounded-lg cursor-help hover:bg-yellow-100 transition-colors">
                          <p className="text-sm text-yellow-800">Doblones ganados (30 días)</p>
                          <p className="text-2xl font-bold text-yellow-900">
                            +{globalStats.growthMetrics.doubloons_earned_last_30_days.toLocaleString()} 🪙
                          </p>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Total de doblones ganados por todos los estudiantes en los últimos 30 días. 
                        Se obtienen completando aventuras y desafíos.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building className="h-5 w-5" />
                  Distribución Geográfica
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <p>Distribución de estudiantes por provincia según la ubicación de sus centros educativos. 
                        Ordenado de mayor a menor número de estudiantes.</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {Object.entries(globalStats.studentsByProvince)
                    .sort(([,a], [,b]) => b - a)
                    .map(([province, count]) => (
                    <div key={province} className="flex justify-between items-center">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="text-sm font-medium cursor-help hover:text-primary">{province}</span>
                          </TooltipTrigger>
                          <TooltipContent side="left">
                            <p>Provincia: {province}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Badge variant="outline" className="cursor-help">{count} estudiantes</Badge>
                          </TooltipTrigger>
                          <TooltipContent side="right">
                            <p>Número de estudiantes en centros de esta provincia</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="rankings" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-1">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  Rankings y Análisis Detallados
                </CardTitle>
                <div className="flex items-center gap-2">
                  {loadingRankings && (
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                  )}
                  <Button 
                    onClick={() => {
                      setExportType('rankings');
                      setIsExportModalOpen(true);
                    }} 
                    variant="outline" 
                    size="sm"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Exportar Rankings
                  </Button>
                  <Badge variant="secondary" className="text-xs">
                    Páginas navegables
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <ExternalLink className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-blue-900 mb-1">Navegación a Páginas Especializadas</h4>
                      <p className="text-sm text-blue-700">
                        Cada sección cuenta con una página dedicada con funcionalidades avanzadas. 
                        Haz clic en los botones o enlaces para acceder a análisis más detallados.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid gap-6">
                  {/* Sección Top Estudiantes */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <Button 
                        className="h-16 flex flex-col items-center justify-center space-y-1 px-6" 
                        variant="outline"
                        onClick={() => navigate(getStatisticsRoute('ranking'))}
                      >
                        <div className="flex items-center gap-2">
                          <Users className="h-6 w-6" />
                          <ExternalLink className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-medium">Ranking Global</span>
                      </Button>
                      <div className="text-sm text-muted-foreground">
                        Top 10 estudiantes con más doblones a nivel global • <span className="text-primary cursor-pointer" onClick={() => navigate(getStatisticsRoute('ranking'))}>Ver página completa →</span>
                      </div>
                    </div>
                    <TopStudents students={topStudents} loading={loadingRankings} />
                  </div>

                  {/* Sección Estadísticas de Centros */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <Button 
                        className="h-16 flex flex-col items-center justify-center space-y-1 px-6" 
                        variant="outline"
                        onClick={() => navigate(getStatisticsRoute('ranking'))}
                      >
                        <div className="flex items-center gap-2">
                          <Building className="h-6 w-6" />
                          <ExternalLink className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-medium">Por Centro</span>
                      </Button>
                      <div className="text-sm text-muted-foreground">
                        Estadísticas detalladas de cada centro educativo • <span className="text-primary cursor-pointer" onClick={() => navigate(getStatisticsRoute('ranking'))}>Ver rankings por centro →</span>
                      </div>
                    </div>
                    <CenterStatistics centerStats={centerStats} loading={loadingRankings} />
                  </div>

                  {/* Sección Por Aula */}
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <Button 
                        className="h-16 flex flex-col items-center justify-center space-y-1 px-6" 
                        variant="outline"
                        onClick={() => navigate(getStatisticsRoute('students'))}
                      >
                        <div className="flex items-center gap-2">
                          <GraduationCap className="h-6 w-6" />
                          <ExternalLink className="h-4 w-4" />
                        </div>
                        <span className="text-sm font-medium">Por Aula</span>
                      </Button>
                      <div className="text-sm text-muted-foreground">
                        Rankings específicos de cada aula con top estudiantes • <span className="text-primary cursor-pointer" onClick={() => navigate(getStatisticsRoute('students'))}>Ver progreso por aula →</span>
                      </div>
                    </div>
                    <ClassroomRankings classroomRankings={classroomRankings} loading={loadingRankings} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal de exportación */}
      <AdminStatisticsExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        exportType={exportType}
      />
      </div>
    </TooltipProvider>
  );
}
