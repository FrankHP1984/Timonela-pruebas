import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Trash2, Plus, Target, Eye, EyeOff } from 'lucide-react'
import { Separator } from '@/components/ui/separator'
import { PointAndClickObjectUploader } from '@/components/PointAndClickObjectUploader'

interface ClickableObject {
  id: string
  x: number
  y: number
  width: number
  height: number
  type: 'target' | 'avoid'
  label: string
  image_url?: string
  // For deferred upload
  selected_file?: File | null
  preview_url?: string | null
}

interface PointAndClickConfig {
  objects: ClickableObject[]
  time_limit?: number
  instructions: string
  success_threshold: number
}

interface PointAndClickConfigEditorProps {
  initialConfig?: PointAndClickConfig | null
  onChange: (config: PointAndClickConfig) => void
}

export default function PointAndClickConfigEditor({
  initialConfig,
  onChange
}: PointAndClickConfigEditorProps) {  const [config, setConfig] = useState<PointAndClickConfig>({
    objects: [],
    time_limit: 60,
    instructions: 'Haz clic en los objetos tecnológicos dañados para eliminarlos. ¡No toques los elementos espaciales!',
    success_threshold: 5
  })
  
  const [showPreview, setShowPreview] = useState(false)
  const [selectedObject, setSelectedObject] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState<{ x: number, y: number } | null>(null)
  
  const previewRef = useRef<HTMLDivElement>(null)

  // Limpiar URLs de blob al desmontar
  useEffect(() => {
    return () => {
      config.objects.forEach(obj => {
        if (obj.preview_url) {
          URL.revokeObjectURL(obj.preview_url)
        }
      })
    }
  }, [config.objects])

  // Cargar configuración inicial
  useEffect(() => {
    if (initialConfig) {
      setConfig(initialConfig)
    }
  }, [initialConfig])

  // Notificar cambios de forma segura
  const notifyChange = useCallback((newConfig: PointAndClickConfig) => {
    // Usar queueMicrotask para evitar actualizaciones durante el render
    queueMicrotask(() => {
      onChange(newConfig)
    })
  }, [onChange])

  // Actualizar configuración y notificar
  const updateConfig = useCallback((updates: Partial<PointAndClickConfig>) => {
    setConfig(prev => {
      const newConfig = { ...prev, ...updates }
      notifyChange(newConfig)
      return newConfig
    })
  }, [notifyChange])
  const addObject = () => {
    const newObject: ClickableObject = {
      id: `object-${Date.now()}`,
      x: 50,
      y: 50,
      width: 10,
      height: 10,
      type: 'target',
      label: `Objeto ${config.objects.length + 1}`
    }
    
    updateConfig({
      objects: [...config.objects, newObject]
    })
  }

  const updateObject = (id: string, updates: Partial<ClickableObject>) => {
    updateConfig({
      objects: config.objects.map(obj => 
        obj.id === id ? { ...obj, ...updates } : obj
      )
    })
  }

  const deleteObject = (id: string) => {
    updateConfig({
      objects: config.objects.filter(obj => obj.id !== id)
    })
    if (selectedObject === id) {
      setSelectedObject(null)
    }
  }

  const handleFileChange = (objectId: string, file: File | null) => {
    const objectToUpdate = config.objects.find(obj => obj.id === objectId)
    if (!objectToUpdate) return

    // Revocar URL de blob anterior si existe
    if (objectToUpdate.preview_url) {
      URL.revokeObjectURL(objectToUpdate.preview_url)
    }

    if (file) {
      // Crear nueva URL de blob para la vista previa
      const previewUrl = URL.createObjectURL(file)
      updateObject(objectId, { 
        selected_file: file, 
        preview_url: previewUrl,
        image_url: undefined // Limpiar la URL de la imagen existente
      })
    } else {
      // Limpiar selección de archivo
      updateObject(objectId, { 
        selected_file: null, 
        preview_url: null 
      })
    }
  }

  const handlePreviewClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!previewRef.current || isDragging) return

    const rect = previewRef.current.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 100
    const y = ((event.clientY - rect.top) / rect.height) * 100

    if (selectedObject) {
      // Mover objeto existente
      updateObject(selectedObject, { x, y })
    } else {      // Crear nuevo objeto
      const newObject: ClickableObject = {
        id: `object-${Date.now()}`,
        x,
        y,
        width: 8,
        height: 8,
        type: 'target',
        label: `Objeto ${config.objects.length + 1}`
      }
      
      updateConfig({
        objects: [...config.objects, newObject]
      })
    }
  }

  const handleObjectMouseDown = (objectId: string, event: React.MouseEvent) => {
    event.stopPropagation()
    setSelectedObject(objectId)
    setIsDragging(true)
    
    const rect = previewRef.current?.getBoundingClientRect()
    if (rect) {
      setDragStart({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top
      })
    }
  }

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !selectedObject || !previewRef.current || !dragStart) return

    const rect = previewRef.current.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * 100
    const y = ((event.clientY - rect.top) / rect.height) * 100

    updateObject(selectedObject, { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
    setDragStart(null)
  }
  const targetObjects = config.objects.filter(obj => obj.type === 'target')
  const avoidObjects = config.objects.filter(obj => obj.type === 'avoid')

  return (
    <div className="space-y-6">
      {/* Configuración General */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Configuración General
          </CardTitle>
        </CardHeader>        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="instructions">Instrucciones</Label>
            <Textarea
              id="instructions"
              value={config.instructions}
              onChange={(e) => updateConfig({ instructions: e.target.value })}
              rows={3}
              placeholder="Instrucciones para el jugador..."
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="timeLimit">Tiempo Límite (segundos)</Label>
              <Input
                id="timeLimit"
                type="number"
                value={config.time_limit || 60}
                onChange={(e) => updateConfig({ time_limit: parseInt(e.target.value) || 60 })}
                min="10"
                max="300"
              />
            </div>            <div>
              <Label htmlFor="threshold">Clics Máximos Permitidos</Label>
              <Input
                id="threshold"
                type="number"
                value={config.success_threshold}
                onChange={(e) => updateConfig({ success_threshold: parseInt(e.target.value) || 5 })}
                min="1"
                max="20"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vista Previa */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Vista Previa
            </CardTitle>
            <div className="flex items-center gap-2">              <Button 
                type="button"
                variant="outline" 
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
              >
                {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showPreview ? 'Ocultar' : 'Mostrar'}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={addObject}>
                <Plus className="h-4 w-4 mr-1" />
                Agregar Objeto
              </Button>
            </div>
          </div>
        </CardHeader>
        
        {showPreview && (
          <CardContent>            <div 
              ref={previewRef}
              className="relative w-full h-64 border-2 border-dashed border-gray-300 cursor-crosshair"
              style={{
                backgroundImage: `url(/bg/conceptArtEspacio.webp)`, // Imagen por defecto
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
              onClick={handlePreviewClick}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
            >
              {config.objects.map((object) => (
                <div
                  key={object.id}
                  className={`absolute border-2 cursor-move transition-all ${
                    object.type === 'target' 
                      ? 'border-green-400 bg-green-200/50' 
                      : 'border-red-400 bg-red-200/50'
                  } ${
                    selectedObject === object.id 
                      ? 'ring-2 ring-blue-400 ring-offset-1' 
                      : ''
                  }`}
                  style={{
                    left: `${object.x}%`,
                    top: `${object.y}%`,
                    width: `${object.width}%`,
                    height: `${object.height}%`,
                    transform: 'translate(-50%, -50%)'
                  }}
                  onMouseDown={(e) => handleObjectMouseDown(object.id, e)}
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedObject(object.id)
                  }}
                >
                  <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-medium text-gray-700 bg-white px-1 rounded">
                    {object.label}
                  </div>
                  
                  {object.image_url && (
                    <img 
                      src={object.image_url} 
                      alt={object.label}
                      className="w-full h-full object-cover rounded pointer-events-none"
                    />
                  )}
                </div>
              ))}
              
              {config.objects.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <Target className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p>Haz clic para agregar objetos clicables</p>
                    <p className="text-sm">o usa el botón "Agregar Objeto"</p>
                  </div>
                </div>
              )}
            </div>
            
            <div className="mt-4 text-sm text-gray-600">
              <p><strong>Instrucciones:</strong></p>
              <ul className="list-disc list-inside space-y-1">
                <li>Haz clic en la vista previa para agregar objetos</li>
                <li>Arrastra los objetos para reposicionarlos</li>
                <li>Los objetos verdes son objetivos (deben ser eliminados)</li>
                <li>Los objetos rojos deben evitarse</li>
              </ul>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Lista de Objetos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Objetos Clicables ({config.objects.length})
            </span>
            <div className="flex gap-2">
              <Badge variant="outline" className="bg-green-50 border-green-200 text-green-700">
                {targetObjects.length} Objetivos
              </Badge>              <Badge variant="outline" className="bg-red-50 border-red-200 text-red-700">
                {avoidObjects.length} Evitar
              </Badge>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {config.objects.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="mb-2">No hay objetos configurados</p>              <Button type="button" onClick={addObject} variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Agregar Primer Objeto
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {config.objects.map((object) => (
                <Card 
                  key={object.id} 
                  className={`p-4 ${
                    selectedObject === object.id 
                      ? 'ring-2 ring-blue-400 border-blue-200' 
                      : ''
                  }`}
                >
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div>
                      <Label>Etiqueta</Label>
                      <Input
                        value={object.label}
                        onChange={(e) => updateObject(object.id, { label: e.target.value })}
                        placeholder="Nombre del objeto"
                      />
                    </div>
                    
                    <div>
                      <Label>Tipo</Label>
                      <Select 
                        value={object.type} 
                        onValueChange={(value: 'target' | 'avoid') => updateObject(object.id, { type: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="target">
                            <span className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                              Objetivo (Eliminar)
                            </span>
                          </SelectItem>
                          <SelectItem value="avoid">
                            <span className="flex items-center gap-2">
                              <div className="w-3 h-3 bg-red-400 rounded-full"></div>
                              Evitar (No tocar)
                            </span>
                          </SelectItem>
                        </SelectContent>
                      </Select>                    </div>
                      <div className="flex items-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedObject(object.id === selectedObject ? null : object.id)}
                      >
                        {selectedObject === object.id ? 'Deseleccionar' : 'Seleccionar'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => deleteObject(object.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <Separator className="my-3" />
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <Label>Posición X (%)</Label>
                      <Input
                        type="number"
                        value={Math.round(object.x)}
                        onChange={(e) => updateObject(object.id, { x: parseFloat(e.target.value) || 0 })}
                        min="0"
                        max="100"
                      />
                    </div>
                    <div>
                      <Label>Posición Y (%)</Label>
                      <Input
                        type="number"
                        value={Math.round(object.y)}
                        onChange={(e) => updateObject(object.id, { y: parseFloat(e.target.value) || 0 })}
                        min="0"
                        max="100"
                      />
                    </div>
                    <div>
                      <Label>Ancho (%)</Label>
                      <Input
                        type="number"
                        value={object.width}
                        onChange={(e) => updateObject(object.id, { width: parseFloat(e.target.value) || 1 })}
                        min="1"
                        max="50"
                      />
                    </div>
                    <div>
                      <Label>Alto (%)</Label>
                      <Input
                        type="number"
                        value={object.height}
                        onChange={(e) => updateObject(object.id, { height: parseFloat(e.target.value) || 1 })}
                        min="1"
                        max="50"
                      />
                    </div>
                  </div>
                  <div className="mt-3">
                    <Label>Imagen del Objeto</Label>
                    <PointAndClickObjectUploader
                      currentImageUrl={object.image_url}
                      previewUrl={object.preview_url}
                      onFileSelected={(file) => handleFileChange(object.id, file)}
                      // Las siguientes props son para el flujo legacy, las dejamos por si acaso
                      onImageUploaded={(url: string) => updateObject(object.id, { image_url: url })}
                      onImageRemoved={() => updateObject(object.id, { image_url: undefined })}
                      objectLabel={object.label}
                    />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resumen */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-blue-600">{config.objects.length}</div>
              <div className="text-sm text-blue-800">Objetos Total</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-600">{targetObjects.length}</div>              <div className="text-sm text-green-800">Objetivos</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-600">{config.time_limit}s</div>
              <div className="text-sm text-purple-800">Tiempo Límite</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
