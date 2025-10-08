import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Filter,
  RefreshCw,
  Download,
  Calendar,
  Trophy,
  Building,
  GraduationCap,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Info
} from 'lucide-react';
import { AdminStatisticsService, type AdminGlobalRankingUser, type AdminRankingFilters } from '@/services/adminStatisticsService';
import { AdminGlobalRankingExportModal } from '@/components/AdminGlobalRankingExportModal';
import { toast } from 'sonner';

// =====================================
// COMPONENTE DE FILTROS
// =====================================

interface FilterPanelProps {
  filters: AdminRankingFilters;
  onFiltersChange: (filters: AdminRankingFilters) => void;
  disabled?: boolean;
}

function FilterPanel({ filters, onFiltersChange, disabled }: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleFilterChange = (key: keyof AdminRankingFilters, value: string) => {
    onFiltersChange({
      ...filters,
      [key]: value || undefined,
    });
  };

  const clearFilters = () => {
    onFiltersChange({});
  };

  const hasActiveFilters = Object.values(filters).some(value => value && value.trim() !== '');

  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
            {hasActiveFilters && (
              <Badge className="bg-primary text-primary-foreground">
                Activos
              </Badge>
            )}
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsOpen(!isOpen)}
            disabled={disabled}
          >
            {isOpen ? 'Ocultar' : 'Mostrar'}
          </Button>
        </div>
      </CardHeader>
      {isOpen && (
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Curso</label>
              <Input
                placeholder="Ej: 2º ESO"
                value={filters.course || ''}
                onChange={(e) => handleFilterChange('course', e.target.value)}
                disabled={disabled}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Centro</label>
              <Input
                placeholder="Nombre del centro"
                value={filters.center || ''}
                onChange={(e) => handleFilterChange('center', e.target.value)}
                disabled={disabled}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Etapa</label>
              <Select
                value={filters.stage || 'all'}
                onValueChange={(value) => handleFilterChange('stage', value === 'all' ? '' : value)}
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar etapa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las etapas</SelectItem>
                  <SelectItem value="eso">ESO</SelectItem>
                  <SelectItem value="bachillerato">Bachillerato</SelectItem>
                  <SelectItem value="fp_basico">FP Básico</SelectItem>
                  <SelectItem value="fp_medio">FP Medio</SelectItem>
                  <SelectItem value="fp_superior">FP Superior</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Provincia</label>
              <Input
                placeholder="Provincia"
                value={filters.province || ''}
                onChange={(e) => handleFilterChange('province', e.target.value)}
                disabled={disabled}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              disabled={disabled || !hasActiveFilters}
            >
              Limpiar filtros
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// =====================================
// COMPONENTE PRINCIPAL
// =====================================

export default function AdminGlobalRankingPage() {
  const [rankingData, setRankingData] = useState<AdminGlobalRankingUser[]>([]);
  const [filters, setFilters] = useState<AdminRankingFilters>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  
  const pageSize = 50;

  const fetchRankingData = async (page: number = 1, append: boolean = false) => {
    setLoading(true);
    setError(null);

    try {
      const offset = (page - 1) * pageSize;
      const result = await AdminStatisticsService.getAdminRankingData(
        'global',
        undefined,
        filters,
        pageSize,
        offset
      );

      const data = result.data as AdminGlobalRankingUser[];
      
      if (append) {
        setRankingData(prev => [...prev, ...data]);
      } else {
        setRankingData(data);
      }

      setHasMore(result.hasMore);
      
      if (data.length > 0) {
        setTotalCount(data[0].totalCount);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
      toast.error('Error al cargar el ranking');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchRankingData(1, false);
  }, [filters]);

  const handleFiltersChange = (newFilters: AdminRankingFilters) => {
    setFilters(newFilters);
  };

  const handleRefresh = () => {
    fetchRankingData(currentPage, false);
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchRankingData(nextPage, true);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      const prevPage = currentPage - 1;
      setCurrentPage(prevPage);
      fetchRankingData(prevPage, false);
    }
  };

  const handleNextPage = () => {
    if (hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchRankingData(nextPage, false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Nunca';
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getAccountTypeBadge = (isGroupAccount: boolean) => {
    return isGroupAccount ? (
      <Badge variant="secondary">Grupal</Badge>
    ) : (
      <Badge variant="outline">Individual</Badge>
    );
  };

  if (loading && rankingData.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Cargando ranking global...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ranking Global</h1>
          <p className="text-muted-foreground">
            Clasificación completa de todos los estudiantes del sistema
          </p>
          {totalCount > 0 && (
            <p className="text-sm text-muted-foreground mt-1">
              Mostrando {rankingData.length} de {totalCount.toLocaleString()} estudiantes
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button onClick={handleRefresh} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button variant="outline" size="sm" onClick={() => setIsExportModalOpen(true)}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <FilterPanel
        filters={filters}
        onFiltersChange={handleFiltersChange}
        disabled={loading}
      />

      {/* Error Alert */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-red-800">
              <span>Error: {error}</span>
              <Button
                onClick={handleRefresh}
                size="sm"
                variant="outline"
                className="ml-auto"
              >
                Reintentar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabla de ranking */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Ranking Global de Estudiantes
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <TooltipProvider>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20 text-center">
                      <div className="flex items-center justify-center gap-1">
                        Posición
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Posición en el ranking</strong><br/>
                              Ordenado por cantidad de doblones (mayor a menor).<br/>
                              Los primeros 3 lugares muestran trofeos distintivos.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead>Estudiante</TableHead>
                    <TableHead className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        Doblones
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Total de doblones</strong><br/>
                              Suma acumulativa de todos los doblones ganados por completar aventuras,
                              logros y actividades del sistema educativo.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead className="hidden md:table-cell">
                      <div className="flex items-center gap-1">
                        Centro
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Centro educativo</strong><br/>
                              Institución a la que pertenece el estudiante según
                              su asignación en el aula correspondiente.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      <div className="flex items-center gap-1">
                        Aula
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Aula asignada</strong><br/>
                              Grupo o clase específica donde está inscrito el estudiante
                              dentro de su centro educativo.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">
                      <div className="flex items-center gap-1">
                        Curso
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Curso académico</strong><br/>
                              Nivel educativo específico del estudiante
                              (ej: 1º ESO, 2º Bachillerato, etc.)
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead className="hidden xl:table-cell">
                      <div className="flex items-center gap-1">
                        Etapa
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Etapa educativa</strong><br/>
                              Clasificación general del nivel educativo
                              (Primaria, ESO, Bachillerato, etc.)
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead className="hidden xl:table-cell">
                      <div className="flex items-center gap-1">
                        Provincia
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Ubicación geográfica</strong><br/>
                              Provincia donde se encuentra ubicado
                              el centro educativo del estudiante.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead className="hidden sm:table-cell">
                      <div className="flex items-center gap-1">
                        Tipo
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Tipo de cuenta</strong><br/>
                              Individual: cuenta personal del estudiante<br/>
                              Grupal: cuenta compartida por varios estudiantes
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead className="hidden md:table-cell">
                      <div className="flex items-center gap-1">
                        Último acceso
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Última actividad</strong><br/>
                              Fecha y hora del último inicio de sesión
                              del estudiante en la plataforma.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
              <TableBody>
                {rankingData.map((student) => (
                  <TableRow key={`${student.position}-${student.studentId}`} className="hover:bg-muted/50">
                    <TableCell className="text-center font-bold">
                      <div className="flex items-center justify-center">
                        {student.position <= 3 && (
                          <Trophy className={`h-4 w-4 mr-1 ${
                            student.position === 1 ? 'text-yellow-500' :
                            student.position === 2 ? 'text-gray-400' :
                            'text-amber-600'
                          }`} />
                        )}
                        {student.position}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium">{student.displayName}</p>
                        <p className="text-sm text-muted-foreground">@{student.username}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <span className="font-bold">{student.doubloons.toLocaleString()}</span>
                        <span className="text-yellow-400">🪙</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-1">
                        <Building className="h-3 w-3 text-muted-foreground" />
                        <span className="truncate max-w-[150px]">{student.centerName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <div className="flex items-center gap-1">
                        <GraduationCap className="h-3 w-3 text-muted-foreground" />
                        <span className="truncate max-w-[120px]">{student.classroomName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{student.course}</TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <Badge variant="outline" className="capitalize">
                        {student.educationalStage}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        <span>{student.province}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {getAccountTypeBadge(student.isGroupAccount)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(student.lastActivity)}</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          </TooltipProvider>

          {/* Paginación */}
          <div className="flex items-center justify-between p-4 border-t">
            <div className="text-sm text-muted-foreground">
              Página {currentPage} - {rankingData.length} estudiantes mostrados
              {totalCount > 0 && ` de ${totalCount.toLocaleString()} total`}
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={handlePreviousPage}
                disabled={currentPage === 1 || loading}
                variant="outline"
                size="sm"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Anterior
              </Button>
              {hasMore && (
                <Button
                  onClick={handleLoadMore}
                  disabled={loading}
                  variant="outline"
                  size="sm"
                >
                  {loading ? 'Cargando...' : 'Cargar más'}
                </Button>
              )}
              <Button
                onClick={handleNextPage}
                disabled={!hasMore || loading}
                variant="outline"
                size="sm"
              >
                Siguiente
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modal de exportación */}
      <AdminGlobalRankingExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        filters={filters}
      />
    </div>
  );
}
