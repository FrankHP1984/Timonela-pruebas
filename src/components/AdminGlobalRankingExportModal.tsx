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
import { Download, FileSpreadsheet, Eye, Loader2, Trophy, Building, Users, MapPin, Info } from 'lucide-react'
import { AdminStatisticsService, type AdminGlobalRankingUser, type AdminRankingFilters } from '@/services/adminStatisticsService'
import { useToast } from '@/hooks/use-toast'

interface AdminGlobalRankingExportModalProps {
  isOpen: boolean
  onClose: () => void
  filters: AdminRankingFilters
}

interface ExportField {
  key: string
  label: string
  description: string
  selected: boolean
  category: 'basic' | 'academic' | 'geographic' | 'performance' | 'metadata'
}

const EXPORT_FIELDS: ExportField[] = [
  // Información básica
  { key: 'position', label: 'Posición', description: 'Posición en el ranking global', selected: true, category: 'basic' },
  { key: 'displayName', label: 'Nombre', description: 'Nombre completo del estudiante', selected: true, category: 'basic' },
  { key: 'username', label: 'Usuario', description: 'Nombre de usuario único', selected: true, category: 'basic' },
  { key: 'studentId', label: 'ID Estudiante', description: 'Identificador único del estudiante', selected: false, category: 'metadata' },
  
  // Rendimiento académico
  { key: 'doubloons', label: 'Doblones', description: 'Total de doblones acumulados', selected: true, category: 'performance' },
  
  // Información académica
  { key: 'centerName', label: 'Centro', description: 'Centro educativo del estudiante', selected: true, category: 'academic' },
  { key: 'classroomName', label: 'Aula', description: 'Aula asignada', selected: true, category: 'academic' },
  { key: 'course', label: 'Curso', description: 'Curso académico específico', selected: true, category: 'academic' },
  { key: 'educationalStage', label: 'Etapa', description: 'Etapa educativa general', selected: false, category: 'academic' },
  
  // Información geográfica
  { key: 'province', label: 'Provincia', description: 'Provincia del centro educativo', selected: false, category: 'geographic' },
  
  // Metadatos
  { key: 'isGroupAccount', label: 'Cuenta Grupal', description: 'Si es cuenta grupal o individual', selected: false, category: 'metadata' },
  { key: 'lastActivity', label: 'Último Acceso', description: 'Fecha del último inicio de sesión', selected: false, category: 'metadata' },
  { key: 'totalCount', label: 'Total Estudiantes', description: 'Número total de estudiantes en el ranking', selected: false, category: 'metadata' }
]

export const AdminGlobalRankingExportModal: React.FC<AdminGlobalRankingExportModalProps> = ({
  isOpen,
  onClose,
  filters
}) => {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [previewData, setPreviewData] = useState<AdminGlobalRankingUser[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [exportFields, setExportFields] = useState<ExportField[]>([...EXPORT_FIELDS])
  const [filename, setFilename] = useState('')
  const [loadingPreview, setLoadingPreview] = useState(false)

  useEffect(() => {
    if (isOpen) {
      // Restablecer campos con valores por defecto
      setExportFields([...EXPORT_FIELDS])
      
      // Establecer nombre de archivo por defecto
      const date = new Date().toISOString().split('T')[0]
      const filterSuffix = Object.keys(filters).length > 0 ? '_filtrado' : ''
      setFilename(`ranking_global${filterSuffix}_${date}`)
      
      loadPreviewData()
    }
  }, [isOpen, filters])

  const loadPreviewData = async () => {
    try {
      setLoadingPreview(true)
      setPreviewData([])
      setTotalCount(0)

      // Cargar una muestra de datos para preview (máximo 10 registros)
      const result = await AdminStatisticsService.getAdminRankingData(
        'global',
        undefined,
        filters,
        10, // Límite de 10 para preview
        0   // Sin offset
      )
      
      const data = result.data as AdminGlobalRankingUser[]
      setPreviewData(data)
      
      if (data.length > 0 && data[0].totalCount) {
        setTotalCount(data[0].totalCount)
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
      setLoadingPreview(false)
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
      case 'academic': return <Building className="h-4 w-4" />
      case 'geographic': return <MapPin className="h-4 w-4" />
      case 'performance': return <Trophy className="h-4 w-4" />
      case 'metadata': return <Info className="h-4 w-4" />
      default: return <Eye className="h-4 w-4" />
    }
  }

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'basic': return 'Información Básica'
      case 'academic': return 'Información Académica'
      case 'geographic': return 'Ubicación Geográfica'
      case 'performance': return 'Rendimiento'
      case 'metadata': return 'Metadatos'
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
      
      // Cargar TODOS los datos (sin límite de paginación)
      let allData: AdminGlobalRankingUser[] = []
      let offset = 0
      const batchSize = 500 // Cargar en lotes de 500
      let hasMore = true

      while (hasMore) {
        const result = await AdminStatisticsService.getAdminRankingData(
          'global',
          undefined,
          filters,
          batchSize,
          offset
        )
        
        const batchData = result.data as AdminGlobalRankingUser[]
        allData = [...allData, ...batchData]
        
        hasMore = result.hasMore
        offset += batchSize

        // Mostrar progreso
        if (allData.length % 1000 === 0) {
          toast({
            title: 'Progreso',
            description: `Cargando datos... ${allData.length} registros procesados`,
          })
        }
      }

      if (allData.length === 0) {
        toast({
          title: 'Sin datos',
          description: 'No hay datos disponibles para exportar con los filtros aplicados',
          variant: 'destructive'
        })
        return
      }

      // Generar CSV usando solo los campos seleccionados
      const csvContent = generateCSV(allData, selectedFields)
      downloadCSV(csvContent, `${filename}.csv`)

      toast({
        title: 'Éxito',
        description: `Ranking global exportado correctamente (${allData.length} registros)`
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
      
      // Cargar TODOS los datos (sin límite de paginación)
      let allData: AdminGlobalRankingUser[] = []
      let offset = 0
      const batchSize = 500 // Cargar en lotes de 500
      let hasMore = true

      while (hasMore) {
        const result = await AdminStatisticsService.getAdminRankingData(
          'global',
          undefined,
          filters,
          batchSize,
          offset
        )
        
        const batchData = result.data as AdminGlobalRankingUser[]
        allData = [...allData, ...batchData]
        
        hasMore = result.hasMore
        offset += batchSize

        // Mostrar progreso
        if (allData.length % 1000 === 0) {
          toast({
            title: 'Progreso',
            description: `Cargando datos... ${allData.length} registros procesados`,
          })
        }
      }

      if (allData.length === 0) {
        toast({
          title: 'Sin datos',
          description: 'No hay datos disponibles para exportar con los filtros aplicados',
          variant: 'destructive'
        })
        return
      }

      // Generar Excel usando solo los campos seleccionados
      await generateAndDownloadExcel(allData, selectedFields, filename)

      toast({
        title: 'Éxito',
        description: `Ranking global exportado correctamente (${allData.length} registros)`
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
  const generateCSV = (data: AdminGlobalRankingUser[], fields: { key: string; label: string }[]): string => {
    if (data.length === 0) return ''

    // Crear headers
    const headers = fields.map(field => field.label)
    
    // Crear filas de datos
    const rows = data.map(item => {
      return fields.map(field => {
        const value = item[field.key as keyof AdminGlobalRankingUser]
        
        // Formatear valores especiales
        if (field.key === 'isGroupAccount') {
          return value ? 'Sí' : 'No'
        }
        if (field.key === 'lastActivity') {
          return value ? new Date(value as string).toLocaleString('es-ES') : 'Nunca'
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

  const generateAndDownloadExcel = async (data: AdminGlobalRankingUser[], fields: { key: string; label: string }[], filename: string) => {
    // Crear headers
    const headers = fields.map(field => field.label)
    
    // Crear filas de datos
    const rows = data.map(item => {
      return fields.map(field => {
        const value = item[field.key as keyof AdminGlobalRankingUser]
        
        // Formatear valores especiales
        if (field.key === 'isGroupAccount') {
          return value ? 'Sí' : 'No'
        }
        if (field.key === 'lastActivity') {
          return value ? new Date(value as string).toLocaleString('es-ES') : 'Nunca'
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
            .number { text-align: right; }
            .center { text-align: center; }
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
                `<tr>${row.map((cell, index) => {
                  const isNumber = typeof cell === 'number'
                  const isPosition = fields[index]?.key === 'position'
                  const className = isNumber ? (isPosition ? 'center' : 'number') : ''
                  return `<td class="${className}">${String(cell)}</td>`
                }).join('')}</tr>`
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

  const formatCellValue = (value: any, field: ExportField) => {
    if (value === null || value === undefined) return '-'
    
    if (field.key === 'isGroupAccount') {
      return value ? 'Grupal' : 'Individual'
    }
    if (field.key === 'lastActivity') {
      return value ? new Date(value).toLocaleDateString('es-ES') : 'Nunca'
    }
    if (field.key === 'doubloons') {
      return Number(value).toLocaleString()
    }
    if (typeof value === 'number') {
      return value.toLocaleString()
    }
    return String(value)
  }

  const selectedFields = exportFields.filter(f => f.selected)
  const categories = [...new Set(exportFields.map(f => f.category))]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] md:max-w-4xl lg:max-w-6xl max-h-[95vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Exportar Ranking Global
          </DialogTitle>
          <DialogDescription>
            Exporta el ranking completo de estudiantes con los filtros aplicados. 
            Selecciona los campos que deseas incluir en la exportación.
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
                placeholder="ranking_global_2024"
                className="flex-1"
              />
            </div>
          </div>

          {/* Información del dataset */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 md:p-4 bg-muted rounded-lg gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="text-xs">
                {totalCount > 0 ? `${totalCount} registros totales` : 'Cargando...'}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {selectedFields.length} campos seleccionados
              </Badge>
              {Object.keys(filters).length > 0 && (
                <Badge variant="default" className="text-xs">
                  Filtros aplicados
                </Badge>
              )}
            </div>
            <div className="text-xs md:text-sm text-muted-foreground">
              Vista previa de los primeros 10 registros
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
              {loadingPreview ? (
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
                          {selectedFields.slice(0, 5).map((field, index) => (
                            <TableHead key={index} className="min-w-[100px] md:min-w-[120px] text-xs md:text-sm">
                              {field.label}
                            </TableHead>
                          ))}
                          {selectedFields.length > 5 && (
                            <TableHead className="text-center text-xs md:text-sm">
                              +{selectedFields.length - 5} más
                            </TableHead>
                          )}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {previewData.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={Math.min(selectedFields.length, 6)} className="text-center py-8 text-sm">
                              No hay datos disponibles con los filtros aplicados
                            </TableCell>
                          </TableRow>
                        ) : (
                          previewData.map((row, index) => (
                            <TableRow key={index}>
                              {selectedFields.slice(0, 5).map((field, fieldIndex) => (
                                <TableCell key={fieldIndex} className="max-w-[150px] md:max-w-[200px] truncate text-xs md:text-sm">
                                  {formatCellValue(row[field.key as keyof AdminGlobalRankingUser], field)}
                                </TableCell>
                              ))}
                              {selectedFields.length > 5 && (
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
