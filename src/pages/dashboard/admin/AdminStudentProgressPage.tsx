import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import ProgressBar from '@/components/ui/ProgressBar';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import {
  TrendingUp,
  Filter,
  RefreshCw,
  Download,
  Calendar,
  Trophy,
  Building,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Clock,
  CheckCircle,
  Info,
  Eye,
  FileText,
  FileSpreadsheet
} from 'lucide-react';
import { AdminStatisticsService, type AdminStudentProgress, type AdminRankingFilters } from '@/services/adminStatisticsService';
import { CenterManagementService } from '@/services/center-management.service';
import { type Center } from '@/types/centers';
import { toast } from 'sonner';

// =====================================
// INTERFACES Y TIPOS PARA EXPORTACIÓN
// =====================================

interface ExportField {
  key: string;
  label: string;
  description: string;
  selected: boolean;
  category: 'basic' | 'academic' | 'progress' | 'activity';
}

// =====================================
// COMPONENTE DE EXPORTACIÓN
// =====================================

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: AdminStudentProgress[];
  totalCount: number;
  onExport: (selectedFields: string[], filename: string, format: 'csv' | 'excel') => void;
  loading?: boolean;
}

function ExportModal({ isOpen, onClose, data, totalCount, onExport, loading }: ExportModalProps) {
  const [exportFields, setExportFields] = useState<ExportField[]>([
    // Información básica
    { key: 'username', label: 'Usuario', description: 'Nombre de usuario único del estudiante', selected: true, category: 'basic' },
    { key: 'displayName', label: 'Nombre completo', description: 'Nombre y apellidos del estudiante', selected: true, category: 'basic' },
    { key: 'totalDoubloons', label: 'Doblones totales', description: 'Suma total de doblones ganados', selected: true, category: 'basic' },
    
    // Información académica
    { key: 'centerName', label: 'Centro educativo', description: 'Nombre del centro donde estudia', selected: true, category: 'academic' },
    { key: 'classroomName', label: 'Aula', description: 'Nombre del aula asignada', selected: true, category: 'academic' },
    { key: 'course', label: 'Curso', description: 'Curso académico del estudiante', selected: true, category: 'academic' },
    
    // Progreso
    { key: 'adventuresCompleted', label: 'Aventuras completadas', description: 'Número de aventuras finalizadas', selected: true, category: 'progress' },
    { key: 'adventuresTotal', label: 'Aventuras totales', description: 'Total de aventuras disponibles', selected: false, category: 'progress' },
    { key: 'completionPercentage', label: 'Porcentaje de progreso', description: 'Porcentaje de aventuras completadas', selected: true, category: 'progress' },
    
    // Actividad
    { key: 'lastActivity', label: 'Último acceso', description: 'Fecha del último inicio de sesión', selected: true, category: 'activity' },
    { key: 'daysSinceLastActivity', label: 'Días desde último acceso', description: 'Número de días transcurridos', selected: false, category: 'activity' },
    { key: 'isGroupAccount', label: 'Tipo de cuenta', description: 'Individual o grupal', selected: false, category: 'activity' },
  ]);

  const [filename, setFilename] = useState(() => {
    const date = new Date().toISOString().split('T')[0];
    return `progreso_estudiantes_${date}`;
  });

  const [exportFormat, setExportFormat] = useState<'csv' | 'excel'>('csv');

  const handleFieldToggle = (fieldKey: string) => {
    setExportFields(prev => 
      prev.map(field => 
        field.key === fieldKey 
          ? { ...field, selected: !field.selected }
          : field
      )
    );
  };

  const handleSelectAllInCategory = (category: string, selected: boolean) => {
    setExportFields(prev => 
      prev.map(field => 
        field.category === category 
          ? { ...field, selected }
          : field
      )
    );
  };

  const handleExport = () => {
    const selectedFieldKeys = exportFields
      .filter(field => field.selected)
      .map(field => field.key);
    
    if (selectedFieldKeys.length === 0) {
      toast.error('Selecciona al menos un campo para exportar');
      return;
    }

    onExport(selectedFieldKeys, filename, exportFormat);
  };

  const selectedFields = exportFields.filter(f => f.selected);
  const previewData = data.slice(0, 3); // Mostrar solo 3 filas de vista previa

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'basic': return <Trophy className="h-4 w-4" />;
      case 'academic': return <GraduationCap className="h-4 w-4" />;
      case 'progress': return <TrendingUp className="h-4 w-4" />;
      case 'activity': return <Clock className="h-4 w-4" />;
      default: return <Info className="h-4 w-4" />;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'basic': return 'Información Básica';
      case 'academic': return 'Información Académica';
      case 'progress': return 'Progreso';
      case 'activity': return 'Actividad';
      default: return 'Otros';
    }
  };

  const formatPreviewValue = (value: any, fieldKey: string) => {
    if (value === null || value === undefined) return 'N/A';
    
    switch (fieldKey) {
      case 'totalDoubloons':
        return value.toLocaleString();
      case 'completionPercentage':
        return `${value.toFixed(1)}%`;
      case 'lastActivity':
        return value ? new Date(value).toLocaleDateString('es-ES') : 'Nunca';
      case 'isGroupAccount':
        return value ? 'Grupal' : 'Individual';
      case 'daysSinceLastActivity':
        return value !== null ? `${value} días` : 'N/A';
      default:
        return String(value);
    }
  };

  const categories = [...new Set(exportFields.map(f => f.category))];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Exportar Progreso de Estudiantes
          </DialogTitle>
          <DialogDescription>
            Selecciona los campos que deseas incluir en la exportación CSV. 
            Se exportarán {totalCount.toLocaleString()} registros en total.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Configuración del archivo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nombre del archivo</label>
              <Input
                value={filename}
                onChange={(e) => setFilename(e.target.value)}
                placeholder="nombre_archivo"
                className="flex-1"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Formato de exportación</label>
              <Select
                value={exportFormat}
                onValueChange={(value: 'csv' | 'excel') => setExportFormat(value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar formato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span>CSV (.csv)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="excel">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="h-4 w-4 text-green-600" />
                      <span>Excel (.xlsx)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Selección de campos por categoría */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Campos a exportar</h3>
            
            {categories.map(category => {
              const categoryFields = exportFields.filter(f => f.category === category);
              const selectedCount = categoryFields.filter(f => f.selected).length;
              const allSelected = selectedCount === categoryFields.length;

              return (
                <Card key={category} className="p-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getCategoryIcon(category)}
                        <span className="font-medium">{getCategoryLabel(category)}</span>
                        <Badge variant="outline">
                          {selectedCount}/{categoryFields.length}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSelectAllInCategory(category, true)}
                          disabled={allSelected}
                        >
                          Todos
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSelectAllInCategory(category, false)}
                          disabled={selectedCount === 0}
                        >
                          Ninguno
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {categoryFields.map(field => (
                        <div
                          key={field.key}
                          className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer"
                          onClick={() => handleFieldToggle(field.key)}
                        >
                          <Checkbox
                            checked={field.selected}
                            onCheckedChange={() => handleFieldToggle(field.key)}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm">{field.label}</div>
                            <div className="text-xs text-muted-foreground">{field.description}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Vista previa */}
          {selectedFields.length > 0 && previewData.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4" />
                <h3 className="text-lg font-medium">Vista previa</h3>
                <Badge variant="secondary">
                  {selectedFields.length} campos seleccionados
                </Badge>
              </div>
              
              <div className="border rounded-lg overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {selectedFields.map(field => (
                        <TableHead key={field.key} className="whitespace-nowrap">
                          {field.label}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewData.map((student, index) => (
                      <TableRow key={index}>
                        {selectedFields.map(field => (
                          <TableCell key={field.key} className="whitespace-nowrap">
                            {formatPreviewValue(student[field.key as keyof AdminStudentProgress], field.key)}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              <p className="text-xs text-muted-foreground">
                Mostrando {previewData.length} de {totalCount.toLocaleString()} registros. 
                El archivo completo incluirá todos los datos filtrados.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button 
            onClick={handleExport}
            disabled={selectedFields.length === 0 || loading}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            {loading 
              ? 'Exportando...' 
              : `Exportar ${selectedFields.length} campos (${exportFormat.toUpperCase()})`
            }
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// =====================================
// COMPONENTE DE FILTROS
// =====================================

interface FilterPanelProps {
  filters: AdminRankingFilters & { centerId?: string };
  onFiltersChange: (filters: AdminRankingFilters & { centerId?: string }) => void;
  disabled?: boolean;
  centers: Center[];
}

function FilterPanel({ filters, onFiltersChange, disabled, centers }: FilterPanelProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleFilterChange = (key: keyof (AdminRankingFilters & { centerId?: string }), value: string) => {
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Centro</label>
              <Select
                value={filters.centerId || 'all'}
                onValueChange={(value) => handleFilterChange('centerId', value === 'all' ? '' : value)}
                disabled={disabled}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar centro" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los centros</SelectItem>
                  {centers.map((center) => (
                    <SelectItem key={center.id} value={center.id}>
                      {center.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
              <label className="text-sm font-medium">Usuario</label>
              <Input
                placeholder="Buscar por usuario"
                value={filters.username || ''}
                onChange={(e) => handleFilterChange('username', e.target.value)}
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

export default function AdminStudentProgressPage() {
  const [progressData, setProgressData] = useState<AdminStudentProgress[]>([]);
  const [centers, setCenters] = useState<Center[]>([]);
  const [filters, setFilters] = useState<AdminRankingFilters & { centerId?: string }>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  
  // Estados para exportación
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  
  const pageSize = 50;
  const centerService = new CenterManagementService();

  const fetchProgressData = async (page: number = 1, append: boolean = false) => {
    setLoading(true);
    setError(null);

    try {
      const offset = (page - 1) * pageSize;
      const data = await AdminStatisticsService.getStudentProgress(
        filters.centerId,
        filters,
        pageSize,
        offset
      );
      
      if (append) {
        setProgressData(prev => [...prev, ...data]);
      } else {
        setProgressData(data);
      }

      setHasMore(data.length === pageSize);
      
      if (data.length > 0) {
        setTotalCount(data[0].totalCount);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
      toast.error('Error al cargar el progreso de estudiantes');
    } finally {
      setLoading(false);
    }
  };

  const fetchCenters = async () => {
    try {
      const result = await centerService.getAllCenters();
      if (result.error) {
        console.error('Error fetching centers:', result.error);
      } else {
        setCenters(result.data || []);
      }
    } catch (error) {
      console.error('Error fetching centers:', error);
    }
  };

  useEffect(() => {
    fetchCenters();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
    fetchProgressData(1, false);
  }, [filters]);

  const handleFiltersChange = (newFilters: AdminRankingFilters & { centerId?: string }) => {
    setFilters(newFilters);
  };

  const handleRefresh = () => {
    fetchProgressData(currentPage, false);
  };

  const handleExportClick = () => {
    setIsExportModalOpen(true);
  };

  const handleExport = async (selectedFields: string[], filename: string, format: 'csv' | 'excel') => {
    setIsExporting(true);
    
    try {
      // Obtener todos los datos (sin paginación para la exportación)
      const allData = await AdminStatisticsService.getStudentProgress(
        filters.centerId,
        filters,
        totalCount, // Obtener todos los registros
        0
      );

      if (format === 'csv') {
        // Crear el CSV
        const csvContent = generateCSV(allData, selectedFields);
        
        // Descargar el archivo
        downloadCSV(csvContent, `${filename}.csv`);
        
        toast.success(`Archivo ${filename}.csv descargado exitosamente`);
      } else {
        // Crear el Excel
        await generateAndDownloadExcel(allData, selectedFields, filename);
        
        toast.success(`Archivo ${filename}.xlsx descargado exitosamente`);
      }
      
      setIsExportModalOpen(false);
      
    } catch (error) {
      console.error('Error al exportar:', error);
      toast.error('Error al generar el archivo de exportación');
    } finally {
      setIsExporting(false);
    }
  };

  const generateCSV = (data: AdminStudentProgress[], selectedFields: string[]): string => {
    if (data.length === 0) return '';

    // Mapeo de campos a headers legibles
    const fieldHeaders: Record<string, string> = {
      username: 'Usuario',
      displayName: 'Nombre completo',
      totalDoubloons: 'Doblones totales',
      centerName: 'Centro educativo',
      classroomName: 'Aula',
      course: 'Curso',
      adventuresCompleted: 'Aventuras completadas',
      adventuresTotal: 'Aventuras totales',
      completionPercentage: 'Porcentaje de progreso',
      lastActivity: 'Último acceso',
      daysSinceLastActivity: 'Días desde último acceso',
      isGroupAccount: 'Tipo de cuenta'
    };

    // Crear headers
    const headers = selectedFields.map(field => fieldHeaders[field] || field);
    
    // Crear filas de datos
    const rows = data.map(student => {
      return selectedFields.map(field => {
        const value = student[field as keyof AdminStudentProgress];
        
        // Formatear valores especiales
        switch (field) {
          case 'lastActivity':
            return value ? new Date(value as string).toLocaleDateString('es-ES') : 'Nunca';
          case 'isGroupAccount':
            return value ? 'Grupal' : 'Individual';
          case 'completionPercentage':
            return typeof value === 'number' ? value.toFixed(1) : value;
          case 'daysSinceLastActivity':
            return value !== null ? String(value) : 'N/A';
          default:
            return value !== null && value !== undefined ? String(value) : 'N/A';
        }
      });
    });

    // Combinar headers y datos
    const csvRows = [headers, ...rows];
    
    // Convertir a CSV (escapar comillas y comas)
    return csvRows.map(row => 
      row.map(cell => {
        const cellStr = String(cell);
        // Si contiene comas, comillas o saltos de línea, encerrar en comillas
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`;
        }
        return cellStr;
      }).join(',')
    ).join('\n');
  };

  const generateAndDownloadExcel = async (data: AdminStudentProgress[], selectedFields: string[], filename: string) => {
    // Mapeo de campos a headers legibles
    const fieldHeaders: Record<string, string> = {
      username: 'Usuario',
      displayName: 'Nombre completo',
      totalDoubloons: 'Doblones totales',
      centerName: 'Centro educativo',
      classroomName: 'Aula',
      course: 'Curso',
      adventuresCompleted: 'Aventuras completadas',
      adventuresTotal: 'Aventuras totales',
      completionPercentage: 'Porcentaje de progreso',
      lastActivity: 'Último acceso',
      daysSinceLastActivity: 'Días desde último acceso',
      isGroupAccount: 'Tipo de cuenta'
    };

    // Crear headers
    const headers = selectedFields.map(field => fieldHeaders[field] || field);
    
    // Crear filas de datos
    const rows = data.map(student => {
      return selectedFields.map(field => {
        const value = student[field as keyof AdminStudentProgress];
        
        // Formatear valores especiales
        switch (field) {
          case 'lastActivity':
            return value ? new Date(value as string).toLocaleDateString('es-ES') : 'Nunca';
          case 'isGroupAccount':
            return value ? 'Grupal' : 'Individual';
          case 'completionPercentage':
            return typeof value === 'number' ? value.toFixed(1) : value;
          case 'daysSinceLastActivity':
            return value !== null ? value : 'N/A';
          case 'totalDoubloons':
          case 'adventuresCompleted':
          case 'adventuresTotal':
            return typeof value === 'number' ? value : 0;
          default:
            return value !== null && value !== undefined ? String(value) : 'N/A';
        }
      });
    });

    // Convertir a formato Excel usando HTML table approach
    const excelContent = `
      <html>
        <head>
          <meta charset="UTF-8">
          <style>
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
          </style>
        </head>
        <body>
          <table>
            <thead>
              <tr>
                ${headers.map(header => `<th>${header}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map(row => 
                `<tr>${row.map(cell => `<td>${String(cell)}</td>`).join('')}</tr>`
              ).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;

    // Crear blob y descargar
    const blob = new Blob([excelContent], { 
      type: 'application/vnd.ms-excel;charset=utf-8;' 
    });
    
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.xlsx`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const downloadCSV = (csvContent: string, filename: string) => {
    // Agregar BOM para soporte de caracteres especiales en Excel
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const handleLoadMore = () => {
    if (!loading && hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchProgressData(nextPage, true);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      const prevPage = currentPage - 1;
      setCurrentPage(prevPage);
      fetchProgressData(prevPage, false);
    }
  };

  const handleNextPage = () => {
    if (hasMore) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchProgressData(nextPage, false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Nunca';
    return new Date(dateString).toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getActivityStatus = (daysSince: number | null) => {
    if (daysSince === null) {
      return <Badge variant="destructive">Nunca activo</Badge>;
    }
    if (daysSince === 0) {
      return <Badge className="bg-green-500">Hoy</Badge>;
    }
    if (daysSince <= 7) {
      return <Badge className="bg-yellow-500">Esta semana</Badge>;
    }
    if (daysSince <= 30) {
      return <Badge className="bg-orange-500">Este mes</Badge>;
    }
    return <Badge variant="destructive">Inactivo</Badge>;
  };

  const getAccountTypeBadge = (isGroupAccount: boolean) => {
    return isGroupAccount ? (
      <Badge variant="secondary">Grupal</Badge>
    ) : (
      <Badge variant="outline">Individual</Badge>
    );
  };

  if (loading && progressData.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Cargando progreso de estudiantes...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Progreso de Estudiantes</h1>
          <p className="text-muted-foreground">
            Seguimiento detallado del progreso y actividad de estudiantes
          </p>
          {totalCount > 0 && (
            <p className="text-sm text-muted-foreground mt-1">
              Mostrando {progressData.length} de {totalCount.toLocaleString()} estudiantes
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button onClick={handleRefresh} variant="outline" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleExportClick}
            disabled={progressData.length === 0}
          >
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
        centers={centers}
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

      {/* Tabla de progreso */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Progreso Detallado de Estudiantes
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <TooltipProvider>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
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
                    <TableHead className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        Progreso
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Progreso de aventuras</strong><br/>
                              Aventuras completadas / Total de aventuras disponibles.<br/>
                              El porcentaje indica el avance total del estudiante
                              en el programa educativo.
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </TableHead>
                    <TableHead className="hidden sm:table-cell">
                      <div className="flex items-center gap-1">
                        Estado
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Info className="h-3 w-3 text-muted-foreground cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              <strong>Estado de actividad</strong><br/>
                              Activo: acceso en últimos 7 días<br/>
                              Inactivo: sin acceso en 7-30 días<br/>
                              Ausente: sin acceso &gt; 30 días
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
                {progressData.map((student) => (
                  <TableRow key={student.studentId} className="hover:bg-muted/50">
                    <TableCell>
                      <div>
                        <p className="font-medium">{student.displayName}</p>
                        <p className="text-sm text-muted-foreground">@{student.username}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Trophy className="h-3 w-3 text-yellow-500" />
                        <span className="font-bold">{student.totalDoubloons.toLocaleString()}</span>
                        <span className="text-yellow-400">🪙</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-1">
                        <Building className="h-3 w-3 text-muted-foreground" />
                        <span className="truncate max-w-[120px]">{student.centerName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <div className="flex items-center gap-1">
                        <GraduationCap className="h-3 w-3 text-muted-foreground" />
                        <span className="truncate max-w-[100px]">{student.classroomName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">{student.course}</TableCell>
                    <TableCell className="text-center">
                      <div className="space-y-2">
                        <div className="flex items-center justify-center gap-2">
                          <CheckCircle className="h-3 w-3 text-green-500" />
                          <span className="text-sm font-medium">
                            {student.adventuresCompleted}/{student.adventuresTotal}
                          </span>
                        </div>
                        <div className="w-full">
                          <ProgressBar 
                            progress={student.completionPercentage}
                          />
                          <p className="text-xs text-center mt-1 text-muted-foreground">
                            {student.completionPercentage.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {getActivityStatus(student.daysSinceLastActivity)}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {getAccountTypeBadge(student.isGroupAccount)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(student.lastActivity)}</span>
                        {student.daysSinceLastActivity !== null && (
                          <div className="flex items-center gap-1 ml-2">
                            <Clock className="h-3 w-3" />
                            <span>
                              hace {student.daysSinceLastActivity} 
                              {student.daysSinceLastActivity === 1 ? ' día' : ' días'}
                            </span>
                          </div>
                        )}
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
              Página {currentPage} - {progressData.length} estudiantes mostrados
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
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        data={progressData}
        totalCount={totalCount}
        onExport={handleExport}
        loading={isExporting}
      />
    </div>
  );
}
