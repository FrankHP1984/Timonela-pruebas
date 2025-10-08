# Cloud Function: Cleanup Orphaned Storage Files

## 📋 Descripción

Esta Cloud Function elimina físicamente archivos huérfanos del Storage de Supabase después de validar que realmente son archivos sin referencias en la base de datos.

## 🔐 Seguridad

- **Solo Superadministradores**: Requiere rol `superadmin` validado por `get_user_role()`
- **Validación Doble**: SQL + Storage API
- **Logs Detallados**: Todas las operaciones se registran
- **Límites de Seguridad**: Máximo archivos/tamaño por ejecución

## 🚀 Deployment

### 1. Configurar Edge Function

```bash
# Desde la raíz del proyecto
npx supabase functions deploy cleanup-orphaned-files
```

### 2. Variables de Entorno

Asegurar que estén configuradas en Supabase:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

## 📡 API Reference

### Endpoint
```
POST https://[tu-proyecto].supabase.co/functions/v1/cleanup-orphaned-files
```

### Headers
```
Authorization: Bearer [user-jwt-token]
Content-Type: application/json
```

### Request Body
```typescript
{
  bucket_name?: string,      // Bucket específico (opcional)
  min_age_days?: number,     // Edad mínima archivos (default: 7)
  max_files?: number,        // Máximo archivos por ejecución (default: 50)
  max_size_mb?: number,      // Máximo tamaño total MB (default: 100)
  dry_run?: boolean          // Solo simular (default: false)
}
```

### Response
```typescript
{
  success: boolean,
  processed_files: number,
  deleted_files: number,
  failed_files: number,
  total_size_deleted: number,    // bytes
  errors: string[],
  deleted_files_list: OrphanedFile[],
  failed_files_list: { file: OrphanedFile, error: string }[],
  execution_time_ms: number
}
```

## 🧪 Ejemplos de Uso

### 1. Dry Run (Simulación)
```javascript
const response = await fetch('/functions/v1/cleanup-orphaned-files', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    dry_run: true,
    max_files: 10
  })
})

const result = await response.json()
console.log('Archivos que se eliminarían:', result.files_to_delete)
```

### 2. Limpieza Real - Bucket Específico
```javascript
const response = await fetch('/functions/v1/cleanup-orphaned-files', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    bucket_name: 'world-images',
    min_age_days: 30,
    max_files: 20,
    dry_run: false
  })
})

const result = await response.json()
if (result.success) {
  console.log(`✅ Eliminados: ${result.deleted_files} archivos`)
  console.log(`📊 Tamaño liberado: ${Math.round(result.total_size_deleted / 1024 / 1024)} MB`)
}
```

### 3. Limpieza General Conservadora
```javascript
const response = await fetch('/functions/v1/cleanup-orphaned-files', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    min_age_days: 7,
    max_files: 50,
    max_size_mb: 100
  })
})
```

## 🎛️ Integración con Componente React

### Hook Personalizado
```typescript
// hooks/useOrphanedFilesCleanup.ts
import { useState } from 'react'
import { useSupabaseClient, useUser } from '@supabase/auth-helpers-react'

interface CleanupOptions {
  bucket_name?: string
  min_age_days?: number
  max_files?: number
  max_size_mb?: number
  dry_run?: boolean
}

export function useOrphanedFilesCleanup() {
  const supabase = useSupabaseClient()
  const user = useUser()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cleanupFiles = async (options: CleanupOptions = {}) => {
    if (!user) {
      throw new Error('User not authenticated')
    }

    setLoading(true)
    setError(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      
      if (!session) {
        throw new Error('No active session')
      }

      const response = await fetch('/functions/v1/cleanup-orphaned-files', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(options)
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Cleanup failed')
      }

      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error'
      setError(errorMessage)
      throw err
    } finally {
      setLoading(false)
    }
  }

  return {
    cleanupFiles,
    loading,
    error
  }
}
```

### Componente de Admin
```typescript
// components/admin/OrphanedFilesCleanup.tsx
import React, { useState } from 'react'
import { useOrphanedFilesCleanup } from '@/hooks/useOrphanedFilesCleanup'

export function OrphanedFilesCleanup() {
  const { cleanupFiles, loading, error } = useOrphanedFilesCleanup()
  const [result, setResult] = useState<any>(null)
  const [options, setOptions] = useState({
    bucket_name: '',
    min_age_days: 7,
    max_files: 50,
    max_size_mb: 100,
    dry_run: true
  })

  const handleCleanup = async () => {
    try {
      const cleanOptions = {
        ...options,
        bucket_name: options.bucket_name || undefined
      }
      
      const result = await cleanupFiles(cleanOptions)
      setResult(result)
    } catch (err) {
      console.error('Cleanup error:', err)
    }
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4">🧹 Limpieza de Archivos Huérfanos</h2>
      
      {/* Controles */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium mb-1">Bucket (opcional)</label>
          <select 
            value={options.bucket_name}
            onChange={(e) => setOptions(prev => ({ ...prev, bucket_name: e.target.value }))}
            className="w-full border rounded px-3 py-2"
          >
            <option value="">Todos los buckets</option>
            <option value="world-images">world-images</option>
            <option value="world-audios">world-audios</option>
            <option value="challenge-backgrounds">challenge-backgrounds</option>
            <option value="character-avatars">character-avatars</option>
            <option value="loading-images">loading-images</option>
            <option value="drag-drop-images">drag-drop-images</option>
            <option value="point-click-objects">point-click-objects</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Edad mínima (días)</label>
          <input
            type="number"
            min="1"
            value={options.min_age_days}
            onChange={(e) => setOptions(prev => ({ ...prev, min_age_days: parseInt(e.target.value) }))}
            className="w-full border rounded px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Máximo archivos</label>
          <input
            type="number"
            min="1"
            max="200"
            value={options.max_files}
            onChange={(e) => setOptions(prev => ({ ...prev, max_files: parseInt(e.target.value) }))}
            className="w-full border rounded px-3 py-2"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Máximo tamaño (MB)</label>
          <input
            type="number"
            min="1"
            value={options.max_size_mb}
            onChange={(e) => setOptions(prev => ({ ...prev, max_size_mb: parseInt(e.target.value) }))}
            className="w-full border rounded px-3 py-2"
          />
        </div>
      </div>

      {/* Modo */}
      <div className="mb-4">
        <label className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={options.dry_run}
            onChange={(e) => setOptions(prev => ({ ...prev, dry_run: e.target.checked }))}
          />
          <span>🧪 Modo simulación (no eliminar archivos)</span>
        </label>
      </div>

      {/* Botón */}
      <button
        onClick={handleCleanup}
        disabled={loading}
        className={`px-6 py-2 rounded font-medium ${
          options.dry_run 
            ? 'bg-blue-500 hover:bg-blue-600 text-white'
            : 'bg-red-500 hover:bg-red-600 text-white'
        } disabled:opacity-50`}
      >
        {loading ? 'Procesando...' : (
          options.dry_run ? '🧪 Simular Limpieza' : '🗑️ Eliminar Archivos'
        )}
      </button>

      {/* Error */}
      {error && (
        <div className="mt-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          ❌ {error}
        </div>
      )}

      {/* Resultado */}
      {result && (
        <div className="mt-6 p-4 bg-gray-50 rounded">
          <h3 className="font-bold mb-2">📊 Resultado</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>✅ Procesados: {result.processed_files}</div>
            <div>🗑️ Eliminados: {result.deleted_files}</div>
            <div>❌ Errores: {result.failed_files}</div>
            <div>📦 Tamaño: {Math.round(result.total_size_deleted / 1024 / 1024 * 100) / 100} MB</div>
          </div>
          
          {result.deleted_files_list && result.deleted_files_list.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer font-medium">Ver archivos eliminados</summary>
              <ul className="mt-2 text-xs space-y-1">
                {result.deleted_files_list.map((file: any, idx: number) => (
                  <li key={idx} className="text-green-600">
                    🗑️ {file.bucket_name}/{file.file_path}
                  </li>
                ))}
              </ul>
            </details>
          )}
          
          {result.errors && result.errors.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer font-medium text-red-600">Ver errores</summary>
              <ul className="mt-2 text-xs space-y-1">
                {result.errors.map((error: string, idx: number) => (
                  <li key={idx} className="text-red-600">
                    ❌ {error}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  )
}
```

## ⚠️ Advertencias Importantes

1. **Solo Superadmin**: Esta función verifica automáticamente el rol del usuario
2. **Irreversible**: Los archivos eliminados NO se pueden recuperar
3. **Usar Dry Run**: Siempre probar primero con `dry_run: true`
4. **Límites**: Respetar los límites de archivos y tamaño por seguridad
5. **Validación**: La función hace doble validación antes de eliminar

## 🔍 Logs y Monitoreo

Los logs se pueden ver en el Dashboard de Supabase:
- Dashboard > Edge Functions > cleanup-orphaned-files > Logs

Ejemplo de logs:
```
🚀 Iniciando limpieza de archivos huérfanos
📋 Encontrados 15 archivos huérfanos candidatos
✅ 12 archivos validados y listos para eliminación
🔍 Validación final: 12/12 archivos confirmados como huérfanos
🗑️ Successfully deleted: world-images/old-file-1.jpg
🗑️ Successfully deleted: world-images/old-file-2.png
🏁 Limpieza completada: { deleted: 12, failed: 0, size_deleted_mb: 5.2 }
```

## 📝 Notas de Implementación

- La función integra perfectamente con las funciones SQL existentes
- Usa `prepare_orphaned_files_batch()` y `validate_orphaned_files()`
- Maneja errores individualmente para máxima robustez
- Incluye pausa entre eliminaciones para evitar rate limiting
- Proporciona información detallada del resultado
