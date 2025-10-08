import React, { useState, useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const openTextConfigSchema = z.object({
  min_chars: z.number().min(0, 'El mínimo de caracteres debe ser mayor o igual a 0').optional(),
  max_chars: z.number().min(1, 'El máximo de caracteres debe ser mayor a 0').optional(),
  enable_min_chars: z.boolean(),
  enable_max_chars: z.boolean(),
}).refine((data) => {
  if (data.enable_min_chars && data.enable_max_chars && data.min_chars && data.max_chars) {
    return data.min_chars <= data.max_chars
  }
  return true
}, {
  message: "El mínimo de caracteres debe ser menor o igual al máximo",
  path: ["min_chars"],
})

type OpenTextConfigFormData = z.infer<typeof openTextConfigSchema>

interface OpenTextConfig {
  min_chars?: number
  max_chars?: number
}

interface OpenTextConfigEditorProps {
  initialConfig?: OpenTextConfig | null
  onChange: (config: OpenTextConfig | null) => void
}

export const OpenTextConfigEditor: React.FC<OpenTextConfigEditorProps> = ({
  initialConfig,
  onChange,
}) => {
  const [config, setConfig] = useState<OpenTextConfig | null>(initialConfig || null)
  const onChangeRef = useRef(onChange)
  // Mantener la referencia actualizada
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const form = useForm<OpenTextConfigFormData>({
    resolver: zodResolver(openTextConfigSchema),
    defaultValues: {
      min_chars: initialConfig?.min_chars || 10,
      max_chars: initialConfig?.max_chars || 500,
      enable_min_chars: initialConfig?.min_chars !== undefined,
      enable_max_chars: initialConfig?.max_chars !== undefined,
    },
  })

  // Actualizar el formulario cuando initialConfig cambia
  useEffect(() => {
    if (initialConfig !== config) {
      setConfig(initialConfig || null)
      form.reset({
        min_chars: initialConfig?.min_chars || 10,
        max_chars: initialConfig?.max_chars || 500,
        enable_min_chars: initialConfig?.min_chars !== undefined,
        enable_max_chars: initialConfig?.max_chars !== undefined,
      })
    }
  }, [initialConfig, config, form])
  const watchedValues = form.watch()

  useEffect(() => {
    const { enable_min_chars, enable_max_chars, min_chars, max_chars } = watchedValues

    let newConfig: OpenTextConfig | null = null

    if (enable_min_chars || enable_max_chars) {
      newConfig = {}
      if (enable_min_chars && min_chars !== undefined) {
        newConfig.min_chars = min_chars
      }
      if (enable_max_chars && max_chars !== undefined) {
        newConfig.max_chars = max_chars
      }
    }    // Solo actualizar si la configuración realmente cambió
    const configChanged = JSON.stringify(config) !== JSON.stringify(newConfig)
    if (configChanged) {
      setConfig(newConfig)
      onChangeRef.current(newConfig)
    }
  }, [watchedValues.enable_min_chars, watchedValues.enable_max_chars, watchedValues.min_chars, watchedValues.max_chars, config])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Validación de Caracteres</CardTitle>
        <CardDescription>
          Configura los límites de caracteres para la respuesta de texto abierto
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <div className="space-y-4">
            {/* Mínimo de caracteres */}
            <FormField
              control={form.control}
              name="enable_min_chars"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Mínimo de Caracteres</FormLabel>
                    <FormDescription>
                      Requiere un número mínimo de caracteres en la respuesta
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {form.watch('enable_min_chars') && (
              <FormField
                control={form.control}
                name="min_chars"
                render={({ field }) => (
                  <FormItem className="ml-6">
                    <FormLabel>Número mínimo de caracteres</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        placeholder="10"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormDescription>
                      Los usuarios deberán escribir al menos esta cantidad de caracteres
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Máximo de caracteres */}
            <FormField
              control={form.control}
              name="enable_max_chars"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Máximo de Caracteres</FormLabel>
                    <FormDescription>
                      Limita el número máximo de caracteres en la respuesta
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {form.watch('enable_max_chars') && (
              <FormField
                control={form.control}
                name="max_chars"
                render={({ field }) => (
                  <FormItem className="ml-6">
                    <FormLabel>Número máximo de caracteres</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="1"
                        placeholder="500"
                        {...field}
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 500)}
                      />
                    </FormControl>
                    <FormDescription>
                      Los usuarios no podrán escribir más de esta cantidad de caracteres
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}            {/* Vista previa de configuración */}
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="text-sm font-medium mb-2">Vista previa de validación:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                {config ? (
                  <>
                    {config.min_chars && (
                      <li>• Mínimo: {config.min_chars} caracteres</li>
                    )}
                    {config.max_chars && (
                      <li>• Máximo: {config.max_chars} caracteres</li>
                    )}
                    {!config.min_chars && !config.max_chars && (
                      <li>• Sin restricciones de caracteres configuradas</li>
                    )}
                  </>
                ) : (
                  <li>• Sin restricciones - Solo requiere texto no vacío</li>
                )}
              </ul>
            </div>
          </div>
        </Form>
      </CardContent>
    </Card>
  )
}

export default OpenTextConfigEditor
