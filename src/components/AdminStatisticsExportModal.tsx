import React, { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Download, FileSpreadsheet, Eye, Loader2, Trophy, Building, Users, TrendingUp, Activity } from 'lucide-react'
import { AdminStatisticsService } from '@/services/adminStatisticsService'
import { useToast } from '@/hooks/use-toast'

interface AdminStatisticsExportModalProps {
  isOpen: boolean
  onClose: () => void
  exportType: 'global' | 'rankings' | 'distribution' | 'growth'
}

interface ExportField {
  key: string
  label: string
  description: string
  selected: boolean
  category: 'basic' | 'metrics' | 'activity' | 'geography' | 'growth'
}

// Configuraciones de campos para cada tipo de exportación
const EXPORT_CONFIGS = {
  global: {
    title: 'Estadísticas Globales',
    description: 'Métricas generales y KPIs del sistema',
    loadData: async () => {
      const globalStats = await AdminStatisticsService.getGlobalStatistics()
      if (!globalStats) return []
      
      return [{
        total_students: globalStats.totalStudents,
        total_centers: globalStats.totalCenters,
        total_classrooms: globalStats.totalClassrooms,
        total_doubloons: globalStats.totalDoubloons,
        active_today: globalStats.activityOverview.active_today,
        active_this_week: globalStats.activityOverview.active_this_week,
        active_this_month: globalStats.activityOverview.active_this_month,
        group_accounts: globalStats.activityOverview.total_group_accounts,
        individual_accounts: globalStats.activityOverview.total_individual_accounts,
        new_students_30d: globalStats.growthMetrics.new_students_last_30_days,
        new_centers_30d: globalStats.growthMetrics.new_centers_last_30_days,
        doubloons_earned_30d: globalStats.growthMetrics.doubloons_earned_last_30_days
      }]
    },
    fields: [
      { key: 'total_students', label: 'Total Estudiantes', description: 'Número total de estudiantes registrados', selected: true, category: 'basic' as const },
      { key: 'total_centers', label: 'Total Centros', description: 'Número total de centros educativos', selected: true, category: 'basic' as const },
      { key: 'total_classrooms', label: 'Total Aulas', description: 'Número total de aulas', selected: true, category: 'basic' as const },
      { key: 'total_doubloons', label: 'Total Doblones', description: 'Doblones totales en el sistema', selected: true, category: 'metrics' as const },
      { key: 'active_today', label: 'Activos Hoy', description: 'Estudiantes activos hoy', selected: true, category: 'activity' as const },
      { key: 'active_this_week', label: 'Activos Esta Semana', description: 'Estudiantes activos esta semana', selected: true, category: 'activity' as const },
      { key: 'active_this_month', label: 'Activos Este Mes', description: 'Estudiantes activos este mes', selected: false, category: 'activity' as const },
      { key: 'group_accounts', label: 'Cuentas Grupales', description: 'Total de cuentas grupales', selected: false, category: 'basic' as const },
      { key: 'individual_accounts', label: 'Cuentas Individuales', description: 'Total de cuentas individuales', selected: false, category: 'basic' as const },
      { key: 'new_students_30d', label: 'Nuevos Estudiantes (30d)', description: 'Estudiantes registrados en los últimos 30 días', selected: true, category: 'growth' as const },
      { key: 'new_centers_30d', label: 'Nuevos Centros (30d)', description: 'Centros registrados en los últimos 30 días', selected: true, category: 'growth' as const },
      { key: 'doubloons_earned_30d', label: 'Doblones Ganados (30d)', description: 'Doblones ganados en los últimos 30 días', selected: true, category: 'growth' as const }
    ]
  },
  rankings: {
    title: 'Rankings y Top Estudiantes',
    description: 'Top estudiantes globales y rankings por centro',
    loadData: async () => {
      const topStudents = await AdminStatisticsService.getGlobalRanking({}, 50, 0)
      return topStudents.map((student, index) => ({
        rank: index + 1,
        student_id: student.studentId,
        display_name: student.displayName,
        username: student.username,
        center_name: student.centerName,
        classroom_name: student.classroomName,
        doubloons: student.doubloons,
        is_group_account: student.isGroupAccount
      }))
    },
    fields: [
      { key: 'rank', label: 'Posición', description: 'Posición en el ranking global', selected: true, category: 'basic' as const },
      { key: 'display_name', label: 'Nombre', description: 'Nombre completo del estudiante', selected: true, category: 'basic' as const },
      { key: 'username', label: 'Usuario', description: 'Nombre de usuario', selected: true, category: 'basic' as const },
      { key: 'center_name', label: 'Centro', description: 'Centro educativo', selected: true, category: 'basic' as const },
      { key: 'classroom_name', label: 'Aula', description: 'Aula del estudiante', selected: true, category: 'basic' as const },
      { key: 'doubloons', label: 'Doblones', description: 'Total de doblones del estudiante', selected: true, category: 'metrics' as const },
      { key: 'is_group_account', label: 'Cuenta Grupal', description: 'Si es cuenta grupal o individual', selected: false, category: 'basic' as const }
    ]
  },
  distribution: {
    title: 'Distribución de Doblones',
    description: 'Análisis de distribución de doblones por rangos',
    loadData: async () => {
      const distribution = await AdminStatisticsService.getDoubloonsDistribution()
      return distribution.map(range => ({
        range_label: range.rangeLabel,
        student_count: range.studentCount,
        percentage: range.percentage,
        total_doubloons_in_range: range.totalDoubloonsInRange,
        avg_doubloons_in_range: Math.round(range.totalDoubloonsInRange / range.studentCount)
      }))
    },
    fields: [
      { key: 'range_label', label: 'Rango de Doblones', description: 'Rango de doblones (ej: 0-100)', selected: true, category: 'basic' as const },
      { key: 'student_count', label: 'Número de Estudiantes', description: 'Estudiantes en este rango', selected: true, category: 'metrics' as const },
      { key: 'percentage', label: 'Porcentaje', description: 'Porcentaje del total de estudiantes', selected: true, category: 'metrics' as const },
      { key: 'total_doubloons_in_range', label: 'Doblones Totales', description: 'Total de doblones en este rango', selected: true, category: 'metrics' as const },
      { key: 'avg_doubloons_in_range', label: 'Promedio por Estudiante', description: 'Promedio de doblones por estudiante en el rango', selected: false, category: 'metrics' as const }
    ]
  },
  growth: {
    title: 'Métricas de Crecimiento',
    description: 'Tendencias de crecimiento y actividad de la plataforma',
    loadData: async () => {
      const globalStats = await AdminStatisticsService.getGlobalStatistics()
      if (!globalStats) return []
      
      // Crear métricas de crecimiento expandidas
      const growthData = []
      
      // Agregar métricas principales
      growthData.push({
        metric_name: 'Nuevos Estudiantes',
        period: 'Últimos 30 días',
        value: globalStats.growthMetrics.new_students_last_30_days,
        category: 'Usuarios'
      })
      
      growthData.push({
        metric_name: 'Nuevos Centros',
        period: 'Últimos 30 días', 
        value: globalStats.growthMetrics.new_centers_last_30_days,
        category: 'Infraestructura'
      })
      
      growthData.push({
        metric_name: 'Doblones Ganados',
        period: 'Últimos 30 días',
        value: globalStats.growthMetrics.doubloons_earned_last_30_days,
        category: 'Engagement'
      })

      // Agregar distribución por etapas
      Object.entries(globalStats.studentsByStage).forEach(([stage, count]) => {
        growthData.push({
          metric_name: `Estudiantes ${stage}`,
          period: 'Actual',
          value: count,
          category: 'Distribución Educativa'
        })
      })

      return growthData
    },
    fields: [
      { key: 'metric_name', label: 'Métrica', description: 'Nombre de la métrica', selected: true, category: 'basic' as const },
      { key: 'period', label: 'Período', description: 'Período de tiempo de la métrica', selected: true, category: 'basic' as const },
      { key: 'value', label: 'Valor', description: 'Valor numérico de la métrica', selected: true, category: 'metrics' as const },
      { key: 'category', label: 'Categoría', description: 'Categoría de la métrica', selected: true, category: 'basic' as const }
    ]
  }
}

export const AdminStatisticsExportModal: React.FC<AdminStatisticsExportModalProps> = ({
  isOpen,
  onClose,
  exportType
}) => {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [previewData, setPreviewData] = useState<any[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [exportFields, setExportFields] = useState<ExportField[]>([])
  const [filename, setFilename] = useState('')

  const config = EXPORT_CONFIGS[exportType]

  useEffect(() => {
    if (isOpen) {
      // Inicializar campos de exportación desde la configuración
      setExportFields([...config.fields])
      
      // Establecer nombre de archivo por defecto
      const date = new Date().toISOString().split('T')[0]
      setFilename(`estadisticas_${exportType}_${date}`)
      
      loadPreviewData()
    }
  }, [isOpen, exportType])

  const loadPreviewData = async () => {
    try {
      setIsLoading(true)
      setPreviewData([])
      setTotalCount(0)

      const data = await config.loadData()
      
      if (Array.isArray(data)) {
        setPreviewData(data.slice(0, 10)) // Mostrar solo los primeros 10 registros en el preview
        setTotalCount(data.length)
      } else {
        setPreviewData([])
        setTotalCount(0)
      }
    } catch (error) {
      console.error('Error loading preview data:', error)
      toast({
        title: 'Error',
        description: 'Error al cargar la vista previa de los datos',
        variant: 'destructive'
      })
      setPreviewData([])
      setTotalCount(0)
    } finally {
      setIsLoading(false)
    }
  }

  const handleFieldToggle = (fieldKey: string) => {
    setExportFields(prev => 
      prev.map(field => 
        field.key === fieldKey 
          ? { ...field, selected: !field.selected }
          : field
      )
    )
  }

  const handleSelectAllInCategory = (category: string, selected: boolean) => {
    setExportFields(prev => 
      prev.map(field => 
        field.category === category 
          ? { ...field, selected }
          : field
      )
    )
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'basic': return <Users className="h-4 w-4" />
      case 'metrics': return <TrendingUp className="h-4 w-4" />
      case 'activity': return <Activity className="h-4 w-4" />
      case 'geography': return <Building className="h-4 w-4" />
      case 'growth': return <Trophy className="h-4 w-4" />
      default: return <Eye className="h-4 w-4" />
    }
  }

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'basic': return 'Información Básica'
      case 'metrics': return 'Métricas'
      case 'activity': return 'Actividad'
      case 'geography': return 'Geográfico'
      case 'growth': return 'Crecimiento'
      default: return 'Otros'
    }
  }

  const handleExportCSV = async () => {
    const selectedFields = exportFields.filter(field => field.selected)
    
    if (selectedFields.length === 0) {
      toast({
        title: 'Error',
        description: 'Selecciona al menos un campo para exportar',
        variant: 'destructive'
      })
      return
    }

    try {
      setIsLoading(true)
      
      // Cargar todos los datos
      const fullData = await config.loadData()
      let dataToExport: any[] = []
      
      if (Array.isArray(fullData)) {
        dataToExport = fullData
      }

      if (dataToExport.length === 0) {
        toast({
          title: 'Sin datos',
          description: 'No hay datos disponibles para exportar',
          variant: 'destructive'
        })
        return
      }

      // Generar CSV usando solo los campos seleccionados
      const csvContent = generateCSV(dataToExport, selectedFields)
      downloadCSV(csvContent, `${filename}.csv`)

      toast({
        title: 'Éxito',
        description: `Datos de ${config.title} exportados correctamente`
      })

      onClose()
    } catch (error) {
      console.error('Error exporting to CSV:', error)
      toast({
        title: 'Error',
        description: 'Error al exportar los datos a CSV',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleExportExcel = async () => {
    const selectedFields = exportFields.filter(field => field.selected)
    
    if (selectedFields.length === 0) {
      toast({
        title: 'Error',
        description: 'Selecciona al menos un campo para exportar',
        variant: 'destructive'
      })
      return
    }

    try {
      setIsLoading(true)
      
      // Cargar todos los datos
      const fullData = await config.loadData()
      let dataToExport: any[] = []
      
      if (Array.isArray(fullData)) {
        dataToExport = fullData
      }

      if (dataToExport.length === 0) {
        toast({
          title: 'Sin datos',
          description: 'No hay datos disponibles para exportar',
          variant: 'destructive'
        })
        return
      }

      // Generar Excel usando solo los campos seleccionados
      await generateAndDownloadExcel(dataToExport, selectedFields, filename)

      toast({
        title: 'Éxito',
        description: `Datos de ${config.title} exportados correctamente`
      })

      onClose()
    } catch (error) {
      console.error('Error exporting to Excel:', error)
      toast({
        title: 'Error',
        description: 'Error al exportar los datos a Excel',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Funciones de exportación
  const generateCSV = (data: any[], fields: { key: string; label: string }[]): string => {
    if (data.length === 0) return ''

    // Crear headers
    const headers = fields.map(field => field.label)
    
    // Crear filas de datos
    const rows = data.map(item => {
      return fields.map(field => {
        const value = item[field.key]
        
        // Formatear valores especiales
        if (Array.isArray(value)) {
          return value.join('; ')
        }
        if (typeof value === 'boolean') {
          return value ? 'Sí' : 'No'
        }
        if (typeof value === 'number') {
          return value.toString()
        }
        return value !== null && value !== undefined ? String(value) : ''
      })
    })

    // Combinar headers y datos
    const csvRows = [headers, ...rows]
    
    // Convertir a CSV (escapar comillas y comas)
    return csvRows.map(row => 
      row.map(cell => {
        const cellStr = String(cell)
        // Si contiene comas, comillas o saltos de línea, encerrar en comillas
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`
        }
        return cellStr
      }).join(',')
    ).join('\n')
  }

  const generateAndDownloadExcel = async (data: any[], fields: { key: string; label: string }[], filename: string) => {
    // Crear headers
    const headers = fields.map(field => field.label)
    
    // Crear filas de datos
    const rows = data.map(item => {
      return fields.map(field => {
        const value = item[field.key]
        
        // Formatear valores especiales
        if (Array.isArray(value)) {
          return value.join('; ')
        }
        if (typeof value === 'boolean') {
          return value ? 'Sí' : 'No'
        }
        if (typeof value === 'number') {
          return value
        }
        return value !== null && value !== undefined ? String(value) : ''
      })
    })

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
    `

    // Crear blob y descargar
    const blob = new Blob([excelContent], { 
      type: 'application/vnd.ms-excel;charset=utf-8;' 
    })
    
    const link = document.createElement('a')
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', `${filename}.xlsx`)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
  }

  const downloadCSV = (csvContent: string, filename: string) => {
    // Agregar BOM para soporte de caracteres especiales en Excel
    const BOM = '\uFEFF'
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
    
    const link = document.createElement('a')
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
  }

  const formatCellValue = (value: any) => {
    if (value === null || value === undefined) return '-'
    if (Array.isArray(value)) return value.join(', ')
    if (typeof value === 'boolean') return value ? 'Sí' : 'No'
    if (typeof value === 'number') return value.toLocaleString()
    return String(value)
  }

  const selectedFields = exportFields.filter(f => f.selected)
  const categories = [...new Set(exportFields.map(f => f.category))]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] md:max-w-4xl lg:max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Exportar {config.title}
          </DialogTitle>
          <DialogDescription>
            {config.description}. Selecciona los campos que deseas incluir en la exportación.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 md:space-y-6 px-1">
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
          </div>

          {/* Información del dataset */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 md:p-4 bg-muted rounded-lg gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {totalCount} registros totales
              </Badge>
              <Badge variant="outline" className="text-xs">
                {selectedFields.length} campos seleccionados
              </Badge>
            </div>
            <div className="text-xs md:text-sm text-muted-foreground">
              Mostrando los primeros 10 registros
            </div>
          </div>

          {/* Preview de datos */}
          <Tabs defaultValue="preview" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="preview" className="text-xs md:text-sm">Vista Previa</TabsTrigger>
              <TabsTrigger value="fields" className="text-xs md:text-sm">
                <span className="hidden sm:inline">Seleccionar Campos</span>
                <span className="sm:hidden">Campos</span>
                ({selectedFields.length}/{exportFields.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="preview" className="space-y-4 mt-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 md:h-8 md:w-8 animate-spin" />
                  <span className="ml-2 text-sm md:text-base">Cargando vista previa...</span>
                </div>
              ) : (
                <div className="border rounded-md overflow-hidden">
                  <ScrollArea className="h-[300px] md:h-[400px] w-full">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          {selectedFields.slice(0, 4).map((field, index) => (
                            <TableHead key={index} className="min-w-[100px] md:min-w-[120px] text-xs md:text-sm">
                              {field.label}
                            </TableHead>
                          ))}
                          {selectedFields.length > 4 && (
                            <TableHead className="text-center text-xs md:text-sm">
                              +{selectedFields.length - 4} más
                            </TableHead>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {previewData.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={Math.min(selectedFields.length, 5)} className="text-center py-8 text-sm">
                              No hay datos disponibles
                            </TableCell>
                          </TableRow>
                        ) : (
                          previewData.map((row, index) => (
                            <TableRow key={index}>
                              {selectedFields.slice(0, 4).map((field, fieldIndex) => (
                                <TableCell key={fieldIndex} className="max-w-[150px] md:max-w-[200px] truncate text-xs md:text-sm">
                                  {formatCellValue(row[field.key])}
                                </TableCell>
                              ))}
                              {selectedFields.length > 4 && (
                                <TableCell className="text-center text-muted-foreground text-xs md:text-sm">
                                  ...
                                </TableCell>
                              )}
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
              )}
            </TabsContent>

            <TabsContent value="fields" className="space-y-4 mt-4">
              <div className="space-y-4">
                <h3 className="text-base md:text-lg font-medium">Campos a exportar</h3>
                
                <div className="space-y-3 md:space-y-4">
                  {categories.map(category => {
                    const categoryFields = exportFields.filter(f => f.category === category)
                    const selectedCount = categoryFields.filter(f => f.selected).length
                    const allSelected = selectedCount === categoryFields.length

                    return (
                      <Card key={category} className="p-3 md:p-4">
                        <CardHeader className="pb-2 md:pb-3 px-0">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <CardTitle className="flex items-center gap-2 text-sm md:text-base">
                              {getCategoryIcon(category)}
                              <span className="truncate">{getCategoryLabel(category)}</span>
                              <Badge variant="secondary" className="text-xs">
                                {selectedCount}/{categoryFields.length}
                              </Badge>
                            </CardTitle>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleSelectAllInCategory(category, !allSelected)}
                              className="text-xs w-full sm:w-auto"
                            >
                              <span className="hidden sm:inline">
                                {allSelected ? 'Deseleccionar todos' : 'Seleccionar todos'}
                              </span>
                              <span className="sm:hidden">
                                {allSelected ? 'Deseleccionar' : 'Seleccionar'}
                              </span>
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="px-0 pt-0">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 md:gap-3">
                            {categoryFields.map((field, index) => (
                              <div key={index} className="flex items-start space-x-2 md:space-x-3 p-2 md:p-3 border rounded-lg">
                                <Checkbox
                                  id={field.key}
                                  checked={field.selected}
                                  onCheckedChange={() => handleFieldToggle(field.key)}
                                  className="mt-0.5 flex-shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <label
                                    htmlFor={field.key}
                                    className="text-xs md:text-sm font-medium cursor-pointer block"
                                  >
                                    {field.label}
                                  </label>
                                  <div className="text-xs text-muted-foreground mt-1 overflow-hidden" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                                    {field.description}
                                  </div>
                                  <div className="text-xs text-muted-foreground mt-1 truncate">
                                    Campo: {field.key}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="flex flex-col sm:flex-row justify-between gap-2 mt-4 pt-4 border-t">
          <Button variant="outline" onClick={onClose} className="order-2 sm:order-1">
            Cancelar
          </Button>
          <div className="flex flex-col sm:flex-row gap-2 order-1 sm:order-2">
            <Button
              onClick={handleExportCSV}
              disabled={isLoading || selectedFields.length === 0}
              variant="outline"
              className="text-xs md:text-sm"
            >
              {isLoading ? (
                <Loader2 className="h-3 w-3 md:h-4 md:w-4 mr-2 animate-spin" />
              ) : (
                <Download className="h-3 w-3 md:h-4 md:w-4 mr-2" />
              )}
              <span className="hidden sm:inline">Exportar CSV ({selectedFields.length} campos)</span>
              <span className="sm:hidden">CSV ({selectedFields.length})</span>
            </Button>
            <Button
              onClick={handleExportExcel}
              disabled={isLoading || selectedFields.length === 0}
              className="text-xs md:text-sm"
            >
              {isLoading ? (
                <Loader2 className="h-3 w-3 md:h-4 md:w-4 mr-2 animate-spin" />
              ) : (
                <FileSpreadsheet className="h-3 w-3 md:h-4 md:w-4 mr-2" />
              )}
              <span className="hidden sm:inline">Exportar Excel ({selectedFields.length} campos)</span>
              <span className="sm:hidden">Excel ({selectedFields.length})</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
