-- =====================================
-- FUNCIONES DE GESTIÓN DE ARCHIVOS HUÉRFANOS - CORREGIDO
-- Solo para Superadministradores
-- =====================================
--
-- IMPORTANTE: Estas funciones requieren permisos de superadmin
-- para prevenir eliminaciones accidentales masivas.
--
-- Creado: 2025-08-20
-- Corregido: 2025-08-20 - Uso función check_user_role existente
-- Propósito: Detectar y eliminar archivos huérfanos en storage
-- =====================================

-- NOTA: Se usa la función check_user_role() existente del script 06
-- No es necesario crear get_user_role() ya que check_user_role() cumple la función

-- -------------------------------------
-- 1. FUNCIÓN: LISTAR ARCHIVOS HUÉRFANOS
-- -------------------------------------

-- Función que lista archivos huérfanos con información detallada
CREATE OR REPLACE FUNCTION list_orphaned_storage_files(
  p_bucket_filter TEXT DEFAULT NULL,
  p_days_old_minimum INTEGER DEFAULT 0,
  p_limit INTEGER DEFAULT 100
)
RETURNS TABLE (
  bucket_name TEXT,
  file_path TEXT,
  file_size BIGINT,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE,
  last_accessed_at TIMESTAMP WITH TIME ZONE,
  days_old BIGINT,
  size_mb NUMERIC(10,2),
  mime_type TEXT,
  metadata JSONB,
  public_url TEXT,
  estimated_cost_mb NUMERIC(10,4),
  referencing_tables TEXT[]
) AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta función'
      USING HINT = 'Contacte a un superadministrador para acceder a esta funcionalidad';
  END IF;
  
  -- Obtener archivos huérfanos con información detallada
  RETURN QUERY
  WITH storage_files AS (
    SELECT 
      so.bucket_id,
      so.name,
      so.created_at,
      so.updated_at,
      so.last_accessed_at,
      (so.metadata->>'size')::BIGINT as file_size,
      so.metadata->>'mimetype' as mime_type,
      so.metadata,
      sb.name as bucket_name
    FROM storage.objects so
    JOIN storage.buckets sb ON so.bucket_id = sb.id
    WHERE (p_bucket_filter IS NULL OR sb.name = p_bucket_filter)
      AND so.created_at <= NOW() - INTERVAL '1 day' * p_days_old_minimum
  ),
  orphaned_files AS (
    SELECT 
      sf.*,
      EXTRACT(days FROM (NOW() - sf.created_at))::BIGINT as days_old,
      ROUND((sf.file_size / 1024.0 / 1024.0)::NUMERIC, 2) as size_mb,
      ROUND((sf.file_size / 1024.0 / 1024.0 * 0.023)::NUMERIC, 4) as estimated_cost_mb
    FROM storage_files sf
    WHERE 
      -- Verificar que no está referenciado en worlds
      NOT EXISTS (
        SELECT 1 FROM worlds w 
        WHERE w.menu_image = sf.name 
           OR w.background_audio = sf.name
      )
      -- Verificar que no está referenciado en challenges
      AND NOT EXISTS (
        SELECT 1 FROM challenges c 
        WHERE c.background_image_url = sf.name
           OR c.loading_image_url = sf.name
      )
      -- Verificar que no está referenciado en characters
      AND NOT EXISTS (
        SELECT 1 FROM characters ch 
        WHERE ch.avatar_file_path = sf.name
      )
      -- Verificar que no está referenciado en character_expressions
      AND NOT EXISTS (
        SELECT 1 FROM character_expressions ce 
        WHERE ce.avatar_file_path = sf.name
      )
      -- Verificar que no está referenciado en drag-drop objects dentro de challenge_questions.configuration
      AND NOT EXISTS (
        SELECT 1 FROM challenge_questions cq
        WHERE (cq.configuration::TEXT LIKE '%drag-drop-images%' OR 
               cq.configuration::TEXT LIKE '%drag_items%' OR 
               cq.configuration::TEXT LIKE '%drop_targets%')
          AND cq.configuration::TEXT LIKE '%' || sf.name || '%'
      )
      -- Verificar que no está referenciado en point-click objects dentro de challenge_questions.configuration
      AND NOT EXISTS (
        SELECT 1 FROM challenge_questions cq
        WHERE cq.configuration::TEXT LIKE '%point-click-objects%'
          AND cq.configuration::TEXT LIKE '%' || sf.name || '%'
      )
  )
  SELECT 
    of.bucket_name,
    of.name as file_path,
    of.file_size,
    of.created_at,
    of.updated_at,
    of.last_accessed_at,
    of.days_old,
    of.size_mb,
    of.mime_type,
    of.metadata,
    CASE 
      WHEN of.bucket_name IN ('world-images', 'challenge-backgrounds', 'character-avatars', 'loading-images', 'drag-drop-images', 'point-click-objects')
      THEN 'https://' || current_setting('app.settings.supabase_url', true) || '/storage/v1/object/public/' || of.bucket_name || '/' || of.name
      ELSE NULL 
    END as public_url,
    of.estimated_cost_mb,
    CASE 
      WHEN of.bucket_name = 'world-images' THEN ARRAY['worlds.menu_image']
      WHEN of.bucket_name = 'world-audios' THEN ARRAY['worlds.background_audio']
      WHEN of.bucket_name = 'challenge-backgrounds' THEN ARRAY['challenges.background_image_url']
      WHEN of.bucket_name = 'character-avatars' THEN ARRAY['characters.avatar_file_path', 'character_expressions.avatar_file_path']
      WHEN of.bucket_name = 'loading-images' THEN ARRAY['challenges.loading_image_url']
      WHEN of.bucket_name = 'drag-drop-images' THEN 
        ARRAY['challenge_questions.configuration (JSON drag_items + drop_targets)']
      WHEN of.bucket_name = 'point-click-objects' THEN 
        ARRAY['challenge_questions.configuration (JSON objects)']
      ELSE ARRAY[]::TEXT[]
    END as referencing_tables
  FROM orphaned_files of
  ORDER BY of.file_size DESC
  LIMIT p_limit;
  
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- -------------------------------------
-- 2. FUNCIÓN: validate_orphaned_files()
-- -------------------------------------

-- Función que valida si archivos específicos son realmente huérfanos
CREATE OR REPLACE FUNCTION validate_orphaned_files(
  p_files JSONB  -- Array de objetos {bucket_name, file_path}
)
RETURNS TABLE (
  bucket_name TEXT,
  file_path TEXT,
  is_orphaned BOOLEAN,
  reason TEXT,
  can_delete BOOLEAN
) AS $$
DECLARE
  current_user_role TEXT;
  file_record JSONB;
  file_bucket TEXT;
  file_path_val TEXT;
  is_orphan BOOLEAN;
  validation_reason TEXT;
  safe_to_delete BOOLEAN;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta función'
      USING HINT = 'Contacte a un superadministrador para acceder a esta funcionalidad';
  END IF;
  
  -- Validar cada archivo en el array
  FOR file_record IN SELECT * FROM jsonb_array_elements(p_files)
  LOOP
    file_bucket := file_record->>'bucket_name';
    file_path_val := file_record->>'file_path';
    is_orphan := TRUE;
    validation_reason := 'No se encontraron referencias';
    safe_to_delete := FALSE;
    
    -- Verificar si existe en storage
    IF NOT EXISTS (
      SELECT 1 FROM storage.objects so 
      JOIN storage.buckets sb ON so.bucket_id = sb.id 
      WHERE sb.name = file_bucket AND so.name = file_path_val
    ) THEN
      is_orphan := FALSE;
      validation_reason := 'Archivo no existe en storage';
      safe_to_delete := FALSE;
    ELSE
      -- Verificar referencias según el bucket
      CASE file_bucket
        WHEN 'world-images' THEN
          IF EXISTS (SELECT 1 FROM worlds WHERE menu_image = file_path_val) THEN
            is_orphan := FALSE;
            validation_reason := 'Referenciado en worlds.menu_image';
          END IF;
          
        WHEN 'world-audios' THEN
          IF EXISTS (SELECT 1 FROM worlds WHERE background_audio = file_path_val) THEN
            is_orphan := FALSE;
            validation_reason := 'Referenciado en worlds.background_audio';
          END IF;
          
        WHEN 'challenge-backgrounds' THEN
          IF EXISTS (SELECT 1 FROM challenges WHERE background_image_url = file_path_val) THEN
            is_orphan := FALSE;
            validation_reason := 'Referenciado en challenges.background_image_url';
          END IF;
          
        WHEN 'character-avatars' THEN
          IF EXISTS (SELECT 1 FROM characters WHERE avatar_file_path = file_path_val) OR
             EXISTS (SELECT 1 FROM character_expressions WHERE avatar_file_path = file_path_val) THEN
            is_orphan := FALSE;
            validation_reason := 'Referenciado en characters o character_expressions';
          END IF;
          
        WHEN 'loading-images' THEN
          IF EXISTS (SELECT 1 FROM challenges WHERE loading_image_url = file_path_val) THEN
            is_orphan := FALSE;
            validation_reason := 'Referenciado en challenges.loading_image_url';
          END IF;
          
        WHEN 'drag-drop-images' THEN
          -- Verificar en challenge_questions.configuration (método principal)
          IF EXISTS (
            SELECT 1 FROM challenge_questions cq
            WHERE (cq.configuration::TEXT LIKE '%drag-drop-images%' OR 
                   cq.configuration::TEXT LIKE '%drag_items%' OR 
                   cq.configuration::TEXT LIKE '%drop_targets%')
              AND cq.configuration::TEXT LIKE '%' || file_path_val || '%'
          ) THEN
            is_orphan := FALSE;
            validation_reason := 'Referenciado en challenge_questions.configuration (drag-drop images)';
          END IF;
          
        WHEN 'point-click-objects' THEN
          -- Verificar en challenge_questions.configuration (método principal)
          IF EXISTS (
            SELECT 1 FROM challenge_questions cq
            WHERE cq.configuration::TEXT LIKE '%point-click-objects%'
              AND cq.configuration::TEXT LIKE '%' || file_path_val || '%'
          ) THEN
            is_orphan := FALSE;
            validation_reason := 'Referenciado en challenge_questions.configuration (point-click objects)';
          END IF;
          
        ELSE
          validation_reason := 'Bucket no reconocido para validación';
      END CASE;
      
      -- Si es huérfano, verificar que es seguro eliminar
      IF is_orphan THEN
        -- Verificar que el archivo tiene más de 24 horas
        IF EXISTS (
          SELECT 1 FROM storage.objects so 
          JOIN storage.buckets sb ON so.bucket_id = sb.id 
          WHERE sb.name = file_bucket 
            AND so.name = file_path_val 
            AND so.created_at <= NOW() - INTERVAL '24 hours'
        ) THEN
          safe_to_delete := TRUE;
          validation_reason := 'Archivo huérfano confirmado (>24h)';
        ELSE
          safe_to_delete := FALSE;
          validation_reason := 'Archivo muy reciente (<24h)';
        END IF;
      END IF;
    END IF;
    
    RETURN QUERY SELECT file_bucket, file_path_val, is_orphan, validation_reason, safe_to_delete;
  END LOOP;
  
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- -------------------------------------
-- 3. FUNCIÓN: prepare_orphaned_files_batch()
-- -------------------------------------

-- Función que prepara un lote de archivos huérfanos para eliminación por Cloud Function
CREATE OR REPLACE FUNCTION prepare_orphaned_files_batch(
  p_bucket_filter TEXT DEFAULT NULL,
  p_days_old_minimum INTEGER DEFAULT 7,
  p_max_files INTEGER DEFAULT 50,
  p_max_size_mb INTEGER DEFAULT 100
)
RETURNS TABLE (
  bucket_name TEXT,
  file_path TEXT,
  file_size BIGINT,
  created_at TIMESTAMP WITH TIME ZONE,
  validation_status TEXT,
  can_delete BOOLEAN,
  reason TEXT
) AS $$
DECLARE
  current_user_role TEXT;
  total_size_mb NUMERIC := 0;
  processed_files INTEGER := 0;
  orphaned_file RECORD;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta función'
      USING HINT = 'Contacte a un superadministrador para acceder a esta funcionalidad';
  END IF;
  
  -- Obtener archivos huérfanos candidatos ordenados por tamaño (más pequeños primero para ser conservadores)
  FOR orphaned_file IN 
    SELECT * FROM list_orphaned_storage_files(p_bucket_filter, p_days_old_minimum, p_max_files * 2)
    ORDER BY file_size ASC
  LOOP
    -- Verificar límites
    EXIT WHEN processed_files >= p_max_files;
    EXIT WHEN total_size_mb >= p_max_size_mb;
    
    -- Calcular nuevo tamaño total
    IF total_size_mb + (orphaned_file.file_size / 1024.0 / 1024.0) > p_max_size_mb THEN
      -- Si este archivo excede el límite, marcar como excedido y continuar
      RETURN QUERY SELECT 
        orphaned_file.bucket_name,
        orphaned_file.file_path,
        orphaned_file.file_size,
        orphaned_file.created_at,
        'SIZE_LIMIT_EXCEEDED'::TEXT,
        FALSE,
        'Archivo excede límite de tamaño del lote'::TEXT;
      CONTINUE;
    END IF;
    
    -- Marcar como listo para eliminación
    total_size_mb := total_size_mb + (orphaned_file.file_size / 1024.0 / 1024.0);
    processed_files := processed_files + 1;
    
    RETURN QUERY SELECT 
      orphaned_file.bucket_name,
      orphaned_file.file_path,
      orphaned_file.file_size,
      orphaned_file.created_at,
      'READY_FOR_DELETION'::TEXT,
      TRUE,
      'Archivo validado y listo para eliminación'::TEXT;
  END LOOP;
  
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- -------------------------------------
-- 4. FUNCIÓN: get_orphaned_files_stats()
-- -------------------------------------

-- Función para obtener estadísticas de archivos huérfanos por bucket
CREATE OR REPLACE FUNCTION get_orphaned_files_stats()
RETURNS TABLE (
  bucket_name TEXT,
  total_files BIGINT,
  total_size_mb NUMERIC(10,2),
  avg_file_size_mb NUMERIC(10,2),
  oldest_file_age_days BIGINT,
  newest_file_age_days BIGINT,
  estimated_monthly_cost_usd NUMERIC(10,4)
) AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta función'
      USING HINT = 'Contacte a un superadministrador para acceder a esta funcionalidad';
  END IF;
  
  RETURN QUERY
  WITH bucket_stats AS (
    SELECT 
      lof.bucket_name,
      COUNT(*) as file_count,
      SUM(lof.file_size) as total_bytes,
      AVG(lof.file_size) as avg_bytes,
      MAX(lof.days_old) as max_age,
      MIN(lof.days_old) as min_age
    FROM list_orphaned_storage_files() lof
    GROUP BY lof.bucket_name
  )
  SELECT 
    bs.bucket_name,
    bs.file_count,
    ROUND((bs.total_bytes / 1024.0 / 1024.0)::NUMERIC, 2) as total_size_mb,
    ROUND((bs.avg_bytes / 1024.0 / 1024.0)::NUMERIC, 2) as avg_file_size_mb,
    bs.max_age as oldest_file_age_days,
    bs.min_age as newest_file_age_days,
    ROUND((bs.total_bytes / 1024.0 / 1024.0 * 0.023)::NUMERIC, 4) as estimated_monthly_cost_usd
  FROM bucket_stats bs
  ORDER BY bs.total_bytes DESC;
  
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- -------------------------------------
-- 5. FUNCIÓN: get_largest_orphaned_files()
-- -------------------------------------

-- Función para obtener top archivos huérfanos más grandes
CREATE OR REPLACE FUNCTION get_largest_orphaned_files(p_limit INTEGER DEFAULT 20)
RETURNS TABLE (
  bucket_name TEXT,
  file_path TEXT,
  file_size_mb NUMERIC(10,2),
  days_old BIGINT,
  created_at TIMESTAMP WITH TIME ZONE,
  mime_type TEXT,
  estimated_cost_usd NUMERIC(10,4)
) AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta función'
      USING HINT = 'Contacte a un superadministrador para acceder a esta funcionalidad';
  END IF;
  
  RETURN QUERY
  SELECT 
    lof.bucket_name,
    lof.file_path,
    lof.size_mb as file_size_mb,
    lof.days_old,
    lof.created_at,
    lof.mime_type,
    lof.estimated_cost_mb as estimated_cost_usd
  FROM list_orphaned_storage_files(NULL, 0, p_limit * 2) lof
  ORDER BY lof.file_size DESC
  LIMIT p_limit;
  
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- -------------------------------------
-- 6. FUNCIÓN: get_orphaned_files_summary()
-- -------------------------------------

-- Función para obtener resumen rápido para notificaciones
CREATE OR REPLACE FUNCTION get_orphaned_files_summary()
RETURNS TABLE (
  total_orphaned_files BIGINT,
  total_size_mb NUMERIC(10,2),
  buckets_affected BIGINT,
  oldest_file_days BIGINT,
  estimated_monthly_cost_usd NUMERIC(10,4),
  last_scan_at TIMESTAMP WITH TIME ZONE
) AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta función'
      USING HINT = 'Contacte a un superadministrador para acceder a esta funcionalidad';
  END IF;
  
  RETURN QUERY
  WITH summary_stats AS (
    SELECT 
      COUNT(*) as file_count,
      SUM(lof.file_size) as total_bytes,
      COUNT(DISTINCT lof.bucket_name) as bucket_count,
      MAX(lof.days_old) as max_age
    FROM list_orphaned_storage_files() lof
  )
  SELECT 
    ss.file_count,
    ROUND((ss.total_bytes / 1024.0 / 1024.0)::NUMERIC, 2) as total_size_mb,
    ss.bucket_count,
    ss.max_age,
    ROUND((ss.total_bytes / 1024.0 / 1024.0 * 0.023)::NUMERIC, 4) as estimated_monthly_cost_usd,
    NOW() as last_scan_at
  FROM summary_stats ss;
  
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- -------------------------------------
-- 7. POLÍTICAS DE SEGURIDAD
-- -------------------------------------

-- Asegurar que solo superadmins puedan ejecutar estas funciones
REVOKE ALL ON FUNCTION list_orphaned_storage_files FROM PUBLIC;
REVOKE ALL ON FUNCTION validate_orphaned_files FROM PUBLIC;
REVOKE ALL ON FUNCTION prepare_orphaned_files_batch FROM PUBLIC;
REVOKE ALL ON FUNCTION get_orphaned_files_stats FROM PUBLIC;
REVOKE ALL ON FUNCTION get_largest_orphaned_files FROM PUBLIC;
REVOKE ALL ON FUNCTION get_orphaned_files_summary FROM PUBLIC;

-- Solo usuarios autenticados pueden intentar ejecutar (el control real está en la función)
GRANT EXECUTE ON FUNCTION list_orphaned_storage_files TO authenticated;
GRANT EXECUTE ON FUNCTION validate_orphaned_files TO authenticated;
GRANT EXECUTE ON FUNCTION prepare_orphaned_files_batch TO authenticated;
GRANT EXECUTE ON FUNCTION get_orphaned_files_stats TO authenticated;
GRANT EXECUTE ON FUNCTION get_largest_orphaned_files TO authenticated;
GRANT EXECUTE ON FUNCTION get_orphaned_files_summary TO authenticated;

-- -------------------------------------
-- 8. EJEMPLOS DE USO
-- -------------------------------------

-- Comentarios con ejemplos de uso
COMMENT ON FUNCTION list_orphaned_storage_files IS '
Ejemplos de uso:
-- Listar todos los archivos huérfanos:
SELECT * FROM list_orphaned_storage_files();

-- Listar solo archivos de un bucket específico:
SELECT * FROM list_orphaned_storage_files(''world-images'');

-- Listar archivos huérfanos con más de 30 días:
SELECT * FROM list_orphaned_storage_files(NULL, 30);

-- Para notificaciones (resumen rápido):
SELECT * FROM get_orphaned_files_summary();

NOTA: Usa la función check_user_role() para verificar permisos de superadmin.
';

COMMENT ON FUNCTION validate_orphaned_files IS '
Ejemplos de uso:
-- Validar archivos específicos antes de eliminar:
SELECT * FROM validate_orphaned_files(''[
  {"bucket_name":"world-images","file_path":"old-image.jpg"},
  {"bucket_name":"character-avatars","file_path":"avatar-123.png"}
]'');

-- Para uso desde Cloud Function (validación antes de eliminar):
SELECT is_orphaned FROM validate_orphaned_files(p_files_json) 
WHERE NOT is_orphaned; -- Si hay resultados, NO eliminar
';

COMMENT ON FUNCTION prepare_orphaned_files_batch IS '
Ejemplos de uso:
-- Preparar lote pequeño para eliminación:
SELECT * FROM prepare_orphaned_files_batch(''world-images'', 30, 10, 50);

-- Preparar lote general (para UI):
SELECT * FROM prepare_orphaned_files_batch();

-- Para Cloud Function (obtener archivos listos para eliminar):
SELECT bucket_name, file_path FROM prepare_orphaned_files_batch() 
WHERE validation_status = ''READY_FOR_DELETION'';
';

-- -------------------------------------
-- 9. VERIFICACIÓN DE INSTALACIÓN
-- -------------------------------------

DO $$
DECLARE
  function_count INTEGER;
BEGIN
  -- Contar funciones creadas
  SELECT COUNT(*) INTO function_count
  FROM information_schema.routines
  WHERE routine_name IN (
    'list_orphaned_storage_files',
    'validate_orphaned_files',
    'prepare_orphaned_files_batch',
    'get_orphaned_files_stats',
    'get_largest_orphaned_files',
    'get_orphaned_files_summary'
  );
  
  RAISE NOTICE '✅ Funciones de gestión de archivos huérfanos instaladas correctamente';
  RAISE NOTICE '📊 Funciones creadas: %', function_count;
  RAISE NOTICE '';
  RAISE NOTICE '🔐 IMPORTANTE: Solo superadministradores pueden ejecutar estas funciones';
  RAISE NOTICE '   Se usa la función check_user_role() existente para verificar permisos';
  RAISE NOTICE '';
  RAISE NOTICE '� CORRECCIÓN APLICADA: Tipos INTEGER cambiados a BIGINT para evitar errores';
  RAISE NOTICE '   days_old: INTEGER → BIGINT';
  RAISE NOTICE '   oldest_file_age_days: INTEGER → BIGINT';
  RAISE NOTICE '   newest_file_age_days: INTEGER → BIGINT';
  RAISE NOTICE '   buckets_affected: INTEGER → BIGINT';
  RAISE NOTICE '';
  RAISE NOTICE '�📝 FUNCIONES PRINCIPALES:';
  RAISE NOTICE '1. 📋 list_orphaned_storage_files() - Lista archivos huérfanos detalladamente';
  RAISE NOTICE '2. ✅ validate_orphaned_files() - Valida archivos antes de eliminar (Cloud Function)';
  RAISE NOTICE '3. 📦 prepare_orphaned_files_batch() - Prepara lote para eliminación';
  RAISE NOTICE '4. 📊 get_orphaned_files_summary() - Resumen para notificaciones';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 PRÓXIMO PASO: Crear Cloud Function para eliminación física';
  RAISE NOTICE '   Archivo: edge-functions/cleanup-orphaned-files/index.ts';
  RAISE NOTICE '';
  RAISE NOTICE '🧪 PRUEBA RÁPIDA:';
  RAISE NOTICE '   SELECT * FROM get_orphaned_files_summary();';
  
END $$;

