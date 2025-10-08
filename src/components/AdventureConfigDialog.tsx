import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Settings, Save, X, Infinity } from 'lucide-react'
import { gameContentService } from '@/services/game-content.service'
import { Adventure, AdventureConfig, CreateAdventureConfigData, UpdateAdventureConfigData } from '@/types/game-content'
import { toast } from 'sonner'

interface AdventureConfigDialogProps {
  adventure: Adventure
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  onConfigUpdated?: () => void
}

export default function AdventureConfigDialog({
  adventure,
  isOpen,
  onOpenChange,
  onConfigUpdated
}: AdventureConfigDialogProps) {
  const [config, setConfig] = useState<AdventureConfig | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [maxAttempts, setMaxAttempts] = useState<number | null>(null)
  const [isUnlimited, setIsUnlimited] = useState(true)

  useEffect(() => {
    if (isOpen && adventure.id) {
      loadConfig()
    }
  }, [isOpen, adventure.id])

  const loadConfig = async () => {
    try {
      setLoading(true)
      const result = await gameContentService.getAdventureConfig(adventure.id)
      
      if (!result.error && result.data) {
        setConfig(result.data)
        setMaxAttempts(result.data.max_attempts)
        setIsUnlimited(result.data.max_attempts === null)
      } else {
        // No hay configuración existente
        setConfig(null)
        setMaxAttempts(null)
        setIsUnlimited(true)
      }
    } catch (error) {
      toast.error('Error al cargar la configuración')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      
      const configData = {
        max_attempts: isUnlimited ? null : maxAttempts
      }

      let result
      if (config) {
        // Actualizar configuración existente
        result = await gameContentService.updateAdventureConfig(config.id, configData as UpdateAdventureConfigData)
      } else {
        // Crear nueva configuración
        result = await gameContentService.createAdventureConfig({
          adventure_id: adventure.id,
          ...configData
        } as CreateAdventureConfigData)
      }

      if (result.error) {
        toast.error(result.error)
      } else {
        toast.success('Configuración guardada exitosamente')
        onConfigUpdated?.()
        onOpenChange(false)
      }
    } catch (error) {
      toast.error('Error al guardar la configuración')
    } finally {
      setSaving(false)
    }
  }

  const handleMaxAttemptsChange = (value: string) => {
    const num = parseInt(value)
    if (!isNaN(num) && num > 0) {
      setMaxAttempts(num)
    }
  }

  const handleUnlimitedToggle = (unlimited: boolean) => {
    setIsUnlimited(unlimited)
    if (unlimited) {
      setMaxAttempts(null)
    } else {
      setMaxAttempts(1)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configuración de Aventura
          </DialogTitle>
          <DialogDescription>
            Configura los parámetros específicos para "{adventure.name}"
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Estado actual */}
            <div className="rounded-lg border p-4 bg-muted/50">
              <h4 className="font-medium mb-2">Estado Actual</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Configuración:</span>
                  <Badge variant={config ? 'default' : 'secondary'}>
                    {config ? 'Configurada' : 'Sin configurar'}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span>Intentos máximos:</span>
                  <span className="flex items-center gap-1">
                    {config?.max_attempts === null ? (
                      <>
                        <Infinity className="h-4 w-4" />
                        Ilimitados
                      </>
                    ) : (
                      config?.max_attempts || 'No configurado'
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Configuración de intentos máximos */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="unlimited" className="text-base font-medium">
                  Intentos ilimitados
                </Label>
                <Switch
                  id="unlimited"
                  checked={isUnlimited}
                  onCheckedChange={handleUnlimitedToggle}
                />
              </div>

              {!isUnlimited && (
                <div className="space-y-2">
                  <Label htmlFor="maxAttempts">Número máximo de intentos</Label>
                  <Input
                    id="maxAttempts"
                    type="number"
                    min="1"
                    max="100"
                    value={maxAttempts || ''}
                    onChange={(e) => handleMaxAttemptsChange(e.target.value)}
                    placeholder="Ingrese el número de intentos"
                  />
                  <p className="text-sm text-muted-foreground">
                    Los estudiantes podrán intentar esta aventura hasta {maxAttempts || 0} veces
                  </p>
                </div>
              )}

              {isUnlimited && (
                <p className="text-sm text-muted-foreground border-l-4 border-blue-500 pl-4 py-2 bg-blue-50">
                  Los estudiantes podrán intentar esta aventura sin límite de intentos
                </p>
              )}
            </div>

            {/* Acciones */}
            <div className="flex justify-end space-x-2 pt-4 border-t">
              <Button 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={saving}
              >
                <X className="h-4 w-4 mr-2" />
                Cancelar
              </Button>
              <Button 
                onClick={handleSave}
                disabled={saving || (!isUnlimited && (!maxAttempts || maxAttempts < 1))}
              >
                {saving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Guardar Configuración
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
