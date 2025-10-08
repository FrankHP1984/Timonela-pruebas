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
import { Download, FileSpreadsheet, Eye, Loader2, Trophy, GraduationCap, TrendingUp, Clock, Info, User } from 'lucide-react'
import { OrientationStatisticsService } from '@/services/orientationStatisticsService'
import { useToast } from '@/hooks/use-toast'

interface OrientationExportModalProps {
  isOpen: boolean
  onClose: () => void
  exportType: 'demographics' | 'academic' | 'activity' | 'profiles' | 'risk' | 'engagement' | 'comparative'
  centerId?: string
  userRole: 'admin' | 'superadmin' | 'tutor'
}

interface ExportField {
  key: string
  label: string
  description: string
  selected: boolean
  category: 'basic' | 'academic' | 'personal' | 'activity' | 'metrics'
}

// Configuraciones de campos para cada tipo de exportación
const EXPORT_CONFIGS = {
  demographics: {
    title: 'Datos Demográficos',
    description: 'Información demográfica y de registro de estudiantes',
    loadData: (centerId?: string) => OrientationStatisticsService.getDemographicStats(centerId, undefined, undefined, 100, 0),
    fields: [
      { key: 'username', label: 'Usuario', description: 'Nombre de usuario único del estudiante', selected: true, category: 'basic' as const },
      { key: 'display_name', label: 'Nombre', description: 'Nombre completo del estudiante', selected: true, category: 'basic' as const },
      { key: 'gender', label: 'Género', description: 'Género del estudiante', selected: true, category: 'personal' as const },
      { key: 'center_name', label: 'Centro', description: 'Nombre del centro educativo', selected: true, category: 'academic' as const },
      { key: 'classroom_name', label: 'Aula', description: 'Nombre del aula asignada', selected: true, category: 'academic' as const },
      { key: 'course', label: 'Curso', description: 'Curso académico del estudiante', selected: true, category: 'academic' as const },
      { key: 'educational_stage', label: 'Etapa Educativa', description: 'Etapa educativa actual', selected: false, category: 'academic' as const },
      { key: 'registration_date', label: 'Fecha Registro', description: 'Fecha de registro en la plataforma', selected: false, category: 'basic' as const },
      { key: 'abilities', label: 'Habilidades', description: '¿Cómo te describes según tus habilidades?', selected: false, category: 'personal' as const },
      { key: 'abilities_other', label: 'Habilidades (Otro)', description: 'Habilidades adicionales especificadas', selected: false, category: 'personal' as const },
      { key: 'personal_state', label: 'Estado Personal', description: '¿Cómo te encuentras personalmente?', selected: false, category: 'personal' as const },
      { key: 'personal_state_other', label: 'Estado Personal (Otro)', description: 'Estado personal adicional especificado', selected: false, category: 'personal' as const },
      { key: 'influence_of_others', label: 'Influencia de Otros', description: '¿Influye la opinión de los demás en tus decisiones?', selected: false, category: 'personal' as const },
      { key: 'guidance_needs', label: 'Necesidades de Orientación', description: '¿Sobre qué necesitas más orientación?', selected: false, category: 'personal' as const },
      { key: 'guidance_needs_other', label: 'Necesidades de Orientación (Otro)', description: 'Necesidades de orientación adicionales', selected: false, category: 'personal' as const },
      { key: 'interest_topics', label: 'Temas de Interés', description: 'Temas que más interesan al estudiante o sobre los que le gustaría aprender', selected: false, category: 'personal' as const }
    ]
  },
  academic: {
    title: 'Progreso Académico',
    description: 'Rendimiento académico y progreso de los estudiantes',
    loadData: (centerId?: string) => OrientationStatisticsService.getAcademicProgress(centerId, undefined, undefined, undefined, 100, 0),
    fields: [
      { key: 'username', label: 'Usuario', description: 'Nombre de usuario único', selected: true, category: 'basic' as const },
      { key: 'display_name', label: 'Nombre', description: 'Nombre completo del estudiante', selected: true, category: 'basic' as const },
      { key: 'center_name', label: 'Centro', description: 'Nombre del centro educativo', selected: true, category: 'academic' as const },
      { key: 'classroom_name', label: 'Aula', description: 'Nombre del aula asignada', selected: true, category: 'academic' as const },
      { key: 'course', label: 'Curso', description: 'Curso académico del estudiante', selected: true, category: 'academic' as const },
      { key: 'total_doubloons', label: 'Doblones Totales', description: 'Total de doblones acumulados', selected: true, category: 'metrics' as const },
      { key: 'adventures_completed', label: 'Aventuras Completadas', description: 'Número de aventuras finalizadas', selected: true, category: 'metrics' as const },
      { key: 'adventures_attempted', label: 'Aventuras Intentadas', description: 'Número total de aventuras intentadas', selected: false, category: 'metrics' as const },
      { key: 'success_rate', label: 'Tasa de Éxito (%)', description: 'Porcentaje de éxito en aventuras', selected: true, category: 'metrics' as const },
      { key: 'avg_attempt_score', label: 'Puntuación Promedio', description: 'Puntuación promedio en intentos', selected: false, category: 'metrics' as const },
      { key: 'performance_level', label: 'Nivel de Rendimiento', description: 'Clasificación del nivel de rendimiento', selected: true, category: 'academic' as const },
      { key: 'last_adventure_date', label: 'Última Aventura', description: 'Fecha de la última aventura completada', selected: false, category: 'activity' as const },
      { key: 'learning_pace', label: 'Ritmo de Aprendizaje', description: 'Velocidad de progreso del estudiante', selected: false, category: 'academic' as const },
      { key: 'academic_strengths', label: 'Habilidades', description: '¿Cómo te describes según tus habilidades? (campo abilities)', selected: false, category: 'academic' as const },
      { key: 'areas_for_improvement', label: 'Necesidades de Orientación', description: '¿Sobre qué necesitas más orientación? (campo guidance_needs)', selected: false, category: 'academic' as const }
    ]
  },
  activity: {
    title: 'Patrones de Actividad',
    description: 'Patrones de actividad y engagement de los estudiantes',
    loadData: (centerId?: string) => OrientationStatisticsService.getActivityPatterns(centerId, undefined, undefined, 100, 0),
    fields: [
      { key: 'username', label: 'Usuario', description: 'Nombre de usuario único', selected: true, category: 'basic' as const },
      { key: 'display_name', label: 'Nombre', description: 'Nombre completo del estudiante', selected: true, category: 'basic' as const },
      { key: 'center_name', label: 'Centro', description: 'Nombre del centro educativo', selected: true, category: 'academic' as const },
      { key: 'classroom_name', label: 'Aula', description: 'Nombre del aula asignada', selected: true, category: 'academic' as const },
      { key: 'last_login', label: 'Último Login', description: 'Fecha y hora del último acceso a la plataforma', selected: true, category: 'activity' as const },
      { key: 'days_since_last_login', label: 'Días Sin Login', description: 'Número de días desde el último acceso', selected: true, category: 'activity' as const },
      { key: 'activity_frequency', label: 'Frecuencia de Actividad', description: 'Clasificación de actividad basada en último login', selected: true, category: 'activity' as const },
      { key: 'total_sessions', label: 'Total Sesiones', description: 'Número total de sesiones de actividad registradas', selected: true, category: 'activity' as const },
      { key: 'engagement_trend', label: 'Tendencia de Engagement', description: 'Tendencia de compromiso: Creciente, Decreciente o Estable', selected: true, category: 'metrics' as const },
      { key: 'total_attempts_period', label: 'Intentos en Período', description: 'Total de intentos de aventuras en el período analizado', selected: false, category: 'metrics' as const }
    ]
  },
  profiles: {
    title: 'Perfiles de Estudiantes',
    description: 'Perfiles completos de estudiantes con información personal y académica',
    loadData: (centerId?: string) => OrientationStatisticsService.getStudentProfiles(centerId, undefined, undefined, 100, 0),
    fields: [
      { key: 'username', label: 'Usuario', description: 'Nombre de usuario único', selected: true, category: 'basic' as const },
      { key: 'display_name', label: 'Nombre', description: 'Nombre completo del estudiante', selected: true, category: 'basic' as const },
      { key: 'gender', label: 'Género', description: 'Género del estudiante', selected: true, category: 'personal' as const },
      { key: 'center_name', label: 'Centro', description: 'Nombre del centro educativo', selected: true, category: 'academic' as const },
      { key: 'classroom_name', label: 'Aula', description: 'Nombre del aula asignada', selected: true, category: 'academic' as const },
      { key: 'course', label: 'Curso', description: 'Curso académico del estudiante', selected: true, category: 'academic' as const },
      { key: 'learning_style', label: 'Estilo de Aprendizaje', description: 'Estilo de aprendizaje preferido', selected: true, category: 'personal' as const },
      { key: 'learning_pace', label: 'Ritmo de Aprendizaje', description: 'Velocidad de progreso del estudiante', selected: true, category: 'personal' as const },
      { key: 'academic_interests', label: 'Habilidades', description: '¿Cómo te describes según tus habilidades? (campo abilities)', selected: false, category: 'academic' as const },
      { key: 'preferred_subjects', label: 'Temas de Interés', description: 'Temas que más interesan al estudiante (campo interest_topics)', selected: false, category: 'academic' as const },
      { key: 'areas_for_improvement', label: 'Necesidades de Orientación', description: '¿Sobre qué necesitas más orientación? (campo guidance_needs)', selected: false, category: 'academic' as const },
      { key: 'total_doubloons', label: 'Doblones Totales', description: 'Total de doblones acumulados', selected: true, category: 'metrics' as const },
      { key: 'performance_level', label: 'Nivel de Rendimiento', description: 'Clasificación del nivel de rendimiento', selected: true, category: 'metrics' as const }
    ]
  },
  risk: {
    title: 'Indicadores de Riesgo',
    description: 'Estudiantes en riesgo académico o de abandono',
    loadData: (centerId?: string) => OrientationStatisticsService.getRiskIndicators(centerId, undefined, 100, 0),
    fields: [
      { key: 'username', label: 'Usuario', description: 'Nombre de usuario único', selected: true, category: 'basic' as const },
      { key: 'display_name', label: 'Nombre', description: 'Nombre completo del estudiante', selected: true, category: 'basic' as const },
      { key: 'center_name', label: 'Centro', description: 'Nombre del centro educativo', selected: true, category: 'academic' as const },
      { key: 'classroom_name', label: 'Aula', description: 'Nombre del aula asignada', selected: true, category: 'academic' as const },
      { key: 'risk_level', label: 'Nivel de Riesgo', description: 'Clasificación del nivel de riesgo', selected: true, category: 'metrics' as const },
      { key: 'risk_factors', label: 'Factores de Riesgo', description: 'Factores que contribuyen al riesgo', selected: true, category: 'metrics' as const },
      { key: 'failed_attempts_ratio', label: 'Ratio de Intentos Fallidos', description: 'Ratio de intentos fallidos en aventuras', selected: true, category: 'metrics' as const },
      { key: 'days_inactive', label: 'Días Inactivo', description: 'Días transcurridos sin actividad', selected: true, category: 'activity' as const },
      { key: 'low_performance', label: 'Bajo Rendimiento', description: 'Indicador de bajo rendimiento académico', selected: false, category: 'metrics' as const },
      { key: 'incomplete_adventures', label: 'Aventuras Incompletas', description: 'Número de aventuras no completadas', selected: false, category: 'metrics' as const },
      { key: 'needs_attention', label: 'Necesita Atención', description: 'Indicador de necesidad de atención inmediata', selected: true, category: 'metrics' as const },
      // { key: 'recommended_actions', label: 'Acciones Recomendadas', description: 'Acciones sugeridas para mitigar el riesgo', selected: false, category: 'metrics' as const }
    ]
  },
  engagement: {
    title: 'Métricas de Engagement',
    description: 'Métricas de compromiso y participación de los estudiantes',
    loadData: (centerId?: string) => OrientationStatisticsService.getEngagementMetrics(centerId),
    fields: [
      { key: 'center_name', label: 'Centro', description: 'Nombre del centro educativo', selected: true, category: 'basic' as const },
      { key: 'total_students', label: 'Estudiantes Totales', description: 'Número total de estudiantes', selected: true, category: 'metrics' as const },
      { key: 'active_students', label: 'Estudiantes Activos', description: 'Número de estudiantes activos', selected: true, category: 'metrics' as const },
      { key: 'engagement_rate', label: 'Tasa de Engagement (%)', description: 'Porcentaje de engagement general', selected: true, category: 'metrics' as const },
      { key: 'avg_doubloons_per_student', label: 'Doblones Promedio por Estudiante', description: 'Promedio de doblones por estudiante', selected: true, category: 'metrics' as const },
      { key: 'total_adventure_attempts', label: 'Intentos de Aventura Totales', description: 'Total de intentos de aventuras', selected: false, category: 'activity' as const },
      { key: 'avg_attempts_per_student', label: 'Intentos Promedio por Estudiante', description: 'Promedio de intentos por estudiante', selected: false, category: 'activity' as const },
      { key: 'completion_rate', label: 'Tasa de Finalización (%)', description: 'Porcentaje de finalización de aventuras', selected: true, category: 'metrics' as const }
    ]
  },
  comparative: {
    title: 'Análisis Comparativo',
    description: 'Comparativas entre centros, aulas y grupos de estudiantes',
    loadData: (centerId?: string) => OrientationStatisticsService.getComparativeAnalysis(centerId),
    fields: [
      { key: 'entity_name', label: 'Entidad', description: 'Nombre del centro o aula', selected: true, category: 'basic' as const },
      { key: 'entity_type', label: 'Tipo de Entidad', description: 'Tipo de entidad: centro o aula', selected: true, category: 'basic' as const },
      { key: 'total_students', label: 'Total Estudiantes', description: 'Número total de estudiantes', selected: true, category: 'metrics' as const },
      { key: 'avg_doubloons', label: 'Doblones Promedio', description: 'Promedio de doblones por grupo', selected: true, category: 'metrics' as const },
      { key: 'completion_rate', label: 'Tasa de Finalización (%)', description: 'Porcentaje de finalización grupal', selected: true, category: 'metrics' as const },
      { key: 'engagement_rate', label: 'Tasa de Engagement (%)', description: 'Porcentaje de engagement grupal', selected: true, category: 'metrics' as const },
      { key: 'risk_students_count', label: 'Estudiantes en Riesgo', description: 'Número de estudiantes identificados en riesgo', selected: false, category: 'metrics' as const },
      { key: 'ranking_position', label: 'Posición en Ranking', description: 'Posición en ranking de rendimiento', selected: true, category: 'metrics' as const }
    ]
  }
}

export const OrientationExportModal: React.FC<OrientationExportModalProps> = ({
  isOpen,
  onClose,
  exportType,
  centerId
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
      setFilename(`${exportType}_${date}`)
      
      loadPreviewData()
    }
  }, [isOpen, exportType, centerId])

  const loadPreviewData = async () => {
    try {
      setIsLoading(true)
      setPreviewData([])
      setTotalCount(0)

      const data = await config.loadData(centerId)
      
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
      case 'basic': return <User className="h-4 w-4" />
      case 'academic': return <GraduationCap className="h-4 w-4" />
      case 'personal': return <Trophy className="h-4 w-4" />
      case 'activity': return <Clock className="h-4 w-4" />
      case 'metrics': return <TrendingUp className="h-4 w-4" />
      default: return <Info className="h-4 w-4" />
    }
  }

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'basic': return 'Información Básica'
      case 'academic': return 'Información Académica'
      case 'personal': return 'Información Personal'
      case 'activity': return 'Actividad'
      case 'metrics': return 'Métricas'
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
      const fullData = await config.loadData(centerId)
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
      const fullData = await config.loadData(centerId)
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

  // Funciones de exportación (copiadas de AdminStudentProgressPage)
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
          return value.toFixed(2)
        }
        if (value && typeof value === 'string' && value.includes('T') && value.length > 10) {
          // Formatear fechas
          try {
            return new Date(value).toLocaleDateString('es-ES')
          } catch {
            return value
          }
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
        if (value && typeof value === 'string' && value.includes('T') && value.length > 10) {
          // Formatear fechas
          try {
            return new Date(value).toLocaleDateString('es-ES')
          } catch {
            return value
          }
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
              {centerId && (
                <Badge variant="outline" className="text-xs">
                  Centro específico
                </Badge>
              )}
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
