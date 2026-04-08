


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."change_student_mode"("target_student_id" "uuid", "is_classroom_mode" boolean, "is_group_mode" boolean DEFAULT false) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  current_user_role TEXT;
  target_user_role TEXT;
  new_mode TEXT;
  new_is_group_account BOOLEAN;
BEGIN
  -- Verificar que el usuario que ejecuta sea admin o superadmin
  SELECT role INTO current_user_role FROM public.profiles WHERE id = auth.uid();
  
  IF current_user_role NOT IN ('admin', 'superadmin') THEN
    RAISE EXCEPTION 'Solo administradores y superadministradores pueden cambiar modos de estudiante';
  END IF;
  
  -- Verificar que el usuario objetivo existe y es estudiante
  SELECT role INTO target_user_role FROM public.profiles WHERE id = target_student_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado';
  END IF;
  
  IF target_user_role != 'student' THEN
    RAISE EXCEPTION 'Solo se puede cambiar el modo de usuarios con rol de estudiante';
  END IF;
  
  -- Verificar que el estudiante existe en la tabla students
  IF NOT EXISTS (SELECT 1 FROM public.students WHERE id = target_student_id) THEN
    RAISE EXCEPTION 'Registro de estudiante no encontrado';
  END IF;
  
  -- Validar par├ímetros de entrada
  IF is_classroom_mode IS NULL THEN
    RAISE EXCEPTION 'El par├ímetro is_classroom_mode no puede ser nulo';
  END IF;
  
  IF is_group_mode IS NULL THEN
    RAISE EXCEPTION 'El par├ímetro is_group_mode no puede ser nulo';
  END IF;
  
  -- Validar combinaci├│n de modos: grupo solo puede activarse con classroom
  IF is_group_mode = TRUE AND is_classroom_mode = FALSE THEN
    RAISE EXCEPTION 'El modo grupo solo puede activarse junto con el modo aula (classroom)';
  END IF;
  
  -- Determinar el nuevo modo seg├║n los par├ímetros
  IF is_classroom_mode = TRUE THEN
    new_mode := 'classroom';
  ELSE
    new_mode := 'free';
  END IF;
  
  -- Determinar si es cuenta grupal
  IF is_classroom_mode = TRUE AND is_group_mode = TRUE THEN
    new_is_group_account := TRUE;
  ELSE
    new_is_group_account := FALSE;
  END IF;
  
  -- Actualizar el modo del estudiante
  UPDATE public.students 
  SET 
    mode = new_mode,
    is_group_account = new_is_group_account,
    updated_at = NOW()
  WHERE id = target_student_id;
  
  -- Verificar que se actualiz├│ correctamente
  IF NOT FOUND THEN
    RAISE EXCEPTION 'No se pudo actualizar el modo del estudiante';
  END IF;
  
  -- Actualizar timestamp en profiles
  UPDATE public.profiles SET updated_at = NOW() WHERE id = target_student_id;
  
  RETURN TRUE;
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Error al cambiar modo de estudiante: %', SQLERRM;
END;
$$;


ALTER FUNCTION "public"."change_student_mode"("target_student_id" "uuid", "is_classroom_mode" boolean, "is_group_mode" boolean) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."change_student_mode"("target_student_id" "uuid", "is_classroom_mode" boolean, "is_group_mode" boolean) IS 'Permite a administradores y superadministradores cambiar el modo de estudiantes.
Modos disponibles:
- Usuario libre: is_classroom_mode=FALSE, is_group_mode=FALSE ÔåÆ mode="free", is_group_account=FALSE
- Modo aula individual: is_classroom_mode=TRUE, is_group_mode=FALSE ÔåÆ mode="classroom", is_group_account=FALSE  
- Modo aula grupal: is_classroom_mode=TRUE, is_group_mode=TRUE ÔåÆ mode="classroom", is_group_account=TRUE
Par├ímetros:
- target_student_id: UUID del estudiante a modificar
- is_classroom_mode: Si est├í en modo aula
- is_group_mode: Si es cuenta grupal (solo v├ílido con modo aula)';



CREATE OR REPLACE FUNCTION "public"."change_user_role"("target_user_id" "uuid", "new_role" "text", "new_username" "text" DEFAULT NULL::"text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  current_user_role TEXT;
  username_to_use TEXT;
BEGIN
  -- Solo superadministradores pueden cambiar roles
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Solo los superadministradores pueden cambiar roles';
  END IF;
  
  -- Obtener el rol actual
  SELECT role INTO current_user_role FROM public.profiles WHERE id = target_user_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuario no encontrado';
  END IF;
  
  -- Verificar que el nuevo rol sea v├ílido
  IF new_role NOT IN ('superadmin', 'student', 'admin') THEN
    RAISE EXCEPTION 'Rol no v├ílido. Debe ser: superadmin, student o admin';
  END IF;
  
  IF current_user_role NOT IN ('superadmin', 'student', 'admin') THEN
    RAISE EXCEPTION 'Rol actual no v├ílido. Debe ser: superadmin, student o admin';
  END IF;

  -- Si no se proporciona nuevo username, mantener el actual
  IF new_username IS NULL THEN
    SELECT 
      CASE current_user_role
        WHEN 'student' THEN (SELECT username FROM public.students WHERE id = target_user_id)
        WHEN 'admin' THEN (SELECT username FROM public.admins WHERE id = target_user_id)
        WHEN 'superadmin' THEN (SELECT username FROM public.superadmins WHERE id = target_user_id)
      END INTO username_to_use;
  ELSE
    username_to_use := new_username;
    
    -- Verificar que el nuevo nombre de usuario sea ├║nico
    IF NOT public.check_username_unique(username_to_use, target_user_id) THEN
      RAISE EXCEPTION 'El nombre de usuario ya existe';
    END IF;
  END IF;
  
  -- Si el rol no cambia pero cambia el username
  IF current_user_role = new_role AND new_username IS NOT NULL THEN
    CASE current_user_role
      WHEN 'student' THEN
        UPDATE public.students SET username = username_to_use WHERE id = target_user_id;
      WHEN 'admin' THEN
        UPDATE public.admins SET username = username_to_use WHERE id = target_user_id;
      WHEN 'superadmin' THEN
        UPDATE public.superadmins SET username = username_to_use WHERE id = target_user_id;
      ELSE
        RAISE EXCEPTION 'Rol desconocido: %', current_user_role;
    END CASE;
    
    RETURN TRUE;
  END IF;
  
  -- Eliminar de la tabla del rol actual
  CASE current_user_role
    WHEN 'student' THEN
      DELETE FROM public.students WHERE id = target_user_id;
    WHEN 'admin' THEN
      DELETE FROM public.admins WHERE id = target_user_id;
    WHEN 'superadmin' THEN
      DELETE FROM public.superadmins WHERE id = target_user_id;
    ELSE
      RAISE EXCEPTION 'Rol desconocido al eliminar: %', current_user_role;
  END CASE;
  
  -- Actualizar el rol en la tabla profiles
  UPDATE public.profiles SET role = new_role WHERE id = target_user_id;
  
  -- Insertar en la tabla del nuevo rol
  CASE new_role
    WHEN 'student' THEN
      INSERT INTO public.students (id, username) VALUES (target_user_id, username_to_use);
    WHEN 'admin' THEN
      INSERT INTO public.admins (id, username) VALUES (target_user_id, username_to_use);
    WHEN 'superadmin' THEN
      INSERT INTO public.superadmins (id, username) VALUES (target_user_id, username_to_use);
    ELSE
      RAISE EXCEPTION 'Rol desconocido al insertar: %', new_role;
  END CASE;
  
  RETURN TRUE;
END;
$$;


ALTER FUNCTION "public"."change_user_role"("target_user_id" "uuid", "new_role" "text", "new_username" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."change_user_role"("target_user_id" "uuid", "new_role" "text", "new_username" "text") IS 'Permite a superadministradores cambiar el rol de usuarios existentes.
Funcionalidades:
- Cambio completo de rol (student ÔåÆ admin, admin ÔåÆ superadmin, etc.)
- Cambio de username manteniendo el mismo rol
- Validaciones de permisos y unicidad de username
- Migraci├│n autom├ítica entre tablas de roles
Par├ímetros:
- target_user_id: UUID del usuario a modificar
- new_role: Nuevo rol (student, admin, superadmin)
- new_username: Nuevo username (opcional, mantiene el actual si es NULL)';



CREATE OR REPLACE FUNCTION "public"."check_student_adventure_access_with_hierarchy"("p_student_id" "uuid", "p_adventure_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_classroom_id UUID;
  v_individual_rule_exists BOOLEAN;
  v_individual_access_type VARCHAR(20);
  v_access_mode VARCHAR(20);
  v_classroom_rule_exists BOOLEAN;
  v_classroom_access_type VARCHAR(20);
BEGIN
  -- 1. Verificar si hay una regla individual (prioridad m├íxima)
  SELECT TRUE, saa.access_type INTO v_individual_rule_exists, v_individual_access_type
  FROM student_adventure_access saa
  WHERE saa.student_id = p_student_id
  AND saa.adventure_id = p_adventure_id;
  
  -- Si hay regla individual, aplicarla
  IF v_individual_rule_exists THEN
    RETURN (v_individual_access_type = 'allowed');
  END IF;
  
  -- 2. Si no hay regla individual, verificar reglas del aula
  -- Obtener el aula del estudiante
  SELECT cu.classroom_id INTO v_classroom_id
  FROM classroom_users cu
  WHERE cu.student_id = p_student_id
  LIMIT 1;
  
  -- Si no est├í en ninguna aula, permitir acceso por defecto
  IF v_classroom_id IS NULL THEN
    RETURN TRUE;
  END IF;
  
  -- CORRECCI├ôN: Obtener el modo de acceso del aula con manejo correcto de NULL
  -- Primero intentamos obtener el modo, si no existe ning├║n registro usamos 'full_access'
  SELECT cam.mode INTO v_access_mode
  FROM classroom_access_mode cam
  WHERE cam.classroom_id = v_classroom_id;
  
  -- Si no hay registro en classroom_access_mode, usar 'full_access' por defecto
  IF v_access_mode IS NULL THEN
    v_access_mode := 'full_access';
  END IF;
  
  -- Si es acceso completo, permitir
  IF v_access_mode = 'full_access' THEN
    RETURN TRUE;
  END IF;
  
  -- Verificar si hay una regla espec├¡fica del aula para esta aventura
  SELECT TRUE, caa.access_type INTO v_classroom_rule_exists, v_classroom_access_type
  FROM classroom_adventure_access caa
  WHERE caa.classroom_id = v_classroom_id
  AND caa.adventure_id = p_adventure_id;
  
  -- Aplicar l├│gica seg├║n el modo del aula
  IF v_access_mode = 'whitelist' THEN
    -- En modo whitelist, solo permitir si est├í expl├¡citamente marcada como 'allowed'
    RETURN (v_classroom_rule_exists AND v_classroom_access_type = 'allowed');
  ELSIF v_access_mode = 'blacklist' THEN
    -- En modo blacklist, permitir excepto si est├í marcada como 'restricted'
    RETURN NOT (v_classroom_rule_exists AND v_classroom_access_type = 'restricted');
  END IF;
  
  -- Por defecto, no permitir
  RETURN FALSE;
END;
$$;


ALTER FUNCTION "public"."check_student_adventure_access_with_hierarchy"("p_student_id" "uuid", "p_adventure_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_user_role"("user_uuid" "uuid", "check_role" "text") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  -- Acceso directo a la tabla sin activar pol├¡ticas RLS
  RETURN EXISTS (
    SELECT 1 
    FROM public.profiles
    WHERE id = user_uuid AND role = check_role
  );
END;
$$;


ALTER FUNCTION "public"."check_user_role"("user_uuid" "uuid", "check_role" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."check_username_unique"("new_username" "text", "exclude_id" "uuid" DEFAULT NULL::"uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN NOT EXISTS (
    SELECT 1 FROM public.students WHERE username = new_username AND (exclude_id IS NULL OR id != exclude_id)
    UNION
    SELECT 1 FROM public.admins WHERE username = new_username AND (exclude_id IS NULL OR id != exclude_id)
    UNION
    SELECT 1 FROM public.superadmins WHERE username = new_username AND (exclude_id IS NULL OR id != exclude_id)
  );
END;
$$;


ALTER FUNCTION "public"."check_username_unique"("new_username" "text", "exclude_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."check_username_unique"("new_username" "text", "exclude_id" "uuid") IS 'Verifica que un nombre de usuario sea ├║nico en todas las tablas de roles';



CREATE OR REPLACE FUNCTION "public"."clean_world_audio_on_delete"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Si el mundo ten├¡a un audio asociado, eliminarlo del storage
    IF OLD.background_audio IS NOT NULL AND OLD.background_audio != '' THEN
        -- Intentar eliminar el archivo (puede fallar si ya fue eliminado manualmente)
        BEGIN
            PERFORM storage.delete(ARRAY[OLD.background_audio]);
            RAISE NOTICE 'Audio eliminado del storage: %', OLD.background_audio;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'No se pudo eliminar el audio del storage: % - Error: %', OLD.background_audio, SQLERRM;
        END;
    END IF;
    
    RETURN OLD;
END;
$$;


ALTER FUNCTION "public"."clean_world_audio_on_delete"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."clean_world_audio_on_update"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Si se cambi├│ el audio y hab├¡a uno anterior, eliminar el anterior
    IF OLD.background_audio IS NOT NULL 
       AND OLD.background_audio != '' 
       AND (NEW.background_audio IS NULL 
            OR NEW.background_audio = '' 
            OR NEW.background_audio != OLD.background_audio) THEN
        
        -- Intentar eliminar el archivo anterior
        BEGIN
            PERFORM storage.delete(ARRAY[OLD.background_audio]);
            RAISE NOTICE 'Audio anterior eliminado del storage: %', OLD.background_audio;
        EXCEPTION WHEN OTHERS THEN
            RAISE WARNING 'No se pudo eliminar el audio anterior del storage: % - Error: %', OLD.background_audio, SQLERRM;
        END;
    END IF;
    
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."clean_world_audio_on_update"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_score" integer DEFAULT NULL::integer, "p_success" boolean DEFAULT true) RETURNS TABLE("attempt_id" "uuid", "completed" boolean, "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_attempt_id UUID;
  v_new_status TEXT;
BEGIN
  -- Determinar el nuevo estado
  v_new_status := CASE WHEN p_success THEN 'completed' ELSE 'failed' END;

  -- Buscar el intento en progreso
  SELECT id INTO v_attempt_id
  FROM public.student_adventure_attempts saa
  WHERE saa.student_id = p_student_id 
  AND saa.adventure_id = p_adventure_id 
  AND saa.status = 'in_progress'
  ORDER BY saa.started_at DESC
  LIMIT 1;

  -- Verificar que existe un intento en progreso
  IF v_attempt_id IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, false, 'No hay un intento en progreso para esta aventura'::TEXT;
    RETURN;
  END IF;

  -- Actualizar el intento
  UPDATE public.student_adventure_attempts
  SET 
    status = v_new_status,
    completed_at = NOW(),
    score = p_score
  WHERE id = v_attempt_id;

  RETURN QUERY SELECT v_attempt_id, true, 'Intento completado exitosamente'::TEXT;
END;
$$;


ALTER FUNCTION "public"."complete_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_score" integer, "p_success" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."complete_challenge_progress_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid", "p_score" integer, "p_doubloons_earned" integer) RETURNS TABLE("success" boolean, "progress_id" "uuid", "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    v_progress_id UUID;
    v_current_status VARCHAR(20);
    v_rows_updated INTEGER;
BEGIN
    -- Validar par├ímetros
    IF p_score < 0 OR p_score > 100 THEN
        RETURN QUERY SELECT false, NULL::UUID, 'Score debe estar entre 0 y 100'::TEXT;
        RETURN;
    END IF;

    IF p_doubloons_earned < 0 THEN
        RETURN QUERY SELECT false, NULL::UUID, 'Doubloons no pueden ser negativos'::TEXT;
        RETURN;
    END IF;

    -- Verificar estado actual
    SELECT id, status 
    INTO v_progress_id, v_current_status
    FROM student_challenge_progress
    WHERE attempt_id = p_attempt_id 
      AND challenge_id = p_challenge_id;

    -- Si no existe, crear registro
    IF v_progress_id IS NULL THEN
        INSERT INTO student_challenge_progress (
            student_id,
            attempt_id,
            challenge_id,
            status,
            score,
            doubloons_earned,
            started_at,
            completed_at
        )
        SELECT 
            saa.student_id,
            p_attempt_id,
            p_challenge_id,
            'completed',
            p_score,
            p_doubloons_earned,
            NOW(),
            NOW()
        FROM student_adventure_attempts saa
        WHERE saa.id = p_attempt_id
        RETURNING id INTO v_progress_id;

        RETURN QUERY SELECT true, v_progress_id, 'Progreso creado y marcado como completado'::TEXT;
        RETURN;
    END IF;

    -- Si ya est├í completado, no actualizar
    IF v_current_status = 'completed' THEN
        RETURN QUERY SELECT true, v_progress_id, 'El reto ya estaba completado'::TEXT;
        RETURN;
    END IF;

    -- Actualizar a completado
    UPDATE student_challenge_progress
    SET 
        status = 'completed',
        score = p_score,
        doubloons_earned = p_doubloons_earned,
        completed_at = NOW(),
        updated_at = NOW()
    WHERE id = v_progress_id;

    GET DIAGNOSTICS v_rows_updated = ROW_COUNT;

    IF v_rows_updated > 0 THEN
        RETURN QUERY SELECT true, v_progress_id, 'Reto marcado como completado exitosamente'::TEXT;
    ELSE
        RETURN QUERY SELECT false, v_progress_id, 'No se pudo actualizar el progreso'::TEXT;
    END IF;
END;
$$;


ALTER FUNCTION "public"."complete_challenge_progress_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid", "p_score" integer, "p_doubloons_earned" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."complete_challenge_progress_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid", "p_score" integer, "p_doubloons_earned" integer) IS 'Marca un reto como completado y registra puntuaci├│n y doblones. Versi├│n 2 con mejor manejo de estados.';



CREATE OR REPLACE FUNCTION "public"."create_user_profile"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_role" "text", "user_username" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  inserted_id UUID;
  admin_count INT;
BEGIN
  -- Verificar si la tabla est├í vac├¡a (para el primer superadmin) sin consultar permisos
  SELECT COUNT(*) INTO admin_count FROM superadmins;
  
  -- Solo superadministradores pueden usar esta funci├│n (o cuando no hay superadmins)
  IF admin_count > 0 AND NOT check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Solo los superadministradores pueden usar esta funci├│n';
  END IF;

  -- Verificar que el rol sea v├ílido
  IF user_role NOT IN ('superadmin', 'student', 'admin') THEN
    RAISE EXCEPTION 'Rol no v├ílido. Debe ser: superadmin, student o admin';
  END IF;
  
  -- Verificar que el nombre de usuario sea ├║nico
  IF NOT check_username_unique(user_username) THEN
    RAISE EXCEPTION 'El nombre de usuario ya existe';
  END IF;
  
  -- Insertar en la tabla profiles
  INSERT INTO profiles (id, name, last_name, role)
  VALUES (user_id, user_name, user_last_name, user_role)
  RETURNING id INTO inserted_id;
  
  -- Insertar en la tabla correspondiente seg├║n el rol
  CASE user_role
    WHEN 'student' THEN
      INSERT INTO students (id, username) VALUES (inserted_id, user_username);
    WHEN 'admin' THEN
      INSERT INTO admins (id, username) VALUES (inserted_id, user_username);
    WHEN 'superadmin' THEN
      INSERT INTO superadmins (id, username) VALUES (inserted_id, user_username);
  END CASE;
  
  RETURN inserted_id;
END;
$$;


ALTER FUNCTION "public"."create_user_profile"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_role" "text", "user_username" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."create_user_profile"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_role" "text", "user_username" "text") IS 'Permite a superadministradores crear perfiles de cualquier rol';



CREATE OR REPLACE FUNCTION "public"."debug_classroom_info"("p_classroom_id" "uuid") RETURNS TABLE("info_type" "text", "detail" "text", "count_value" integer)
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  -- Informaci├│n b├ísica del aula
  RETURN QUERY 
  SELECT 
    'AULA_INFO'::TEXT,
    ('Aula: ' || c.group_name || ' - Curso: ' || c.course || ' - Centro: ' || ce.name)::TEXT,
    0::INTEGER
  FROM classrooms c
  JOIN centers ce ON c.center_id = ce.id
  WHERE c.id = p_classroom_id;
  
  -- Modo de acceso
  RETURN QUERY
  SELECT 
    'MODO_ACCESO'::TEXT,
    COALESCE(cam.mode, 'full_access')::TEXT,
    0::INTEGER
  FROM classroom_access_mode cam
  WHERE cam.classroom_id = p_classroom_id
  UNION ALL
  SELECT 
    'MODO_ACCESO'::TEXT,
    'full_access (default)'::TEXT,
    0::INTEGER
  WHERE NOT EXISTS (
    SELECT 1 FROM classroom_access_mode cam 
    WHERE cam.classroom_id = p_classroom_id
  );
  
  -- Contar estudiantes en el aula
  RETURN QUERY
  SELECT 
    'ESTUDIANTES'::TEXT,
    'Total estudiantes en aula'::TEXT,
    COUNT(*)::INTEGER
  FROM classroom_users cu
  WHERE cu.classroom_id = p_classroom_id;
  
  -- Contar reglas de aventuras
  RETURN QUERY
  SELECT 
    'REGLAS_AVENTURAS'::TEXT,
    'Total reglas de aventuras configuradas'::TEXT,
    COUNT(*)::INTEGER
  FROM classroom_adventure_access caa
  WHERE caa.classroom_id = p_classroom_id;
  
  -- Contar aventuras permitidas (allowed)
  RETURN QUERY
  SELECT 
    'AVENTURAS_ALLOWED'::TEXT,
    'Aventuras marcadas como permitidas'::TEXT,
    COUNT(*)::INTEGER
  FROM classroom_adventure_access caa
  WHERE caa.classroom_id = p_classroom_id
  AND caa.access_type = 'allowed';
  
  -- Contar aventuras restringidas (restricted)
  RETURN QUERY
  SELECT 
    'AVENTURAS_RESTRICTED'::TEXT,
    'Aventuras marcadas como restringidas'::TEXT,
    COUNT(*)::INTEGER
  FROM classroom_adventure_access caa
  WHERE caa.classroom_id = p_classroom_id
  AND caa.access_type = 'restricted';

END;
$$;


ALTER FUNCTION "public"."debug_classroom_info"("p_classroom_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."debug_student_adventure_access"("p_student_id" "uuid") RETURNS TABLE("diagnosis_item" "text", "value" "text", "status" "text", "explanation" "text")
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_classroom_id UUID;
  v_access_mode VARCHAR(20);
  v_total_adventures INTEGER;
  v_student_exists BOOLEAN;
  v_classroom_exists BOOLEAN;
BEGIN
  -- Verificar si el estudiante existe
  SELECT EXISTS(SELECT 1 FROM students WHERE id = p_student_id) INTO v_student_exists;
  
  RETURN QUERY SELECT 
    'ESTUDIANTE_EXISTE'::TEXT,
    v_student_exists::TEXT,
    CASE WHEN v_student_exists THEN 'OK' ELSE 'ERROR' END::TEXT,
    'Verifica si el estudiante existe en la base de datos'::TEXT;

  IF NOT v_student_exists THEN
    RETURN QUERY SELECT 
      'ERROR_CRITICO'::TEXT,
      'ESTUDIANTE_NO_ENCONTRADO'::TEXT,
      'ERROR'::TEXT,
      'El estudiante con el ID proporcionado no existe'::TEXT;
    RETURN;
  END IF;

  -- Obtener informaci├│n del aula del estudiante
  SELECT cu.classroom_id INTO v_classroom_id
  FROM classroom_users cu
  WHERE cu.student_id = p_student_id
  LIMIT 1;

  RETURN QUERY SELECT 
    'AULA_ASIGNADA'::TEXT,
    COALESCE(v_classroom_id::TEXT, 'NULL'),
    CASE WHEN v_classroom_id IS NOT NULL THEN 'OK' ELSE 'WARNING' END::TEXT,
    'ID del aula a la que est├í asignado el estudiante (NULL = modo libre)'::TEXT;

  IF v_classroom_id IS NULL THEN
    RETURN QUERY SELECT 
      'MODO_LIBRE'::TEXT,
      'TRUE'::TEXT,
      'INFO'::TEXT,
      'Estudiante en modo libre - deber├¡a tener acceso a todas las aventuras'::TEXT;
    
    -- Contar aventuras totales para modo libre
    SELECT COUNT(*) INTO v_total_adventures
    FROM adventures a
    JOIN worlds w ON a.world_id = w.id
    WHERE a.active = true AND w.active = true;
    
    RETURN QUERY SELECT 
      'AVENTURAS_DISPONIBLES_MODO_LIBRE'::TEXT,
      v_total_adventures::TEXT,
      'OK'::TEXT,
      'Todas las aventuras activas deber├¡an estar disponibles'::TEXT;
    RETURN;
  END IF;

  -- Verificar si el aula existe
  SELECT EXISTS(SELECT 1 FROM classrooms WHERE id = v_classroom_id) INTO v_classroom_exists;
  
  RETURN QUERY SELECT 
    'AULA_EXISTE'::TEXT,
    v_classroom_exists::TEXT,
    CASE WHEN v_classroom_exists THEN 'OK' ELSE 'ERROR' END::TEXT,
    'Verifica si el aula asignada existe'::TEXT;

  -- Obtener modo de acceso del aula
  SELECT COALESCE(cam.mode, 'full_access') INTO v_access_mode
  FROM classroom_access_mode cam
  WHERE cam.classroom_id = v_classroom_id;

  RETURN QUERY SELECT 
    'MODO_ACCESO_AULA'::TEXT,
    v_access_mode::TEXT,
    'INFO'::TEXT,
    'Modo de acceso configurado para el aula (full_access por defecto)'::TEXT;

  -- Contar aventuras totales
  SELECT COUNT(*) INTO v_total_adventures
  FROM adventures a
  JOIN worlds w ON a.world_id = w.id
  WHERE a.active = true AND w.active = true;

  RETURN QUERY SELECT 
    'TOTAL_AVENTURAS_SISTEMA'::TEXT,
    v_total_adventures::TEXT,
    'INFO'::TEXT,
    'Total de aventuras activas en el sistema'::TEXT;

  -- An├ílisis seg├║n el modo de acceso
  IF v_access_mode = 'full_access' THEN
    RETURN QUERY SELECT 
      'RESULTADO_FULL_ACCESS'::TEXT,
      v_total_adventures::TEXT,
      'OK'::TEXT,
      'Con full_access, todas las aventuras deber├¡an estar disponibles'::TEXT;
      
  ELSIF v_access_mode = 'whitelist' THEN
    -- Contar aventuras permitidas en whitelist
    DECLARE
      v_allowed_adventures INTEGER;
    BEGIN
      SELECT COUNT(*) INTO v_allowed_adventures
      FROM classroom_adventure_access caa
      WHERE caa.classroom_id = v_classroom_id
      AND caa.access_type = 'allowed';
      
      RETURN QUERY SELECT 
        'AVENTURAS_WHITELIST'::TEXT,
        v_allowed_adventures::TEXT,
        CASE WHEN v_allowed_adventures > 0 THEN 'OK' ELSE 'WARNING' END::TEXT,
        'Aventuras espec├¡ficamente permitidas en modo whitelist'::TEXT;
    END;
    
  ELSIF v_access_mode = 'blacklist' THEN
    -- Contar aventuras restringidas en blacklist
    DECLARE
      v_restricted_adventures INTEGER;
      v_available_adventures INTEGER;
    BEGIN
      SELECT COUNT(*) INTO v_restricted_adventures
      FROM classroom_adventure_access caa
      WHERE caa.classroom_id = v_classroom_id
      AND caa.access_type = 'restricted';
      
      v_available_adventures := v_total_adventures - v_restricted_adventures;
      
      RETURN QUERY SELECT 
        'AVENTURAS_BLACKLIST_RESTRINGIDAS'::TEXT,
        v_restricted_adventures::TEXT,
        'INFO'::TEXT,
        'Aventuras bloqueadas en modo blacklist'::TEXT;
        
      RETURN QUERY SELECT 
        'AVENTURAS_BLACKLIST_DISPONIBLES'::TEXT,
        v_available_adventures::TEXT,
        CASE WHEN v_available_adventures > 0 THEN 'OK' ELSE 'WARNING' END::TEXT,
        'Aventuras disponibles = Total - Restringidas'::TEXT;
    END;
  END IF;

  -- Verificar reglas individuales del estudiante
  DECLARE
    v_individual_rules INTEGER;
    v_individual_allowed INTEGER;
    v_individual_restricted INTEGER;
  BEGIN
    SELECT 
      COUNT(*),
      COUNT(CASE WHEN access_type = 'allowed' THEN 1 END),
      COUNT(CASE WHEN access_type = 'restricted' THEN 1 END)
    INTO v_individual_rules, v_individual_allowed, v_individual_restricted
    FROM student_adventure_access saa
    WHERE saa.student_id = p_student_id;
    
    RETURN QUERY SELECT 
      'REGLAS_INDIVIDUALES_TOTAL'::TEXT,
      v_individual_rules::TEXT,
      CASE WHEN v_individual_rules = 0 THEN 'INFO' ELSE 'WARNING' END::TEXT,
      'Reglas de acceso espec├¡ficas para este estudiante (tienen prioridad)'::TEXT;
      
    IF v_individual_rules > 0 THEN
      RETURN QUERY SELECT 
        'REGLAS_INDIVIDUALES_PERMITIDAS'::TEXT,
        v_individual_allowed::TEXT,
        'INFO'::TEXT,
        'Aventuras espec├¡ficamente permitidas para este estudiante'::TEXT;
        
      RETURN QUERY SELECT 
        'REGLAS_INDIVIDUALES_RESTRINGIDAS'::TEXT,
        v_individual_restricted::TEXT,
        'INFO'::TEXT,
        'Aventuras espec├¡ficamente bloqueadas para este estudiante'::TEXT;
    END IF;
  END;

  -- Contar aventuras realmente accesibles usando la funci├│n oficial
  DECLARE
    v_accessible_count INTEGER;
  BEGIN
    SELECT COUNT(*) INTO v_accessible_count
    FROM adventures a
    JOIN worlds w ON a.world_id = w.id
    WHERE a.active = true 
      AND w.active = true
      AND check_student_adventure_access_with_hierarchy(p_student_id, a.id) = true;
    
    RETURN QUERY SELECT 
      'AVENTURAS_ACCESIBLES_FINAL'::TEXT,
      v_accessible_count::TEXT,
      CASE WHEN v_accessible_count > 0 THEN 'OK' ELSE 'ERROR' END::TEXT,
      'Resultado final de la funci├│n check_student_adventure_access_with_hierarchy'::TEXT;
  END;

END;
$$;


ALTER FUNCTION "public"."debug_student_adventure_access"("p_student_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."debug_student_adventure_specific"("p_student_id" "uuid", "p_adventure_id" "uuid") RETURNS TABLE("step_number" integer, "step_name" "text", "condition_checked" "text", "result" "text", "explanation" "text")
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_classroom_id UUID;
  v_individual_rule_exists BOOLEAN := FALSE;
  v_individual_access_type VARCHAR(20);
  v_access_mode VARCHAR(20);
  v_classroom_rule_exists BOOLEAN := FALSE;
  v_classroom_access_type VARCHAR(20);
  step_counter INTEGER := 1;
BEGIN
  -- Paso 1: Verificar regla individual
  SELECT TRUE, saa.access_type INTO v_individual_rule_exists, v_individual_access_type
  FROM student_adventure_access saa
  WHERE saa.student_id = p_student_id
  AND saa.adventure_id = p_adventure_id;
  
  RETURN QUERY SELECT 
    step_counter,
    'REGLA_INDIVIDUAL'::TEXT,
    'EXISTS(student_adventure_access)'::TEXT,
    v_individual_rule_exists::TEXT,
    CASE WHEN v_individual_rule_exists THEN 
      'Encontrada regla individual: ' || v_individual_access_type || ' - RESULTADO FINAL'
    ELSE 
      'No hay regla individual, contin├║a con reglas de aula'
    END::TEXT;
  
  step_counter := step_counter + 1;
  
  -- Si hay regla individual, es el resultado final
  IF v_individual_rule_exists THEN
    RETURN QUERY SELECT 
      step_counter,
      'RESULTADO_INDIVIDUAL'::TEXT,
      'access_type = allowed'::TEXT,
      (v_individual_access_type = 'allowed')::TEXT,
      'La regla individual tiene prioridad m├íxima'::TEXT;
    RETURN;
  END IF;

  -- Paso 2: Obtener aula del estudiante
  SELECT cu.classroom_id INTO v_classroom_id
  FROM classroom_users cu
  WHERE cu.student_id = p_student_id
  LIMIT 1;
  
  RETURN QUERY SELECT 
    step_counter,
    'AULA_ESTUDIANTE'::TEXT,
    'classroom_id FROM classroom_users'::TEXT,
    COALESCE(v_classroom_id::TEXT, 'NULL'),
    CASE WHEN v_classroom_id IS NULL THEN 
      'Estudiante en modo libre - ACCESO PERMITIDO'
    ELSE 
      'Estudiante en aula: ' || v_classroom_id::TEXT
    END::TEXT;
  
  step_counter := step_counter + 1;
  
  -- Si no est├í en aula, permitir acceso
  IF v_classroom_id IS NULL THEN
    RETURN QUERY SELECT 
      step_counter,
      'RESULTADO_LIBRE'::TEXT,
      'classroom_id IS NULL'::TEXT,
      'TRUE'::TEXT,
      'Modo libre permite acceso a todas las aventuras'::TEXT;
    RETURN;
  END IF;

  -- Paso 3: Obtener modo de acceso del aula
  SELECT COALESCE(cam.mode, 'full_access') INTO v_access_mode
  FROM classroom_access_mode cam
  WHERE cam.classroom_id = v_classroom_id;
  
  RETURN QUERY SELECT 
    step_counter,
    'MODO_ACCESO_AULA'::TEXT,
    'COALESCE(mode, full_access)'::TEXT,
    v_access_mode::TEXT,
    'Modo de acceso configurado para el aula'::TEXT;
  
  step_counter := step_counter + 1;
  
  -- Si es acceso completo, permitir
  IF v_access_mode = 'full_access' THEN
    RETURN QUERY SELECT 
      step_counter,
      'RESULTADO_FULL_ACCESS'::TEXT,
      'mode = full_access'::TEXT,
      'TRUE'::TEXT,
      'Acceso completo permite todas las aventuras'::TEXT;
    RETURN;
  END IF;

  -- Paso 4: Verificar regla espec├¡fica del aula
  SELECT TRUE, caa.access_type INTO v_classroom_rule_exists, v_classroom_access_type
  FROM classroom_adventure_access caa
  WHERE caa.classroom_id = v_classroom_id
  AND caa.adventure_id = p_adventure_id;
  
  RETURN QUERY SELECT 
    step_counter,
    'REGLA_AULA_AVENTURA'::TEXT,
    'EXISTS(classroom_adventure_access)'::TEXT,
    v_classroom_rule_exists::TEXT,
    CASE WHEN v_classroom_rule_exists THEN 
      'Encontrada regla de aula: ' || v_classroom_access_type
    ELSE 
      'No hay regla espec├¡fica para esta aventura en el aula'
    END::TEXT;
  
  step_counter := step_counter + 1;
  
  -- Aplicar l├│gica seg├║n el modo
  IF v_access_mode = 'whitelist' THEN
    RETURN QUERY SELECT 
      step_counter,
      'RESULTADO_WHITELIST'::TEXT,
      'rule_exists AND access_type = allowed'::TEXT,
      (v_classroom_rule_exists AND v_classroom_access_type = 'allowed')::TEXT,
      'Whitelist: solo permitido si est├í expl├¡citamente marcado como allowed'::TEXT;
      
  ELSIF v_access_mode = 'blacklist' THEN
    RETURN QUERY SELECT 
      step_counter,
      'RESULTADO_BLACKLIST'::TEXT,
      'NOT (rule_exists AND access_type = restricted)'::TEXT,
      (NOT (v_classroom_rule_exists AND v_classroom_access_type = 'restricted'))::TEXT,
      'Blacklist: permitido excepto si est├í marcado como restricted'::TEXT;
  ELSE
    RETURN QUERY SELECT 
      step_counter,
      'RESULTADO_DEFAULT'::TEXT,
      'default case'::TEXT,
      'FALSE'::TEXT,
      'Modo no reconocido - denegar por defecto'::TEXT;
  END IF;

END;
$$;


ALTER FUNCTION "public"."debug_student_adventure_specific"("p_student_id" "uuid", "p_adventure_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."enforce_default_role"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  -- Utiliza la funci├│n check_user_role (ya existente) para verificar permisos
  -- Solo superadmins pueden crear usuarios con roles diferentes a 'student'
  IF NOT public.check_user_role(auth.uid(), 'superadmin') AND NEW.role != 'student' THEN
    NEW.role := 'student';  -- Forzar el rol a 'student'
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."enforce_default_role"() OWNER TO "postgres";


COMMENT ON FUNCTION "public"."enforce_default_role"() IS 'Trigger que fuerza a que nuevos usuarios tengan rol de estudiante por defecto, a menos que sean creados por un superadmin';



CREATE OR REPLACE FUNCTION "public"."finalize_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_total_score" integer, "p_total_doubloons" integer, "p_success" boolean DEFAULT true) RETURNS TABLE("result_attempt_id" "uuid", "new_doubloons_total" integer, "success" boolean, "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_attempt_id UUID;
  v_new_doubloons_total INTEGER;
BEGIN
  -- Buscar el intento en progreso
  SELECT id INTO v_attempt_id
  FROM student_adventure_attempts saa
  WHERE saa.student_id = p_student_id 
  AND saa.adventure_id = p_adventure_id 
  AND saa.status = 'in_progress'
  ORDER BY saa.started_at DESC
  LIMIT 1;

  -- Verificar que existe un intento en progreso
  IF v_attempt_id IS NULL THEN
    RETURN QUERY SELECT NULL::UUID as result_attempt_id, 0 as new_doubloons_total, false as success, 'No hay un intento en progreso para esta aventura'::TEXT as message;
    RETURN;
  END IF;

  -- Actualizar el intento como completado
  UPDATE student_adventure_attempts
  SET 
    status = CASE WHEN p_success THEN 'completed' ELSE 'failed' END,
    completed_at = NOW(),
    score = p_total_score
  WHERE id = v_attempt_id;

  -- Si fue exitoso, insertar registro de doblones ganados
  IF p_success AND p_total_doubloons > 0 THEN
    INSERT INTO student_adventure_doubloons (
      student_id,
      adventure_id,
      attempt_id,
      doubloons_earned
    ) VALUES (
      p_student_id,
      p_adventure_id,
      v_attempt_id,
      p_total_doubloons
    )
    ON CONFLICT (student_id, attempt_id) DO NOTHING;
  END IF;

  -- Obtener el nuevo total de doblones (el trigger ya lo actualiz├│)
  SELECT get_student_total_doubloons(p_student_id) INTO v_new_doubloons_total;

  RETURN QUERY SELECT 
    v_attempt_id as result_attempt_id, 
    v_new_doubloons_total as new_doubloons_total, 
    true as success, 
    'Aventura finalizada exitosamente'::TEXT as message;
END;
$$;


ALTER FUNCTION "public"."finalize_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_total_score" integer, "p_total_doubloons" integer, "p_success" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_admin_center_statistics"("center_id_param" "uuid") RETURNS TABLE("center_name" "text", "total_students" bigint, "total_classrooms" bigint, "total_doubloons" bigint, "average_doubloons" numeric, "top_student_name" "text", "top_student_doubloons" integer, "students_by_stage" "jsonb", "doubloons_by_classroom" "jsonb", "activity_summary" "jsonb")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    center_name_var TEXT;
    students_stats RECORD;
    top_student RECORD;
    stages_distribution JSONB;
    classroom_doubloons JSONB;
    activity_stats JSONB;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Obtener informaci├│n b├ísica del centro
    SELECT ct.name INTO center_name_var
    FROM centers ct
    WHERE ct.id = center_id_param;

    -- Estad├¡sticas generales de estudiantes
    SELECT 
        COUNT(DISTINCT s.id) as total_students,
        COUNT(DISTINCT cl.id) as total_classrooms,
        COALESCE(SUM(sd.total_doubloons), 0) as total_doubloons,
        COALESCE(AVG(sd.total_doubloons), 0) as average_doubloons
    INTO students_stats
    FROM students s
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    WHERE cl.center_id = center_id_param;

    -- Estudiante con m├ís doblones
    SELECT 
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as name,
        COALESCE(sd.total_doubloons, 0) as total_doubloons
    INTO top_student
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    WHERE cl.center_id = center_id_param
    ORDER BY COALESCE(sd.total_doubloons, 0) DESC
    LIMIT 1;

    -- Distribuci├│n por etapa educativa
    SELECT jsonb_object_agg(educational_stage, student_count)
    INTO stages_distribution
    FROM (
        SELECT 
            cl.educational_stage,
            COUNT(DISTINCT s.id) as student_count
        FROM students s
        INNER JOIN classroom_users cu ON s.id = cu.student_id
        INNER JOIN classrooms cl ON cu.classroom_id = cl.id
        WHERE cl.center_id = center_id_param
        GROUP BY cl.educational_stage
    ) stage_counts;

    -- Doblones por aula
    SELECT jsonb_object_agg(classroom_name, classroom_total_doubloons)
    INTO classroom_doubloons
    FROM (
        SELECT 
            cl.group_name as classroom_name,
            COALESCE(SUM(sd.total_doubloons), 0) as classroom_total_doubloons
        FROM classrooms cl
        LEFT JOIN classroom_users cu ON cl.id = cu.classroom_id
        LEFT JOIN students s ON cu.student_id = s.id
        LEFT JOIN student_doubloons sd ON s.id = sd.student_id
        WHERE cl.center_id = center_id_param
        GROUP BY cl.id, cl.group_name
        ORDER BY classroom_total_doubloons DESC
    ) classroom_stats;

    -- Estad├¡sticas de actividad
    SELECT jsonb_build_object(
        'active_last_week', active_week,
        'active_last_month', active_month,
        'never_logged_in', never_logged,
        'average_session_time', 'No disponible' -- Requiere implementaci├│n de tracking de sesiones
    )
    INTO activity_stats
    FROM (
        SELECT
            COUNT(CASE WHEN au.last_sign_in_at >= NOW() - INTERVAL '7 days' THEN 1 END) as active_week,
            COUNT(CASE WHEN au.last_sign_in_at >= NOW() - INTERVAL '30 days' THEN 1 END) as active_month,
            COUNT(CASE WHEN au.last_sign_in_at IS NULL THEN 1 END) as never_logged
        FROM students s
        INNER JOIN profiles p ON s.id = p.id
        INNER JOIN auth.users au ON p.id = au.id
        INNER JOIN classroom_users cu ON s.id = cu.student_id
        INNER JOIN classrooms cl ON cu.classroom_id = cl.id
        WHERE cl.center_id = center_id_param
    ) activity_counts;

    -- Retornar resultados
    RETURN QUERY
    SELECT 
        center_name_var as center_name,
        students_stats.total_students,
        students_stats.total_classrooms,
        students_stats.total_doubloons,
        students_stats.average_doubloons,
        COALESCE(top_student.name, 'N/A') as top_student_name,
        COALESCE(top_student.total_doubloons, 0) as top_student_doubloons,
        COALESCE(stages_distribution, '{}'::jsonb) as students_by_stage,
        COALESCE(classroom_doubloons, '{}'::jsonb) as doubloons_by_classroom,
        COALESCE(activity_stats, '{}'::jsonb) as activity_summary;
END;
$$;


ALTER FUNCTION "public"."get_admin_center_statistics"("center_id_param" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_admin_doubloons_distribution"() RETURNS TABLE("range_label" "text", "student_count" bigint, "percentage" numeric, "total_doubloons_in_range" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    RETURN QUERY
    WITH doubloon_ranges AS (
        SELECT 
            CASE 
                WHEN COALESCE(sd.total_doubloons, 0) = 0 THEN 'Sin actividad (0 doblones)'
                WHEN sd.total_doubloons BETWEEN 1 AND 100 THEN '1-100 doblones'
                WHEN sd.total_doubloons BETWEEN 101 AND 500 THEN '101-500 doblones'
                WHEN sd.total_doubloons BETWEEN 501 AND 1000 THEN '501-1000 doblones'
                WHEN sd.total_doubloons BETWEEN 1001 AND 2000 THEN '1001-2000 doblones'
                WHEN sd.total_doubloons BETWEEN 2001 AND 5000 THEN '2001-5000 doblones'
                WHEN sd.total_doubloons > 5000 THEN '5000+ doblones'
                ELSE 'Sin actividad (0 doblones)'
            END as range_label,
            COALESCE(sd.total_doubloons, 0) as total_doubloons
        FROM students s
        LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    ),
    total_students AS (
        SELECT COUNT(*) as total FROM doubloon_ranges
    )
    SELECT 
        dr.range_label,
        COUNT(*)::BIGINT as student_count,
        ROUND((COUNT(*) * 100.0) / ts.total, 2) as percentage,
        SUM(dr.total_doubloons)::BIGINT as total_doubloons_in_range
    FROM doubloon_ranges dr, total_students ts
    GROUP BY dr.range_label, ts.total
    ORDER BY 
        CASE dr.range_label
            WHEN 'Sin actividad (0 doblones)' THEN 1
            WHEN '1-100 doblones' THEN 2
            WHEN '101-500 doblones' THEN 3
            WHEN '501-1000 doblones' THEN 4
            WHEN '1001-2000 doblones' THEN 5
            WHEN '2001-5000 doblones' THEN 6
            WHEN '5000+ doblones' THEN 7
            ELSE 8
        END;
END;
$$;


ALTER FUNCTION "public"."get_admin_doubloons_distribution"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_admin_global_statistics"() RETURNS TABLE("total_students" bigint, "total_centers" bigint, "total_classrooms" bigint, "total_doubloons" bigint, "average_doubloons" numeric, "students_by_province" "jsonb", "students_by_stage" "jsonb", "top_centers" "jsonb", "activity_overview" "jsonb", "growth_metrics" "jsonb")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    basic_stats RECORD;
    province_distribution JSONB;
    stage_distribution JSONB;
    top_centers_data JSONB;
    activity_data JSONB;
    growth_data JSONB;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Estad├¡sticas b├ísicas
    -- NOTA: Se utilizan subconsultas para contar TODOS los centros y aulas registrados,
    -- no solo aquellos que tienen estudiantes asignados. Esto es correcto para 
    -- estad├¡sticas administrativas que deben mostrar el inventario completo.
    SELECT 
        COUNT(DISTINCT s.id) as total_students,
        (SELECT COUNT(*) FROM centers) as total_centers,
        (SELECT COUNT(*) FROM classrooms) as total_classrooms,
        COALESCE(SUM(sd.total_doubloons), 0) as total_doubloons,
        COALESCE(AVG(sd.total_doubloons), 0) as average_doubloons
    INTO basic_stats
    FROM students s
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id;

    -- Distribuci├│n por provincia
    SELECT jsonb_object_agg(province, student_count)
    INTO province_distribution
    FROM (
        SELECT 
            COALESCE(ct.province, 'Sin provincia') as province,
            COUNT(DISTINCT s.id) as student_count
        FROM students s
        LEFT JOIN classroom_users cu ON s.id = cu.student_id
        LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
        LEFT JOIN centers ct ON cl.center_id = ct.id
        GROUP BY ct.province
        ORDER BY student_count DESC
    ) province_counts;

    -- Distribuci├│n por etapa educativa
    SELECT jsonb_object_agg(educational_stage, student_count)
    INTO stage_distribution
    FROM (
        SELECT 
            COALESCE(cl.educational_stage, 'Sin etapa') as educational_stage,
            COUNT(DISTINCT s.id) as student_count
        FROM students s
        LEFT JOIN classroom_users cu ON s.id = cu.student_id
        LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
        GROUP BY cl.educational_stage
        ORDER BY student_count DESC
    ) stage_counts;

    -- Top centros por doblones
    SELECT jsonb_agg(center_data ORDER BY center_total_doubloons DESC)
    INTO top_centers_data
    FROM (
        SELECT jsonb_build_object(
            'center_name', ct.name,
            'total_doubloons', COALESCE(SUM(sd.total_doubloons), 0),
            'student_count', COUNT(DISTINCT s.id)
        ) as center_data,
        COALESCE(SUM(sd.total_doubloons), 0) as center_total_doubloons
        FROM centers ct
        LEFT JOIN classrooms cl ON ct.id = cl.center_id
        LEFT JOIN classroom_users cu ON cl.id = cu.classroom_id
        LEFT JOIN students s ON cu.student_id = s.id
        LEFT JOIN student_doubloons sd ON s.id = sd.student_id
        GROUP BY ct.id, ct.name
        ORDER BY center_total_doubloons DESC
        LIMIT 10
    ) top_centers;

    -- Datos de actividad
    SELECT jsonb_build_object(
        'active_today', active_today,
        'active_this_week', active_week,
        'active_this_month', active_month,
        'total_group_accounts', group_accounts,
        'total_individual_accounts', individual_accounts
    )
    INTO activity_data
    FROM (
        SELECT
            COUNT(CASE WHEN au.last_sign_in_at >= CURRENT_DATE THEN 1 END) as active_today,
            COUNT(CASE WHEN au.last_sign_in_at >= NOW() - INTERVAL '7 days' THEN 1 END) as active_week,
            COUNT(CASE WHEN au.last_sign_in_at >= NOW() - INTERVAL '30 days' THEN 1 END) as active_month,
            COUNT(CASE WHEN s.is_group_account = true THEN 1 END) as group_accounts,
            COUNT(CASE WHEN COALESCE(s.is_group_account, false) = false THEN 1 END) as individual_accounts
        FROM students s
        INNER JOIN profiles p ON s.id = p.id
        INNER JOIN auth.users au ON p.id = au.id
    ) activity_counts;

    -- M├®tricas de crecimiento (├║ltimos 30 d├¡as vs anteriores)
    SELECT jsonb_build_object(
        'new_students_last_30_days', new_students_month,
        'new_centers_last_30_days', new_centers_month,
        'doubloons_earned_last_30_days', 0 -- PLACEHOLDER: Requiere implementaci├│n de tracking de doblones ganados por fecha
    )
    INTO growth_data
    FROM (
        SELECT
            COUNT(CASE WHEN s.created_at >= NOW() - INTERVAL '30 days' THEN 1 END) as new_students_month,
            (SELECT COUNT(*) FROM centers WHERE created_at >= NOW() - INTERVAL '30 days') as new_centers_month
        FROM students s
    ) growth_counts;

    -- Retornar resultados
    RETURN QUERY
    SELECT 
        basic_stats.total_students,
        basic_stats.total_centers,
        basic_stats.total_classrooms,
        basic_stats.total_doubloons,
        basic_stats.average_doubloons,
        COALESCE(province_distribution, '{}'::jsonb) as students_by_province,
        COALESCE(stage_distribution, '{}'::jsonb) as students_by_stage,
        COALESCE(top_centers_data, '[]'::jsonb) as top_centers,
        COALESCE(activity_data, '{}'::jsonb) as activity_overview,
        COALESCE(growth_data, '{}'::jsonb) as growth_metrics;
END;
$$;


ALTER FUNCTION "public"."get_admin_global_statistics"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_admin_ranking_by_center"("center_id_param" "uuid", "filter_course" "text" DEFAULT NULL::"text", "filter_stage" "text" DEFAULT NULL::"text", "filter_classroom" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("position_rank" bigint, "student_id" "uuid", "username" "text", "display_name" "text", "doubloons" integer, "classroom_name" "text", "classroom_id" "uuid", "course" "text", "educational_stage" "text", "is_group_account" boolean, "last_activity" timestamp with time zone, "registration_date" timestamp with time zone, "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Obtener el total de registros que coinciden con los filtros
    SELECT COUNT(*) INTO total_records
    FROM student_doubloons sd
    INNER JOIN students s ON sd.student_id = s.id
    INNER JOIN auth.users au ON s.id = au.id
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    WHERE 
        cl.center_id = center_id_param
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_classroom IS NULL OR cl.group_name ILIKE '%' || filter_classroom || '%');

    -- Retornar los datos paginados con ranking por centro
    RETURN QUERY
    SELECT 
        ROW_NUMBER() OVER (ORDER BY sd.total_doubloons DESC, s.username ASC) as position_rank,
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        sd.total_doubloons as doubloons,
        cl.group_name as classroom_name,
        cl.id as classroom_id,
        cl.course,
        cl.educational_stage,
        COALESCE(s.is_group_account, false) as is_group_account,
        au.last_sign_in_at as last_activity,
        s.created_at as registration_date,
        total_records as total_count
    FROM student_doubloons sd
    INNER JOIN students s ON sd.student_id = s.id
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    WHERE 
        cl.center_id = center_id_param
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_classroom IS NULL OR cl.group_name ILIKE '%' || filter_classroom || '%')
    ORDER BY sd.total_doubloons DESC, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_admin_ranking_by_center"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_classroom" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_admin_ranking_by_classroom"("classroom_id_param" "uuid", "filter_username" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("position_rank" bigint, "student_id" "uuid", "username" "text", "display_name" "text", "doubloons" integer, "is_group_account" boolean, "last_activity" timestamp with time zone, "registration_date" timestamp with time zone, "adventures_completed" integer, "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Obtener el total de registros que coinciden con los filtros
    SELECT COUNT(*) INTO total_records
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    WHERE 
        cu.classroom_id = classroom_id_param
        AND (filter_username IS NULL OR s.username ILIKE '%' || filter_username || '%');

    -- Retornar los datos paginados con ranking por aula
    RETURN QUERY
    SELECT 
        ROW_NUMBER() OVER (ORDER BY COALESCE(sd.total_doubloons, 0) DESC, s.username ASC) as position_rank,
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        COALESCE(sd.total_doubloons, 0) as doubloons,
        COALESCE(s.is_group_account, false) as is_group_account,
        au.last_sign_in_at as last_activity,
        s.created_at as registration_date,
        COALESCE(
            (SELECT COUNT(DISTINCT saa.adventure_id) 
             FROM student_adventure_attempts saa 
             WHERE saa.student_id = s.id AND saa.status = 'completed'), 
            0
        )::INTEGER as adventures_completed,
        total_records as total_count
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    WHERE 
        cu.classroom_id = classroom_id_param
        AND (filter_username IS NULL OR s.username ILIKE '%' || filter_username || '%')
    ORDER BY COALESCE(sd.total_doubloons, 0) DESC, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_admin_ranking_by_classroom"("classroom_id_param" "uuid", "filter_username" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_admin_ranking_global"("filter_course" "text" DEFAULT NULL::"text", "filter_center" "text" DEFAULT NULL::"text", "filter_stage" "text" DEFAULT NULL::"text", "filter_province" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("position_rank" bigint, "student_id" "uuid", "username" "text", "display_name" "text", "doubloons" integer, "center_name" "text", "center_id" "uuid", "classroom_name" "text", "classroom_id" "uuid", "course" "text", "educational_stage" "text", "province" "text", "is_group_account" boolean, "last_activity" timestamp with time zone, "registration_date" timestamp with time zone, "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Obtener el total de registros que coinciden con los filtros
    SELECT COUNT(*) INTO total_records
    FROM student_doubloons sd
    INNER JOIN students s ON sd.student_id = s.id
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%');

    -- Retornar los datos paginados con ranking y informaci├│n administrativa
    RETURN QUERY
    SELECT 
        ROW_NUMBER() OVER (ORDER BY sd.total_doubloons DESC, s.username ASC) as position_rank,
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        sd.total_doubloons as doubloons,
        COALESCE(ct.name, 'Sin centro') as center_name,
        ct.id as center_id,
        COALESCE(cl.group_name, 'Sin aula') as classroom_name,
        cl.id as classroom_id,
        COALESCE(cl.course, 'Sin curso') as course,
        COALESCE(cl.educational_stage, 'Sin etapa') as educational_stage,
        COALESCE(ct.province, 'Sin provincia') as province,
        COALESCE(s.is_group_account, false) as is_group_account,
        au.last_sign_in_at as last_activity,
        s.created_at as registration_date,
        total_records as total_count
    FROM student_doubloons sd
    INNER JOIN students s ON sd.student_id = s.id
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%')
    ORDER BY sd.total_doubloons DESC, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_admin_ranking_global"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_admin_student_progress"("center_id_param" "uuid" DEFAULT NULL::"uuid", "filter_course" "text" DEFAULT NULL::"text", "filter_stage" "text" DEFAULT NULL::"text", "filter_username" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("student_id" "uuid", "username" "text", "display_name" "text", "center_name" "text", "classroom_name" "text", "course" "text", "educational_stage" "text", "total_doubloons" integer, "adventures_completed" integer, "adventures_total" integer, "completion_percentage" numeric, "last_activity" timestamp with time zone, "days_since_last_activity" integer, "is_group_account" boolean, "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Obtener el total de registros
    SELECT COUNT(DISTINCT s.id) INTO total_records
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_username IS NULL OR s.username ILIKE '%' || filter_username || '%');

    -- Retornar datos de progreso
    RETURN QUERY
    SELECT 
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        COALESCE(ct.name, 'Sin centro') as center_name,
        COALESCE(cl.group_name, 'Sin aula') as classroom_name,
        COALESCE(cl.course, 'Sin curso') as course,
        COALESCE(cl.educational_stage, 'Sin etapa') as educational_stage,
        COALESCE(sd.total_doubloons, 0) as total_doubloons,
        COALESCE(
            (SELECT COUNT(DISTINCT saa.adventure_id) 
             FROM student_adventure_attempts saa 
             WHERE saa.student_id = s.id AND saa.status = 'completed'), 
            0
        )::INTEGER as adventures_completed,
        COALESCE(
            (SELECT COUNT(DISTINCT a.id) 
             FROM adventures a 
             WHERE a.active = true), 
            1
        )::INTEGER as adventures_total,
        CASE 
            WHEN (SELECT COUNT(DISTINCT a.id) FROM adventures a WHERE a.active = true) > 0 
            THEN ROUND(
                (COALESCE(
                    (SELECT COUNT(DISTINCT saa.adventure_id) 
                     FROM student_adventure_attempts saa 
                     WHERE saa.student_id = s.id AND saa.status = 'completed'), 
                    0
                ) * 100.0) / 
                (SELECT COUNT(DISTINCT a.id) FROM adventures a WHERE a.active = true), 
                2
            )
            ELSE 0
        END as completion_percentage,
        au.last_sign_in_at as last_activity,
        CASE 
            WHEN au.last_sign_in_at IS NOT NULL 
            THEN EXTRACT(days FROM NOW() - au.last_sign_in_at)::INTEGER
            ELSE NULL 
        END as days_since_last_activity,
        COALESCE(s.is_group_account, false) as is_group_account,
        total_records as total_count
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_username IS NULL OR s.username ILIKE '%' || filter_username || '%')
    ORDER BY sd.total_doubloons DESC NULLS LAST, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_admin_student_progress"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_username" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_allowed_question_types_for_mechanic"("mechanic_name" character varying) RETURNS character varying[]
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    allowed_types VARCHAR(20)[];
BEGIN
    SELECT allowed_question_types 
    INTO allowed_types
    FROM mechanic_types 
    WHERE name = mechanic_name;
    
    RETURN COALESCE(allowed_types, ARRAY[]::VARCHAR(20)[]);
END;
$$;


ALTER FUNCTION "public"."get_allowed_question_types_for_mechanic"("mechanic_name" character varying) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_answered_questions_for_challenge_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid") RETURNS TABLE("question_id" "uuid", "answer_id" "uuid", "selected_option_id" "jsonb", "answer_text" "text", "is_correct" boolean, "answered_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ua.question_id,
        ua.id AS answer_id,
        ua.selected_option_id,
        ua.answer_text,
        ua.is_correct,
        ua.answered_at
    FROM user_answers ua
    WHERE ua.attempt_id = p_attempt_id
      AND ua.challenge_id = p_challenge_id
    ORDER BY ua.answered_at;
END;
$$;


ALTER FUNCTION "public"."get_answered_questions_for_challenge_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_answered_questions_for_challenge_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid") IS 'Obtiene todas las preguntas ya respondidas de un reto espec├¡fico en un intento. Versi├│n corregida con JSONB.';



CREATE OR REPLACE FUNCTION "public"."get_attempt_statistics"("attempt_id_param" "uuid") RETURNS TABLE("total_questions" integer, "questions_answered" integer, "correct_answers" integer, "incorrect_answers" integer, "accuracy_percentage" numeric, "challenges_completed" integer, "total_challenges" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    RETURN QUERY
    WITH attempt_info AS (
        SELECT 
            saa.adventure_id,
            saa.student_id
        FROM student_adventure_attempts saa
        WHERE saa.id = attempt_id_param
    ),
    question_stats AS (
        SELECT 
            COUNT(DISTINCT cq.id)::INTEGER as total_questions,
            COUNT(DISTINCT ua.question_id)::INTEGER as questions_answered,
            COUNT(DISTINCT CASE WHEN ua.is_correct = true THEN ua.question_id END)::INTEGER as correct_answers,
            COUNT(DISTINCT CASE WHEN ua.is_correct = false AND ua.question_id NOT IN (
                SELECT DISTINCT ua_correct.question_id 
                FROM user_answers ua_correct 
                WHERE ua_correct.user_id = ai.student_id 
                AND ua_correct.attempt_id = attempt_id_param 
                AND ua_correct.is_correct = true
            ) THEN ua.question_id END)::INTEGER as incorrect_answers
        FROM attempt_info ai
        INNER JOIN challenges ch ON ch.adventure_id = ai.adventure_id
        INNER JOIN challenge_questions cq ON cq.challenge_id = ch.id
        LEFT JOIN user_answers ua ON ua.question_id = cq.id 
            AND ua.user_id = ai.student_id 
            AND ua.attempt_id = attempt_id_param
        WHERE ch.active = true
    ),
    challenge_stats AS (
        SELECT 
            COUNT(DISTINCT ch.id)::INTEGER as total_challenges,
            COUNT(DISTINCT CASE 
                WHEN ua.id IS NOT NULL THEN ch.id 
                ELSE NULL 
            END)::INTEGER as challenges_completed
        FROM attempt_info ai
        INNER JOIN challenges ch ON ch.adventure_id = ai.adventure_id
        LEFT JOIN challenge_questions cq ON cq.challenge_id = ch.id
        LEFT JOIN user_answers ua ON ua.question_id = cq.id 
            AND ua.user_id = ai.student_id 
            AND ua.attempt_id = attempt_id_param
        WHERE ch.active = true
    )
    SELECT 
        qs.total_questions,
        qs.questions_answered,
        qs.correct_answers,
        qs.incorrect_answers,
        CASE 
            WHEN qs.questions_answered > 0 
            THEN ROUND((qs.correct_answers * 100.0 / qs.questions_answered), 2)
            ELSE 0.00
        END as accuracy_percentage,
        cs.challenges_completed,
        cs.total_challenges
    FROM question_stats qs
    CROSS JOIN challenge_stats cs;
END;
$$;


ALTER FUNCTION "public"."get_attempt_statistics"("attempt_id_param" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_attempt_statistics"("attempt_id_param" "uuid") IS 'Obtiene estad├¡sticas detalladas de un intento espec├¡fico. Calcula correctamente las m├®tricas considerando m├║ltiples respuestas por pregunta (Drag & Drop, Point & Click). Una pregunta se considera correcta solo si TODAS sus respuestas individuales son correctas.';



CREATE OR REPLACE FUNCTION "public"."get_challenge_progress_summary_v2"("p_attempt_id" "uuid") RETURNS TABLE("adventure_id" "uuid", "adventure_name" character varying, "total_challenges" integer, "challenges_not_started" integer, "challenges_in_progress" integer, "challenges_completed" integer, "total_score" integer, "total_doubloons" integer, "progress_percentage" numeric, "challenges_detail" "jsonb")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN QUERY
    WITH attempt_info AS (
        SELECT 
            saa.adventure_id,
            a.name AS adventure_name
        FROM student_adventure_attempts saa
        INNER JOIN adventures a ON a.id = saa.adventure_id
        WHERE saa.id = p_attempt_id
    ),
    all_challenges AS (
        SELECT 
            c.id,
            c.name,
            c.order_num,
            ROW_NUMBER() OVER (ORDER BY c.order_num) - 1 AS index
        FROM challenges c
        INNER JOIN attempt_info ai ON c.adventure_id = ai.adventure_id
        WHERE c.active = true
    ),
    progress_data AS (
        SELECT 
            ac.id,
            ac.name,
            ac.order_num,
            ac.index,
            COALESCE(scp.status, 'not_started') AS status,
            COALESCE(scp.score, 0) AS score,
            COALESCE(scp.doubloons_earned, 0) AS doubloons,
            scp.started_at,
            scp.completed_at
        FROM all_challenges ac
        LEFT JOIN student_challenge_progress scp 
            ON scp.challenge_id = ac.id 
            AND scp.attempt_id = p_attempt_id
    )
    SELECT 
        ai.adventure_id,
        ai.adventure_name,
        COUNT(*)::INTEGER AS total_challenges,
        COUNT(*) FILTER (WHERE pd.status = 'not_started')::INTEGER AS not_started,
        COUNT(*) FILTER (WHERE pd.status = 'in_progress')::INTEGER AS in_progress,
        COUNT(*) FILTER (WHERE pd.status = 'completed')::INTEGER AS completed,
        SUM(pd.score)::INTEGER AS total_score,
        SUM(pd.doubloons)::INTEGER AS total_doubloons,
        CASE 
            WHEN COUNT(*) > 0 
            THEN ROUND((COUNT(*) FILTER (WHERE pd.status = 'completed') * 100.0 / COUNT(*)), 2)
            ELSE 0 
        END AS progress_percentage,
        jsonb_agg(
            jsonb_build_object(
                'challenge_id', pd.id,
                'challenge_name', pd.name,
                'order_num', pd.order_num,
                'index', pd.index,
                'status', pd.status,
                'score', pd.score,
                'doubloons', pd.doubloons,
                'started_at', pd.started_at,
                'completed_at', pd.completed_at
            ) ORDER BY pd.order_num
        ) AS challenges_detail
    FROM attempt_info ai
    CROSS JOIN progress_data pd
    GROUP BY ai.adventure_id, ai.adventure_name;
END;
$$;


ALTER FUNCTION "public"."get_challenge_progress_summary_v2"("p_attempt_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_challenge_progress_summary_v2"("p_attempt_id" "uuid") IS 'Obtiene un resumen completo del progreso de todos los retos en un intento de aventura.';



CREATE OR REPLACE FUNCTION "public"."get_character_avatar_url"("file_path" "text") RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    -- Si hay archivo en storage, generar URL p├║blica
    IF file_path IS NOT NULL AND file_path != '' THEN
        BEGIN
            RETURN format('%s/storage/v1/object/public/character-avatars/%s', 
                current_setting('app.settings.supabase_url', true), 
                file_path);
        EXCEPTION
            WHEN OTHERS THEN
                -- Fallback: usar un placeholder que el frontend puede reemplazar
                RETURN format('/storage/v1/object/public/character-avatars/%s', file_path);
        END;
    END IF;
    
    -- Default avatar cuando no hay archivo en storage
    RETURN '/avatars/default.png';
END;
$$;


ALTER FUNCTION "public"."get_character_avatar_url"("file_path" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_character_avatar_url"("file_path" "text") IS 'Genera URL p├║blica para avatar de personaje desde storage';



CREATE OR REPLACE FUNCTION "public"."get_character_expression_avatar_url"("file_path" "text") RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    -- Si no hay ruta de archivo, devolver NULL
    IF file_path IS NULL OR file_path = '' THEN
        RETURN NULL;
    END IF;
    
    -- Intentar obtener la URL configurada
    BEGIN
        RETURN format('%s/storage/v1/object/public/character-avatars/%s', 
            current_setting('app.settings.supabase_url', true), 
            file_path);
    EXCEPTION
        WHEN OTHERS THEN
            -- Fallback: usar un placeholder que el frontend puede reemplazar
            RETURN format('/storage/v1/object/public/character-avatars/%s', file_path);
    END;
END;
$$;


ALTER FUNCTION "public"."get_character_expression_avatar_url"("file_path" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_character_expression_avatar_url"("file_path" "text") IS 'Genera URL p├║blica completa para archivos en character-avatars bucket';



CREATE OR REPLACE FUNCTION "public"."get_dialogue_avatar_url"("p_character_id" "uuid", "p_emotion" character varying DEFAULT NULL::character varying) RETURNS "text"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    avatar_path TEXT;
    default_avatar_path TEXT;
    character_file_path TEXT;
BEGIN
    -- Si no hay personaje, devolver avatar por defecto
    IF p_character_id IS NULL THEN
        RETURN '/avatars/default.png';
    END IF;

    -- Buscar expresi├│n espec├¡fica si se proporciona emoci├│n
    IF p_emotion IS NOT NULL AND p_emotion != '' THEN
        SELECT avatar_file_path INTO avatar_path
        FROM character_expressions 
        WHERE character_id = p_character_id 
        AND emotion = p_emotion
        LIMIT 1;
        
        -- Si encontr├│ la expresi├│n espec├¡fica, generar URL
        IF avatar_path IS NOT NULL THEN
            RETURN get_character_expression_avatar_url(avatar_path);
        END IF;
    END IF;

    -- Buscar expresi├│n por defecto del personaje
    SELECT avatar_file_path INTO default_avatar_path
    FROM character_expressions 
    WHERE character_id = p_character_id 
    AND is_default = true
    LIMIT 1;
    
    IF default_avatar_path IS NOT NULL THEN
        RETURN get_character_expression_avatar_url(default_avatar_path);
    END IF;

    -- Fallback: usar avatar original del personaje desde storage
    SELECT avatar_file_path INTO character_file_path
    FROM characters 
    WHERE id = p_character_id;
    
    IF character_file_path IS NOT NULL THEN
        RETURN get_character_avatar_url(character_file_path);
    END IF;
    
    -- Default final
    RETURN '/avatars/default.png';
END;
$$;


ALTER FUNCTION "public"."get_dialogue_avatar_url"("p_character_id" "uuid", "p_emotion" character varying) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_dialogue_avatar_url"("p_character_id" "uuid", "p_emotion" character varying) IS 'Obtiene la URL del avatar correcto seg├║n personaje y emoci├│n del di├ílogo';



CREATE OR REPLACE FUNCTION "public"."get_largest_orphaned_files"("p_limit" integer DEFAULT 20) RETURNS TABLE("bucket_name" "text", "file_path" "text", "file_size_mb" numeric, "days_old" bigint, "created_at" timestamp with time zone, "mime_type" "text", "estimated_cost_usd" numeric)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta funci├│n'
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
$$;


ALTER FUNCTION "public"."get_largest_orphaned_files"("p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_last_incomplete_challenge_v2"("p_attempt_id" "uuid", "p_adventure_id" "uuid") RETURNS TABLE("challenge_id" "uuid", "challenge_name" character varying, "challenge_order_num" integer, "challenge_index" integer, "has_started" boolean, "questions_total" integer, "questions_answered" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN QUERY
    WITH ordered_challenges AS (
        SELECT 
            c.id,
            c.name,
            c.order_num,
            ROW_NUMBER() OVER (ORDER BY c.order_num) - 1 AS index
        FROM challenges c
        WHERE c.adventure_id = p_adventure_id
          AND c.active = true
        ORDER BY c.order_num
    ),
    challenge_progress AS (
        SELECT 
            oc.id,
            oc.name,
            oc.order_num,
            oc.index,
            COALESCE(scp.status, 'not_started') AS status,
            CASE WHEN scp.id IS NOT NULL THEN true ELSE false END AS has_started
        FROM ordered_challenges oc
        LEFT JOIN student_challenge_progress scp 
            ON scp.challenge_id = oc.id 
            AND scp.attempt_id = p_attempt_id
    ),
    challenge_questions_count AS (
        SELECT 
            cp.id,
            cp.name,
            cp.order_num,
            cp.index,
            cp.has_started,
            COUNT(cq.id)::INTEGER AS total_questions,
            COUNT(ua.id)::INTEGER AS answered_questions
        FROM challenge_progress cp
        LEFT JOIN challenge_questions cq ON cq.challenge_id = cp.id
        LEFT JOIN user_answers ua 
            ON ua.question_id = cq.id 
            AND ua.attempt_id = p_attempt_id
        WHERE cp.status IN ('not_started', 'in_progress')
        GROUP BY cp.id, cp.name, cp.order_num, cp.index, cp.has_started
    )
    SELECT 
        cqc.id,
        cqc.name,
        cqc.order_num,
        cqc.index::INTEGER,
        cqc.has_started,
        cqc.total_questions,
        cqc.answered_questions
    FROM challenge_questions_count cqc
    ORDER BY cqc.order_num
    LIMIT 1;
END;
$$;


ALTER FUNCTION "public"."get_last_incomplete_challenge_v2"("p_attempt_id" "uuid", "p_adventure_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_last_incomplete_challenge_v2"("p_attempt_id" "uuid", "p_adventure_id" "uuid") IS 'Obtiene el primer reto incompleto de un intento, con informaci├│n de preguntas respondidas. Versi├│n 2 mejorada.';



CREATE OR REPLACE FUNCTION "public"."get_or_create_challenge_progress_v2"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_challenge_id" "uuid") RETURNS TABLE("progress_id" "uuid", "status" character varying, "score" integer, "doubloons_earned" integer, "is_new" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    v_progress_id UUID;
    v_status VARCHAR(20);
    v_score INTEGER;
    v_doubloons INTEGER;
    v_is_new BOOLEAN := false;
BEGIN
    -- Validar que el intento pertenezca al estudiante
    IF NOT EXISTS (
        SELECT 1 
        FROM student_adventure_attempts 
        WHERE id = p_attempt_id 
        AND student_id = p_student_id
    ) THEN
        RAISE EXCEPTION 'El intento % no pertenece al estudiante %', p_attempt_id, p_student_id;
    END IF;

    -- Validar que el challenge exista
    IF NOT EXISTS (
        SELECT 1 
        FROM challenges 
        WHERE id = p_challenge_id
    ) THEN
        RAISE EXCEPTION 'El challenge % no existe', p_challenge_id;
    END IF;

    -- Buscar progreso existente
    SELECT 
        id, 
        scp.status, 
        scp.score,
        scp.doubloons_earned
    INTO 
        v_progress_id, 
        v_status, 
        v_score,
        v_doubloons
    FROM student_challenge_progress scp
    WHERE scp.attempt_id = p_attempt_id 
      AND scp.challenge_id = p_challenge_id;
    
    -- Si no existe, crear nuevo registro
    IF v_progress_id IS NULL THEN
        INSERT INTO student_challenge_progress (
            student_id, 
            attempt_id, 
            challenge_id, 
            status, 
            score,
            doubloons_earned,
            started_at
        )
        VALUES (
            p_student_id, 
            p_attempt_id, 
            p_challenge_id, 
            'in_progress',
            0,
            0,
            NOW()
        )
        RETURNING id, status, score, doubloons_earned
        INTO v_progress_id, v_status, v_score, v_doubloons;
        
        v_is_new := true;
        
        RAISE NOTICE 'Nuevo progreso creado para challenge % en intento %', p_challenge_id, p_attempt_id;
    ELSE
        RAISE NOTICE 'Progreso existente encontrado: % (status: %)', v_progress_id, v_status;
    END IF;
    
    RETURN QUERY SELECT v_progress_id, v_status, v_score, v_doubloons, v_is_new;
END;
$$;


ALTER FUNCTION "public"."get_or_create_challenge_progress_v2"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_challenge_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_or_create_challenge_progress_v2"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_challenge_id" "uuid") IS 'Obtiene o crea un registro de progreso para un reto espec├¡fico. Versi├│n 2 con validaciones mejoradas.';



CREATE OR REPLACE FUNCTION "public"."get_orientation_academic_progress"("center_id_param" "uuid" DEFAULT NULL::"uuid", "filter_stage" "text" DEFAULT NULL::"text", "filter_course" "text" DEFAULT NULL::"text", "performance_level_filter" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("student_id" "uuid", "username" "text", "display_name" "text", "center_name" "text", "classroom_name" "text", "course" "text", "educational_stage" "text", "total_doubloons" integer, "adventures_completed" bigint, "adventures_attempted" bigint, "success_rate" numeric, "avg_attempt_score" numeric, "performance_level" "text", "last_adventure_date" timestamp with time zone, "academic_strengths" "text"[], "areas_for_improvement" "text"[], "learning_pace" "text", "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Obtener el total de registros
    SELECT COUNT(DISTINCT s.id) INTO total_records
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    LEFT JOIN additional_forms af ON s.id = af.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%');

    -- Retornar datos de progreso acad├®mico
    RETURN QUERY
    SELECT 
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        COALESCE(ct.name, 'Sin centro') as center_name,
        COALESCE(cl.group_name, 'Sin aula') as classroom_name,
        COALESCE(cl.course, 'Sin curso') as course,
        COALESCE(cl.educational_stage, 'Sin etapa') as educational_stage,
        COALESCE(sd.total_doubloons, 0) as total_doubloons,
        COALESCE(
            (SELECT COUNT(DISTINCT saa2.adventure_id) 
             FROM student_adventure_attempts saa2 
             WHERE saa2.student_id = s.id AND saa2.status = 'completed'), 
            0
        ) as adventures_completed,
        COALESCE(
            (SELECT COUNT(DISTINCT saa.adventure_id) 
             FROM student_adventure_attempts saa 
             WHERE saa.student_id = s.id), 
            0
        ) as adventures_attempted,
        CASE 
            WHEN (SELECT COUNT(DISTINCT saa.adventure_id) FROM student_adventure_attempts saa WHERE saa.student_id = s.id) > 0
            THEN ROUND(
                (SELECT COUNT(DISTINCT saa2.adventure_id) FROM student_adventure_attempts saa2 WHERE saa2.student_id = s.id AND saa2.status = 'completed') * 100.0 /
                (SELECT COUNT(DISTINCT saa.adventure_id) FROM student_adventure_attempts saa WHERE saa.student_id = s.id),
                2
            )
            ELSE 0
        END as success_rate,
        COALESCE(
            (SELECT AVG(saa.score) FROM student_adventure_attempts saa WHERE saa.student_id = s.id AND saa.score IS NOT NULL),
            0
        ) as avg_attempt_score,
        CASE 
            WHEN COALESCE(sd.total_doubloons, 0) >= 2000 THEN 'Alto'
            WHEN COALESCE(sd.total_doubloons, 0) >= 500 THEN 'Medio'
            ELSE 'Bajo'
        END as performance_level,
        (SELECT MAX(saa.started_at) FROM student_adventure_attempts saa WHERE saa.student_id = s.id) as last_adventure_date,
        
        -- Ô£à CORREGIDO: Combinar abilities con abilities_other
        CASE
            WHEN af.abilities_other IS NOT NULL AND af.abilities_other != '' AND af.abilities && ARRAY['otro']
            THEN COALESCE(af.abilities, ARRAY[]::TEXT[]) || ARRAY[af.abilities_other]
            ELSE COALESCE(af.abilities, ARRAY[]::TEXT[])
        END as academic_strengths,
        
        -- Ô£à CORREGIDO: Combinar guidance_needs con guidance_needs_other
        CASE
            WHEN af.guidance_needs_other IS NOT NULL AND af.guidance_needs_other != '' AND af.guidance_needs && ARRAY['otro']
            THEN COALESCE(af.guidance_needs, ARRAY[]::TEXT[]) || ARRAY[af.guidance_needs_other]
            ELSE COALESCE(af.guidance_needs, ARRAY[]::TEXT[])
        END as areas_for_improvement,
        
        -- Ô£à CORREGIDO: Usar personal_state_other cuando aplique
        CASE 
            WHEN af.personal_state = 'otro' AND af.personal_state_other IS NOT NULL THEN
                CASE
                    WHEN LOWER(af.personal_state_other) LIKE '%motivado%' OR LOWER(af.personal_state_other) LIKE '%r├ípido%' THEN 'R├ípido'
                    WHEN LOWER(af.personal_state_other) LIKE '%lento%' OR LOWER(af.personal_state_other) LIKE '%desorientado%' THEN 'Lento'
                    ELSE 'Normal'
                END
            WHEN af.personal_state = 'Motivado' THEN 'R├ípido'
            WHEN af.personal_state = 'Desorientado' THEN 'Lento'
            ELSE 'Normal'
        END as learning_pace,
        
        total_records as total_count
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    LEFT JOIN additional_forms af ON s.id = af.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (performance_level_filter IS NULL OR 
             (performance_level_filter = 'alto' AND COALESCE(sd.total_doubloons, 0) >= 2000) OR
             (performance_level_filter = 'medio' AND COALESCE(sd.total_doubloons, 0) BETWEEN 500 AND 1999) OR
             (performance_level_filter = 'bajo' AND COALESCE(sd.total_doubloons, 0) < 500))
    ORDER BY sd.total_doubloons DESC NULLS LAST, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_orientation_academic_progress"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "performance_level_filter" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_orientation_academic_progress"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "performance_level_filter" "text", "page_size" integer, "page_offset" integer) IS 'Funci├│n corregida para incluir campos "otros" de additional_forms en habilidades y necesidades de orientaci├│n';



CREATE OR REPLACE FUNCTION "public"."get_orientation_activity_patterns"("center_id_param" "uuid" DEFAULT NULL::"uuid", "date_start" "date" DEFAULT NULL::"date", "date_end" "date" DEFAULT NULL::"date", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("student_id" "uuid", "username" "text", "display_name" "text", "center_name" "text", "classroom_name" "text", "last_login" timestamp with time zone, "days_since_last_login" integer, "total_sessions" bigint, "activity_frequency" "text", "engagement_trend" "text", "total_attempts_period" bigint, "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
    start_date DATE;
    end_date DATE;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Establecer fechas por defecto si no se proporcionan
    start_date := COALESCE(date_start, CURRENT_DATE - INTERVAL '30 days');
    end_date := COALESCE(date_end, CURRENT_DATE);

    -- Obtener el total de registros
    SELECT COUNT(DISTINCT s.id) INTO total_records
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param);

    -- Retornar patrones de actividad
    RETURN QUERY
    SELECT 
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        COALESCE(ct.name, 'Sin centro') as center_name,
        COALESCE(cl.group_name, 'Sin aula') as classroom_name,
        au.last_sign_in_at as last_login,
        CASE 
            WHEN au.last_sign_in_at IS NOT NULL 
            THEN EXTRACT(days FROM NOW() - au.last_sign_in_at)::INTEGER
            ELSE NULL 
        END as days_since_last_login,
        COALESCE(
            (SELECT COUNT(*) FROM student_adventure_attempts saa 
             WHERE saa.student_id = s.id 
             AND saa.started_at::date BETWEEN start_date AND end_date), 
            0
        ) as total_sessions,
        CASE 
            WHEN au.last_sign_in_at >= NOW() - INTERVAL '7 days' THEN 'Muy activo'
            WHEN au.last_sign_in_at >= NOW() - INTERVAL '14 days' THEN 'Activo'
            WHEN au.last_sign_in_at >= NOW() - INTERVAL '30 days' THEN 'Poco activo'
            ELSE 'Inactivo'
        END as activity_frequency,
        CASE 
            WHEN (SELECT COUNT(*) FROM student_adventure_attempts saa 
                  WHERE saa.student_id = s.id 
                  AND saa.started_at >= NOW() - INTERVAL '7 days') >
                 (SELECT COUNT(*) FROM student_adventure_attempts saa 
                  WHERE saa.student_id = s.id 
                  AND saa.started_at BETWEEN NOW() - INTERVAL '14 days' AND NOW() - INTERVAL '7 days')
            THEN 'Creciente'
            WHEN (SELECT COUNT(*) FROM student_adventure_attempts saa 
                  WHERE saa.student_id = s.id 
                  AND saa.started_at >= NOW() - INTERVAL '7 days') <
                 (SELECT COUNT(*) FROM student_adventure_attempts saa 
                  WHERE saa.student_id = s.id 
                  AND saa.started_at BETWEEN NOW() - INTERVAL '14 days' AND NOW() - INTERVAL '7 days')
            THEN 'Decreciente'
            ELSE 'Estable'
        END as engagement_trend,
        COALESCE(
            (SELECT COUNT(*) FROM student_adventure_attempts saa 
             WHERE saa.student_id = s.id 
             AND saa.started_at::date BETWEEN start_date AND end_date), 
            0
        ) as total_attempts_period,
        total_records as total_count
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
    ORDER BY au.last_sign_in_at DESC NULLS LAST, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_orientation_activity_patterns"("center_id_param" "uuid", "date_start" "date", "date_end" "date", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_orientation_comparative_analysis"("center_id_param" "uuid" DEFAULT NULL::"uuid", "comparison_type" "text" DEFAULT 'centers'::"text") RETURNS TABLE("entity_name" "text", "entity_type" "text", "total_students" bigint, "avg_doubloons" numeric, "completion_rate" numeric, "engagement_rate" numeric, "risk_students_count" bigint, "ranking_position" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    IF comparison_type = 'centers' THEN
        RETURN QUERY
        WITH center_stats AS (
            SELECT 
                ct.name as entity_name,
                'Centro' as entity_type,
                COUNT(DISTINCT s.id) as total_students,
                AVG(COALESCE(sd.total_doubloons, 0)) as avg_doubloons,
                CASE 
                    WHEN COUNT(DISTINCT saa.id) > 0 
                    THEN COUNT(DISTINCT sa.id) * 100.0 / COUNT(DISTINCT saa.id)
                    ELSE 0 
                END as completion_rate,
                CASE 
                    WHEN COUNT(DISTINCT s.id) > 0 
                    THEN COUNT(CASE WHEN au.last_sign_in_at >= NOW() - INTERVAL '30 days' THEN 1 END) * 100.0 / COUNT(DISTINCT s.id)
                    ELSE 0 
                END as engagement_rate,
                COUNT(CASE 
                    WHEN (au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '30 days') 
                         OR COALESCE(sd.total_doubloons, 0) < 300 
                    THEN 1 
                END) as risk_students_count
            FROM centers ct
            LEFT JOIN classrooms cl ON ct.id = cl.center_id
            LEFT JOIN classroom_users cu ON cl.id = cu.classroom_id
            LEFT JOIN students s ON cu.student_id = s.id
            LEFT JOIN profiles p ON s.id = p.id
            LEFT JOIN auth.users au ON p.id = au.id
            LEFT JOIN student_doubloons sd ON s.id = sd.student_id
            LEFT JOIN student_adventure_attempts sa ON s.id = sa.student_id AND sa.status = 'completed'
            LEFT JOIN student_adventure_attempts saa ON s.id = saa.student_id
            WHERE (center_id_param IS NULL OR ct.id = center_id_param)
            GROUP BY ct.id, ct.name
        )
        SELECT 
            cs.entity_name,
            cs.entity_type,
            cs.total_students,
            ROUND(cs.avg_doubloons, 2) as avg_doubloons,
            ROUND(cs.completion_rate, 2) as completion_rate,
            ROUND(cs.engagement_rate, 2) as engagement_rate,
            cs.risk_students_count,
            ROW_NUMBER() OVER (ORDER BY cs.avg_doubloons DESC)::INTEGER as ranking_position
        FROM center_stats cs
        ORDER BY cs.avg_doubloons DESC;

    ELSIF comparison_type = 'classrooms' THEN
        RETURN QUERY
        WITH classroom_stats AS (
            SELECT 
                cl.group_name as entity_name,
                'Aula' as entity_type,
                COUNT(DISTINCT s.id) as total_students,
                AVG(COALESCE(sd.total_doubloons, 0)) as avg_doubloons,
                CASE 
                    WHEN COUNT(DISTINCT saa.id) > 0 
                    THEN COUNT(DISTINCT sa.id) * 100.0 / COUNT(DISTINCT saa.id)
                    ELSE 0 
                END as completion_rate,
                CASE 
                    WHEN COUNT(DISTINCT s.id) > 0 
                    THEN COUNT(CASE WHEN au.last_sign_in_at >= NOW() - INTERVAL '30 days' THEN 1 END) * 100.0 / COUNT(DISTINCT s.id)
                    ELSE 0 
                END as engagement_rate,
                COUNT(CASE 
                    WHEN (au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '30 days') 
                         OR COALESCE(sd.total_doubloons, 0) < 300 
                    THEN 1 
                END) as risk_students_count
            FROM classrooms cl
            INNER JOIN centers ct ON cl.center_id = ct.id
            LEFT JOIN classroom_users cu ON cl.id = cu.classroom_id
            LEFT JOIN students s ON cu.student_id = s.id
            LEFT JOIN profiles p ON s.id = p.id
            LEFT JOIN auth.users au ON p.id = au.id
            LEFT JOIN student_doubloons sd ON s.id = sd.student_id
            LEFT JOIN student_adventure_attempts sa ON s.id = sa.student_id AND sa.status = 'completed'
            LEFT JOIN student_adventure_attempts saa ON s.id = saa.student_id
            WHERE (center_id_param IS NULL OR ct.id = center_id_param)
            GROUP BY cl.id, cl.group_name
        )
        SELECT 
            cs.entity_name,
            cs.entity_type,
            cs.total_students,
            ROUND(cs.avg_doubloons, 2) as avg_doubloons,
            ROUND(cs.completion_rate, 2) as completion_rate,
            ROUND(cs.engagement_rate, 2) as engagement_rate,
            cs.risk_students_count,
            ROW_NUMBER() OVER (ORDER BY cs.avg_doubloons DESC)::INTEGER as ranking_position
        FROM classroom_stats cs
        ORDER BY cs.avg_doubloons DESC;

    ELSE -- stages
        RETURN QUERY
        WITH stage_stats AS (
            SELECT 
                COALESCE(cl.educational_stage, 'Sin etapa') as entity_name,
                'Etapa Educativa' as entity_type,
                COUNT(DISTINCT s.id) as total_students,
                AVG(COALESCE(sd.total_doubloons, 0)) as avg_doubloons,
                CASE 
                    WHEN COUNT(DISTINCT saa.id) > 0 
                    THEN COUNT(DISTINCT sa.id) * 100.0 / COUNT(DISTINCT saa.id)
                    ELSE 0 
                END as completion_rate,
                CASE 
                    WHEN COUNT(DISTINCT s.id) > 0 
                    THEN COUNT(CASE WHEN au.last_sign_in_at >= NOW() - INTERVAL '30 days' THEN 1 END) * 100.0 / COUNT(DISTINCT s.id)
                    ELSE 0 
                END as engagement_rate,
                COUNT(CASE 
                    WHEN (au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '30 days') 
                         OR COALESCE(sd.total_doubloons, 0) < 300 
                    THEN 1 
                END) as risk_students_count
            FROM students s
            INNER JOIN profiles p ON s.id = p.id
            INNER JOIN auth.users au ON p.id = au.id
            LEFT JOIN classroom_users cu ON s.id = cu.student_id
            LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
            LEFT JOIN centers ct ON cl.center_id = ct.id
            LEFT JOIN student_doubloons sd ON s.id = sd.student_id
            LEFT JOIN student_adventure_attempts sa ON s.id = sa.student_id AND sa.status = 'completed'
            LEFT JOIN student_adventure_attempts saa ON s.id = saa.student_id
            WHERE (center_id_param IS NULL OR ct.id = center_id_param)
            GROUP BY cl.educational_stage
        )
        SELECT 
            cs.entity_name,
            cs.entity_type,
            cs.total_students,
            ROUND(cs.avg_doubloons, 2) as avg_doubloons,
            ROUND(cs.completion_rate, 2) as completion_rate,
            ROUND(cs.engagement_rate, 2) as engagement_rate,
            cs.risk_students_count,
            ROW_NUMBER() OVER (ORDER BY cs.avg_doubloons DESC)::INTEGER as ranking_position
        FROM stage_stats cs
        ORDER BY cs.avg_doubloons DESC;
    END IF;
END;
$$;


ALTER FUNCTION "public"."get_orientation_comparative_analysis"("center_id_param" "uuid", "comparison_type" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_orientation_demographic_stats"("center_id_param" "uuid" DEFAULT NULL::"uuid", "filter_stage" "text" DEFAULT NULL::"text", "filter_course" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("student_id" "uuid", "username" "text", "display_name" "text", "gender" "text", "center_name" "text", "classroom_name" "text", "course" "text", "educational_stage" "text", "registration_date" timestamp with time zone, "abilities" "text"[], "abilities_other" "text", "personal_state" "text", "personal_state_other" "text", "influence_of_others" "text", "guidance_needs" "text"[], "guidance_needs_other" "text", "interest_topics" "text"[], "academic_interests" "text"[], "preferred_subjects" "text"[], "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- VALIDACI├ôN DE PERMISOS: Solo admin, superadmin y tutores
    IF NOT (
        public.check_user_role(auth.uid(), 'admin') OR 
        public.check_user_role(auth.uid(), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n solo disponible para administradores y superadministradores';
    END IF;

    -- Obtener el total de registros
    SELECT COUNT(DISTINCT s.id) INTO total_records
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN additional_forms af ON s.id = af.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%');

    -- Retornar datos demogr├íficos completos
    RETURN QUERY
    SELECT 
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        COALESCE(af.gender, 'No especificado') as gender,
        COALESCE(ct.name, 'Sin centro') as center_name,
        COALESCE(cl.group_name, 'Sin aula') as classroom_name,
        COALESCE(cl.course, 'Sin curso') as course,
        COALESCE(cl.educational_stage, 'Sin etapa') as educational_stage,
        s.created_at as registration_date,
        -- Campos de additional_forms
        COALESCE(af.abilities, ARRAY[]::TEXT[]) as abilities,
        af.abilities_other,
        af.personal_state,
        af.personal_state_other,
        af.influence_of_others,
        COALESCE(af.guidance_needs, ARRAY[]::TEXT[]) as guidance_needs,
        af.guidance_needs_other,
        COALESCE(af.interest_topics, ARRAY[]::TEXT[]) as interest_topics,
        -- Campos legacy para compatibilidad
        COALESCE(af.abilities, ARRAY[]::TEXT[]) as academic_interests,
        COALESCE(af.interest_topics, ARRAY[]::TEXT[]) as preferred_subjects,
        total_records as total_count
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN additional_forms af ON s.id = af.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
    ORDER BY s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_orientation_demographic_stats"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_orientation_engagement_metrics"("center_id_param" "uuid" DEFAULT NULL::"uuid", "days_period" integer DEFAULT 30) RETURNS TABLE("center_name" "text", "total_students" bigint, "active_students" bigint, "engagement_rate" numeric, "avg_doubloons_per_student" numeric, "total_adventure_attempts" bigint, "avg_attempts_per_student" numeric, "completion_rate" numeric, "students_by_performance" "jsonb", "activity_distribution" "jsonb", "risk_distribution" "jsonb")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    period_start TIMESTAMPTZ;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    period_start := NOW() - (days_period || ' days')::INTERVAL;

    RETURN QUERY
    WITH base_stats AS (
        SELECT 
            COALESCE(ct.name, 'Sin centro') as center_name,
            s.id as student_id,
            COALESCE(sd.total_doubloons, 0) as doubloons,
            au.last_sign_in_at,
            CASE WHEN au.last_sign_in_at >= period_start THEN 1 ELSE 0 END as is_active,
            (SELECT COUNT(DISTINCT saa.adventure_id) FROM student_adventure_attempts saa WHERE saa.student_id = s.id AND saa.started_at >= period_start) as adventures_attempted_period,
            (SELECT COUNT(DISTINCT saa2.adventure_id) FROM student_adventure_attempts saa2 WHERE saa2.student_id = s.id AND saa2.status = 'completed' AND saa2.started_at >= period_start) as completed_adventures,
            (SELECT COUNT(*) FROM student_adventure_attempts saa WHERE saa.student_id = s.id AND saa.started_at >= period_start) as total_attempts_period
        FROM students s
        INNER JOIN profiles p ON s.id = p.id
        INNER JOIN auth.users au ON p.id = au.id
        LEFT JOIN classroom_users cu ON s.id = cu.student_id
        LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
        LEFT JOIN centers ct ON cl.center_id = ct.id
        LEFT JOIN student_doubloons sd ON s.id = sd.student_id
        WHERE (center_id_param IS NULL OR ct.id = center_id_param)
    ),
    aggregated_stats AS (
        SELECT 
            bs.center_name,
            COUNT(bs.student_id) as total_students,
            SUM(bs.is_active) as active_students,
            AVG(bs.doubloons) as avg_doubloons,
            SUM(bs.total_attempts_period) as total_attempts,
            AVG(bs.total_attempts_period) as avg_attempts,
            CASE WHEN SUM(bs.adventures_attempted_period) > 0 THEN 
                SUM(bs.completed_adventures) * 100.0 / SUM(bs.adventures_attempted_period)
            ELSE 0 END as completion_rate
        FROM base_stats bs
        GROUP BY bs.center_name
    )
    SELECT 
        agg.center_name,
        agg.total_students,
        agg.active_students,
        CASE WHEN agg.total_students > 0 THEN ROUND(agg.active_students * 100.0 / agg.total_students, 2) ELSE 0 END as engagement_rate,
        ROUND(agg.avg_doubloons, 2) as avg_doubloons_per_student,
        agg.total_attempts::BIGINT as total_adventure_attempts,
        ROUND(agg.avg_attempts, 2) as avg_attempts_per_student,
        ROUND(agg.completion_rate, 2) as completion_rate,
        
        -- Distribuci├│n por rendimiento
        (SELECT jsonb_object_agg(performance_level, student_count)
         FROM (
             SELECT 
                 CASE 
                     WHEN bs.doubloons >= 2000 THEN 'Alto'
                     WHEN bs.doubloons >= 500 THEN 'Medio'
                     ELSE 'Bajo'
                 END as performance_level,
                 COUNT(*) as student_count
             FROM base_stats bs WHERE bs.center_name = agg.center_name
             GROUP BY performance_level
         ) perf_dist) as students_by_performance,
        
        -- Distribuci├│n de actividad
        (SELECT jsonb_object_agg(activity_level, student_count)
         FROM (
             SELECT 
                 CASE 
                     WHEN bs.last_sign_in_at >= NOW() - INTERVAL '7 days' THEN 'Muy activo'
                     WHEN bs.last_sign_in_at >= NOW() - INTERVAL '14 days' THEN 'Activo'
                     WHEN bs.last_sign_in_at >= NOW() - INTERVAL '30 days' THEN 'Poco activo'
                     ELSE 'Inactivo'
                 END as activity_level,
                 COUNT(*) as student_count
             FROM base_stats bs WHERE bs.center_name = agg.center_name
             GROUP BY activity_level
         ) activity_dist) as activity_distribution,
        
        -- Distribuci├│n de riesgo
        (SELECT jsonb_object_agg(risk_level, student_count)
         FROM (
             SELECT 
                 CASE 
                     WHEN (bs.last_sign_in_at IS NULL OR bs.last_sign_in_at < NOW() - INTERVAL '30 days') 
                          AND bs.doubloons < 100 THEN 'Alto'
                     WHEN (bs.last_sign_in_at < NOW() - INTERVAL '14 days') 
                          OR bs.doubloons < 300 THEN 'Medio'
                     ELSE 'Bajo'
                 END as risk_level,
                 COUNT(*) as student_count
             FROM base_stats bs WHERE bs.center_name = agg.center_name
             GROUP BY risk_level
         ) risk_dist) as risk_distribution
        
    FROM aggregated_stats agg;
END;
$$;


ALTER FUNCTION "public"."get_orientation_engagement_metrics"("center_id_param" "uuid", "days_period" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_orientation_risk_indicators"("center_id_param" "uuid" DEFAULT NULL::"uuid", "risk_level_filter" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("student_id" "uuid", "username" "text", "display_name" "text", "center_name" "text", "classroom_name" "text", "risk_level" "text", "risk_factors" "text"[], "days_inactive" integer, "low_performance" boolean, "incomplete_adventures" bigint, "failed_attempts_ratio" numeric, "needs_attention" boolean, "recommended_actions" "text"[], "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Obtener el total de registros
    SELECT COUNT(DISTINCT s.id) INTO total_records
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param);

    -- Retornar indicadores de riesgo
    RETURN QUERY
    SELECT 
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        COALESCE(ct.name, 'Sin centro') as center_name,
        COALESCE(cl.group_name, 'Sin aula') as classroom_name,
        CASE 
            WHEN (au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '30 days') 
                 AND COALESCE(sd.total_doubloons, 0) < 100 THEN 'Alto'
            WHEN (au.last_sign_in_at < NOW() - INTERVAL '14 days') 
                 OR COALESCE(sd.total_doubloons, 0) < 300 THEN 'Medio'
            ELSE 'Bajo'
        END as risk_level,
        ARRAY(
            SELECT DISTINCT factor 
            FROM unnest(ARRAY[
                CASE WHEN au.last_sign_in_at IS NULL THEN 'Nunca se ha conectado' END,
                CASE WHEN au.last_sign_in_at < NOW() - INTERVAL '30 days' THEN 'Inactividad prolongada' END,
                CASE WHEN COALESCE(sd.total_doubloons, 0) < 100 THEN 'Rendimiento muy bajo' END,
                CASE WHEN COALESCE(sd.total_doubloons, 0) < 300 THEN 'Rendimiento bajo' END,
                CASE WHEN (SELECT COUNT(*) FROM student_adventure_attempts saa WHERE saa.student_id = s.id) = 0 THEN 'Sin intentos de aventuras' END
            ]) AS factor
            WHERE factor IS NOT NULL
        ) as risk_factors,
        CASE 
            WHEN au.last_sign_in_at IS NOT NULL 
            THEN EXTRACT(days FROM NOW() - au.last_sign_in_at)::INTEGER
            ELSE NULL 
        END as days_inactive,
        (COALESCE(sd.total_doubloons, 0) < 500) as low_performance,
        COALESCE(
            (SELECT COUNT(DISTINCT saa2.adventure_id) 
             FROM student_adventure_attempts saa2 
             WHERE saa2.student_id = s.id AND saa2.status = 'failed'), 
            0
        ) as incomplete_adventures,
        CASE 
            WHEN (SELECT COUNT(*) FROM student_adventure_attempts saa WHERE saa.student_id = s.id) > 0
            THEN ROUND(
                (SELECT COUNT(*) FROM student_adventure_attempts saa WHERE saa.student_id = s.id AND saa.score < 50) * 100.0 /
                (SELECT COUNT(*) FROM student_adventure_attempts saa WHERE saa.student_id = s.id),
                2
            )
            ELSE 0
        END as failed_attempts_ratio,
        (
            (au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '14 days') 
            OR COALESCE(sd.total_doubloons, 0) < 300
        ) as needs_attention,
        ARRAY(
            SELECT DISTINCT action 
            FROM unnest(ARRAY[
                CASE WHEN au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '30 days' THEN 'Contactar al estudiante' END,
                CASE WHEN COALESCE(sd.total_doubloons, 0) < 100 THEN 'Refuerzo acad├®mico urgente' END,
                CASE WHEN COALESCE(sd.total_doubloons, 0) < 300 THEN 'Apoyo acad├®mico adicional' END,
                CASE WHEN (SELECT COUNT(*) FROM student_adventure_attempts saa WHERE saa.student_id = s.id) = 0 THEN 'Motivar participaci├│n' END
            ]) AS action
            WHERE action IS NOT NULL
        ) as recommended_actions,
        total_records as total_count
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN auth.users au ON p.id = au.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
        AND (risk_level_filter IS NULL OR 
             (risk_level_filter = 'alto' AND ((au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '30 days') AND COALESCE(sd.total_doubloons, 0) < 100)) OR
             (risk_level_filter = 'medio' AND ((au.last_sign_in_at < NOW() - INTERVAL '14 days') OR COALESCE(sd.total_doubloons, 0) < 300)) OR
             (risk_level_filter = 'bajo' AND NOT ((au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '30 days') OR COALESCE(sd.total_doubloons, 0) < 300)))
    ORDER BY 
        CASE 
            WHEN (au.last_sign_in_at IS NULL OR au.last_sign_in_at < NOW() - INTERVAL '30 days') 
                 AND COALESCE(sd.total_doubloons, 0) < 100 THEN 1
            WHEN (au.last_sign_in_at < NOW() - INTERVAL '14 days') 
                 OR COALESCE(sd.total_doubloons, 0) < 300 THEN 2
            ELSE 3
        END,
        s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_orientation_risk_indicators"("center_id_param" "uuid", "risk_level_filter" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_orientation_student_profiles"("center_id_param" "uuid" DEFAULT NULL::"uuid", "filter_learning_style" "text" DEFAULT NULL::"text", "filter_has_disabilities" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("student_id" "uuid", "username" "text", "display_name" "text", "gender" "text", "center_name" "text", "classroom_name" "text", "course" "text", "learning_style" "text", "learning_pace" "text", "academic_interests" "text"[], "preferred_subjects" "text"[], "academic_strengths" "text"[], "areas_for_improvement" "text"[], "total_doubloons" integer, "performance_level" "text", "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- Obtener total de registros
    SELECT COUNT(*) INTO total_records
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN additional_forms af ON s.id = af.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param);

    -- Retornar perfiles detallados MEJORADOS
    RETURN QUERY
    SELECT 
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        COALESCE(af.gender, 'No especificado') as gender,
        COALESCE(ct.name, 'Sin centro') as center_name,
        COALESCE(cl.group_name, 'Sin aula') as classroom_name,
        COALESCE(cl.course, 'Sin curso') as course,
        CASE 
            WHEN 'Te├│rico' = ANY(af.abilities) THEN 'Te├│rico'
            WHEN 'Pr├íctico' = ANY(af.abilities) THEN 'Pr├íctico'
            ELSE 'Mixto'
        END as learning_style,
        CASE 
            WHEN af.personal_state = 'Motivado' THEN 'R├ípido'
            WHEN af.personal_state = 'Desorientado' THEN 'Lento'
            ELSE 'Normal'
        END as learning_pace,
        
        -- MEJORADO: academic_interests incluye abilities + abilities_other
        CASE 
            WHEN af.abilities_other IS NOT NULL AND af.abilities_other != '' 
            THEN COALESCE(af.abilities, ARRAY[]::TEXT[]) || ARRAY[af.abilities_other]
            ELSE COALESCE(af.abilities, ARRAY[]::TEXT[])
        END as academic_interests,
        
        COALESCE(af.interest_topics, ARRAY[]::TEXT[]) as preferred_subjects,
        
        -- MEJORADO: academic_strengths incluye abilities + abilities_other
        CASE 
            WHEN af.abilities_other IS NOT NULL AND af.abilities_other != '' 
            THEN COALESCE(af.abilities, ARRAY[]::TEXT[]) || ARRAY[af.abilities_other]
            ELSE COALESCE(af.abilities, ARRAY[]::TEXT[])
        END as academic_strengths,
        
        -- MEJORADO: areas_for_improvement incluye guidance_needs + guidance_needs_other
        CASE 
            WHEN af.guidance_needs_other IS NOT NULL AND af.guidance_needs_other != '' 
            THEN COALESCE(af.guidance_needs, ARRAY[]::TEXT[]) || ARRAY[af.guidance_needs_other]
            ELSE COALESCE(af.guidance_needs, ARRAY[]::TEXT[])
        END as areas_for_improvement,
        
        COALESCE(sd.total_doubloons, 0) as total_doubloons,
        CASE 
            WHEN COALESCE(sd.total_doubloons, 0) >= 2000 THEN 'Alto'
            WHEN COALESCE(sd.total_doubloons, 0) >= 500 THEN 'Medio'
            ELSE 'Bajo'
        END as performance_level,
        total_records as total_count
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN additional_forms af ON s.id = af.student_id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    WHERE 
        (center_id_param IS NULL OR ct.id = center_id_param)
        AND (filter_learning_style IS NULL OR 
             (filter_learning_style = 'Te├│rico' AND 'Te├│rico' = ANY(af.abilities)) OR
             (filter_learning_style = 'Pr├íctico' AND 'Pr├íctico' = ANY(af.abilities)) OR
             (filter_learning_style = 'Mixto' AND NOT ('Te├│rico' = ANY(af.abilities) OR 'Pr├íctico' = ANY(af.abilities))))
        -- Nota: filter_has_disabilities no se implementa porque no tenemos ese campo en la BD
    ORDER BY s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_orientation_student_profiles"("center_id_param" "uuid", "filter_learning_style" "text", "filter_has_disabilities" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_orphaned_files_stats"() RETURNS TABLE("bucket_name" "text", "total_files" bigint, "total_size_mb" numeric, "avg_file_size_mb" numeric, "oldest_file_age_days" bigint, "newest_file_age_days" bigint, "estimated_monthly_cost_usd" numeric)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta funci├│n'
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
$$;


ALTER FUNCTION "public"."get_orphaned_files_stats"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_orphaned_files_summary"() RETURNS TABLE("total_orphaned_files" bigint, "total_size_mb" numeric, "buckets_affected" bigint, "oldest_file_days" bigint, "estimated_monthly_cost_usd" numeric, "last_scan_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta funci├│n'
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
$$;


ALTER FUNCTION "public"."get_orphaned_files_summary"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_ranking_aula_grupal"("user_id" "uuid", "filter_course" "text" DEFAULT NULL::"text", "filter_center" "text" DEFAULT NULL::"text", "filter_stage" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("position_rank" bigint, "student_id" "uuid", "username" "text", "doubloons" integer, "educational_stage" "text", "center_name" "text", "course" "text", "province" "text", "total_count" bigint, "is_current_user" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    user_center_id UUID;
    total_records BIGINT;
BEGIN
    -- Obtener el centro del usuario
    SELECT cl.center_id INTO user_center_id
    FROM classroom_users cu
    INNER JOIN students s ON cu.student_id = s.id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    WHERE s.id = user_id
    LIMIT 1;
    
    -- Si el usuario no tiene centro asignado, retornar vac├¡o
    IF user_center_id IS NULL THEN
        RETURN;
    END IF;

    -- Obtener el total de estudiantes grupales en el centro que coinciden con los filtros
    SELECT COUNT(DISTINCT s.id) INTO total_records
    FROM students s
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    INNER JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        s.is_group_account = TRUE  -- Solo cuentas grupales
        AND cl.center_id = user_center_id
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage);

    -- Retornar el ranking de estudiantes grupales del centro
    RETURN QUERY
    SELECT 
        ROW_NUMBER() OVER (ORDER BY COALESCE(sd.total_doubloons, 0) DESC, s.username ASC) as position_rank,
        s.id as student_id,
        s.username,
        COALESCE(sd.total_doubloons, 0) as doubloons,
        cl.educational_stage,
        ct.name as center_name,
        cl.course,
        ct.province,
        total_records as total_count,
        (s.id = user_id) as is_current_user
    FROM students s
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    INNER JOIN centers ct ON cl.center_id = ct.id
    LEFT JOIN student_doubloons sd ON s.id = sd.student_id
    WHERE 
        s.is_group_account = TRUE  -- Solo cuentas grupales
        AND cl.center_id = user_center_id
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
    ORDER BY COALESCE(sd.total_doubloons, 0) DESC, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_ranking_aula_grupal"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_ranking_aula_individual"("user_id" "uuid", "filter_course" "text" DEFAULT NULL::"text", "filter_center" "text" DEFAULT NULL::"text", "filter_stage" "text" DEFAULT NULL::"text", "filter_province" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("position_rank" bigint, "student_id" "uuid", "username" "text", "display_name" "text", "doubloons" integer, "center_name" "text", "course" "text", "educational_stage" "text", "province" "text", "total_count" bigint, "is_current_user" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    user_classroom_id UUID;
    total_records BIGINT;
BEGIN
    -- Obtener el aula del usuario
    SELECT cu.classroom_id INTO user_classroom_id
    FROM classroom_users cu
    INNER JOIN students s ON cu.student_id = s.id
    WHERE s.id = user_id
    LIMIT 1;
    
    -- Si el usuario no tiene aula asignada, retornar vac├¡o
    IF user_classroom_id IS NULL THEN
        RETURN;
    END IF;

    -- Obtener el total de registros en el aula que coinciden con los filtros
    SELECT COUNT(*) INTO total_records
    FROM student_doubloons sd
    INNER JOIN students s ON sd.student_id = s.id
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    INNER JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        cu.classroom_id = user_classroom_id
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%');

    -- Retornar los datos del aula paginados con ranking
    RETURN QUERY
    SELECT 
        ROW_NUMBER() OVER (ORDER BY sd.total_doubloons DESC, s.username ASC) as position_rank,
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        sd.total_doubloons as doubloons,
        ct.name as center_name,
        cl.course,
        cl.educational_stage,
        ct.province,
        total_records as total_count,
        (s.id = user_id) as is_current_user
    FROM student_doubloons sd
    INNER JOIN students s ON sd.student_id = s.id
    INNER JOIN profiles p ON s.id = p.id
    INNER JOIN classroom_users cu ON s.id = cu.student_id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    INNER JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        cu.classroom_id = user_classroom_id
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%')
    ORDER BY sd.total_doubloons DESC, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_ranking_aula_individual"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_ranking_estudiantes_grupales"("user_id" "uuid", "filter_course" "text" DEFAULT NULL::"text", "filter_center" "text" DEFAULT NULL::"text", "filter_stage" "text" DEFAULT NULL::"text", "filter_province" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("position_rank" bigint, "student_id" "uuid", "username" "text", "name" "text", "last_name" "text", "total_doubloons" integer, "center_name" "text", "classroom_name" "text", "course" "text", "educational_stage" "text", "province" "text", "total_count" bigint, "is_current_user" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    user_center_id UUID;
    user_classroom_id UUID;
    total_records BIGINT;
BEGIN
    -- Obtener el centro y aula del usuario
    SELECT cl.center_id, cu.classroom_id INTO user_center_id, user_classroom_id
    FROM classroom_users cu
    INNER JOIN students s ON cu.student_id = s.id
    INNER JOIN classrooms cl ON cu.classroom_id = cl.id
    WHERE s.id = user_id
    LIMIT 1;
    
    -- Si el usuario no tiene centro asignado, usar filtros globales
    IF user_center_id IS NULL THEN
        user_center_id := NULL;
    END IF;

    -- Obtener el total de estudiantes grupales que coinciden con los filtros
    SELECT COUNT(DISTINCT s.id) INTO total_records
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        s.is_group_account = TRUE  -- Solo cuentas grupales
        AND (user_center_id IS NULL OR cl.center_id = user_center_id)  -- Mismo centro si est├í asignado
        AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%');

    -- Retornar el ranking de estudiantes grupales
    RETURN QUERY
    WITH student_stats AS (
        SELECT 
            s.id as student_id,
            s.username,
            p.name,
            p.last_name,
            COALESCE(sd.total_doubloons, 0) as total_doubloons,
            COALESCE(ct.name, 'Sin centro') as center_name,
            CASE 
                WHEN cl.id IS NOT NULL THEN CONCAT(cl.course, ' - ', cl.group_name)
                ELSE 'Sin aula asignada'
            END as classroom_name,
            COALESCE(cl.course, '') as course,
            COALESCE(cl.educational_stage, '') as educational_stage,
            COALESCE(ct.province, '') as province
        FROM students s
        INNER JOIN profiles p ON s.id = p.id
        LEFT JOIN student_doubloons sd ON s.id = sd.student_id
        LEFT JOIN classroom_users cu ON s.id = cu.student_id
        LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
        LEFT JOIN centers ct ON cl.center_id = ct.id
        WHERE 
            s.is_group_account = TRUE  -- Solo cuentas grupales
            AND (user_center_id IS NULL OR cl.center_id = user_center_id)  -- Mismo centro si est├í asignado
            AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
            AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
            AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
            AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%')
    )
    SELECT 
        ROW_NUMBER() OVER (ORDER BY ss.total_doubloons DESC, ss.username ASC) as position_rank,
        ss.student_id,
        ss.username,
        ss.name,
        ss.last_name,
        ss.total_doubloons,
        ss.center_name,
        ss.classroom_name,
        ss.course,
        ss.educational_stage,
        ss.province,
        total_records as total_count,
        (ss.student_id = user_id) as is_current_user
    FROM student_stats ss
    ORDER BY ss.total_doubloons DESC, ss.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_ranking_estudiantes_grupales"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_ranking_estudiantes_grupales"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) IS 'Obtiene el ranking de estudiantes con cuentas grupales (is_group_account = TRUE) filtrado por centro del usuario';



CREATE OR REPLACE FUNCTION "public"."get_ranking_libre"("filter_course" "text" DEFAULT NULL::"text", "filter_center" "text" DEFAULT NULL::"text", "filter_stage" "text" DEFAULT NULL::"text", "filter_province" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("position_rank" bigint, "student_id" "uuid", "username" "text", "display_name" "text", "doubloons" integer, "center_name" "text", "course" "text", "educational_stage" "text", "province" "text", "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records BIGINT;
BEGIN
    -- Obtener el total de registros que coinciden con los filtros
    SELECT COUNT(*) INTO total_records
    FROM student_doubloons sd
    INNER JOIN students s ON sd.student_id = s.id
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%');

    -- Retornar los datos paginados con ranking
    RETURN QUERY
    SELECT 
        ROW_NUMBER() OVER (ORDER BY sd.total_doubloons DESC, s.username ASC) as position_rank,
        s.id as student_id,
        s.username,
        COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
        sd.total_doubloons as doubloons,
        COALESCE(ct.name, 'Sin centro') as center_name,
        COALESCE(cl.course, 'Sin curso') as course,
        COALESCE(cl.educational_stage, 'Sin etapa') as educational_stage,
        COALESCE(ct.province, 'Sin provincia') as province,
        total_records as total_count
    FROM student_doubloons sd
    INNER JOIN students s ON sd.student_id = s.id
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE 
        (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
        AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
        AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
        AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%')
    ORDER BY sd.total_doubloons DESC, s.username ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_ranking_libre"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_student_accessible_adventures_with_hierarchy"("p_student_id" "uuid") RETURNS TABLE("id" "uuid", "world_id" "uuid", "name" character varying, "description" "text", "order_num" integer, "active" boolean, "created_at" timestamp with time zone, "updated_at" timestamp with time zone, "world_name" character varying, "world_description" "text", "world_order_num" integer, "access_source" character varying)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id, 
    a.world_id, 
    a.name, 
    a.description, 
    a.order_num, 
    a.active,
    a.created_at, 
    a.updated_at, 
    w.name, 
    w.description, 
    w.order_num,
    CASE 
      WHEN saa.id IS NOT NULL THEN 'individual'::VARCHAR(20)
      WHEN caa.id IS NOT NULL THEN 'classroom'::VARCHAR(20)
      ELSE 'default'::VARCHAR(20)
    END as access_source
  FROM adventures a
  JOIN worlds w ON a.world_id = w.id
  LEFT JOIN student_adventure_access saa ON a.id = saa.adventure_id AND saa.student_id = p_student_id
  LEFT JOIN classroom_users cu ON cu.student_id = p_student_id
  LEFT JOIN classroom_adventure_access caa ON a.id = caa.adventure_id AND caa.classroom_id = cu.classroom_id
  LEFT JOIN classroom_access_mode cam ON cam.classroom_id = cu.classroom_id
  WHERE a.active = true 
    AND w.active = true
    AND check_student_adventure_access_with_hierarchy(p_student_id, a.id) = true
  ORDER BY w.order_num, a.order_num;
END;
$$;


ALTER FUNCTION "public"."get_student_accessible_adventures_with_hierarchy"("p_student_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_student_adventure_access_summary"("p_student_id" "uuid") RETURNS TABLE("student_id" "uuid", "student_name" character varying, "student_email" character varying, "total_adventures" integer, "accessible_adventures" integer, "individual_rules" integer, "classroom_rules" integer, "default_access" integer, "granted_access" integer, "denied_access" integer, "summary_generated_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  WITH student_info AS (
    SELECT 
      p.id,
      (p.name || ' ' || p.last_name)::VARCHAR(255) as full_name,
      au.email
    FROM profiles p
    LEFT JOIN auth.users au ON p.id = au.id
    WHERE p.id = p_student_id
  ),
  adventure_counts AS (
    SELECT COUNT(*)::INTEGER as total_adventures
    FROM adventures a
    JOIN worlds w ON a.world_id = w.id
    WHERE a.active = true AND w.active = true
  ),
  accessible_count AS (
    SELECT COUNT(*)::INTEGER as accessible_adventures
    FROM adventures a
    JOIN worlds w ON a.world_id = w.id
    WHERE a.active = true 
      AND w.active = true
      AND check_student_adventure_access_with_hierarchy(p_student_id, a.id) = true
  ),
  individual_count AS (
    SELECT COUNT(*)::INTEGER as individual_rules
    FROM student_adventure_access saa
    WHERE saa.student_id = p_student_id
  ),
  classroom_count AS (
    SELECT COUNT(DISTINCT caa.adventure_id)::INTEGER as classroom_rules
    FROM classroom_adventure_access caa
    JOIN classroom_users cu ON caa.classroom_id = cu.classroom_id
    WHERE cu.student_id = p_student_id
  ),
  access_breakdown AS (
    SELECT 
      COUNT(CASE WHEN access_type = 'allowed' THEN 1 END)::INTEGER as granted_access,
      COUNT(CASE WHEN access_type = 'restricted' THEN 1 END)::INTEGER as denied_access
    FROM student_adventure_access saa
    WHERE saa.student_id = p_student_id
  )
  SELECT 
    si.id,
    si.full_name,
    si.email,
    ac.total_adventures,
    acc.accessible_adventures,
    ic.individual_rules,
    cc.classroom_rules,
    (acc.accessible_adventures - ic.individual_rules - cc.classroom_rules)::INTEGER as default_access,
    ab.granted_access,
    ab.denied_access,
    NOW()
  FROM student_info si
  CROSS JOIN adventure_counts ac
  CROSS JOIN accessible_count acc
  CROSS JOIN individual_count ic
  CROSS JOIN classroom_count cc
  CROSS JOIN access_breakdown ab
  WHERE si.id IS NOT NULL;
END;
$$;


ALTER FUNCTION "public"."get_student_adventure_access_summary"("p_student_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_adventure_access_summary"("p_student_id" "uuid") IS 'Genera un resumen estad├¡stico completo del acceso a aventuras de un estudiante espec├¡fico, incluyendo conteos de aventuras totales, accesibles, reglas individuales, de aula, y estad├¡sticas de acceso concedido/denegado.';



CREATE OR REPLACE FUNCTION "public"."get_student_adventure_progress"("student_id_param" "uuid", "adventure_id_param" "uuid" DEFAULT NULL::"uuid", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("adventure_id" "uuid", "adventure_name" "text", "world_name" "text", "total_attempts" integer, "completed_attempts" integer, "failed_attempts" integer, "in_progress_attempts" integer, "best_score" integer, "latest_attempt_date" timestamp with time zone, "total_questions" integer, "questions_answered" integer, "correct_answers" integer, "overall_accuracy" numeric, "total_doubloons_earned" integer, "average_attempt_duration" integer, "completion_rate" numeric, "attempts_details" "jsonb", "total_count" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records INTEGER;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Calcular total de registros
    SELECT COUNT(DISTINCT a.id)::INTEGER INTO total_records
    FROM adventures a
    INNER JOIN student_adventure_attempts saa ON a.id = saa.adventure_id
    WHERE saa.student_id = student_id_param
        AND (adventure_id_param IS NULL OR a.id = adventure_id_param);

    RETURN QUERY
    WITH adventure_attempts AS (
        SELECT 
            a.id as adventure_id,
            a.name::TEXT as adventure_name,
            w.name::TEXT as world_name,
            COUNT(saa.id)::INTEGER as total_attempts,
            COUNT(CASE WHEN saa.status = 'completed' THEN 1 END)::INTEGER as completed_attempts,
            COUNT(CASE WHEN saa.status = 'failed' THEN 1 END)::INTEGER as failed_attempts,
            COUNT(CASE WHEN saa.status = 'in_progress' THEN 1 END)::INTEGER as in_progress_attempts,
            MAX(COALESCE(saa.score, 0)) as best_score,
            MAX(saa.started_at) as latest_attempt_date,
            CASE 
                WHEN COUNT(CASE WHEN saa.completed_at IS NOT NULL AND saa.started_at IS NOT NULL THEN 1 END) > 0
                THEN AVG(EXTRACT(EPOCH FROM (saa.completed_at - saa.started_at)))::INTEGER
                ELSE NULL 
            END as average_attempt_duration
        FROM adventures a
        INNER JOIN worlds w ON a.world_id = w.id
        INNER JOIN student_adventure_attempts saa ON a.id = saa.adventure_id
        WHERE saa.student_id = student_id_param
            AND (adventure_id_param IS NULL OR a.id = adventure_id_param)
        GROUP BY a.id, a.name, w.name
    ),
    adventure_questions AS (
        SELECT 
            a.id as adventure_id,
            COUNT(DISTINCT cq.id)::INTEGER as total_questions,
            COUNT(DISTINCT CASE WHEN best_answers.question_id IS NOT NULL THEN best_answers.question_id END)::INTEGER as questions_answered,
            COUNT(CASE WHEN best_answers.is_correct = true THEN 1 END)::INTEGER as correct_answers
        FROM adventures a
        INNER JOIN challenges ch ON a.id = ch.adventure_id AND ch.active = true
        INNER JOIN challenge_questions cq ON ch.id = cq.challenge_id
        LEFT JOIN (
            -- Obtener solo UNA respuesta por pregunta: la correcta si existe, si no la m├ís reciente
            SELECT DISTINCT ON (cq_inner.id)
                cq_inner.id as question_id,
                ua_inner.is_correct,
                ua_inner.answered_at,
                ch_inner.adventure_id
            FROM challenge_questions cq_inner
            INNER JOIN challenges ch_inner ON cq_inner.challenge_id = ch_inner.id
            INNER JOIN user_answers ua_inner ON cq_inner.id = ua_inner.question_id
            WHERE ua_inner.user_id = student_id_param
                AND (adventure_id_param IS NULL OR ch_inner.adventure_id = adventure_id_param)
            ORDER BY cq_inner.id, ua_inner.is_correct DESC, ua_inner.answered_at DESC
        ) best_answers ON cq.id = best_answers.question_id AND a.id = best_answers.adventure_id
        WHERE (adventure_id_param IS NULL OR a.id = adventure_id_param)
        GROUP BY a.id
    ),
    adventure_doubloons AS (
        SELECT 
            a.id as adventure_id,
            COALESCE(SUM(sad.doubloons_earned), 0)::INTEGER as total_doubloons_earned
        FROM adventures a
        LEFT JOIN student_adventure_doubloons sad ON a.id = sad.adventure_id 
            AND sad.student_id = student_id_param
        WHERE (adventure_id_param IS NULL OR a.id = adventure_id_param)
        GROUP BY a.id
    ),
    attempts_details AS (
        SELECT 
            saa.adventure_id,
            jsonb_agg(
                jsonb_build_object(
                    'attempt_id', saa.id,
                    'attempt_number', saa.attempt_number,
                    'status', saa.status,
                    'started_at', saa.started_at,
                    'completed_at', saa.completed_at,
                    'score', saa.score,
                    'duration_seconds', 
                    CASE 
                        WHEN saa.completed_at IS NOT NULL AND saa.started_at IS NOT NULL 
                        THEN EXTRACT(EPOCH FROM (saa.completed_at - saa.started_at))::INTEGER
                        ELSE NULL 
                    END
                ) ORDER BY saa.attempt_number DESC
            ) as details
        FROM student_adventure_attempts saa
        WHERE saa.student_id = student_id_param
            AND (adventure_id_param IS NULL OR saa.adventure_id = adventure_id_param)
        GROUP BY saa.adventure_id
    )
    SELECT 
        aa.adventure_id,
        aa.adventure_name,
        aa.world_name,
        aa.total_attempts,
        aa.completed_attempts,
        aa.failed_attempts,
        aa.in_progress_attempts,
        aa.best_score,
        aa.latest_attempt_date,
        aq.total_questions,
        aq.questions_answered,
        aq.correct_answers,
        CASE 
            WHEN aq.questions_answered > 0 
            THEN ROUND((aq.correct_answers * 100.0 / aq.questions_answered), 2)
            ELSE NULL
        END as overall_accuracy,
        ad.total_doubloons_earned,
        aa.average_attempt_duration,
        CASE 
            WHEN aa.total_attempts > 0 
            THEN ROUND((aa.completed_attempts * 100.0 / aa.total_attempts), 2)
            ELSE NULL
        END as completion_rate,
        atd.details as attempts_details,
        total_records as total_count
    FROM adventure_attempts aa
    LEFT JOIN adventure_questions aq ON aa.adventure_id = aq.adventure_id
    LEFT JOIN adventure_doubloons ad ON aa.adventure_id = ad.adventure_id
    LEFT JOIN attempts_details atd ON aa.adventure_id = atd.adventure_id
    ORDER BY aa.latest_attempt_date DESC NULLS LAST
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_student_adventure_progress"("student_id_param" "uuid", "adventure_id_param" "uuid", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_adventure_progress"("student_id_param" "uuid", "adventure_id_param" "uuid", "page_size" integer, "page_offset" integer) IS 'Progreso detallado por aventura con estad├¡sticas de intentos y rendimiento';



CREATE OR REPLACE FUNCTION "public"."get_student_adventure_status_and_worlds"("p_student_id" "uuid") RETURNS TABLE("adventure_id" "uuid", "adventure_title" "text", "adventure_description" "text", "adventure_order_num" integer, "adventure_active" boolean, "adventure_block" "text", "world_id" "uuid", "world_name" "text", "world_description" "text", "world_active" boolean, "access_source" "text", "has_access" boolean, "attempts_used" integer, "attempts_total" integer, "adventure_status" "text", "world_summary" json)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$BEGIN
  RETURN QUERY
  WITH adventure_access AS (
    SELECT 
      a.id as adventure_id,
      a.name::text as adventure_title,
      a.description as adventure_description,
      a.order_num as adventure_order_num,
      a.active as adventure_active,
      a.block as adventure_block,
      w.id as world_id,
      w.name::text as world_name,
      w.description as world_description,
      w.active as world_active,
      a.created_at as adventure_created_at,
      w.created_at as world_created_at,
      CASE 
        WHEN check_student_adventure_access_with_hierarchy(p_student_id, a.id) = true THEN
          CASE
            WHEN EXISTS (
              SELECT 1 FROM student_adventure_access saa 
              WHERE saa.student_id = p_student_id AND saa.adventure_id = a.id
            ) THEN 'individual'
            WHEN EXISTS (
              SELECT 1 FROM classroom_adventure_access caa
              JOIN classroom_users cu ON caa.classroom_id = cu.classroom_id
              WHERE cu.student_id = p_student_id AND caa.adventure_id = a.id
            ) THEN 'classroom'
            ELSE 'default'
          END
        ELSE 'blocked'
      END as access_source,
      check_student_adventure_access_with_hierarchy(p_student_id, a.id) as has_access
    FROM adventures a
    JOIN worlds w ON a.world_id = w.id
    WHERE a.active = true AND w.active = true
  ),
  attempt_counts AS (
    SELECT
      aa.adventure_id,
      COALESCE(ac.max_attempts, NULL) as max_attempts,
      COALESCE(COUNT(saa.id), 0)::INTEGER AS total_attempts,
      COUNT(saa.id) FILTER (WHERE saa.status = 'completed')::INTEGER AS completed_attempts
    FROM adventure_access aa
    LEFT JOIN adventure_config ac ON aa.adventure_id = ac.adventure_id
    LEFT JOIN student_adventure_attempts saa ON aa.adventure_id = saa.adventure_id AND saa.student_id = p_student_id
    GROUP BY aa.adventure_id, ac.max_attempts
  ),  progress_data AS (
    SELECT
      aa.adventure_id,
      ac.max_attempts AS attempts_total, -- Mantener NULL si es ilimitado
      ac.total_attempts::INTEGER AS attempts_used,
      CASE
        WHEN ac.completed_attempts > 0 THEN 'completed'
        WHEN ac.total_attempts > 0 THEN 'in_progress'
        WHEN aa.has_access = true THEN 'not_started'
        ELSE 'blocked'
      END AS adventure_status
    FROM adventure_access aa
    JOIN attempt_counts ac ON aa.adventure_id = ac.adventure_id
  ),
  world_summary_cte AS (
    SELECT
      aa.world_id,
      aa.world_name,
      COUNT(*)::INTEGER AS total_adventures,
      SUM(CASE WHEN pd.adventure_status = 'completed' THEN 1 ELSE 0 END)::INTEGER AS completed_adventures,
      CASE
        WHEN COUNT(*) FILTER (WHERE pd.adventure_status = 'completed') = COUNT(*) THEN 'completed'
        WHEN COUNT(*) FILTER (WHERE pd.adventure_status IN ('completed', 'in_progress')) > 0 THEN 'in_progress'
        WHEN COUNT(*) FILTER (WHERE pd.adventure_status = 'not_started') > 0 THEN 'not_started'
        ELSE 'blocked'
      END AS world_status
    FROM adventure_access aa
    JOIN progress_data pd ON aa.adventure_id = pd.adventure_id
    GROUP BY aa.world_id, aa.world_name
  )
  SELECT
    aa.adventure_id,
    aa.adventure_title,
    aa.adventure_description,
    aa.adventure_order_num,
    aa.adventure_active,
    aa.adventure_block,
    aa.world_id,
    aa.world_name,
    aa.world_description,
    aa.world_active,
    aa.access_source,
    aa.has_access,
    pd.attempts_used,
    pd.attempts_total,
    pd.adventure_status,
    json_build_object(
      'world_id', ws.world_id,
      'world_name', ws.world_name,
      'total_adventures', ws.total_adventures,
      'completed_adventures', ws.completed_adventures,
      'world_status', ws.world_status
    ) AS world_summary
  FROM adventure_access aa
  JOIN progress_data pd ON aa.adventure_id = pd.adventure_id
  JOIN world_summary_cte ws ON aa.world_id = ws.world_id
  ORDER BY aa.world_name, aa.adventure_order_num;
END;$$;


ALTER FUNCTION "public"."get_student_adventure_status_and_worlds"("p_student_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_student_attempt_analysis"("attempt_id_param" "uuid") RETURNS TABLE("attempt_id" "uuid", "student_id" "uuid", "student_username" "text", "student_display_name" "text", "adventure_id" "uuid", "adventure_name" "text", "attempt_number" integer, "attempt_status" "text", "started_at" timestamp with time zone, "completed_at" timestamp with time zone, "duration_seconds" integer, "final_score" integer, "total_questions" integer, "questions_answered" integer, "correct_answers" integer, "incorrect_answers" integer, "accuracy_percentage" numeric, "challenges_completed" integer, "total_challenges" integer, "doubloons_earned" integer, "question_details" "jsonb")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    RETURN QUERY
    WITH attempt_info AS (
        SELECT 
            saa.id,
            saa.student_id,
            saa.adventure_id,
            saa.attempt_number,
            saa.status,
            saa.started_at,
            saa.completed_at,
            saa.score,
            s.username,
            COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
            a.name::TEXT as adventure_name
        FROM student_adventure_attempts saa
        INNER JOIN students s ON saa.student_id = s.id
        INNER JOIN profiles p ON s.id = p.id
        INNER JOIN adventures a ON saa.adventure_id = a.id
        WHERE saa.id = attempt_id_param
    ),
    question_stats AS (
        SELECT 
            COUNT(DISTINCT cq.id)::INTEGER as total_questions,
            COUNT(DISTINCT ua.question_id)::INTEGER as questions_answered,
            COUNT(DISTINCT CASE WHEN ua.is_correct = true THEN ua.question_id END)::INTEGER as correct_answers,
            COUNT(DISTINCT CASE WHEN ua.is_correct = false AND ua.question_id NOT IN (
                SELECT DISTINCT ua_correct.question_id 
                FROM user_answers ua_correct 
                WHERE ua_correct.attempt_id = attempt_id_param 
                AND ua_correct.is_correct = true
            ) THEN ua.question_id END)::INTEGER as incorrect_answers,
            COUNT(DISTINCT ch.id)::INTEGER as challenges_with_responses
        FROM user_answers ua
        INNER JOIN challenge_questions cq ON ua.question_id = cq.id
        INNER JOIN challenges ch ON cq.challenge_id = ch.id
        INNER JOIN adventures a ON ch.adventure_id = a.id
        INNER JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
        WHERE saa.id = attempt_id_param
    ),
    adventure_stats AS (
        SELECT COUNT(DISTINCT ch.id)::INTEGER as total_challenges
        FROM challenges ch
        INNER JOIN adventures a ON ch.adventure_id = a.id
        INNER JOIN student_adventure_attempts saa ON a.id = saa.adventure_id
        WHERE saa.id = attempt_id_param AND ch.active = true
    ),
    doubloons_info AS (
        SELECT COALESCE(sad.doubloons_earned, 0) as doubloons_earned
        FROM student_adventure_doubloons sad
        WHERE sad.attempt_id = attempt_id_param
    ),
    question_details AS (
        SELECT 
            jsonb_agg(
                jsonb_build_object(
                    'question_id', cq.id,
                    'question_text', cq.question,
                    'question_type', cq.question_type,
                    'challenge_name', ch.name,
                    'order_num', cq.order_num,
                    'user_answer_id', ua.id,
                    'selected_option_text', COALESCE(
                        (
                            SELECT string_agg(ao_inner.option_text, ', ')
                            FROM answer_options ao_inner
                            WHERE ao_inner.id::TEXT = ANY(
                                SELECT jsonb_array_elements_text(ua.selected_option_id)
                                WHERE ua.selected_option_id IS NOT NULL
                            )
                        ), ''
                    ),
                    'answer_text', ua.answer_text,
                    'is_correct', ua.is_correct,
                    'answered_at', ua.answered_at,
                    'element_id', ua.element_id
                ) ORDER BY ch.order_num, cq.order_num
            ) as details
        FROM user_answers ua
        INNER JOIN challenge_questions cq ON ua.question_id = cq.id
        INNER JOIN challenges ch ON cq.challenge_id = ch.id
        WHERE ua.attempt_id = attempt_id_param
    )
    SELECT 
        ai.id,
        ai.student_id,
        ai.username,
        ai.display_name,
        ai.adventure_id,
        ai.adventure_name,
        ai.attempt_number,
        ai.status::TEXT,
        ai.started_at,
        ai.completed_at,
        CASE 
            WHEN ai.completed_at IS NOT NULL AND ai.started_at IS NOT NULL 
            THEN EXTRACT(EPOCH FROM (ai.completed_at - ai.started_at))::INTEGER
            ELSE NULL 
        END as duration_seconds,
        ai.score as final_score,
        qs.total_questions,
        qs.questions_answered,
        qs.correct_answers,
        qs.incorrect_answers,
        CASE 
            WHEN qs.questions_answered > 0 
            THEN ROUND((qs.correct_answers * 100.0 / qs.questions_answered), 2)
            ELSE 0.00 
        END as accuracy_percentage,
        qs.challenges_with_responses as challenges_completed,
        ast.total_challenges,
        COALESCE(di.doubloons_earned, 0) as doubloons_earned,
        COALESCE(qd.details, '[]'::jsonb) as question_details
    FROM attempt_info ai
    CROSS JOIN question_stats qs
    CROSS JOIN adventure_stats ast
    LEFT JOIN doubloons_info di ON true
    LEFT JOIN question_details qd ON true;
END;
$$;


ALTER FUNCTION "public"."get_student_attempt_analysis"("attempt_id_param" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_attempt_analysis"("attempt_id_param" "uuid") IS 'An├ílisis completo de un intento espec├¡fico incluyendo todas las m├®tricas de rendimiento';



CREATE OR REPLACE FUNCTION "public"."get_student_attempt_status"("p_student_id" "uuid", "p_adventure_id" "uuid") RETURNS TABLE("has_access" boolean, "max_attempts" integer, "attempts_used" integer, "attempts_completed" integer, "current_attempt_id" "uuid", "can_start_new_attempt" boolean, "last_score" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_max_attempts INTEGER;
  v_attempts_used INTEGER;
  v_attempts_completed INTEGER;
  v_current_attempt_id UUID;
  v_last_score INTEGER;
  v_has_access BOOLEAN;
BEGIN
  -- Verificar acceso
  v_has_access := check_student_adventure_access_with_hierarchy(p_student_id, p_adventure_id);

  IF NOT v_has_access THEN
    RETURN QUERY SELECT false, 0, 0, 0, NULL::UUID, false, NULL::INTEGER;
    RETURN;
  END IF;

  -- Obtener configuraci├│n
  SELECT ac.max_attempts INTO v_max_attempts
  FROM adventure_config ac
  WHERE ac.adventure_id = p_adventure_id;

  -- Contar intentos
  SELECT 
    COUNT(*)::INTEGER,
    COUNT(*) FILTER (WHERE status = 'completed')::INTEGER
  INTO v_attempts_used, v_attempts_completed
  FROM student_adventure_attempts saa
  WHERE saa.student_id = p_student_id AND saa.adventure_id = p_adventure_id;

  -- Buscar intento en progreso
  SELECT id INTO v_current_attempt_id
  FROM student_adventure_attempts saa
  WHERE saa.student_id = p_student_id 
  AND saa.adventure_id = p_adventure_id 
  AND saa.status = 'in_progress'
  ORDER BY saa.started_at DESC
  LIMIT 1;

  -- Obtener ├║ltima puntuaci├│n
  SELECT score INTO v_last_score
  FROM student_adventure_attempts saa
  WHERE saa.student_id = p_student_id 
  AND saa.adventure_id = p_adventure_id 
  AND saa.status = 'completed'
  ORDER BY saa.completed_at DESC
  LIMIT 1;

  RETURN QUERY SELECT 
    v_has_access,
    v_max_attempts,
    COALESCE(v_attempts_used, 0),
    COALESCE(v_attempts_completed, 0),
    v_current_attempt_id,
    (v_max_attempts IS NULL OR COALESCE(v_attempts_used, 0) < v_max_attempts) AND v_current_attempt_id IS NULL,
    v_last_score;
END;
$$;


ALTER FUNCTION "public"."get_student_attempt_status"("p_student_id" "uuid", "p_adventure_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_attempt_status"("p_student_id" "uuid", "p_adventure_id" "uuid") IS 'Obtiene el estado actual de intentos de un estudiante en una aventura espec├¡fica';



CREATE OR REPLACE FUNCTION "public"."get_student_attempts_optimized"("student_id_param" "uuid", "adventure_id_param" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("attempt_id" "uuid", "student_id" "uuid", "student_username" "text", "student_display_name" "text", "adventure_id" "uuid", "adventure_name" character varying, "attempt_number" integer, "attempt_status" character varying, "started_at" timestamp with time zone, "completed_at" timestamp with time zone, "duration_seconds" integer, "final_score" integer, "total_questions" integer, "questions_answered" integer, "correct_answers" integer, "incorrect_answers" integer, "accuracy_percentage" numeric, "challenges_completed" integer, "total_challenges" integer, "doubloons_earned" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Validar que student_id_param no sea NULL
    IF student_id_param IS NULL THEN
        RAISE EXCEPTION 'student_id_param no puede ser NULL';
    END IF;

    RETURN QUERY
    WITH attempt_base AS (
        SELECT 
            saa.id as attempt_id,
            saa.student_id,
            saa.adventure_id,
            saa.attempt_number,
            saa.status as attempt_status, -- Mantenemos el tipo original
            saa.started_at,
            saa.completed_at,
            saa.score as final_score,
            s.username as student_username,
            CONCAT(p.name, ' ', p.last_name) as student_display_name,
            a.name as adventure_name, -- Mantenemos el tipo original
            CASE 
                WHEN saa.completed_at IS NOT NULL AND saa.started_at IS NOT NULL
                THEN EXTRACT(EPOCH FROM (saa.completed_at - saa.started_at))::INTEGER
                ELSE NULL
            END as duration_seconds
        FROM student_adventure_attempts saa
        INNER JOIN students s ON s.id = saa.student_id
        INNER JOIN profiles p ON p.id = s.id
        INNER JOIN adventures a ON a.id = saa.adventure_id
        WHERE saa.student_id = student_id_param
            AND (adventure_id_param IS NULL OR saa.adventure_id = adventure_id_param)
    ),
    question_stats AS (
        SELECT 
            ab.attempt_id,
            COUNT(DISTINCT cq.id)::INTEGER as total_questions,
            COUNT(DISTINCT ua.question_id)::INTEGER as questions_answered,
            COUNT(DISTINCT CASE WHEN ua.is_correct = true THEN ua.question_id END)::INTEGER as correct_answers,
            COUNT(DISTINCT CASE WHEN ua.is_correct = false THEN ua.question_id END)::INTEGER as incorrect_answers,
            CASE 
                WHEN COUNT(DISTINCT ua.question_id) > 0 
                THEN ROUND((COUNT(DISTINCT CASE WHEN ua.is_correct = true THEN ua.question_id END) * 100.0 / COUNT(DISTINCT ua.question_id)), 2)
                ELSE 0
            END as accuracy_percentage
        FROM attempt_base ab
        INNER JOIN challenges ch ON ch.adventure_id = ab.adventure_id AND ch.active = true
        INNER JOIN challenge_questions cq ON cq.challenge_id = ch.id
        LEFT JOIN user_answers ua ON ua.question_id = cq.id 
            AND ua.user_id = ab.student_id 
            AND ua.attempt_id = ab.attempt_id
        GROUP BY ab.attempt_id
    ),
    challenge_stats AS (
        SELECT 
            ab.attempt_id,
            COUNT(DISTINCT ch.id)::INTEGER as total_challenges,
            COUNT(DISTINCT CASE 
                WHEN EXISTS (
                    SELECT 1 FROM challenge_questions cq 
                    INNER JOIN user_answers ua ON ua.question_id = cq.id 
                    WHERE cq.challenge_id = ch.id 
                        AND ua.user_id = ab.student_id 
                        AND ua.attempt_id = ab.attempt_id
                ) THEN ch.id 
                ELSE NULL 
            END)::INTEGER as challenges_completed
        FROM attempt_base ab
        INNER JOIN challenges ch ON ch.adventure_id = ab.adventure_id AND ch.active = true
        GROUP BY ab.attempt_id
    ),
    doubloons_stats AS (
        SELECT 
            ab.attempt_id,
            COALESCE(SUM(DISTINCT sad.doubloons_earned), 0)::INTEGER as doubloons_earned
        FROM attempt_base ab
        LEFT JOIN student_adventure_doubloons sad ON sad.student_id = ab.student_id
            AND sad.adventure_id = ab.adventure_id
            AND sad.attempt_id = ab.attempt_id
        GROUP BY ab.attempt_id
    )
    SELECT 
        ab.attempt_id,
        ab.student_id,
        ab.student_username,
        ab.student_display_name,
        ab.adventure_id,
        ab.adventure_name,
        ab.attempt_number,
        ab.attempt_status,
        ab.started_at,
        ab.completed_at,
        ab.duration_seconds,
        ab.final_score,
        COALESCE(qs.total_questions, 0) as total_questions,
        COALESCE(qs.questions_answered, 0) as questions_answered,
        COALESCE(qs.correct_answers, 0) as correct_answers,
        COALESCE(qs.incorrect_answers, 0) as incorrect_answers,
        COALESCE(qs.accuracy_percentage, 0) as accuracy_percentage,
        COALESCE(cs.challenges_completed, 0) as challenges_completed,
        COALESCE(cs.total_challenges, 0) as total_challenges,
        COALESCE(ds.doubloons_earned, 0) as doubloons_earned
    FROM attempt_base ab
    LEFT JOIN question_stats qs ON qs.attempt_id = ab.attempt_id
    LEFT JOIN challenge_stats cs ON cs.attempt_id = ab.attempt_id
    LEFT JOIN doubloons_stats ds ON ds.attempt_id = ab.attempt_id
    ORDER BY ab.started_at DESC;
END;
$$;


ALTER FUNCTION "public"."get_student_attempts_optimized"("student_id_param" "uuid", "adventure_id_param" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_attempts_optimized"("student_id_param" "uuid", "adventure_id_param" "uuid") IS 'Funci├│n optimizada que obtiene todos los intentos de un estudiante con m├®tricas completas en una sola consulta, eliminando el problema N+1. 

CORRECCIONES APLICADAS:
- L├│gica de retos completados mejorada usando EXISTS para verificaci├│n precisa
- Uso de SUM(DISTINCT) para evitar duplicaci├│n de doblones
- Tipos de datos corregidos seg├║n schema de BD
- C├ílculo de precisi├│n consistente con otras funciones del sistema';



CREATE OR REPLACE FUNCTION "public"."get_student_challenge_performance"("student_id_param" "uuid", "challenge_id_param" "uuid" DEFAULT NULL::"uuid", "adventure_id_param" "uuid" DEFAULT NULL::"uuid", "mechanic_type_filter" "text" DEFAULT NULL::"text", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("challenge_id" "uuid", "challenge_name" "text", "adventure_name" "text", "world_name" "text", "mechanic_type" "text", "total_questions" integer, "questions_answered" integer, "correct_answers" integer, "accuracy_percentage" numeric, "total_responses" integer, "average_response_time" integer, "best_attempt_score" integer, "times_attempted" integer, "first_attempt_date" timestamp with time zone, "last_attempt_date" timestamp with time zone, "questions_breakdown" "jsonb", "total_count" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records INTEGER;
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Calcular total de registros
    SELECT COUNT(DISTINCT ch.id)::INTEGER INTO total_records
    FROM challenges ch
    INNER JOIN adventures a ON ch.adventure_id = a.id
    INNER JOIN worlds w ON a.world_id = w.id
    INNER JOIN mechanic_types mt ON ch.mechanic_type_id = mt.id
    INNER JOIN user_answers ua ON ua.user_id = student_id_param
    INNER JOIN challenge_questions cq ON ua.question_id = cq.id AND cq.challenge_id = ch.id
    WHERE (challenge_id_param IS NULL OR ch.id = challenge_id_param)
        AND (adventure_id_param IS NULL OR a.id = adventure_id_param)
        AND (mechanic_type_filter IS NULL OR mt.name = mechanic_type_filter);

    RETURN QUERY
    WITH challenge_stats AS (
        SELECT 
            ch.id as challenge_id,
            ch.name::TEXT as challenge_name,
            a.name::TEXT as adventure_name,
            w.name::TEXT as world_name,
            mt.name::TEXT as mechanic_type,
            COUNT(DISTINCT cq.id)::INTEGER as total_questions,
            COUNT(DISTINCT ua.question_id)::INTEGER as questions_answered,
            COUNT(DISTINCT CASE WHEN ua.is_correct = true THEN ua.question_id END)::INTEGER as correct_answers,
            COUNT(ua.id)::INTEGER as total_responses,
            CASE 
                WHEN COUNT(CASE WHEN ua.answered_at IS NOT NULL THEN 1 END) > 0
                THEN AVG(
                    CASE 
                        WHEN ua.answered_at IS NOT NULL AND saa.started_at IS NOT NULL 
                        THEN EXTRACT(EPOCH FROM (ua.answered_at - saa.started_at))
                        ELSE NULL 
                    END
                )::INTEGER
                ELSE NULL 
            END as average_response_time,
            COUNT(DISTINCT saa.id)::INTEGER as times_attempted,
            MIN(saa.started_at) as first_attempt_date,
            MAX(saa.started_at) as last_attempt_date,
            MAX(COALESCE(saa.score, 0)) as best_attempt_score
        FROM challenges ch
        INNER JOIN adventures a ON ch.adventure_id = a.id
        INNER JOIN worlds w ON a.world_id = w.id
        INNER JOIN mechanic_types mt ON ch.mechanic_type_id = mt.id
        LEFT JOIN challenge_questions cq ON ch.id = cq.challenge_id
        LEFT JOIN user_answers ua ON cq.id = ua.question_id AND ua.user_id = student_id_param
        LEFT JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
        WHERE (challenge_id_param IS NULL OR ch.id = challenge_id_param)
            AND (adventure_id_param IS NULL OR a.id = adventure_id_param)
            AND (mechanic_type_filter IS NULL OR mt.name = mechanic_type_filter)
            AND ch.active = true
        GROUP BY ch.id, ch.name, a.name, w.name, mt.name
        HAVING COUNT(ua.id) > 0  -- Solo retos con al menos una respuesta
    ),
    questions_breakdown AS (
        SELECT 
            ch.id as challenge_id,
            jsonb_agg(
                jsonb_build_object(
                    'question_id', cq.id,
                    'question_text', cq.question,
                    'question_type', cq.question_type,
                    'order_num', cq.order_num,
                    'responses_count', COALESCE(q_stats.responses_count, 0),
                    'correct_responses', COALESCE(q_stats.correct_responses, 0),
                    'accuracy', COALESCE(q_stats.accuracy, 0.00),
                    'last_answered', q_stats.last_answered
                ) ORDER BY cq.order_num
            ) as breakdown
        FROM challenges ch
        INNER JOIN challenge_questions cq ON ch.id = cq.challenge_id
        LEFT JOIN (
            SELECT 
                ua.question_id,
                COUNT(ua.id)::INTEGER as responses_count,
                COUNT(CASE WHEN ua.is_correct = true THEN 1 END)::INTEGER as correct_responses,
                -- Accuracy por pregunta: ┬┐la ├║ltima respuesta fue correcta?
                CASE 
                    WHEN COUNT(ua.id) > 0 THEN
                        CASE 
                            WHEN MAX(CASE WHEN ua.is_correct THEN 1 ELSE 0 END) = 1 
                            THEN 100.00
                            ELSE 0.00
                        END
                    ELSE 0.00 
                END as accuracy,
                MAX(ua.answered_at) as last_answered
            FROM user_answers ua
            INNER JOIN challenge_questions cq_filter ON ua.question_id = cq_filter.id
            INNER JOIN challenges ch_filter ON cq_filter.challenge_id = ch_filter.id
            WHERE ua.user_id = student_id_param
                AND (challenge_id_param IS NULL OR ch_filter.id = challenge_id_param)
                AND (adventure_id_param IS NULL OR ch_filter.adventure_id = adventure_id_param)
            GROUP BY ua.question_id
        ) q_stats ON cq.id = q_stats.question_id
        WHERE (challenge_id_param IS NULL OR ch.id = challenge_id_param)
            AND (adventure_id_param IS NULL OR ch.adventure_id = adventure_id_param)
        GROUP BY ch.id
    )
    SELECT 
        cs.challenge_id,
        cs.challenge_name,
        cs.adventure_name,
        cs.world_name,
        cs.mechanic_type,
        cs.total_questions,
        cs.questions_answered,
        cs.correct_answers,
        CASE 
            WHEN cs.questions_answered > 0 
            THEN ROUND((cs.correct_answers * 100.0 / cs.questions_answered), 2)
            ELSE 0.00 
        END as accuracy_percentage,
        cs.total_responses,
        cs.average_response_time,
        cs.best_attempt_score,
        cs.times_attempted,
        cs.first_attempt_date,
        cs.last_attempt_date,
        COALESCE(qb.breakdown, '[]'::jsonb) as questions_breakdown,
        total_records as total_count
    FROM challenge_stats cs
    LEFT JOIN questions_breakdown qb ON cs.challenge_id = qb.challenge_id
    ORDER BY cs.last_attempt_date DESC NULLS LAST
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_student_challenge_performance"("student_id_param" "uuid", "challenge_id_param" "uuid", "adventure_id_param" "uuid", "mechanic_type_filter" "text", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_challenge_performance"("student_id_param" "uuid", "challenge_id_param" "uuid", "adventure_id_param" "uuid", "mechanic_type_filter" "text", "page_size" integer, "page_offset" integer) IS 'Rendimiento detallado por reto/challenge con desglose por preguntas';



CREATE OR REPLACE FUNCTION "public"."get_student_comparative_analysis"("student_id_param" "uuid", "comparison_scope" "text" DEFAULT 'classroom'::"text", "adventure_id_param" "uuid" DEFAULT NULL::"uuid") RETURNS TABLE("student_id" "uuid", "student_username" "text", "student_display_name" "text", "comparison_scope_name" "text", "total_peers" integer, "student_rank" integer, "student_percentile" numeric, "student_accuracy" numeric, "peer_avg_accuracy" numeric, "accuracy_vs_peers" "text", "student_doubloons" integer, "peer_avg_doubloons" numeric, "doubloons_vs_peers" "text", "student_response_time" integer, "peer_avg_response_time" integer, "response_time_vs_peers" "text", "strengths_vs_peers" "text"[], "improvement_areas" "text"[], "peer_comparison_details" "jsonb")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Validaci├│n de par├ímetros de entrada
    IF comparison_scope NOT IN ('classroom', 'center', 'global') THEN
        RAISE EXCEPTION 'comparison_scope debe ser: classroom, center, o global';
    END IF;

    RETURN QUERY
    WITH student_info AS (
        SELECT 
            s.id,
            s.username,
            COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name,
            cl.id as classroom_id,
            cl.group_name as classroom_name,
            ct.id as center_id,
            ct.name as center_name
        FROM students s
        INNER JOIN profiles p ON s.id = p.id
        LEFT JOIN classroom_users cu ON s.id = cu.student_id
        LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
        LEFT JOIN centers ct ON cl.center_id = ct.id
        WHERE s.id = student_id_param
    ),
    peer_group AS (
        SELECT DISTINCT s2.id as peer_id
        FROM students s2
        INNER JOIN classroom_users cu2 ON s2.id = cu2.student_id
        INNER JOIN classrooms cl2 ON cu2.classroom_id = cl2.id
        INNER JOIN centers ct2 ON cl2.center_id = ct2.id,
        student_info si
        WHERE 
            CASE 
                WHEN comparison_scope = 'classroom' THEN cl2.id = si.classroom_id
                WHEN comparison_scope = 'center' THEN ct2.id = si.center_id
                ELSE true  -- global
            END
            AND s2.id != student_id_param
    ),
    student_stats AS (
        SELECT 
            -- Usar metodolog├¡a consistente: una respuesta por pregunta (la mejor/m├ís reciente)
            COUNT(DISTINCT best_answers.question_id)::INTEGER as total_questions_attempted,
            COUNT(CASE WHEN best_answers.is_correct = true THEN 1 END)::INTEGER as correct_responses,
            CASE 
                WHEN COUNT(DISTINCT best_answers.question_id) > 0 
                THEN ROUND((COUNT(CASE WHEN best_answers.is_correct = true THEN 1 END) * 100.0 / COUNT(DISTINCT best_answers.question_id)), 2)
                ELSE 0.00 
            END as accuracy,
            COALESCE(AVG(best_answers.response_time_seconds)::INTEGER, 0) as avg_response_time,
            (SELECT COALESCE(sd.total_doubloons, 0) FROM student_doubloons sd WHERE sd.student_id = student_id_param) as total_doubloons
        FROM (
            -- Obtener una respuesta por pregunta: la correcta si existe, si no la m├ís reciente
            SELECT DISTINCT ON (cq.id)
                cq.id as question_id,
                ua.is_correct,
                ua.answered_at,
                CASE 
                    WHEN ua.answered_at IS NOT NULL AND saa.started_at IS NOT NULL 
                    THEN EXTRACT(EPOCH FROM (ua.answered_at - saa.started_at))
                    ELSE NULL 
                END as response_time_seconds
            FROM user_answers ua
            INNER JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
            INNER JOIN challenge_questions cq ON ua.question_id = cq.id
            INNER JOIN challenges ch ON cq.challenge_id = ch.id
            WHERE ua.user_id = student_id_param
                AND (adventure_id_param IS NULL OR ch.adventure_id = adventure_id_param)
            ORDER BY cq.id, ua.is_correct DESC, ua.answered_at DESC
        ) best_answers
    ),
    peer_stats AS (
        SELECT 
            COUNT(DISTINCT pg.peer_id)::INTEGER as total_peers,
            COALESCE(AVG(CASE 
                WHEN peer_responses.total_questions > 0 
                THEN (peer_responses.correct_responses * 100.0 / peer_responses.total_questions)
                ELSE NULL 
            END), 0.00) as avg_peer_accuracy,
            COALESCE(AVG(peer_responses.avg_response_time), 0) as avg_peer_response_time,
            COALESCE(AVG(peer_doubloons.total_doubloons), 0) as avg_peer_doubloons
        FROM peer_group pg
        LEFT JOIN (
            SELECT 
                best_peer_answers.user_id,
                COUNT(DISTINCT best_peer_answers.question_id)::INTEGER as total_questions,
                COUNT(CASE WHEN best_peer_answers.is_correct = true THEN 1 END)::INTEGER as correct_responses,
                AVG(best_peer_answers.response_time_seconds) as avg_response_time
            FROM (
                -- Aplicar misma metodolog├¡a a peers: una respuesta por pregunta
                SELECT DISTINCT ON (ua.user_id, cq.id)
                    ua.user_id,
                    cq.id as question_id,
                    ua.is_correct,
                    CASE 
                        WHEN ua.answered_at IS NOT NULL AND saa.started_at IS NOT NULL 
                        THEN EXTRACT(EPOCH FROM (ua.answered_at - saa.started_at))
                        ELSE NULL 
                    END as response_time_seconds
                FROM user_answers ua
                INNER JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
                INNER JOIN challenge_questions cq ON ua.question_id = cq.id
                INNER JOIN challenges ch ON cq.challenge_id = ch.id
                WHERE (adventure_id_param IS NULL OR ch.adventure_id = adventure_id_param)
                ORDER BY ua.user_id, cq.id, ua.is_correct DESC, ua.answered_at DESC
            ) best_peer_answers
            GROUP BY best_peer_answers.user_id
        ) peer_responses ON pg.peer_id = peer_responses.user_id
        LEFT JOIN (
            SELECT sd.student_id, COALESCE(sd.total_doubloons, 0) as total_doubloons
            FROM student_doubloons sd
        ) peer_doubloons ON pg.peer_id = peer_doubloons.student_id
    ),
    ranking_info AS (
        SELECT 
            RANK() OVER (ORDER BY 
                CASE 
                    WHEN peer_ranking.total_questions > 0 
                    THEN (peer_ranking.correct_responses * 100.0 / peer_ranking.total_questions)
                    ELSE 0.00 
                END DESC,
                peer_ranking.total_doubloons DESC,
                peer_ranking.user_id -- Desempate determin├¡stico
            )::INTEGER as student_rank,
            peer_ranking.user_id
        FROM (
            SELECT 
                final_ranking.user_id,
                final_ranking.total_questions,
                final_ranking.correct_responses,
                (SELECT COALESCE(sd.total_doubloons, 0) FROM student_doubloons sd WHERE sd.student_id = final_ranking.user_id) as total_doubloons
            FROM (
                SELECT 
                    best_ranking_answers.user_id,
                    COUNT(DISTINCT best_ranking_answers.question_id)::INTEGER as total_questions,
                    COUNT(CASE WHEN best_ranking_answers.is_correct = true THEN 1 END)::INTEGER as correct_responses
                FROM (
                    SELECT DISTINCT ON (ua.user_id, cq.id)
                        ua.user_id,
                        cq.id as question_id,
                        ua.is_correct
                    FROM user_answers ua
                    INNER JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
                    INNER JOIN challenge_questions cq ON ua.question_id = cq.id
                    INNER JOIN challenges ch ON cq.challenge_id = ch.id
                    WHERE ua.user_id IN (
                        SELECT peer_id FROM peer_group
                        UNION ALL
                        SELECT student_id_param
                    )
                        AND (adventure_id_param IS NULL OR ch.adventure_id = adventure_id_param)
                    ORDER BY ua.user_id, cq.id, ua.is_correct DESC, ua.answered_at DESC
                ) best_ranking_answers
                GROUP BY best_ranking_answers.user_id
            ) final_ranking
        ) peer_ranking
    ),
    comparison_analysis AS (
        SELECT 
            -- Manejo robusto de NULL values en comparaciones
            CASE 
                WHEN ps.avg_peer_accuracy IS NULL OR ps.avg_peer_accuracy = 0 THEN 'No Comparison Data'
                WHEN ss.accuracy > ps.avg_peer_accuracy + 15 THEN 'Significantly Above Average'
                WHEN ss.accuracy > ps.avg_peer_accuracy + 7.5 THEN 'Above Average'
                WHEN ss.accuracy >= ps.avg_peer_accuracy - 7.5 THEN 'Average'
                WHEN ss.accuracy >= ps.avg_peer_accuracy - 15 THEN 'Below Average'
                ELSE 'Significantly Below Average'
            END as accuracy_comparison,
            CASE 
                WHEN ps.avg_peer_doubloons IS NULL OR ps.avg_peer_doubloons = 0 THEN 'No Comparison Data'
                WHEN ss.total_doubloons > ps.avg_peer_doubloons + (GREATEST(ps.avg_peer_doubloons * 0.25, 100)) THEN 'Significantly Above Average'
                WHEN ss.total_doubloons > ps.avg_peer_doubloons + (GREATEST(ps.avg_peer_doubloons * 0.15, 50)) THEN 'Above Average'
                WHEN ss.total_doubloons >= ps.avg_peer_doubloons - (GREATEST(ps.avg_peer_doubloons * 0.15, 50)) THEN 'Average'
                WHEN ss.total_doubloons >= ps.avg_peer_doubloons - (GREATEST(ps.avg_peer_doubloons * 0.25, 100)) THEN 'Below Average'
                ELSE 'Significantly Below Average'
            END as doubloons_comparison,
            CASE 
                WHEN ps.avg_peer_response_time IS NULL OR ps.avg_peer_response_time = 0 THEN 'No Comparison Data'
                WHEN ss.avg_response_time < ps.avg_peer_response_time * 0.75 THEN 'Much Faster'
                WHEN ss.avg_response_time < ps.avg_peer_response_time * 0.9 THEN 'Faster'
                WHEN ss.avg_response_time <= ps.avg_peer_response_time * 1.1 THEN 'Average'
                WHEN ss.avg_response_time <= ps.avg_peer_response_time * 1.25 THEN 'Slower'
                ELSE 'Much Slower'
            END as response_time_comparison
        FROM student_stats ss
        CROSS JOIN peer_stats ps
    ),
    strengths_analysis AS (
        SELECT 
            ARRAY(
                SELECT strength
                FROM unnest(ARRAY[
                    CASE WHEN ss.accuracy > COALESCE(ps.avg_peer_accuracy, 0) + 15 THEN 'High Accuracy' END,
                    CASE WHEN ss.total_doubloons > COALESCE(ps.avg_peer_doubloons, 0) * 1.25 THEN 'High Achievement' END,
                    CASE WHEN ss.avg_response_time < COALESCE(ps.avg_peer_response_time, 999999) * 0.75 AND ps.avg_peer_response_time > 0 THEN 'Quick Responses' END,
                    CASE WHEN ss.total_questions_attempted > 50 THEN 'High Activity' END,
                    CASE WHEN ss.accuracy >= 90 THEN 'Excellent Performance' END
                ]) AS strength
                WHERE strength IS NOT NULL
            ) as strengths_list,
            ARRAY(
                SELECT improvement_area
                FROM unnest(ARRAY[
                    CASE WHEN ss.accuracy < COALESCE(ps.avg_peer_accuracy, 100) - 15 AND ps.avg_peer_accuracy > 0 THEN 'Accuracy Improvement Needed' END,
                    CASE WHEN ss.total_doubloons < COALESCE(ps.avg_peer_doubloons, 999999) * 0.75 AND ps.avg_peer_doubloons > 0 THEN 'Achievement Focus Needed' END,
                    CASE WHEN ss.avg_response_time > COALESCE(ps.avg_peer_response_time, 0) * 1.25 AND ps.avg_peer_response_time > 0 THEN 'Response Time Improvement' END,
                    CASE WHEN ss.total_questions_attempted < 10 THEN 'Increase Activity Level' END,
                    CASE WHEN ss.accuracy < 50 THEN 'Basic Skills Development' END
                ]) AS improvement_area
                WHERE improvement_area IS NOT NULL
            ) as improvement_areas_list
        FROM student_stats ss
        CROSS JOIN peer_stats ps
    ),
    detailed_comparison AS (
        SELECT 
            jsonb_build_object(
                'student_metrics', jsonb_build_object(
                    'accuracy', COALESCE(ss.accuracy, 0.00),
                    'total_doubloons', COALESCE(ss.total_doubloons, 0),
                    'avg_response_time', COALESCE(ss.avg_response_time, 0),
                    'total_questions_attempted', COALESCE(ss.total_questions_attempted, 0)
                ),
                'peer_averages', jsonb_build_object(
                    'accuracy', COALESCE(ps.avg_peer_accuracy, 0.00),
                    'total_doubloons', COALESCE(ps.avg_peer_doubloons, 0.00),
                    'avg_response_time', COALESCE(ps.avg_peer_response_time, 0),
                    'sample_size', COALESCE(ps.total_peers, 0)
                ),
                'rankings', jsonb_build_object(
                    'accuracy_rank', COALESCE(ri.student_rank, ps.total_peers + 1),
                    'total_students', GREATEST(ps.total_peers + 1, 1),
                    'percentile', CASE 
                        WHEN ps.total_peers > 0 
                        THEN ROUND((ps.total_peers + 1 - COALESCE(ri.student_rank, ps.total_peers + 1)) * 100.0 / (ps.total_peers + 1), 2)
                        ELSE 100.00
                    END
                ),
                'comparison_validity', jsonb_build_object(
                    'has_peer_data', ps.total_peers > 0,
                    'comparison_scope', comparison_scope,
                    'adventure_filtered', adventure_id_param IS NOT NULL
                )
            ) as comparison_details
        FROM student_stats ss
        CROSS JOIN peer_stats ps
        LEFT JOIN ranking_info ri ON ri.user_id = student_id_param
    )
    SELECT 
        si.id,
        si.username,
        si.display_name,
        CASE 
            WHEN comparison_scope = 'classroom' THEN COALESCE(si.classroom_name, 'No Classroom')
            WHEN comparison_scope = 'center' THEN COALESCE(si.center_name, 'No Center')
            ELSE 'Global'
        END as scope_name,
        COALESCE(ps.total_peers, 0) as total_peers,
        COALESCE(ri.student_rank, ps.total_peers + 1) as student_rank,
        CASE 
            WHEN ps.total_peers > 0 
            THEN ROUND((ps.total_peers + 1 - COALESCE(ri.student_rank, ps.total_peers + 1)) * 100.0 / (ps.total_peers + 1), 2)
            ELSE 100.00
        END as student_percentile,
        COALESCE(ss.accuracy, 0.00) as student_accuracy,
        COALESCE(ps.avg_peer_accuracy, 0.00) as peer_avg_accuracy,
        ca.accuracy_comparison as accuracy_vs_peers,
        COALESCE(ss.total_doubloons, 0) as student_doubloons,
        COALESCE(ps.avg_peer_doubloons, 0.00) as peer_avg_doubloons,
        ca.doubloons_comparison as doubloons_vs_peers,
        COALESCE(ss.avg_response_time, 0) as student_response_time,
        COALESCE(ps.avg_peer_response_time, 0)::INTEGER as peer_avg_response_time,
        ca.response_time_comparison as response_time_vs_peers,
        COALESCE(sa.strengths_list, ARRAY[]::TEXT[]) as strengths_vs_peers,
        COALESCE(sa.improvement_areas_list, ARRAY[]::TEXT[]) as improvement_areas,
        dc.comparison_details as peer_comparison_details
    FROM student_info si
    CROSS JOIN student_stats ss
    CROSS JOIN peer_stats ps
    CROSS JOIN comparison_analysis ca
    CROSS JOIN strengths_analysis sa
    CROSS JOIN detailed_comparison dc
    LEFT JOIN ranking_info ri ON ri.user_id = student_id_param;
END;
$$;


ALTER FUNCTION "public"."get_student_comparative_analysis"("student_id_param" "uuid", "comparison_scope" "text", "adventure_id_param" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_comparative_analysis"("student_id_param" "uuid", "comparison_scope" "text", "adventure_id_param" "uuid") IS 'An├ílisis comparativo del estudiante vs sus compa├▒eros con m├®tricas de rendimiento relativo - Versi├│n corregida con manejo adecuado de GROUP BY';



CREATE OR REPLACE FUNCTION "public"."get_student_detail"("p_student_id" "uuid") RETURNS TABLE("id" "uuid", "username" "text", "mode" "text", "is_group_account" boolean, "student_created_at" timestamp with time zone, "student_updated_at" timestamp with time zone, "profile_id" "uuid", "profile_name" "text", "profile_last_name" "text", "profile_role" "text", "classroom_id" "uuid", "classroom_course" "text", "classroom_group_name" "text", "classroom_educational_stage" "text", "center_id" "uuid", "center_name" "text", "center_type" "text", "center_locality" "text", "center_province" "text", "center_country" "text", "gender" "text", "abilities" "text"[], "abilities_other" "text", "personal_state" "text", "personal_state_other" "text", "influence_of_others" "text", "guidance_needs" "text"[], "guidance_needs_other" "text", "interest_topics" "text"[], "forms_created_at" timestamp with time zone, "forms_updated_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.username,
    s.mode,
    s.is_group_account,
    s.created_at as student_created_at,
    s.updated_at as student_updated_at,
    p.id as profile_id,
    p.name as profile_name,
    p.last_name as profile_last_name,
    p.role as profile_role,
    c.id as classroom_id,
    c.course as classroom_course,
    c.group_name as classroom_group_name,
    c.educational_stage as classroom_educational_stage,
    cen.id as center_id,
    cen.name as center_name,
    cen.type as center_type,
    cen.locality as center_locality,
    cen.province as center_province,
    cen.country as center_country,
    af.gender,
    af.abilities,
    af.abilities_other,
    af.personal_state,
    af.personal_state_other,
    af.influence_of_others,
    af.guidance_needs,
    af.guidance_needs_other,
    af.interest_topics,
    af.created_at as forms_created_at,
    af.updated_at as forms_updated_at
  FROM students s
  INNER JOIN profiles p ON s.id = p.id
  LEFT JOIN classroom_users cu ON s.id = cu.student_id
  LEFT JOIN classrooms c ON cu.classroom_id = c.id
  LEFT JOIN centers cen ON c.center_id = cen.id
  LEFT JOIN additional_forms af ON s.id = af.student_id
  WHERE s.id = p_student_id;
END;
$$;


ALTER FUNCTION "public"."get_student_detail"("p_student_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_student_doubloons_history"("p_student_id" "uuid") RETURNS TABLE("adventure_name" "text", "doubloons_earned" integer, "earned_at" timestamp with time zone)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.name as adventure_name,
    sad.doubloons_earned,
    sad.earned_at
  FROM student_adventure_doubloons sad
  JOIN adventures a ON a.id = sad.adventure_id
  WHERE sad.student_id = p_student_id
  ORDER BY sad.earned_at DESC;
END;
$$;


ALTER FUNCTION "public"."get_student_doubloons_history"("p_student_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_student_individual_access_rules"("p_student_id" "uuid") RETURNS TABLE("adventure_id" "uuid", "adventure_name" character varying, "world_name" character varying, "access_type" character varying, "created_at" timestamp with time zone, "created_by" "uuid")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN QUERY
  SELECT 
    saa.adventure_id,
    a.name as adventure_name,
    w.name as world_name,
    saa.access_type,
    saa.created_at,
    saa.created_by
  FROM student_adventure_access saa
  JOIN adventures a ON saa.adventure_id = a.id
  JOIN worlds w ON a.world_id = w.id
  WHERE saa.student_id = p_student_id
  ORDER BY w.order_num, a.order_num;
END;
$$;


ALTER FUNCTION "public"."get_student_individual_access_rules"("p_student_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_student_question_responses"("student_id_param" "uuid", "question_id_param" "uuid" DEFAULT NULL::"uuid", "adventure_id_param" "uuid" DEFAULT NULL::"uuid", "challenge_id_param" "uuid" DEFAULT NULL::"uuid", "page_size" integer DEFAULT 50, "page_offset" integer DEFAULT 0) RETURNS TABLE("question_id" "uuid", "question_text" "text", "question_type" "text", "challenge_id" "uuid", "challenge_name" "text", "adventure_id" "uuid", "adventure_name" "text", "attempt_id" "uuid", "attempt_number" integer, "attempt_status" "text", "user_answer_id" "uuid", "selected_option_id" "uuid", "selected_option_text" "text", "answer_text" "text", "is_correct" boolean, "answer_data" "jsonb", "element_id" "text", "answered_at" timestamp with time zone, "response_time_seconds" integer, "score_earned" integer, "max_possible_score" integer, "total_responses" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    total_records INTEGER;
BEGIN
    -- Calcular total de registros
    SELECT COUNT(DISTINCT ua.id)::INTEGER INTO total_records
    FROM user_answers ua
    INNER JOIN challenge_questions cq ON ua.question_id = cq.id
    INNER JOIN challenges ch ON cq.challenge_id = ch.id
    INNER JOIN adventures a ON ch.adventure_id = a.id
    INNER JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
    WHERE ua.user_id = student_id_param
        AND (question_id_param IS NULL OR cq.id = question_id_param)
        AND (adventure_id_param IS NULL OR a.id = adventure_id_param)
        AND (challenge_id_param IS NULL OR ch.id = challenge_id_param);

    RETURN QUERY
    SELECT 
        cq.id as question_id,
        cq.question as question_text,
        cq.question_type::TEXT,
        ch.id as challenge_id,
        ch.name as challenge_name,
        a.id as adventure_id,
        a.name as adventure_name,
        saa.id as attempt_id,
        saa.attempt_number,
        saa.status::TEXT as attempt_status,
        ua.id as user_answer_id,
        ua.selected_option_id,
        COALESCE(ao.option_text, '') as selected_option_text,
        ua.answer_text,
        ua.is_correct,
        ua.answer_data,
        ua.element_id,
        ua.answered_at,
        CASE 
            WHEN ua.answered_at IS NOT NULL AND saa.started_at IS NOT NULL 
            THEN EXTRACT(EPOCH FROM (ua.answered_at - saa.started_at))::INTEGER
            ELSE NULL 
        END as response_time_seconds,
        CASE WHEN ua.is_correct THEN 1 ELSE 0 END as score_earned,
        1 as max_possible_score,
        total_records as total_responses
    FROM user_answers ua
    INNER JOIN challenge_questions cq ON ua.question_id = cq.id
    INNER JOIN challenges ch ON cq.challenge_id = ch.id
    INNER JOIN adventures a ON ch.adventure_id = a.id
    INNER JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
    LEFT JOIN answer_options ao ON ua.selected_option_id = ao.id
    WHERE ua.user_id = student_id_param
        AND (question_id_param IS NULL OR cq.id = question_id_param)
        AND (adventure_id_param IS NULL OR a.id = adventure_id_param)
        AND (challenge_id_param IS NULL OR ch.id = challenge_id_param)
    ORDER BY ua.answered_at DESC, cq.order_num ASC
    LIMIT page_size OFFSET page_offset;
END;
$$;


ALTER FUNCTION "public"."get_student_question_responses"("student_id_param" "uuid", "question_id_param" "uuid", "adventure_id_param" "uuid", "challenge_id_param" "uuid", "page_size" integer, "page_offset" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_question_responses"("student_id_param" "uuid", "question_id_param" "uuid", "adventure_id_param" "uuid", "challenge_id_param" "uuid", "page_size" integer, "page_offset" integer) IS 'An├ílisis detallado de respuestas por pregunta espec├¡fica con informaci├│n de contexto completa';



CREATE OR REPLACE FUNCTION "public"."get_student_question_responses"("p_student_id" "uuid" DEFAULT NULL::"uuid", "p_center_id" "uuid" DEFAULT NULL::"uuid", "p_classroom_id" "uuid" DEFAULT NULL::"uuid", "p_adventure_id" "uuid" DEFAULT NULL::"uuid", "p_challenge_id" "uuid" DEFAULT NULL::"uuid", "p_start_date" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_end_date" timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS TABLE("student_id" "uuid", "student_name" "text", "center_name" "text", "classroom_name" "text", "course" "text", "adventure_name" "text", "challenge_name" "text", "question_text" "text", "question_type" "text", "selected_option_text" "text", "answer_text" "text", "is_correct" boolean, "answered_at" timestamp with time zone, "attempt_id" "uuid", "attempt_number" integer, "response_sequence" integer)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    RETURN QUERY
    WITH ranked_answers AS (
        -- Agregar ranking para identificar m├║ltiples respuestas por pregunta
        SELECT 
            ua.*,
            ROW_NUMBER() OVER (
                PARTITION BY ua.question_id, ua.user_id 
                ORDER BY ua.answered_at DESC
            ) as response_sequence
        FROM user_answers ua
        INNER JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
        WHERE ua.user_id IS NOT NULL
            AND (p_student_id IS NULL OR ua.user_id = p_student_id)
            AND (p_start_date IS NULL OR ua.answered_at >= p_start_date)
            AND (p_end_date IS NULL OR ua.answered_at <= p_end_date)
    ),
    answer_options_text AS (
        -- Pre-calcular opciones seleccionadas para mejor rendimiento
        SELECT 
            ra.id as answer_id,
            COALESCE(
                string_agg(ao.option_text, ', ' ORDER BY ao.option_text),
                ''
            ) as selected_options
        FROM ranked_answers ra
        LEFT JOIN LATERAL (
            SELECT ao_inner.option_text
            FROM answer_options ao_inner
            WHERE ra.selected_option_id IS NOT NULL
                AND ao_inner.id::TEXT = ANY(
                    SELECT jsonb_array_elements_text(ra.selected_option_id)
                )
        ) ao ON true
        GROUP BY ra.id
    )
    SELECT 
        s.id as student_id,
        CONCAT(p.name, ' ', p.last_name) as student_name,
        COALESCE(ct.name, '') as center_name,
        COALESCE(cl.group_name, '') as classroom_name,
        COALESCE(cl.course, '') as course,
        a.name::TEXT as adventure_name,
        ch.name::TEXT as challenge_name,
        cq.question as question_text,
        cq.question_type::TEXT,
        COALESCE(aot.selected_options, '') as selected_option_text,
        ra.answer_text,
        ra.is_correct,
        ra.answered_at,
        ra.attempt_id,
        saa.attempt_number::INTEGER,
        ra.response_sequence::INTEGER
    FROM ranked_answers ra
    INNER JOIN challenge_questions cq ON ra.question_id = cq.id
    INNER JOIN challenges ch ON cq.challenge_id = ch.id
    INNER JOIN adventures a ON ch.adventure_id = a.id
    INNER JOIN student_adventure_attempts saa ON ra.attempt_id = saa.id
    INNER JOIN students s ON ra.user_id = s.id
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN answer_options_text aot ON ra.id = aot.answer_id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    LEFT JOIN centers ct ON cl.center_id = ct.id
    WHERE (p_adventure_id IS NULL OR a.id = p_adventure_id)
        AND (p_challenge_id IS NULL OR ch.id = p_challenge_id)
        AND (p_center_id IS NULL OR (ct.id IS NOT NULL AND ct.id = p_center_id))
        AND (p_classroom_id IS NULL OR (cl.id IS NOT NULL AND cl.id = p_classroom_id))
    ORDER BY ra.answered_at DESC, cq.order_num ASC, ra.response_sequence ASC;
END;
$$;


ALTER FUNCTION "public"."get_student_question_responses"("p_student_id" "uuid", "p_center_id" "uuid", "p_classroom_id" "uuid", "p_adventure_id" "uuid", "p_challenge_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_student_response_patterns"("student_id_param" "uuid", "date_from" timestamp with time zone DEFAULT NULL::timestamp with time zone, "date_to" timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS TABLE("student_id" "uuid", "student_username" "text", "student_display_name" "text", "analysis_period_start" timestamp with time zone, "analysis_period_end" timestamp with time zone, "total_responses" integer, "total_questions_attempted" integer, "unique_adventures" integer, "unique_challenges" integer, "overall_accuracy" numeric, "average_response_time" integer, "most_active_hour" integer, "most_active_day_of_week" integer, "preferred_mechanic_type" "text", "strongest_subject_area" "text", "weakest_subject_area" "text", "improvement_trend" "text", "response_consistency" numeric, "mechanic_performance" "jsonb", "time_patterns" "jsonb", "difficulty_progression" "jsonb")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    -- Validaci├│n de seguridad: solo admins y superadmins pueden ejecutar esta funci├│n
    IF NOT (
        public.check_user_role((SELECT auth.uid()), 'admin') OR
        public.check_user_role((SELECT auth.uid()), 'superadmin')
    ) THEN
        RAISE EXCEPTION 'Acceso denegado: funci├│n restringida a administradores';
    END IF;

    -- Validaci├│n de par├ímetros de fecha
    IF date_from IS NOT NULL AND date_to IS NOT NULL AND date_from > date_to THEN
        RAISE EXCEPTION 'date_from no puede ser mayor que date_to';
    END IF;

    RETURN QUERY
    WITH base_data AS (
        -- Usar metodolog├¡a consistente: una respuesta por pregunta
        SELECT DISTINCT ON (cq.id)
            ua.id as answer_id,
            cq.id as question_id,
            ua.answered_at,
            ua.is_correct,
            cq.question_type,
            ch.name::TEXT as challenge_name,
            a.name::TEXT as adventure_name,
            mt.name::TEXT as mechanic_type,
            EXTRACT(HOUR FROM ua.answered_at AT TIME ZONE 'UTC') as answer_hour,
            EXTRACT(DOW FROM ua.answered_at AT TIME ZONE 'UTC') as answer_dow,
            CASE 
                WHEN ua.answered_at IS NOT NULL AND saa.started_at IS NOT NULL 
                THEN EXTRACT(EPOCH FROM (ua.answered_at - saa.started_at))::INTEGER
                ELSE NULL 
            END as response_time_seconds
        FROM user_answers ua
        INNER JOIN challenge_questions cq ON ua.question_id = cq.id
        INNER JOIN challenges ch ON cq.challenge_id = ch.id
        INNER JOIN adventures a ON ch.adventure_id = a.id
        INNER JOIN mechanic_types mt ON ch.mechanic_type_id = mt.id
        INNER JOIN student_adventure_attempts saa ON ua.attempt_id = saa.id
        WHERE ua.user_id = student_id_param
            AND (date_from IS NULL OR ua.answered_at >= date_from)
            AND (date_to IS NULL OR ua.answered_at <= date_to)
        -- Priorizar respuesta correcta, si no la m├ís reciente
        ORDER BY cq.id, ua.is_correct DESC, ua.answered_at DESC
    ),
    student_info AS (
        SELECT 
            s.id,
            s.username,
            COALESCE(CONCAT(p.name, ' ', p.last_name), s.username) as display_name
        FROM students s
        INNER JOIN profiles p ON s.id = p.id
        WHERE s.id = student_id_param
    ),
    overall_stats AS (
        SELECT 
            -- Contar total de respuestas vs preguntas ├║nicas para consistencia
            (SELECT COUNT(ua_all.id) FROM user_answers ua_all 
             INNER JOIN student_adventure_attempts saa_all ON ua_all.attempt_id = saa_all.id
             WHERE ua_all.user_id = student_id_param
               AND (date_from IS NULL OR ua_all.answered_at >= date_from)
               AND (date_to IS NULL OR ua_all.answered_at <= date_to)
            )::INTEGER as total_responses,
            COUNT(DISTINCT bd.question_id)::INTEGER as total_questions_attempted,
            COUNT(DISTINCT bd.adventure_name)::INTEGER as unique_adventures,
            COUNT(DISTINCT bd.challenge_name)::INTEGER as unique_challenges,
            CASE 
                WHEN COUNT(DISTINCT bd.question_id) > 0 
                THEN ROUND((COUNT(CASE WHEN bd.is_correct THEN 1 END) * 100.0 / COUNT(DISTINCT bd.question_id)), 2)
                ELSE 0.00 
            END as overall_accuracy,
            COALESCE(AVG(bd.response_time_seconds)::INTEGER, 0) as average_response_time,
            MIN(bd.answered_at) as period_start,
            MAX(bd.answered_at) as period_end
        FROM base_data bd
    ),
    activity_patterns AS (
        SELECT 
            COALESCE((
                SELECT answer_hour::INTEGER
                FROM base_data 
                GROUP BY answer_hour 
                ORDER BY COUNT(*) DESC 
                LIMIT 1
            ), 0) as most_active_hour,
            COALESCE((
                SELECT answer_dow::INTEGER
                FROM base_data 
                GROUP BY answer_dow 
                ORDER BY COUNT(*) DESC 
                LIMIT 1
            ), 0) as most_active_day_of_week
    ),
    mechanic_preferences AS (
        SELECT 
            stats.mechanic_type,
            stats.questions_count,
            CASE 
                WHEN stats.questions_count > 0 
                THEN ROUND((stats.correct_questions * 100.0 / stats.questions_count), 2)
                ELSE 0.00 
            END as accuracy
        FROM (
            SELECT 
                bd.mechanic_type,
                COUNT(DISTINCT bd.question_id)::INTEGER as questions_count,
                COUNT(CASE WHEN bd.is_correct THEN 1 END)::INTEGER as correct_questions
            FROM base_data bd
            WHERE bd.mechanic_type IS NOT NULL
            GROUP BY bd.mechanic_type
        ) stats
        WHERE stats.questions_count > 0
        ORDER BY stats.questions_count DESC, (stats.correct_questions * 100.0 / GREATEST(stats.questions_count, 1)) DESC
        LIMIT 1
    ),
    subject_performance AS (
        SELECT 
            stats.adventure_name,
            CASE 
                WHEN stats.questions_count > 0 
                THEN ROUND((stats.correct_questions * 100.0 / stats.questions_count), 2)
                ELSE 0.00 
            END as accuracy,
            stats.questions_count
        FROM (
            SELECT 
                bd.adventure_name,
                COUNT(DISTINCT bd.question_id)::INTEGER as questions_count,
                COUNT(CASE WHEN bd.is_correct THEN 1 END)::INTEGER as correct_questions
            FROM base_data bd
            GROUP BY bd.adventure_name
            HAVING COUNT(DISTINCT bd.question_id) >= 2  -- Al menos 2 preguntas para ser significativo
        ) stats
    ),
    strongest_subject AS (
        SELECT adventure_name
        FROM subject_performance
        ORDER BY accuracy DESC, questions_count DESC
        LIMIT 1
    ),
    weakest_subject AS (
        SELECT adventure_name
        FROM subject_performance
        ORDER BY accuracy ASC, questions_count DESC
        LIMIT 1
    ),
    improvement_analysis AS (
        SELECT 
            CASE 
                WHEN stats.total_count >= 10 THEN
                    CASE 
                        WHEN stats.correlation_value > 0.2 THEN 'Improving'
                        WHEN stats.correlation_value < -0.2 THEN 'Declining'
                        ELSE 'Stable'
                    END
                WHEN stats.total_count >= 5 THEN 'Limited Data'
                ELSE 'Insufficient Data'
            END as trend
        FROM (
            SELECT 
                COUNT(bd.question_id) as total_count,
                CASE 
                    WHEN COUNT(bd.question_id) >= 5 THEN
                        COALESCE(CORR(
                            EXTRACT(EPOCH FROM bd.answered_at)::NUMERIC, 
                            CASE WHEN bd.is_correct THEN 1.0 ELSE 0.0 END
                        ), 0.0)
                    ELSE 0.0
                END as correlation_value
            FROM base_data bd
            WHERE bd.answered_at IS NOT NULL
        ) stats
    ),
    consistency_analysis AS (
        SELECT 
            CASE 
                WHEN stats.total_count >= 10 THEN
                    -- Calcular consistencia basada en varianza de accuracy por periodo
                    CASE 
                        WHEN stats.accuracy_variance <= 200 THEN GREATEST(90.0 - (stats.accuracy_variance / 10), 60.0)
                        WHEN stats.accuracy_variance <= 500 THEN GREATEST(80.0 - (stats.accuracy_variance / 20), 40.0)
                        ELSE GREATEST(60.0 - (stats.accuracy_variance / 50), 20.0)
                    END
                WHEN stats.total_count >= 5 THEN 60.0  -- Datos limitados
                ELSE 50.0  -- Datos insuficientes
            END as consistency_score
        FROM (
            SELECT 
                COUNT(bd.question_id) as total_count,
                CASE 
                    WHEN COUNT(bd.question_id) >= 5 THEN
                        COALESCE(VAR_SAMP(CASE WHEN bd.is_correct THEN 100.0 ELSE 0.0 END), 0.0)
                    ELSE 0.0
                END as accuracy_variance
            FROM base_data bd
        ) stats
    ),
    mechanic_performance_detail AS (
        SELECT 
            COALESCE(jsonb_agg(
                jsonb_build_object(
                    'mechanic_type', stats.mechanic_type,
                    'questions_count', stats.questions_count,
                    'accuracy', CASE 
                        WHEN stats.questions_count > 0 
                        THEN ROUND((stats.correct_questions * 100.0 / stats.questions_count), 2)
                        ELSE 0.00 
                    END,
                    'avg_response_time', COALESCE(stats.avg_response_time, 0),
                    'sample_size_adequate', stats.questions_count >= 3
                ) ORDER BY stats.questions_count DESC, (stats.correct_questions * 100.0 / GREATEST(stats.questions_count, 1)) DESC
            ), '[]'::jsonb) as performance_data
        FROM (
            SELECT 
                bd.mechanic_type,
                COUNT(DISTINCT bd.question_id)::INTEGER as questions_count,
                COUNT(CASE WHEN bd.is_correct THEN 1 END)::INTEGER as correct_questions,
                AVG(bd.response_time_seconds)::INTEGER as avg_response_time
            FROM base_data bd
            WHERE bd.mechanic_type IS NOT NULL
            GROUP BY bd.mechanic_type
        ) stats
    ),
    time_patterns_detail AS (
        SELECT 
            jsonb_build_object(
                'hourly_distribution', COALESCE((
                    SELECT jsonb_object_agg(
                        hour_slot::TEXT, 
                        jsonb_build_object(
                            'response_count', response_count,
                            'accuracy', ROUND(accuracy, 2)
                        )
                    )
                    FROM (
                        SELECT 
                            bd.answer_hour as hour_slot,
                            COUNT(bd.question_id) as response_count,
                            CASE 
                                WHEN COUNT(bd.question_id) > 0 
                                THEN (COUNT(CASE WHEN bd.is_correct THEN 1 END) * 100.0 / COUNT(bd.question_id))
                                ELSE 0.0
                            END as accuracy
                        FROM base_data bd
                        WHERE bd.answer_hour IS NOT NULL
                        GROUP BY bd.answer_hour
                        ORDER BY bd.answer_hour
                    ) hourly_data
                ), '{}'::jsonb),
                'daily_distribution', COALESCE((
                    SELECT jsonb_object_agg(
                        CASE day_slot
                            WHEN 0 THEN 'Sunday'
                            WHEN 1 THEN 'Monday'
                            WHEN 2 THEN 'Tuesday'
                            WHEN 3 THEN 'Wednesday'
                            WHEN 4 THEN 'Thursday'
                            WHEN 5 THEN 'Friday'
                            WHEN 6 THEN 'Saturday'
                            ELSE day_slot::TEXT
                        END,
                        jsonb_build_object(
                            'response_count', response_count,
                            'accuracy', ROUND(accuracy, 2)
                        )
                    )
                    FROM (
                        SELECT 
                            bd.answer_dow as day_slot,
                            COUNT(bd.question_id) as response_count,
                            CASE 
                                WHEN COUNT(bd.question_id) > 0 
                                THEN (COUNT(CASE WHEN bd.is_correct THEN 1 END) * 100.0 / COUNT(bd.question_id))
                                ELSE 0.0
                            END as accuracy
                        FROM base_data bd
                        WHERE bd.answer_dow IS NOT NULL
                        GROUP BY bd.answer_dow
                        ORDER BY bd.answer_dow
                    ) daily_data
                ), '{}'::jsonb)
            ) as time_data
    ),
    difficulty_progression_detail AS (
        SELECT 
            COALESCE(jsonb_agg(
                jsonb_build_object(
                    'week_number', weekly_stats.week_num,
                    'accuracy', CASE 
                        WHEN weekly_stats.weekly_questions > 0 
                        THEN ROUND((weekly_stats.correct_questions * 100.0 / weekly_stats.weekly_questions), 2)
                        ELSE 0.00 
                    END,
                    'questions_count', weekly_stats.weekly_questions,
                    'total_responses', weekly_stats.total_responses,
                    'week_start', weekly_stats.week_start,
                    'data_quality', CASE 
                        WHEN weekly_stats.weekly_questions >= 5 THEN 'Good'
                        WHEN weekly_stats.weekly_questions >= 2 THEN 'Fair'
                        ELSE 'Limited'
                    END
                ) ORDER BY weekly_stats.week_num
            ), '[]'::jsonb) as progression_data
        FROM (
            SELECT 
                EXTRACT(WEEK FROM bd.answered_at)::INTEGER as week_num,
                COUNT(DISTINCT bd.question_id)::INTEGER as weekly_questions,
                COUNT(bd.question_id)::INTEGER as total_responses,
                COUNT(CASE WHEN bd.is_correct THEN 1 END)::INTEGER as correct_questions,
                DATE_TRUNC('week', MIN(bd.answered_at)) as week_start
            FROM base_data bd
            WHERE bd.answered_at IS NOT NULL
            GROUP BY EXTRACT(WEEK FROM bd.answered_at)
            -- Incluir todas las semanas con al menos 1 pregunta
            HAVING COUNT(DISTINCT bd.question_id) >= 1
            ORDER BY EXTRACT(WEEK FROM bd.answered_at)
        ) weekly_stats
    )
    SELECT 
        si.id,
        si.username,
        si.display_name,
        os.period_start,
        os.period_end,
        os.total_responses,
        os.total_questions_attempted,
        os.unique_adventures,
        os.unique_challenges,
        os.overall_accuracy,
        os.average_response_time,
        ap.most_active_hour,
        ap.most_active_day_of_week,
        COALESCE(mp.mechanic_type, 'Not Determined') as preferred_mechanic_type,
        COALESCE(ss.adventure_name, 'No Data') as strongest_subject_area,
        COALESCE(ws.adventure_name, 'No Data') as weakest_subject_area,
        ia.trend as improvement_trend,
        ROUND(GREATEST(LEAST(ca.consistency_score, 100.0), 0.0), 2) as response_consistency,
        mpd.performance_data as mechanic_performance,
        tpd.time_data as time_patterns,
        dpd.progression_data as difficulty_progression
    FROM student_info si
    CROSS JOIN overall_stats os
    CROSS JOIN activity_patterns ap
    LEFT JOIN mechanic_preferences mp ON true
    LEFT JOIN strongest_subject ss ON true
    LEFT JOIN weakest_subject ws ON true
    CROSS JOIN improvement_analysis ia
    CROSS JOIN consistency_analysis ca
    LEFT JOIN mechanic_performance_detail mpd ON true
    LEFT JOIN time_patterns_detail tpd ON true
    LEFT JOIN difficulty_progression_detail dpd ON true;
END;
$$;


ALTER FUNCTION "public"."get_student_response_patterns"("student_id_param" "uuid", "date_from" timestamp with time zone, "date_to" timestamp with time zone) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_student_response_patterns"("student_id_param" "uuid", "date_from" timestamp with time zone, "date_to" timestamp with time zone) IS 'An├ílisis de patrones de respuesta temporal y de comportamiento del estudiante - Versi├│n corregida sin funciones agregadas anidadas';



CREATE OR REPLACE FUNCTION "public"."get_student_total_doubloons"("p_student_id" "uuid") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  RETURN (
    SELECT COALESCE(total_doubloons, 0)
    FROM student_doubloons
    WHERE student_id = p_student_id
  );
END;
$$;


ALTER FUNCTION "public"."get_student_total_doubloons"("p_student_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_students_with_filters"("p_search" "text" DEFAULT NULL::"text", "p_center_id" "uuid" DEFAULT NULL::"uuid", "p_classroom_id" "uuid" DEFAULT NULL::"uuid", "p_mode" "text" DEFAULT NULL::"text", "p_gender" "text" DEFAULT NULL::"text", "p_abilities" "text"[] DEFAULT NULL::"text"[], "p_personal_state" "text" DEFAULT NULL::"text", "p_influence_of_others" "text" DEFAULT NULL::"text", "p_guidance_needs" "text"[] DEFAULT NULL::"text"[], "p_interest_topics" "text"[] DEFAULT NULL::"text"[], "p_page" integer DEFAULT 1, "p_limit" integer DEFAULT 20) RETURNS TABLE("id" "uuid", "username" "text", "mode" "text", "is_group_account" boolean, "created_at" timestamp with time zone, "updated_at" timestamp with time zone, "profile_id" "uuid", "profile_name" "text", "profile_last_name" "text", "profile_role" "text", "classroom_id" "uuid", "classroom_course" "text", "classroom_group_name" "text", "classroom_educational_stage" "text", "center_id" "uuid", "center_name" "text", "center_locality" "text", "center_province" "text", "gender" "text", "abilities" "text"[], "abilities_other" "text", "personal_state" "text", "personal_state_other" "text", "influence_of_others" "text", "guidance_needs" "text"[], "guidance_needs_other" "text", "interest_topics" "text"[], "total_count" bigint)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_offset INTEGER;
BEGIN
  v_offset := (p_page - 1) * p_limit;
  
  RETURN QUERY
  WITH filtered_students AS (
    SELECT DISTINCT
      s.id,
      s.username,
      s.mode,
      s.is_group_account,
      s.created_at,
      s.updated_at,
      p.id as profile_id,
      p.name as profile_name,
      p.last_name as profile_last_name,
      p.role as profile_role,
      c.id as classroom_id,
      c.course as classroom_course,
      c.group_name as classroom_group_name,
      c.educational_stage as classroom_educational_stage,
      cen.id as center_id,
      cen.name as center_name,
      cen.locality as center_locality,
      cen.province as center_province,
      af.gender,
      af.abilities,
      af.abilities_other,
      af.personal_state,
      af.personal_state_other,
      af.influence_of_others,
      af.guidance_needs,
      af.guidance_needs_other,
      af.interest_topics
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms c ON cu.classroom_id = c.id
    LEFT JOIN centers cen ON c.center_id = cen.id
    LEFT JOIN additional_forms af ON s.id = af.student_id
    WHERE 
      -- Filtro de b├║squeda
      (p_search IS NULL OR 
       s.username ILIKE '%' || p_search || '%' OR 
       p.name ILIKE '%' || p_search || '%' OR 
       p.last_name ILIKE '%' || p_search || '%')
      -- Filtro por centro
      AND (p_center_id IS NULL OR cen.id = p_center_id)
      -- Filtro por aula
      AND (p_classroom_id IS NULL OR c.id = p_classroom_id)
      -- Filtro por modo
      AND (p_mode IS NULL OR p_mode = 'all' OR s.mode = p_mode)
      -- Filtro por g├®nero
      AND (p_gender IS NULL OR af.gender = p_gender)
      -- Filtro por habilidades (contiene al menos una)
      AND (p_abilities IS NULL OR af.abilities && p_abilities)
      -- Filtro por estado personal
      AND (p_personal_state IS NULL OR af.personal_state = p_personal_state)
      -- Filtro por influencia de otros
      AND (p_influence_of_others IS NULL OR af.influence_of_others = p_influence_of_others)
      -- Filtro por necesidades de orientaci├│n (contiene al menos una)
      AND (p_guidance_needs IS NULL OR af.guidance_needs && p_guidance_needs)
      -- Filtro por temas de inter├®s (contiene al menos uno)
      AND (p_interest_topics IS NULL OR af.interest_topics && p_interest_topics)
  ),
  total_count_cte AS (
    SELECT COUNT(*) as total_count FROM filtered_students
  )
  SELECT 
    fs.*,
    tc.total_count
  FROM filtered_students fs
  CROSS JOIN total_count_cte tc
  ORDER BY fs.profile_name, fs.profile_last_name, fs.username
  LIMIT p_limit
  OFFSET v_offset;
END;
$$;


ALTER FUNCTION "public"."get_students_with_filters"("p_search" "text", "p_center_id" "uuid", "p_classroom_id" "uuid", "p_mode" "text", "p_gender" "text", "p_abilities" "text"[], "p_personal_state" "text", "p_influence_of_others" "text", "p_guidance_needs" "text"[], "p_interest_topics" "text"[], "p_page" integer, "p_limit" integer) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_management"("search_term" "text" DEFAULT NULL::"text", "page" integer DEFAULT 1, "page_size" integer DEFAULT 10) RETURNS TABLE("id" "uuid", "name" "text", "last_name" "text", "role" "text", "username" "text", "created_at" timestamp with time zone, "updated_at" timestamp with time zone, "is_classroom_mode" boolean, "is_group_mode" boolean)
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  WITH user_role AS (
    SELECT p.id, p.role 
    FROM profiles p 
    WHERE p.id = auth.uid()
  )
  SELECT 
    p.id,
    p.name,
    p.last_name,
    p.role,
    COALESCE(s.username, a.username, sa.username) AS username,
    p.created_at,
    p.updated_at,
    -- Mapear mode='classroom' a is_classroom_mode=true para estudiantes
    CASE 
      WHEN p.role = 'student' AND s.mode = 'classroom' THEN true
      WHEN p.role = 'student' AND s.mode = 'free' THEN false
      ELSE NULL
    END AS is_classroom_mode,
    -- Mapear is_group_account a is_group_mode para estudiantes
    CASE 
      WHEN p.role = 'student' THEN s.is_group_account
      ELSE NULL
    END AS is_group_mode
  FROM 
    profiles p
  LEFT JOIN students s ON p.id = s.id AND p.role = 'student'
  LEFT JOIN admins a ON p.id = a.id AND p.role = 'admin'
  LEFT JOIN superadmins sa ON p.id = sa.id AND p.role = 'superadmin'
  CROSS JOIN user_role ur
  WHERE
    (
      -- Superadmins pueden ver todo
      ur.role = 'superadmin'
      
      -- Admins ven solo estudiantes y su propio perfil
      OR (
        ur.role = 'admin'
        AND (p.role = 'student' OR p.id = ur.id)
      )

      -- Usuario normal solo ve su perfil
      OR (p.id = ur.id)
    )
    AND (
      -- Filtrar por t├®rmino de b├║squeda si se proporciona
      search_term IS NULL OR search_term = ''
      OR p.name ILIKE ('%' || search_term || '%')
      OR p.last_name ILIKE ('%' || search_term || '%')
      OR s.username ILIKE ('%' || search_term || '%')
      OR a.username ILIKE ('%' || search_term || '%')
      OR sa.username ILIKE ('%' || search_term || '%')
    )
  ORDER BY p.created_at DESC -- Ordenar por fecha de creaci├│n
  LIMIT page_size OFFSET (page - 1) * page_size;
$$;


ALTER FUNCTION "public"."get_user_management"("search_term" "text", "page" integer, "page_size" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."get_user_management"("search_term" "text", "page" integer, "page_size" integer) IS 'Funci├│n optimizada para consultar usuarios con control de acceso basado en roles.
- Superadmins: Ven todos los usuarios
- Admins: Ven estudiantes y su propio perfil
- Usuarios normales: Solo ven su propio perfil
Incluye funcionalidad de b├║squeda y paginaci├│n.
Par├ímetros:
- search_term: T├®rmino de b├║squeda en nombre, apellido o username (opcional)
- page: N├║mero de p├ígina (default: 1)
- page_size: Tama├▒o de p├ígina (default: 10)';



CREATE OR REPLACE FUNCTION "public"."get_user_position_in_ranking"("user_id" "uuid", "ranking_mode" "text", "filter_course" "text" DEFAULT NULL::"text", "filter_center" "text" DEFAULT NULL::"text", "filter_stage" "text" DEFAULT NULL::"text", "filter_province" "text" DEFAULT NULL::"text") RETURNS TABLE("user_position" bigint, "total_participants" bigint, "user_doubloons" integer, "mode_specific_info" "jsonb")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    user_classroom_id UUID;
    user_center_id UUID;
    position BIGINT;
    total BIGINT;
    doubloons INTEGER;
    extra_info JSONB;
BEGIN
    -- Obtener informaci├│n del usuario
    SELECT cu.classroom_id, cl.center_id INTO user_classroom_id, user_center_id
    FROM students s
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    WHERE s.id = user_id;

    -- Obtener doblones del usuario
    SELECT sd.total_doubloons INTO doubloons
    FROM student_doubloons sd
    WHERE sd.student_id = user_id;

    doubloons := COALESCE(doubloons, 0);

    IF ranking_mode = 'libre' THEN
        -- Posici├│n en ranking libre
        SELECT COUNT(*) + 1, 
               (SELECT COUNT(*) FROM student_doubloons sd2
                INNER JOIN students s2 ON sd2.student_id = s2.id
                INNER JOIN profiles p2 ON s2.id = p2.id
                LEFT JOIN classroom_users cu2 ON s2.id = cu2.student_id
                LEFT JOIN classrooms cl2 ON cu2.classroom_id = cl2.id
                LEFT JOIN centers ct2 ON cl2.center_id = ct2.id
                WHERE 
                    (filter_course IS NULL OR cl2.course ILIKE '%' || filter_course || '%')
                    AND (filter_center IS NULL OR ct2.name ILIKE '%' || filter_center || '%')
                    AND (filter_stage IS NULL OR cl2.educational_stage = filter_stage)
                    AND (filter_province IS NULL OR ct2.province ILIKE '%' || filter_province || '%'))
        INTO position, total
        FROM student_doubloons sd
        INNER JOIN students s ON sd.student_id = s.id
        INNER JOIN profiles p ON s.id = p.id
        LEFT JOIN classroom_users cu ON s.id = cu.student_id
        LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
        LEFT JOIN centers ct ON cl.center_id = ct.id
        WHERE sd.total_doubloons > doubloons
            AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
            AND (filter_center IS NULL OR ct.name ILIKE '%' || filter_center || '%')
            AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
            AND (filter_province IS NULL OR ct.province ILIKE '%' || filter_province || '%');

        extra_info := jsonb_build_object('ranking_type', 'global');

    ELSIF ranking_mode = 'aula_individual' AND user_classroom_id IS NOT NULL THEN
        -- Posici├│n en ranking de aula individual
        SELECT COUNT(*) + 1,
               (SELECT COUNT(*) FROM student_doubloons sd2
                INNER JOIN students s2 ON sd2.student_id = s2.id
                INNER JOIN classroom_users cu2 ON s2.id = cu2.student_id
                WHERE cu2.classroom_id = user_classroom_id)
        INTO position, total
        FROM student_doubloons sd
        INNER JOIN students s ON sd.student_id = s.id
        INNER JOIN classroom_users cu ON s.id = cu.student_id
        WHERE cu.classroom_id = user_classroom_id
            AND sd.total_doubloons > doubloons;

        SELECT jsonb_build_object(
            'ranking_type', 'classroom_individual',
            'classroom_id', user_classroom_id,
            'classroom_name', CONCAT(cl.course, ' - ', cl.group_name),
            'center_name', ct.name
        ) INTO extra_info
        FROM classrooms cl
        INNER JOIN centers ct ON cl.center_id = ct.id
        WHERE cl.id = user_classroom_id;

    ELSIF ranking_mode = 'aula_grupal' AND user_center_id IS NOT NULL THEN
        -- Posici├│n en ranking de aula grupal (estudiantes grupales del centro)
        SELECT COUNT(*) + 1,
               (SELECT COUNT(*) FROM students s2
                INNER JOIN classroom_users cu2 ON s2.id = cu2.student_id
                INNER JOIN classrooms cl2 ON cu2.classroom_id = cl2.id
                WHERE s2.is_group_account = TRUE 
                  AND cl2.center_id = user_center_id)
        INTO position, total
        FROM students s
        INNER JOIN classroom_users cu ON s.id = cu.student_id
        INNER JOIN classrooms cl ON cu.classroom_id = cl.id
        LEFT JOIN student_doubloons sd ON s.id = sd.student_id
        WHERE s.is_group_account = TRUE 
          AND cl.center_id = user_center_id
          AND COALESCE(sd.total_doubloons, 0) > doubloons;

        SELECT jsonb_build_object(
            'ranking_type', 'group_students_center',
            'user_center_id', user_center_id,
            'center_name', ct.name,
            'is_group_account', TRUE
        ) INTO extra_info
        FROM students s
        INNER JOIN classroom_users cu ON s.id = cu.student_id
        INNER JOIN classrooms cl ON cu.classroom_id = cl.id
        INNER JOIN centers ct ON cl.center_id = ct.id
        WHERE s.id = user_id
        LIMIT 1;

    ELSIF ranking_mode = 'estudiantes_grupales' THEN
        -- Posici├│n en ranking de estudiantes grupales (cuentas grupales)
        WITH group_students AS (
            SELECT 
                s.id as student_id,
                COALESCE(sd.total_doubloons, 0) as total_doubloons
            FROM students s
            LEFT JOIN student_doubloons sd ON s.id = sd.student_id
            LEFT JOIN classroom_users cu ON s.id = cu.student_id
            LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
            WHERE s.is_group_account = TRUE
              AND (user_center_id IS NULL OR cl.center_id = user_center_id)
        ),
        user_total AS (
            SELECT total_doubloons 
            FROM group_students 
            WHERE student_id = user_id
        )
        SELECT COUNT(*) + 1,
               (SELECT COUNT(*) FROM group_students),
               ut.total_doubloons
        INTO position, total, doubloons
        FROM group_students gs, user_total ut
        WHERE gs.total_doubloons > ut.total_doubloons;

        SELECT jsonb_build_object(
            'ranking_type', 'group_students',
            'is_group_account', s.is_group_account,
            'center_name', COALESCE(ct.name, 'Sin centro'),
            'classroom_name', CASE 
                WHEN cl.id IS NOT NULL THEN CONCAT(cl.course, ' - ', cl.group_name)
                ELSE 'Sin aula asignada'
            END
        ) INTO extra_info
        FROM students s
        LEFT JOIN classroom_users cu ON s.id = cu.student_id
        LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
        LEFT JOIN centers ct ON cl.center_id = ct.id
        WHERE s.id = user_id;

    ELSIF ranking_mode = 'estudiantes_grupales' THEN
        -- Posici├│n en ranking de estudiantes grupales
        WITH group_students AS (
            SELECT 
                s.id as student_id,
                COALESCE(sd.total_doubloons, 0) as total_doubloons
            FROM students s
            LEFT JOIN student_doubloons sd ON s.id = sd.student_id
            LEFT JOIN classroom_users cu ON s.id = cu.student_id
            LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
            WHERE s.is_group_account = TRUE
              AND (user_center_id IS NULL OR cl.center_id = user_center_id)
              AND (filter_course IS NULL OR cl.course ILIKE '%' || filter_course || '%')
              AND (filter_center IS NULL OR cl.center_id IN (
                  SELECT ct.id FROM centers ct WHERE ct.name ILIKE '%' || filter_center || '%'
              ))
              AND (filter_stage IS NULL OR cl.educational_stage = filter_stage)
              AND (filter_province IS NULL OR cl.center_id IN (
                  SELECT ct.id FROM centers ct WHERE ct.province ILIKE '%' || filter_province || '%'
              ))
        ),
        user_total AS (
            SELECT total_doubloons 
            FROM group_students 
            WHERE student_id = user_id
        )
        SELECT COUNT(*) + 1,
               (SELECT COUNT(*) FROM group_students),
               COALESCE(ut.total_doubloons, 0)
        INTO position, total, doubloons
        FROM group_students gs
        LEFT JOIN user_total ut ON true
        WHERE gs.total_doubloons > COALESCE(ut.total_doubloons, 0);

        SELECT jsonb_build_object(
            'ranking_type', 'group_students',
            'is_group_account', s.is_group_account,
            'center_name', COALESCE(ct.name, 'Sin centro'),
            'classroom_name', CASE 
                WHEN cl.id IS NOT NULL THEN CONCAT(cl.course, ' - ', cl.group_name)
                ELSE 'Sin aula asignada'
            END
        ) INTO extra_info
        FROM students s
        LEFT JOIN classroom_users cu ON s.id = cu.student_id
        LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
        LEFT JOIN centers ct ON cl.center_id = ct.id
        WHERE s.id = user_id;

    ELSE
        -- Modo no v├ílido o usuario sin aula/centro
        position := NULL;
        total := NULL;
        extra_info := jsonb_build_object('error', 'Invalid mode or user not assigned to classroom/center');
    END IF;

    RETURN QUERY
    SELECT position as user_position, 
           total as total_participants, 
           doubloons as user_doubloons,
           extra_info as mode_specific_info;
END;
$$;


ALTER FUNCTION "public"."get_user_position_in_ranking"("user_id" "uuid", "ranking_mode" "text", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_recommended_ranking_mode"("user_id" "uuid") RETURNS TABLE("recommended_mode" "text", "has_classroom" boolean, "has_center" boolean, "is_group_account" boolean, "classroom_info" "jsonb", "reasoning" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    user_classroom_id UUID;
    user_center_id UUID;
    user_is_group_account BOOLEAN;
    classroom_student_count INTEGER;
    center_classroom_count INTEGER;
    center_group_count INTEGER;
    mode TEXT;
    reason TEXT;
    classroom_data JSONB;
BEGIN
    -- Obtener informaci├│n del usuario incluyendo si es cuenta grupal
    SELECT cu.classroom_id, cl.center_id, s.is_group_account 
    INTO user_classroom_id, user_center_id, user_is_group_account
    FROM students s
    LEFT JOIN classroom_users cu ON s.id = cu.student_id
    LEFT JOIN classrooms cl ON cu.classroom_id = cl.id
    WHERE s.id = user_id;

    -- Construir informaci├│n del aula
    IF user_classroom_id IS NOT NULL THEN
        SELECT jsonb_build_object(
            'classroom_id', cl.id,
            'classroom_name', CONCAT(cl.course, ' - ', cl.group_name),
            'center_name', ct.name,
            'educational_stage', cl.educational_stage,
            'student_count', COUNT(cu.student_id),
            'group_account_count', COUNT(CASE WHEN s.is_group_account THEN 1 END)
        ) INTO classroom_data
        FROM classrooms cl
        INNER JOIN centers ct ON cl.center_id = ct.id
        LEFT JOIN classroom_users cu ON cl.id = cu.classroom_id
        LEFT JOIN students s ON cu.student_id = s.id
        WHERE cl.id = user_classroom_id
        GROUP BY cl.id, cl.course, cl.group_name, ct.name, cl.educational_stage;

        -- Contar estudiantes en el aula
        SELECT COUNT(*) INTO classroom_student_count
        FROM classroom_users cu
        WHERE cu.classroom_id = user_classroom_id;
    END IF;

    -- Contar aulas en el centro
    IF user_center_id IS NOT NULL THEN
        SELECT COUNT(*) INTO center_classroom_count
        FROM classrooms cl
        WHERE cl.center_id = user_center_id;

        -- Contar cuentas grupales en el centro
        SELECT COUNT(DISTINCT s.id) INTO center_group_count
        FROM students s
        INNER JOIN classroom_users cu ON s.id = cu.student_id
        INNER JOIN classrooms cl ON cu.classroom_id = cl.id
        WHERE cl.center_id = user_center_id 
          AND s.is_group_account = TRUE;
    END IF;

    -- L├│gica de recomendaci├│n
    IF user_classroom_id IS NULL THEN
        mode := 'libre';
        reason := 'Usuario no asignado a ning├║n aula, se recomienda ranking libre';
    ELSIF classroom_student_count <= 3 THEN
        mode := 'libre';
        reason := 'Aula con muy pocos estudiantes (' || classroom_student_count || '), se recomienda ranking libre';
    ELSIF center_classroom_count >= 3 AND classroom_student_count >= 10 THEN
        mode := 'aula_grupal';
        reason := 'Centro con m├║ltiples aulas (' || center_classroom_count || ') y aula con suficientes estudiantes (' || classroom_student_count || ')';
    ELSE
        mode := 'aula_individual';
        reason := 'Aula con n├║mero adecuado de estudiantes (' || classroom_student_count || ') para competencia individual';
    END IF;

    RETURN QUERY
    SELECT mode as recommended_mode,
           (user_classroom_id IS NOT NULL) as has_classroom,
           (user_center_id IS NOT NULL) as has_center,
           COALESCE(user_is_group_account, FALSE) as is_group_account,
           COALESCE(classroom_data, '{}'::jsonb) as classroom_info,
           reason as reasoning;
END;
$$;


ALTER FUNCTION "public"."get_user_recommended_ranking_mode"("user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_question_type_compatible"("mechanic_name" character varying, "question_type" character varying) RETURNS boolean
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    allowed_types VARCHAR(20)[];
BEGIN
    SELECT allowed_question_types 
    INTO allowed_types
    FROM mechanic_types 
    WHERE name = mechanic_name;
    
    RETURN question_type = ANY(allowed_types);
END;
$$;


ALTER FUNCTION "public"."is_question_type_compatible"("mechanic_name" character varying, "question_type" character varying) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."list_orphaned_storage_files"("p_bucket_filter" "text" DEFAULT NULL::"text", "p_days_old_minimum" integer DEFAULT 0, "p_limit" integer DEFAULT 100) RETURNS TABLE("bucket_name" "text", "file_path" "text", "file_size" bigint, "created_at" timestamp with time zone, "updated_at" timestamp with time zone, "last_accessed_at" timestamp with time zone, "days_old" bigint, "size_mb" numeric, "mime_type" "text", "metadata" "jsonb", "public_url" "text", "estimated_cost_mb" numeric, "referencing_tables" "text"[])
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta funci├│n'
      USING HINT = 'Contacte a un superadministrador para acceder a esta funcionalidad';
  END IF;
  
  -- Obtener archivos hu├®rfanos con informaci├│n detallada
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
      -- Verificar que no est├í referenciado en worlds
      NOT EXISTS (
        SELECT 1 FROM worlds w 
        WHERE w.menu_image = sf.name 
           OR w.background_audio = sf.name
      )
      -- Verificar que no est├í referenciado en challenges
      AND NOT EXISTS (
        SELECT 1 FROM challenges c 
        WHERE c.background_image_url = sf.name
           OR c.loading_image_url = sf.name
      )
      -- Verificar que no est├í referenciado en characters
      AND NOT EXISTS (
        SELECT 1 FROM characters ch 
        WHERE ch.avatar_file_path = sf.name
      )
      -- Verificar que no est├í referenciado en character_expressions
      AND NOT EXISTS (
        SELECT 1 FROM character_expressions ce 
        WHERE ce.avatar_file_path = sf.name
      )
      -- Verificar que no est├í referenciado en drag-drop objects dentro de challenge_questions.configuration
      AND NOT EXISTS (
        SELECT 1 FROM challenge_questions cq
        WHERE (cq.configuration::TEXT LIKE '%drag-drop-images%' OR 
               cq.configuration::TEXT LIKE '%drag_items%' OR 
               cq.configuration::TEXT LIKE '%drop_targets%')
          AND cq.configuration::TEXT LIKE '%' || sf.name || '%'
      )
      -- Verificar que no est├í referenciado en point-click objects dentro de challenge_questions.configuration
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
$$;


ALTER FUNCTION "public"."list_orphaned_storage_files"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_limit" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."list_orphaned_storage_files"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_limit" integer) IS '
Ejemplos de uso:
SELECT * FROM list_orphaned_storage_files();

SELECT * FROM list_orphaned_storage_files(''world-images'');

SELECT * FROM list_orphaned_storage_files(NULL, 30);

SELECT * FROM get_orphaned_files_summary();

NOTA: Usa la funci├│n check_user_role() para verificar permisos de superadmin.
';



CREATE OR REPLACE FUNCTION "public"."prepare_orphaned_files_batch"("p_bucket_filter" "text" DEFAULT NULL::"text", "p_days_old_minimum" integer DEFAULT 7, "p_max_files" integer DEFAULT 50, "p_max_size_mb" integer DEFAULT 100) RETURNS TABLE("bucket_name" "text", "file_path" "text", "file_size" bigint, "created_at" timestamp with time zone, "validation_status" "text", "can_delete" boolean, "reason" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  current_user_role TEXT;
  total_size_mb NUMERIC := 0;
  processed_files INTEGER := 0;
  orphaned_file RECORD;
BEGIN
  -- Verificar que el usuario actual es superadmin
  IF NOT public.check_user_role(auth.uid(), 'superadmin') THEN
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta funci├│n'
      USING HINT = 'Contacte a un superadministrador para acceder a esta funcionalidad';
  END IF;
  
  -- Obtener archivos hu├®rfanos candidatos ordenados por tama├▒o (m├ís peque├▒os primero para ser conservadores)
  FOR orphaned_file IN 
    SELECT * FROM list_orphaned_storage_files(p_bucket_filter, p_days_old_minimum, p_max_files * 2)
    ORDER BY file_size ASC
  LOOP
    -- Verificar l├¡mites
    EXIT WHEN processed_files >= p_max_files;
    EXIT WHEN total_size_mb >= p_max_size_mb;
    
    -- Calcular nuevo tama├▒o total
    IF total_size_mb + (orphaned_file.file_size / 1024.0 / 1024.0) > p_max_size_mb THEN
      -- Si este archivo excede el l├¡mite, marcar como excedido y continuar
      RETURN QUERY SELECT 
        orphaned_file.bucket_name,
        orphaned_file.file_path,
        orphaned_file.file_size,
        orphaned_file.created_at,
        'SIZE_LIMIT_EXCEEDED'::TEXT,
        FALSE,
        'Archivo excede l├¡mite de tama├▒o del lote'::TEXT;
      CONTINUE;
    END IF;
    
    -- Marcar como listo para eliminaci├│n
    total_size_mb := total_size_mb + (orphaned_file.file_size / 1024.0 / 1024.0);
    processed_files := processed_files + 1;
    
    RETURN QUERY SELECT 
      orphaned_file.bucket_name,
      orphaned_file.file_path,
      orphaned_file.file_size,
      orphaned_file.created_at,
      'READY_FOR_DELETION'::TEXT,
      TRUE,
      'Archivo validado y listo para eliminaci├│n'::TEXT;
  END LOOP;
  
END;
$$;


ALTER FUNCTION "public"."prepare_orphaned_files_batch"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_max_files" integer, "p_max_size_mb" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."prepare_orphaned_files_batch"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_max_files" integer, "p_max_size_mb" integer) IS '
Ejemplos de uso:
SELECT * FROM prepare_orphaned_files_batch(''world-images'', 30, 10, 50);

SELECT * FROM prepare_orphaned_files_batch();

SELECT bucket_name, file_path FROM prepare_orphaned_files_batch() 
WHERE validation_status = ''READY_FOR_DELETION'';
';



CREATE OR REPLACE FUNCTION "public"."register_new_user"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_username" "text", "is_classroom_mode" boolean DEFAULT false, "is_group_mode" boolean DEFAULT false) RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $_$
DECLARE
  inserted_id UUID;
  student_mode TEXT;
  is_group_account BOOLEAN;
BEGIN
  -- Verificar que el ID coincide con el usuario autenticado
  IF user_id != auth.uid() THEN
    RAISE EXCEPTION 'No se puede registrar con un ID diferente al usuario autenticado';
  END IF;

  -- Verificar que el usuario no existe ya en alguna tabla de roles
  IF EXISTS (
    SELECT 1 FROM profiles WHERE id = user_id
  ) THEN
    RAISE EXCEPTION 'El usuario ya est├í registrado en el sistema';
  END IF;
  
  -- Verificar que el nombre de usuario sea ├║nico
  IF NOT check_username_unique(user_username) THEN
    RAISE EXCEPTION 'El nombre de usuario ya existe';
  END IF;
  
  -- Validar par├ímetros de entrada
  IF user_name IS NULL OR TRIM(user_name) = '' THEN
    RAISE EXCEPTION 'El nombre no puede estar vac├¡o';
  END IF;
  
  IF user_last_name IS NULL OR TRIM(user_last_name) = '' THEN
    RAISE EXCEPTION 'El apellido no puede estar vac├¡o';
  END IF;
  
  IF user_username IS NULL OR TRIM(user_username) = '' THEN
    RAISE EXCEPTION 'El nombre de usuario no puede estar vac├¡o';
  END IF;
  
  -- Validar longitud del username (ejemplo: entre 3 y 30 caracteres)
  IF LENGTH(TRIM(user_username)) < 3 OR LENGTH(TRIM(user_username)) > 30 THEN
    RAISE EXCEPTION 'El nombre de usuario debe tener entre 3 y 30 caracteres';
  END IF;
  
  -- Validar que el username solo contenga caracteres permitidos (letras, n├║meros, guiones bajos)
  IF NOT (TRIM(user_username) ~ '^[a-zA-Z0-9_]+$') THEN
    RAISE EXCEPTION 'El nombre de usuario solo puede contener letras, n├║meros y guiones bajos';
  END IF;
  
  -- Validar combinaci├│n de modos
  IF is_group_mode = TRUE AND is_classroom_mode = FALSE THEN
    RAISE EXCEPTION 'El modo grupo solo puede activarse junto con el modo aula';
  END IF;
  
  -- Determinar el modo del estudiante seg├║n los par├ímetros
  IF is_classroom_mode = TRUE THEN
    student_mode := 'classroom';
  ELSE
    student_mode := 'free';
  END IF;
  
  -- Determinar si es cuenta grupal
  IF is_classroom_mode = TRUE AND is_group_mode = TRUE THEN
    is_group_account := TRUE;
  ELSE
    is_group_account := FALSE;
  END IF;
  
  -- Insertar en la tabla profiles con rol de estudiante por defecto
  INSERT INTO profiles (id, name, last_name, role)
  VALUES (user_id, TRIM(user_name), TRIM(user_last_name), 'student')
  RETURNING id INTO inserted_id;
  
  -- Insertar en la tabla students con el modo correspondiente
  INSERT INTO students (id, username, mode, is_group_account) 
  VALUES (inserted_id, TRIM(user_username), student_mode, is_group_account);
  
  RETURN inserted_id;
EXCEPTION
  WHEN OTHERS THEN
    -- Log del error para debugging (opcional)
    RAISE EXCEPTION 'Error al registrar usuario: %', SQLERRM;
END;
$_$;


ALTER FUNCTION "public"."register_new_user"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_username" "text", "is_classroom_mode" boolean, "is_group_mode" boolean) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."register_new_user"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_username" "text", "is_classroom_mode" boolean, "is_group_mode" boolean) IS 'Registra un nuevo usuario estudiante con diferentes modos (libre, aula individual, aula grupal)';



CREATE OR REPLACE FUNCTION "public"."save_adventure_answers"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_answers" "jsonb") RETURNS integer
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_answer JSONB;
  v_saved_count INTEGER := 0;
  v_selected_option_id JSONB;
BEGIN
  FOR v_answer IN SELECT * FROM jsonb_array_elements(p_answers)
  LOOP
    -- Manejar selected_option_id como string ├║nico o array
    IF v_answer ? 'selected_option_id' THEN
      IF jsonb_typeof(v_answer->'selected_option_id') = 'array' THEN
        v_selected_option_id := v_answer->'selected_option_id';
      ELSIF v_answer->>'selected_option_id' IS NOT NULL AND v_answer->>'selected_option_id' != 'null' AND v_answer->>'selected_option_id' != '' THEN
        v_selected_option_id := json_build_array(v_answer->>'selected_option_id')::JSONB;
      ELSE
        v_selected_option_id := NULL;
      END IF;
    ELSE
      v_selected_option_id := NULL;
    END IF;

    PERFORM save_user_answer(
      p_student_id,
      p_attempt_id,
      CASE 
        WHEN v_answer->>'question_id' = 'null' OR v_answer->>'question_id' IS NULL OR v_answer->>'question_id' = '' 
        THEN NULL
        ELSE (v_answer->>'question_id')::UUID
      END,
      v_selected_option_id,
      v_answer->>'answer_text',
      CASE WHEN v_answer->>'is_correct' IS NULL THEN NULL
           ELSE (v_answer->>'is_correct')::BOOLEAN
      END,
      v_answer->'answer_data',
      v_answer->>'element_id'
    );
    v_saved_count := v_saved_count + 1;
  END LOOP;
  
  RETURN v_saved_count;
END;
$$;


ALTER FUNCTION "public"."save_adventure_answers"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_answers" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid" DEFAULT NULL::"uuid", "p_selected_option_id" "jsonb" DEFAULT NULL::"jsonb", "p_answer_text" "text" DEFAULT NULL::"text", "p_is_correct" boolean DEFAULT NULL::boolean, "p_answer_data" "jsonb" DEFAULT NULL::"jsonb", "p_element_id" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_answer_id UUID;
BEGIN
  INSERT INTO user_answers (
    question_id,
    user_id,
    attempt_id,
    selected_option_id,
    answer_text,
    is_correct,
    answer_data,
    element_id,
    answered_at
  ) VALUES (
    p_question_id,
    p_user_id,
    p_attempt_id,
    p_selected_option_id,
    p_answer_text,
    p_is_correct,
    p_answer_data,
    p_element_id,
    NOW()
  )
  ON CONFLICT (question_id, user_id, attempt_id, element_id)
  DO UPDATE SET
    selected_option_id = EXCLUDED.selected_option_id,
    answer_text = EXCLUDED.answer_text,
    is_correct = EXCLUDED.is_correct,
    answer_data = EXCLUDED.answer_data,
    answered_at = EXCLUDED.answered_at,
    updated_at = NOW()
  RETURNING id INTO v_answer_id;
  
  RETURN v_answer_id;
END;
$$;


ALTER FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid" DEFAULT NULL::"uuid", "p_selected_option_id" "uuid" DEFAULT NULL::"uuid", "p_answer_text" "text" DEFAULT NULL::"text", "p_is_correct" boolean DEFAULT NULL::boolean, "p_answer_data" "jsonb" DEFAULT NULL::"jsonb", "p_element_id" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
  v_answer_id UUID;
BEGIN
  INSERT INTO user_answers (
    question_id,
    user_id,
    attempt_id,
    selected_option_id,
    answer_text,
    is_correct,
    answer_data,
    element_id,
    answered_at
  ) VALUES (
    p_question_id,
    p_user_id,
    p_attempt_id,
    p_selected_option_id,
    p_answer_text,
    p_is_correct,
    p_answer_data,
    p_element_id,
    NOW()
  )
  ON CONFLICT (question_id, user_id, attempt_id, element_id)
  DO UPDATE SET
    selected_option_id = EXCLUDED.selected_option_id,
    answer_text = EXCLUDED.answer_text,
    is_correct = EXCLUDED.is_correct,
    answer_data = EXCLUDED.answer_data,
    answered_at = EXCLUDED.answered_at,
    updated_at = NOW()
  RETURNING id INTO v_answer_id;
  
  RETURN v_answer_id;
END;
$$;


ALTER FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "uuid", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_user_answer_v2"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid" DEFAULT NULL::"uuid", "p_challenge_id" "uuid" DEFAULT NULL::"uuid", "p_selected_option_id" "jsonb" DEFAULT NULL::"jsonb", "p_answer_text" "text" DEFAULT NULL::"text", "p_is_correct" boolean DEFAULT NULL::boolean, "p_answer_data" "jsonb" DEFAULT NULL::"jsonb", "p_element_id" "text" DEFAULT NULL::"text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_answer_id UUID;
  v_challenge_id UUID;
BEGIN
  -- Si no se proporciona challenge_id, inferirlo desde question_id
  IF p_challenge_id IS NULL AND p_question_id IS NOT NULL THEN
    SELECT challenge_id INTO v_challenge_id
    FROM challenge_questions
    WHERE id = p_question_id;
  ELSE
    v_challenge_id := p_challenge_id;
  END IF;

  -- Insertar o actualizar respuesta
  INSERT INTO user_answers (
    question_id,
    user_id,
    attempt_id,
    challenge_id,
    selected_option_id,
    answer_text,
    is_correct,
    answer_data,
    element_id,
    answered_at
  )
  VALUES (
    p_question_id,
    p_user_id,
    p_attempt_id,
    v_challenge_id,
    p_selected_option_id,
    p_answer_text,
    p_is_correct,
    p_answer_data,
    p_element_id,
    NOW()
  )
  ON CONFLICT (question_id, user_id, attempt_id, element_id)
  DO UPDATE SET
    challenge_id = EXCLUDED.challenge_id,
    selected_option_id = EXCLUDED.selected_option_id,
    answer_text = EXCLUDED.answer_text,
    is_correct = EXCLUDED.is_correct,
    answer_data = EXCLUDED.answer_data,
    updated_at = NOW()
  RETURNING id INTO v_answer_id;

  RETURN v_answer_id;
END;
$$;


ALTER FUNCTION "public"."save_user_answer_v2"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_challenge_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."save_user_answer_v2"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_challenge_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") IS 'Guarda o actualiza una respuesta de usuario con soporte para challenge_id. Versi├│n 2 corregida con JSONB.';



CREATE OR REPLACE FUNCTION "public"."search_students"("search_term" "text", "search_limit" integer DEFAULT 20) RETURNS TABLE("id" "uuid", "username" "text", "name" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN QUERY
    SELECT DISTINCT
        s.id,
        s.username,
        CONCAT(p.name, ' ', p.last_name) as name
    FROM students s
    INNER JOIN profiles p ON s.id = p.id
    WHERE 
        LOWER(s.username) ILIKE LOWER(search_term)
        OR LOWER(p.name) ILIKE LOWER(search_term)
        OR LOWER(p.last_name) ILIKE LOWER(search_term)
        OR LOWER(CONCAT(p.name, ' ', p.last_name)) ILIKE LOWER(search_term)
    ORDER BY s.username
    LIMIT search_limit;
END;
$$;


ALTER FUNCTION "public"."search_students"("search_term" "text", "search_limit" integer) OWNER TO "postgres";


COMMENT ON FUNCTION "public"."search_students"("search_term" "text", "search_limit" integer) IS 'Busca estudiantes por username, nombre, apellido o nombre completo con soporte para b├║squedas parciales (ILIKE)';



CREATE OR REPLACE FUNCTION "public"."start_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") RETURNS TABLE("attempt_id" "uuid", "attempt_number" integer, "can_start" boolean, "message" "text")
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  -- Usar la funci├│n principal y descartar la columna is_continuing para compatibilidad
  RETURN QUERY 
  SELECT 
    soca.attempt_id,
    soca.attempt_number,
    soca.can_start,
    soca.message
  FROM start_or_continue_adventure_attempt(p_student_id, p_adventure_id) AS soca;
END;
$$;


ALTER FUNCTION "public"."start_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."start_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") IS 'Funci├│n wrapper que mantiene compatibilidad con la API existente';



CREATE OR REPLACE FUNCTION "public"."start_or_continue_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") RETURNS TABLE("attempt_id" "uuid", "attempt_number" integer, "can_start" boolean, "message" "text", "is_continuing" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
  v_max_attempts INTEGER;
  v_current_attempts INTEGER;
  v_next_attempt_number INTEGER;
  v_new_attempt_id UUID;
  v_existing_attempt_id UUID;
  v_existing_attempt_number INTEGER;
BEGIN
  -- Verificar acceso a la aventura
  IF NOT check_student_adventure_access_with_hierarchy(p_student_id, p_adventure_id) THEN
    RETURN QUERY SELECT NULL::UUID, 0, false, 'No tienes acceso a esta aventura'::TEXT, false;
    RETURN;
  END IF;

  -- PRIMERO: Verificar si ya hay un intento en progreso
  SELECT saa.id, saa.attempt_number 
  INTO v_existing_attempt_id, v_existing_attempt_number
  FROM student_adventure_attempts saa
  WHERE saa.student_id = p_student_id 
  AND saa.adventure_id = p_adventure_id 
  AND saa.status = 'in_progress'
  ORDER BY saa.started_at DESC
  LIMIT 1;

  IF v_existing_attempt_id IS NOT NULL THEN
    -- Ya hay un intento en progreso, devolver el ID existente para continuar
    RETURN QUERY SELECT v_existing_attempt_id, v_existing_attempt_number, true, 'Continuando intento en progreso'::TEXT, true;
    RETURN;
  END IF;

  -- Si no hay intento en progreso, proceder a crear uno nuevo
  
  -- Obtener configuraci├│n de intentos m├íximos
  SELECT ac.max_attempts INTO v_max_attempts
  FROM adventure_config ac
  WHERE ac.adventure_id = p_adventure_id;

  -- Contar intentos totales (incluyendo completados y fallidos)
  SELECT COUNT(*) INTO v_current_attempts
  FROM student_adventure_attempts saa
  WHERE saa.student_id = p_student_id AND saa.adventure_id = p_adventure_id;

  -- Verificar si se puede iniciar un nuevo intento
  IF v_max_attempts IS NOT NULL AND v_current_attempts >= v_max_attempts THEN
    RETURN QUERY SELECT NULL::UUID, 0, false, 'Has alcanzado el l├¡mite m├íximo de intentos'::TEXT, false;
    RETURN;
  END IF;

  -- Calcular el siguiente n├║mero de intento
  v_next_attempt_number := v_current_attempts + 1;

  -- Crear nuevo intento
  INSERT INTO student_adventure_attempts (student_id, adventure_id, attempt_number, status)
  VALUES (p_student_id, p_adventure_id, v_next_attempt_number, 'in_progress')
  RETURNING id INTO v_new_attempt_id;

  RETURN QUERY SELECT v_new_attempt_id, v_next_attempt_number, true, 'Nuevo intento iniciado exitosamente'::TEXT, false;
END;
$$;


ALTER FUNCTION "public"."start_or_continue_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."start_or_continue_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") IS 'Inicia un nuevo intento de aventura o contin├║a uno existente';



CREATE OR REPLACE FUNCTION "public"."update_challenge_progress_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_challenge_progress_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_character_expressions_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_character_expressions_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_chatbox_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_chatbox_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_student_adventure_doubloons_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_student_adventure_doubloons_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_student_doubloons_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_student_doubloons_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_student_total_doubloons"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  -- Solo procesar si no es una eliminaci├│n en cascada
  -- En caso de DELETE, verificar si el estudiante a├║n existe
  IF TG_OP = 'DELETE' THEN
    -- Verificar si el estudiante a├║n existe antes de actualizar
    IF NOT EXISTS (SELECT 1 FROM public.students WHERE id = OLD.student_id) THEN
      -- El estudiante fue eliminado, no hacer nada (ya se elimin├│ por CASCADE)
      RETURN OLD;
    END IF;
    
    -- Si el estudiante a├║n existe, verificar si student_doubloons existe
    IF NOT EXISTS (SELECT 1 FROM public.student_doubloons WHERE student_id = OLD.student_id) THEN
      -- La tabla student_doubloons fue eliminada, no hacer nada
      RETURN OLD;
    END IF;
  END IF;

  -- Continuar con la l├│gica normal para INSERT/UPDATE o DELETE sin cascada
  INSERT INTO student_doubloons (student_id, total_doubloons)
  VALUES (
    COALESCE(NEW.student_id, OLD.student_id),
    (SELECT COALESCE(SUM(doubloons_earned), 0) 
     FROM student_adventure_doubloons 
     WHERE student_id = COALESCE(NEW.student_id, OLD.student_id))
  )
  ON CONFLICT (student_id) 
  DO UPDATE SET 
    total_doubloons = (
      SELECT COALESCE(SUM(doubloons_earned), 0)
      FROM student_adventure_doubloons 
      WHERE student_id = COALESCE(NEW.student_id, OLD.student_id)
    ),
    updated_at = NOW();
    
  RETURN COALESCE(NEW, OLD);
EXCEPTION
  WHEN others THEN
    -- En caso de cualquier error (como tabla no existe), simplemente retornar
    -- Esto evita que el trigger falle cuando hay eliminaciones en cascada
    RETURN COALESCE(NEW, OLD);
END;
$$;


ALTER FUNCTION "public"."update_student_total_doubloons"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_user_answers_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_user_answers_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_admin_username"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  IF NOT check_username_unique(NEW.username, NEW.id) THEN
    RAISE EXCEPTION 'El nombre de usuario ya existe';
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."validate_admin_username"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_orphaned_files"("p_files" "jsonb") RETURNS TABLE("bucket_name" "text", "file_path" "text", "is_orphaned" boolean, "reason" "text", "can_delete" boolean)
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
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
    RAISE EXCEPTION 'Acceso denegado: Solo superadministradores pueden ejecutar esta funci├│n'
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
      -- Verificar referencias seg├║n el bucket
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
          -- Verificar en challenge_questions.configuration (m├®todo principal)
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
          -- Verificar en challenge_questions.configuration (m├®todo principal)
          IF EXISTS (
            SELECT 1 FROM challenge_questions cq
            WHERE cq.configuration::TEXT LIKE '%point-click-objects%'
              AND cq.configuration::TEXT LIKE '%' || file_path_val || '%'
          ) THEN
            is_orphan := FALSE;
            validation_reason := 'Referenciado en challenge_questions.configuration (point-click objects)';
          END IF;
          
        ELSE
          validation_reason := 'Bucket no reconocido para validaci├│n';
      END CASE;
      
      -- Si es hu├®rfano, verificar que es seguro eliminar
      IF is_orphan THEN
        -- Verificar que el archivo tiene m├ís de 24 horas
        IF EXISTS (
          SELECT 1 FROM storage.objects so 
          JOIN storage.buckets sb ON so.bucket_id = sb.id 
          WHERE sb.name = file_bucket 
            AND so.name = file_path_val 
            AND so.created_at <= NOW() - INTERVAL '24 hours'
        ) THEN
          safe_to_delete := TRUE;
          validation_reason := 'Archivo hu├®rfano confirmado (>24h)';
        ELSE
          safe_to_delete := FALSE;
          validation_reason := 'Archivo muy reciente (<24h)';
        END IF;
      END IF;
    END IF;
    
    RETURN QUERY SELECT file_bucket, file_path_val, is_orphan, validation_reason, safe_to_delete;
  END LOOP;
  
END;
$$;


ALTER FUNCTION "public"."validate_orphaned_files"("p_files" "jsonb") OWNER TO "postgres";


COMMENT ON FUNCTION "public"."validate_orphaned_files"("p_files" "jsonb") IS '
Ejemplos de uso:
SELECT * FROM validate_orphaned_files(''[
  {"bucket_name":"world-images","file_path":"old-image.jpg"},
  {"bucket_name":"character-avatars","file_path":"avatar-123.png"}
]'');

SELECT is_orphaned FROM validate_orphaned_files(p_files_json) 
WHERE NOT is_orphaned; -- Si hay resultados, NO eliminar
';



CREATE OR REPLACE FUNCTION "public"."validate_question_type_compatibility"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
DECLARE
    allowed_types VARCHAR(20)[];
BEGIN
    -- Obtener los tipos de pregunta permitidos para la mec├ínica del reto
    SELECT mt.allowed_question_types 
    INTO allowed_types
    FROM challenges c 
    JOIN mechanic_types mt ON c.mechanic_type_id = mt.id 
    WHERE c.id = NEW.challenge_id;
    
    -- Verificar si el tipo de pregunta est├í permitido
    IF NOT (NEW.question_type = ANY(allowed_types)) THEN
        RAISE EXCEPTION 'El tipo de pregunta "%" no es compatible con esta mec├ínica. Tipos permitidos: %', 
                       NEW.question_type, array_to_string(allowed_types, ', ');
    END IF;
    
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."validate_question_type_compatibility"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_student_username"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  IF NOT check_username_unique(NEW.username, NEW.id) THEN
    RAISE EXCEPTION 'El nombre de usuario ya existe';
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."validate_student_username"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_superadmin_username"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
  IF NOT check_username_unique(NEW.username, NEW.id) THEN
    RAISE EXCEPTION 'El nombre de usuario ya existe';
  END IF;
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."validate_superadmin_username"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."additional_forms" (
    "student_id" "uuid" NOT NULL,
    "gender" "text",
    "abilities" "text"[],
    "abilities_other" "text",
    "personal_state" "text",
    "personal_state_other" "text",
    "influence_of_others" "text",
    "guidance_needs" "text"[],
    "guidance_needs_other" "text",
    "interest_topics" "text"[],
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "additional_forms_abilities_check" CHECK (("abilities" <@ ARRAY['Creativo'::"text", 'Resolutivo'::"text", 'Trabajo en equipo'::"text", 'Pr├íctico'::"text", 'Te├│rico'::"text", 'otro'::"text"])),
    CONSTRAINT "additional_forms_gender_check" CHECK (("gender" = ANY (ARRAY['Masculino'::"text", 'Femenino'::"text", 'Otro / Prefiero no contestar'::"text"]))),
    CONSTRAINT "additional_forms_guidance_needs_check" CHECK (("guidance_needs" <@ ARRAY['Informaci├│n para elegir estudios'::"text", 'Conocerme mejor'::"text", 'Elegir itinerarios'::"text", 'Ayuda prelaboral o profesional'::"text", 'Relacionarme con los dem├ís'::"text", 'otro'::"text"])),
    CONSTRAINT "additional_forms_influence_of_others_check" CHECK (("influence_of_others" = ANY (ARRAY['Mucho'::"text", 'Poco'::"text", 'Nada'::"text"]))),
    CONSTRAINT "additional_forms_interest_topics_check" CHECK (("interest_topics" <@ ARRAY['Orientaci├│n profesional / Estudios posteriores'::"text", 'Acoso escolar'::"text", 'Adicciones a las tecnolog├¡as'::"text", 'Din├ímicas de cohesi├│n grupal'::"text", 'Consumo de sustancias (alcohol, tabaco, drogas)'::"text", 'Habilidades sociales'::"text", 'Adicciones al juego online'::"text", 'Autoconocimiento / Autoestima'::"text", 'Inteligencia artificial: uso y abuso'::"text", 'Educaci├│n y gesti├│n emocional'::"text", 'Viaje al mar de las emociones'::"text", 'Mindfulness'::"text", 'Prevenci├│n del suicidio'::"text", 'B├║squeda de empleo'::"text", 'Econom├¡a personal'::"text", 'Trastornos alimenticios'::"text", 'T├®cnicas y h├íbitos de estudio'::"text", 'La isla de las t├®cnicas de estudio'::"text", 'Estrategias de aprendizaje'::"text", 'Homofobia'::"text", 'Emprendimiento'::"text", 'Sexualidad y salud sexual'::"text", 'Violencia de g├®nero'::"text", 'Diversidad cultural y ├®tnica'::"text", 'Racismo y xenofobia'::"text", 'Competencias interculturales'::"text"])),
    CONSTRAINT "additional_forms_personal_state_check" CHECK (("personal_state" = ANY (ARRAY['Motivado'::"text", 'Desorientado'::"text", 'Estresado'::"text", 'Indiferente'::"text", 'otro'::"text"])))
);


ALTER TABLE "public"."additional_forms" OWNER TO "postgres";


COMMENT ON TABLE "public"."additional_forms" IS 'Informaci├│n adicional recopilada de estudiantes';



COMMENT ON CONSTRAINT "additional_forms_abilities_check" ON "public"."additional_forms" IS 'Permite valores predefinidos m├ís "otro" para habilidades';



COMMENT ON CONSTRAINT "additional_forms_guidance_needs_check" ON "public"."additional_forms" IS 'Permite valores predefinidos m├ís "otro" para necesidades de orientaci├│n';



COMMENT ON CONSTRAINT "additional_forms_personal_state_check" ON "public"."additional_forms" IS 'Permite valores predefinidos m├ís "otro" para estado personal';



CREATE TABLE IF NOT EXISTS "public"."admins" (
    "id" "uuid" NOT NULL,
    "username" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."admins" OWNER TO "postgres";


COMMENT ON TABLE "public"."admins" IS 'Informaci├│n espec├¡fica de administradores/tutores';



CREATE TABLE IF NOT EXISTS "public"."adventure_config" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "adventure_id" "uuid",
    "max_attempts" integer,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."adventure_config" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."adventures" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "world_id" "uuid",
    "name" character varying(255) NOT NULL,
    "description" "text",
    "order_num" integer NOT NULL,
    "active" boolean DEFAULT true,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "block" "text"
);


ALTER TABLE "public"."adventures" OWNER TO "postgres";


COMMENT ON TABLE "public"."adventures" IS 'Aventuras espec├¡ficas dentro de cada mundo';



CREATE TABLE IF NOT EXISTS "public"."answer_options" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "question_id" "uuid",
    "option_text" "text",
    "is_correct" boolean DEFAULT false,
    "order_num" integer,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."answer_options" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."centers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "type" "text" NOT NULL,
    "locality" "text" NOT NULL,
    "province" "text" NOT NULL,
    "country" "text" DEFAULT 'Espa├▒a'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "centers_type_check" CHECK (("type" = ANY (ARRAY['publico'::"text", 'concertado'::"text", 'privado'::"text"])))
);


ALTER TABLE "public"."centers" OWNER TO "postgres";


COMMENT ON TABLE "public"."centers" IS 'Almacena los centros educativos registrados en el sistema.';



CREATE TABLE IF NOT EXISTS "public"."challenge_questions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "challenge_id" "uuid",
    "question" "text" NOT NULL,
    "question_type" character varying(20) NOT NULL,
    "order_num" integer NOT NULL,
    "required" boolean DEFAULT true,
    "configuration" "jsonb",
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "challenge_questions_question_type_check" CHECK ((("question_type")::"text" = ANY (ARRAY[('multiple_choice'::character varying)::"text", ('drag_drop'::character varying)::"text", ('open_text'::character varying)::"text", ('point_click'::character varying)::"text"])))
);


ALTER TABLE "public"."challenge_questions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."challenge_status" (
    "id" bigint NOT NULL,
    "student_id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "adventure_id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "challenge_id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL
);


ALTER TABLE "public"."challenge_status" OWNER TO "postgres";


COMMENT ON TABLE "public"."challenge_status" IS 'Almacena el reto por el que va el usuario';



ALTER TABLE "public"."challenge_status" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."challenge_status_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."challenges" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "adventure_id" "uuid",
    "mechanic_type_id" "uuid",
    "name" character varying(255) NOT NULL,
    "order_num" integer NOT NULL,
    "reward_amount" integer DEFAULT 20,
    "instructions" "text",
    "game_configuration" "jsonb",
    "background_image_url" character varying(500),
    "active" boolean DEFAULT true,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "loading_image_url" character varying(500)
);


ALTER TABLE "public"."challenges" OWNER TO "postgres";


COMMENT ON TABLE "public"."challenges" IS 'Retos individuales dentro de cada aventura';



COMMENT ON COLUMN "public"."challenges"."background_image_url" IS 'URL de imagen de fondo personalizada del reto. Las mec├ínicas heredan este fondo';



CREATE TABLE IF NOT EXISTS "public"."character_expressions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "character_id" "uuid" NOT NULL,
    "emotion" character varying(50) NOT NULL,
    "avatar_file_path" character varying(500) NOT NULL,
    "is_default" boolean DEFAULT false,
    "file_size" integer,
    "file_type" character varying(50),
    "created_at" timestamp without time zone DEFAULT "now"(),
    "updated_at" timestamp without time zone DEFAULT "now"(),
    "created_by" "uuid"
);


ALTER TABLE "public"."character_expressions" OWNER TO "postgres";


COMMENT ON TABLE "public"."character_expressions" IS 'Expresiones m├║ltiples de personajes con archivos de avatar almacenados en Supabase Storage';



COMMENT ON COLUMN "public"."character_expressions"."character_id" IS 'Referencia al personaje propietario de esta expresi├│n';



COMMENT ON COLUMN "public"."character_expressions"."emotion" IS 'Nombre de la emoci├│n (ej: happy, sad, angry, neutral, thinking)';



COMMENT ON COLUMN "public"."character_expressions"."avatar_file_path" IS 'Ruta del archivo en el bucket character-avatars';



COMMENT ON COLUMN "public"."character_expressions"."is_default" IS 'Indica si esta expresi├│n es la por defecto para el personaje';



COMMENT ON COLUMN "public"."character_expressions"."file_size" IS 'Tama├▒o del archivo en bytes';



COMMENT ON COLUMN "public"."character_expressions"."file_type" IS 'Tipo MIME del archivo (image/png, image/jpeg, etc.)';



CREATE TABLE IF NOT EXISTS "public"."characters" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" character varying(100) NOT NULL,
    "description" "text",
    "avatar_file_path" character varying(500),
    "avatar_file_size" integer,
    "avatar_file_type" character varying(50),
    "text_color" character varying(7),
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."characters" OWNER TO "postgres";


COMMENT ON TABLE "public"."characters" IS 'Personajes que aparecen en di├ílogos y escenas';



COMMENT ON COLUMN "public"."characters"."avatar_file_path" IS 'Ruta del archivo de avatar en el bucket de storage';



CREATE OR REPLACE VIEW "public"."character_expressions_with_urls" AS
 SELECT "ce"."id",
    "ce"."character_id",
    "ce"."emotion",
    "ce"."avatar_file_path",
    "ce"."is_default",
    "ce"."file_size",
    "ce"."file_type",
    "ce"."created_at",
    "ce"."updated_at",
    "ce"."created_by",
    "public"."get_character_expression_avatar_url"(("ce"."avatar_file_path")::"text") AS "avatar_url",
    "c"."name" AS "character_name"
   FROM ("public"."character_expressions" "ce"
     LEFT JOIN "public"."characters" "c" ON (("c"."id" = "ce"."character_id")));


ALTER VIEW "public"."character_expressions_with_urls" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."characters_with_urls" AS
 SELECT "id",
    "name",
    "description",
    "avatar_file_path",
    "avatar_file_size",
    "avatar_file_type",
    "text_color",
    "created_by",
    "created_at",
    "public"."get_character_avatar_url"(("avatar_file_path")::"text") AS "computed_avatar_url"
   FROM "public"."characters" "c";


ALTER VIEW "public"."characters_with_urls" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."chatbox_categories" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "label" character varying(255) NOT NULL,
    "description" "text",
    "order_num" integer DEFAULT 1 NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "chatbox_categories_label_length" CHECK (("char_length"(("label")::"text") >= 3)),
    CONSTRAINT "chatbox_categories_order_positive" CHECK (("order_num" > 0))
);


ALTER TABLE "public"."chatbox_categories" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."chatbox_interactions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "challenge_id" "uuid",
    "world_id" "uuid",
    "category_id" "uuid",
    "option_id" "uuid",
    "user_id" "uuid",
    "interaction_type" character varying(50) NOT NULL,
    "interaction_time" timestamp with time zone DEFAULT "now"(),
    "session_id" character varying(255),
    CONSTRAINT "chatbox_interactions_context" CHECK ((("challenge_id" IS NOT NULL) OR ("world_id" IS NOT NULL))),
    CONSTRAINT "chatbox_interactions_interaction_type_check" CHECK ((("interaction_type")::"text" = ANY (ARRAY[('chatbox_opened'::character varying)::"text", ('category_selected'::character varying)::"text", ('option_selected'::character varying)::"text", ('help_requested'::character varying)::"text"])))
);


ALTER TABLE "public"."chatbox_interactions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."chatbox_options" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "category_id" "uuid" NOT NULL,
    "challenge_id" "uuid",
    "world_id" "uuid",
    "question" character varying(500) NOT NULL,
    "answer" "text" NOT NULL,
    "order_num" integer DEFAULT 1 NOT NULL,
    "active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "chatbox_options_answer_length" CHECK (("char_length"("answer") >= 10)),
    CONSTRAINT "chatbox_options_order_positive" CHECK (("order_num" >= 0)),
    CONSTRAINT "chatbox_options_question_length" CHECK (("char_length"(("question")::"text") >= 5)),
    CONSTRAINT "chatbox_options_scope" CHECK (((("challenge_id" IS NOT NULL) AND ("world_id" IS NULL)) OR (("challenge_id" IS NULL) AND ("world_id" IS NOT NULL))))
);


ALTER TABLE "public"."chatbox_options" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."classroom_access_mode" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "classroom_id" "uuid" NOT NULL,
    "mode" character varying(20) DEFAULT 'full_access'::character varying NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "classroom_access_mode_mode_check" CHECK ((("mode")::"text" = ANY (ARRAY[('full_access'::character varying)::"text", ('whitelist'::character varying)::"text", ('blacklist'::character varying)::"text"])))
);


ALTER TABLE "public"."classroom_access_mode" OWNER TO "postgres";


COMMENT ON TABLE "public"."classroom_access_mode" IS 'Define el modo de acceso por defecto para un aula (acceso total, lista blanca o lista negra).';



CREATE TABLE IF NOT EXISTS "public"."classroom_adventure_access" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "classroom_id" "uuid" NOT NULL,
    "adventure_id" "uuid" NOT NULL,
    "access_type" character varying(20) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "classroom_adventure_access_access_type_check" CHECK ((("access_type")::"text" = ANY (ARRAY[('allowed'::character varying)::"text", ('restricted'::character varying)::"text"])))
);


ALTER TABLE "public"."classroom_adventure_access" OWNER TO "postgres";


COMMENT ON TABLE "public"."classroom_adventure_access" IS 'Reglas de acceso a aventuras para un aula espec├¡fica, usadas en modos whitelist/blacklist.';



CREATE TABLE IF NOT EXISTS "public"."classroom_users" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "classroom_id" "uuid" NOT NULL,
    "student_id" "uuid" NOT NULL,
    "assigned_at" timestamp with time zone DEFAULT "now"(),
    "assigned_by" "uuid"
);


ALTER TABLE "public"."classroom_users" OWNER TO "postgres";


COMMENT ON TABLE "public"."classroom_users" IS 'Tabla de relaci├│n que asigna estudiantes a aulas.';



CREATE TABLE IF NOT EXISTS "public"."classrooms" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "center_id" "uuid" NOT NULL,
    "course" "text" NOT NULL,
    "group_name" "text" NOT NULL,
    "educational_stage" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "classrooms_educational_stage_check" CHECK (("educational_stage" = ANY (ARRAY['eso'::"text", 'bachillerato'::"text", 'fp_basico'::"text", 'fp_medio'::"text", 'fp_superior'::"text"])))
);


ALTER TABLE "public"."classrooms" OWNER TO "postgres";


COMMENT ON TABLE "public"."classrooms" IS 'Define las aulas o grupos dentro de un centro educativo.';



CREATE TABLE IF NOT EXISTS "public"."dialogues" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "scene_id" "uuid",
    "character_id" "uuid",
    "emotion" character varying(50),
    "context_description" "text",
    "text" "text" NOT NULL,
    "order_num" integer NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."dialogues" OWNER TO "postgres";


COMMENT ON TABLE "public"."dialogues" IS 'Di├ílogos espec├¡ficos dentro de cada escena';



COMMENT ON COLUMN "public"."dialogues"."emotion" IS 'Emoci├│n del personaje durante este di├ílogo (conecta con character_expressions.emotion)';



COMMENT ON COLUMN "public"."dialogues"."context_description" IS 'Descripci├│n del contexto: gestos, tono, instrucciones de actuaci├│n';



CREATE OR REPLACE VIEW "public"."dialogues_with_avatars" AS
 SELECT "d"."id",
    "d"."scene_id",
    "d"."character_id",
    "d"."emotion",
    "d"."context_description",
    "d"."text",
    "d"."order_num",
    "d"."created_by",
    "d"."created_at",
    "c"."name" AS "character_name",
    "c"."text_color" AS "character_text_color",
    "public"."get_dialogue_avatar_url"("d"."character_id", "d"."emotion") AS "avatar_url",
        CASE
            WHEN ("d"."emotion" IS NOT NULL) THEN "d"."emotion"
            WHEN ("d"."context_description" ~* '\((.*?)\)'::"text") THEN ("lower"("regexp_replace"("d"."context_description", '.*\(([^)]+)\).*'::"text", '\1'::"text")))::character varying
            ELSE 'neutral'::character varying
        END AS "detected_emotion"
   FROM ("public"."dialogues" "d"
     LEFT JOIN "public"."characters" "c" ON (("c"."id" = "d"."character_id")));


ALTER VIEW "public"."dialogues_with_avatars" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."mechanic_types" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" character varying(100) NOT NULL,
    "description" "text",
    "supports_questions" boolean DEFAULT true,
    "supports_multimedia" boolean DEFAULT true,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "allowed_question_types" character varying(20)[] DEFAULT (ARRAY[]::character varying[])::character varying(20)[]
);


ALTER TABLE "public"."mechanic_types" OWNER TO "postgres";


COMMENT ON TABLE "public"."mechanic_types" IS 'Tipos de mec├ínicas disponibles para los retos del juego';



COMMENT ON COLUMN "public"."mechanic_types"."supports_questions" IS 'Indica si esta mec├ínica puede tener preguntas asociadas';



COMMENT ON COLUMN "public"."mechanic_types"."supports_multimedia" IS 'Indica si esta mec├ínica puede tener archivos multimedia asociados';



CREATE TABLE IF NOT EXISTS "public"."multimedia_resources" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "challenge_id" "uuid",
    "resource_type" character varying(20),
    "url" character varying(500),
    "description" "text",
    CONSTRAINT "multimedia_resources_resource_type_check" CHECK ((("resource_type")::"text" = ANY (ARRAY[('video'::character varying)::"text", ('audio'::character varying)::"text", ('image'::character varying)::"text"])))
);


ALTER TABLE "public"."multimedia_resources" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "last_name" "text" NOT NULL,
    "role" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "profiles_role_check" CHECK (("role" = ANY (ARRAY['superadmin'::"text", 'student'::"text", 'admin'::"text"])))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


COMMENT ON TABLE "public"."profiles" IS 'Perfiles base de usuarios vinculados a auth.users de Supabase';



CREATE TABLE IF NOT EXISTS "public"."scenes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "challenge_id" "uuid",
    "scene_type" character varying(20) NOT NULL,
    "name" character varying(255),
    "environment_description" "text",
    "order_num" integer NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "scenes_scene_type_check" CHECK ((("scene_type")::"text" = ANY (ARRAY[('intro'::character varying)::"text", ('closing'::character varying)::"text"])))
);


ALTER TABLE "public"."scenes" OWNER TO "postgres";


COMMENT ON TABLE "public"."scenes" IS 'Escenas de introducci├│n y cierre de cada reto';



CREATE TABLE IF NOT EXISTS "public"."student_adventure_access" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "student_id" "uuid" NOT NULL,
    "adventure_id" "uuid" NOT NULL,
    "access_type" character varying(20) NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "created_by" "uuid",
    CONSTRAINT "student_adventure_access_access_type_check" CHECK ((("access_type")::"text" = ANY (ARRAY[('allowed'::character varying)::"text", ('restricted'::character varying)::"text"])))
);


ALTER TABLE "public"."student_adventure_access" OWNER TO "postgres";


COMMENT ON TABLE "public"."student_adventure_access" IS 'Reglas de acceso individuales para estudiantes, con prioridad sobre las reglas del aula.';



CREATE TABLE IF NOT EXISTS "public"."student_adventure_attempts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "student_id" "uuid",
    "adventure_id" "uuid",
    "attempt_number" integer NOT NULL,
    "status" character varying(20) DEFAULT 'in_progress'::character varying,
    "started_at" timestamp with time zone DEFAULT "now"(),
    "completed_at" timestamp with time zone,
    "score" integer,
    CONSTRAINT "student_adventure_attempts_status_check" CHECK ((("status")::"text" = ANY (ARRAY[('in_progress'::character varying)::"text", ('completed'::character varying)::"text", ('failed'::character varying)::"text"])))
);


ALTER TABLE "public"."student_adventure_attempts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."student_adventure_doubloons" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "student_id" "uuid" NOT NULL,
    "adventure_id" "uuid" NOT NULL,
    "attempt_id" "uuid" NOT NULL,
    "doubloons_earned" integer DEFAULT 0 NOT NULL,
    "earned_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "student_adventure_doubloons_doubloons_earned_check" CHECK (("doubloons_earned" >= 0))
);


ALTER TABLE "public"."student_adventure_doubloons" OWNER TO "postgres";


COMMENT ON TABLE "public"."student_adventure_doubloons" IS 'Registro detallado de los doblones que un estudiante ha ganado en cada intento de aventura.';



CREATE TABLE IF NOT EXISTS "public"."student_challenge_progress" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "student_id" "uuid" NOT NULL,
    "attempt_id" "uuid" NOT NULL,
    "challenge_id" "uuid" NOT NULL,
    "status" character varying(20) DEFAULT 'not_started'::character varying NOT NULL,
    "score" integer DEFAULT 0,
    "doubloons_earned" integer DEFAULT 0,
    "started_at" timestamp with time zone,
    "completed_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "student_challenge_progress_doubloons_earned_check" CHECK (("doubloons_earned" >= 0)),
    CONSTRAINT "student_challenge_progress_score_check" CHECK ((("score" >= 0) AND ("score" <= 100))),
    CONSTRAINT "student_challenge_progress_status_check" CHECK ((("status")::"text" = ANY (ARRAY[('not_started'::character varying)::"text", ('in_progress'::character varying)::"text", ('completed'::character varying)::"text", ('skipped'::character varying)::"text"])))
);


ALTER TABLE "public"."student_challenge_progress" OWNER TO "postgres";


COMMENT ON TABLE "public"."student_challenge_progress" IS 'Rastrea el progreso individual de cada reto dentro de un intento de aventura. Permite retomar retos espec├¡ficos.';



COMMENT ON COLUMN "public"."student_challenge_progress"."status" IS 'Estado del reto: not_started (sin iniciar), in_progress (iniciado), completed (completado), skipped (omitido)';



COMMENT ON COLUMN "public"."student_challenge_progress"."score" IS 'Puntuaci├│n obtenida en este reto espec├¡fico (0-100)';



COMMENT ON COLUMN "public"."student_challenge_progress"."doubloons_earned" IS 'Doblones ganados espec├¡ficamente en este reto';



CREATE TABLE IF NOT EXISTS "public"."student_doubloons" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "student_id" "uuid" NOT NULL,
    "total_doubloons" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "student_doubloons_total_doubloons_check" CHECK (("total_doubloons" >= 0))
);


ALTER TABLE "public"."student_doubloons" OWNER TO "postgres";


COMMENT ON TABLE "public"."student_doubloons" IS 'Tabla de cache que almacena la suma total de doblones para cada estudiante, actualizada por un trigger.';



CREATE TABLE IF NOT EXISTS "public"."students" (
    "id" "uuid" NOT NULL,
    "username" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "mode" "text" NOT NULL,
    "is_group_account" boolean DEFAULT false,
    CONSTRAINT "students_mode_check" CHECK (("mode" = ANY (ARRAY['classroom'::"text", 'free'::"text"])))
);


ALTER TABLE "public"."students" OWNER TO "postgres";


COMMENT ON TABLE "public"."students" IS 'Informaci├│n espec├¡fica de estudiantes';



CREATE TABLE IF NOT EXISTS "public"."superadmins" (
    "id" "uuid" NOT NULL,
    "username" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."superadmins" OWNER TO "postgres";


COMMENT ON TABLE "public"."superadmins" IS 'Informaci├│n espec├¡fica de superadministradores';



CREATE TABLE IF NOT EXISTS "public"."user_after_challenge_answer" (
    "id" bigint NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "student_id" "uuid" DEFAULT "gen_random_uuid"(),
    "challenge_id" "uuid" DEFAULT "gen_random_uuid"(),
    "answer" "text" DEFAULT '512'::"text",
    "verified" boolean DEFAULT false
);


ALTER TABLE "public"."user_after_challenge_answer" OWNER TO "postgres";


COMMENT ON TABLE "public"."user_after_challenge_answer" IS 'Despues de cada reto, se inserta la respuesta dada por el usuario';



ALTER TABLE "public"."user_after_challenge_answer" ALTER COLUMN "id" ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME "public"."user_after_challenge_answer_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



CREATE TABLE IF NOT EXISTS "public"."user_answers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "question_id" "uuid",
    "user_id" "uuid" NOT NULL,
    "attempt_id" "uuid" NOT NULL,
    "answer_text" "text",
    "is_correct" boolean,
    "answer_data" "jsonb",
    "element_id" "text",
    "answered_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "selected_option_id" "jsonb",
    "challenge_id" "uuid"
);


ALTER TABLE "public"."user_answers" OWNER TO "postgres";


COMMENT ON TABLE "public"."user_answers" IS 'Almacena todas las respuestas de los usuarios a las preguntas y sus interacciones con las mec├ínicas de los retos.';



COMMENT ON COLUMN "public"."user_answers"."element_id" IS 'Identificador ├║nico para elementos dentro de una mec├ínica (ej: ID de un objeto en un drag-and-drop).';



COMMENT ON COLUMN "public"."user_answers"."selected_option_id" IS 'Para preguntas QUIZ: puede ser un UUID ├║nico (string) o array de UUIDs (JSONB) para selecci├│n m├║ltiple';



COMMENT ON COLUMN "public"."user_answers"."challenge_id" IS 'Referencia directa al reto, facilita consultas de progreso por reto sin joins complejos';



CREATE TABLE IF NOT EXISTS "public"."worlds" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" character varying(255) NOT NULL,
    "description" "text",
    "menu_image" character varying(500),
    "order_num" integer NOT NULL,
    "active" boolean DEFAULT true,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "background_audio" character varying(500)
);


ALTER TABLE "public"."worlds" OWNER TO "postgres";


COMMENT ON TABLE "public"."worlds" IS 'Mundos tem├íticos que contienen aventuras';



COMMENT ON COLUMN "public"."worlds"."background_audio" IS 'Ruta del archivo de audio de fondo que se reproduce durante las aventuras del mundo';



ALTER TABLE ONLY "public"."additional_forms"
    ADD CONSTRAINT "additional_forms_pkey" PRIMARY KEY ("student_id");



ALTER TABLE ONLY "public"."admins"
    ADD CONSTRAINT "admins_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."admins"
    ADD CONSTRAINT "admins_username_key" UNIQUE ("username");



ALTER TABLE ONLY "public"."adventure_config"
    ADD CONSTRAINT "adventure_config_adventure_id_key" UNIQUE ("adventure_id");



ALTER TABLE ONLY "public"."adventure_config"
    ADD CONSTRAINT "adventure_config_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."adventures"
    ADD CONSTRAINT "adventures_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."answer_options"
    ADD CONSTRAINT "answer_options_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."centers"
    ADD CONSTRAINT "centers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."challenge_questions"
    ADD CONSTRAINT "challenge_questions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."challenge_status"
    ADD CONSTRAINT "challenge_status_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."challenges"
    ADD CONSTRAINT "challenges_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."character_expressions"
    ADD CONSTRAINT "character_expressions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."characters"
    ADD CONSTRAINT "characters_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."chatbox_categories"
    ADD CONSTRAINT "chatbox_categories_label_unique" UNIQUE ("label");



ALTER TABLE ONLY "public"."chatbox_categories"
    ADD CONSTRAINT "chatbox_categories_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."chatbox_interactions"
    ADD CONSTRAINT "chatbox_interactions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."chatbox_options"
    ADD CONSTRAINT "chatbox_options_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."classroom_access_mode"
    ADD CONSTRAINT "classroom_access_mode_classroom_id_key" UNIQUE ("classroom_id");



ALTER TABLE ONLY "public"."classroom_access_mode"
    ADD CONSTRAINT "classroom_access_mode_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."classroom_adventure_access"
    ADD CONSTRAINT "classroom_adventure_access_classroom_id_adventure_id_key" UNIQUE ("classroom_id", "adventure_id");



ALTER TABLE ONLY "public"."classroom_adventure_access"
    ADD CONSTRAINT "classroom_adventure_access_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."classroom_users"
    ADD CONSTRAINT "classroom_users_classroom_id_student_id_key" UNIQUE ("classroom_id", "student_id");



ALTER TABLE ONLY "public"."classroom_users"
    ADD CONSTRAINT "classroom_users_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."classrooms"
    ADD CONSTRAINT "classrooms_center_id_course_group_name_educational_stage_key" UNIQUE ("center_id", "course", "group_name", "educational_stage");



ALTER TABLE ONLY "public"."classrooms"
    ADD CONSTRAINT "classrooms_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."dialogues"
    ADD CONSTRAINT "dialogues_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."mechanic_types"
    ADD CONSTRAINT "mechanic_types_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."mechanic_types"
    ADD CONSTRAINT "mechanic_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."multimedia_resources"
    ADD CONSTRAINT "multimedia_resources_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."scenes"
    ADD CONSTRAINT "scenes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."student_adventure_access"
    ADD CONSTRAINT "student_adventure_access_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."student_adventure_access"
    ADD CONSTRAINT "student_adventure_access_student_id_adventure_id_key" UNIQUE ("student_id", "adventure_id");



ALTER TABLE ONLY "public"."student_adventure_attempts"
    ADD CONSTRAINT "student_adventure_attempts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."student_adventure_attempts"
    ADD CONSTRAINT "student_adventure_attempts_student_id_adventure_id_attempt__key" UNIQUE ("student_id", "adventure_id", "attempt_number");



ALTER TABLE ONLY "public"."student_adventure_doubloons"
    ADD CONSTRAINT "student_adventure_doubloons_attempt_id_key" UNIQUE ("attempt_id");



ALTER TABLE ONLY "public"."student_adventure_doubloons"
    ADD CONSTRAINT "student_adventure_doubloons_attempt_unique" UNIQUE ("student_id", "attempt_id");



ALTER TABLE ONLY "public"."student_adventure_doubloons"
    ADD CONSTRAINT "student_adventure_doubloons_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."student_challenge_progress"
    ADD CONSTRAINT "student_challenge_progress_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."student_challenge_progress"
    ADD CONSTRAINT "student_challenge_progress_unique_attempt_challenge" UNIQUE ("attempt_id", "challenge_id");



ALTER TABLE ONLY "public"."student_doubloons"
    ADD CONSTRAINT "student_doubloons_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."student_doubloons"
    ADD CONSTRAINT "student_doubloons_student_id_key" UNIQUE ("student_id");



ALTER TABLE ONLY "public"."students"
    ADD CONSTRAINT "students_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."students"
    ADD CONSTRAINT "students_username_key" UNIQUE ("username");



ALTER TABLE ONLY "public"."superadmins"
    ADD CONSTRAINT "superadmins_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."superadmins"
    ADD CONSTRAINT "superadmins_username_key" UNIQUE ("username");



ALTER TABLE ONLY "public"."challenge_status"
    ADD CONSTRAINT "unique_student_adventure" UNIQUE ("student_id", "adventure_id");



ALTER TABLE ONLY "public"."user_after_challenge_answer"
    ADD CONSTRAINT "unique_student_challenge" UNIQUE ("student_id", "challenge_id");



ALTER TABLE ONLY "public"."user_after_challenge_answer"
    ADD CONSTRAINT "user_after_challenge_answer_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_answers"
    ADD CONSTRAINT "user_answers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_answers"
    ADD CONSTRAINT "user_answers_unique_element_response" UNIQUE ("question_id", "user_id", "attempt_id", "element_id");



ALTER TABLE ONLY "public"."worlds"
    ADD CONSTRAINT "worlds_pkey" PRIMARY KEY ("id");



CREATE INDEX "idx_additional_forms_abilities" ON "public"."additional_forms" USING "gin" ("abilities");



CREATE INDEX "idx_additional_forms_guidance_needs" ON "public"."additional_forms" USING "gin" ("guidance_needs");



CREATE INDEX "idx_additional_forms_interest_topics" ON "public"."additional_forms" USING "gin" ("interest_topics");



CREATE INDEX "idx_adventure_config_adventure" ON "public"."adventure_config" USING "btree" ("adventure_id");



CREATE INDEX "idx_adventures_world_order" ON "public"."adventures" USING "btree" ("world_id", "order_num");



CREATE INDEX "idx_answer_options_question" ON "public"."answer_options" USING "btree" ("question_id");



CREATE INDEX "idx_challenge_progress_attempt" ON "public"."student_challenge_progress" USING "btree" ("attempt_id");



CREATE INDEX "idx_challenge_progress_challenge" ON "public"."student_challenge_progress" USING "btree" ("challenge_id");



CREATE INDEX "idx_challenge_progress_status" ON "public"."student_challenge_progress" USING "btree" ("status");



CREATE INDEX "idx_challenge_progress_student" ON "public"."student_challenge_progress" USING "btree" ("student_id");



CREATE INDEX "idx_challenge_progress_student_status" ON "public"."student_challenge_progress" USING "btree" ("student_id", "status");



CREATE INDEX "idx_challenge_questions_order" ON "public"."challenge_questions" USING "btree" ("challenge_id", "order_num");



CREATE INDEX "idx_challenges_adventure_order" ON "public"."challenges" USING "btree" ("adventure_id", "order_num");



CREATE INDEX "idx_character_expressions_character_id" ON "public"."character_expressions" USING "btree" ("character_id");



CREATE INDEX "idx_character_expressions_default" ON "public"."character_expressions" USING "btree" ("is_default");



CREATE INDEX "idx_character_expressions_emotion" ON "public"."character_expressions" USING "btree" ("emotion");



CREATE INDEX "idx_character_expressions_file_path" ON "public"."character_expressions" USING "btree" ("avatar_file_path");



CREATE INDEX "idx_chatbox_categories_active" ON "public"."chatbox_categories" USING "btree" ("active");



CREATE INDEX "idx_chatbox_categories_order" ON "public"."chatbox_categories" USING "btree" ("order_num");



CREATE INDEX "idx_chatbox_interactions_challenge_id" ON "public"."chatbox_interactions" USING "btree" ("challenge_id");



CREATE INDEX "idx_chatbox_interactions_time" ON "public"."chatbox_interactions" USING "btree" ("interaction_time");



CREATE INDEX "idx_chatbox_interactions_type" ON "public"."chatbox_interactions" USING "btree" ("interaction_type");



CREATE INDEX "idx_chatbox_interactions_user_id" ON "public"."chatbox_interactions" USING "btree" ("user_id");



CREATE INDEX "idx_chatbox_interactions_world_id" ON "public"."chatbox_interactions" USING "btree" ("world_id");



CREATE INDEX "idx_chatbox_options_active" ON "public"."chatbox_options" USING "btree" ("active");



CREATE INDEX "idx_chatbox_options_category_id" ON "public"."chatbox_options" USING "btree" ("category_id");



CREATE INDEX "idx_chatbox_options_challenge_id" ON "public"."chatbox_options" USING "btree" ("challenge_id");



CREATE INDEX "idx_chatbox_options_order" ON "public"."chatbox_options" USING "btree" ("order_num");



CREATE INDEX "idx_chatbox_options_world_id" ON "public"."chatbox_options" USING "btree" ("world_id");



CREATE INDEX "idx_classroom_adventure_access_classroom" ON "public"."classroom_adventure_access" USING "btree" ("classroom_id");



CREATE INDEX "idx_classroom_users_classroom_id" ON "public"."classroom_users" USING "btree" ("classroom_id");



CREATE INDEX "idx_classroom_users_student_id" ON "public"."classroom_users" USING "btree" ("student_id");



CREATE INDEX "idx_classrooms_center_id" ON "public"."classrooms" USING "btree" ("center_id");



CREATE INDEX "idx_dialogues_emotion" ON "public"."dialogues" USING "btree" ("emotion");



CREATE INDEX "idx_dialogues_scene_order" ON "public"."dialogues" USING "btree" ("scene_id", "order_num");



CREATE INDEX "idx_profiles_role" ON "public"."profiles" USING "btree" ("role");



CREATE INDEX "idx_scenes_challenge_type" ON "public"."scenes" USING "btree" ("challenge_id", "scene_type");



CREATE INDEX "idx_student_adventure_access_student" ON "public"."student_adventure_access" USING "btree" ("student_id");



CREATE INDEX "idx_student_adventure_attempts" ON "public"."student_adventure_attempts" USING "btree" ("student_id", "adventure_id");



CREATE INDEX "idx_student_adventure_attempts_status" ON "public"."student_adventure_attempts" USING "btree" ("student_id", "adventure_id", "status");



CREATE INDEX "idx_student_adventure_doubloons_adventure_id" ON "public"."student_adventure_doubloons" USING "btree" ("adventure_id");



CREATE INDEX "idx_student_adventure_doubloons_attempt_id" ON "public"."student_adventure_doubloons" USING "btree" ("attempt_id");



CREATE INDEX "idx_student_adventure_doubloons_earned_at" ON "public"."student_adventure_doubloons" USING "btree" ("earned_at" DESC);



CREATE INDEX "idx_student_adventure_doubloons_student_adventure" ON "public"."student_adventure_doubloons" USING "btree" ("student_id", "adventure_id");



CREATE INDEX "idx_student_adventure_doubloons_student_id" ON "public"."student_adventure_doubloons" USING "btree" ("student_id");



CREATE INDEX "idx_student_doubloons_student_id" ON "public"."student_doubloons" USING "btree" ("student_id");



CREATE INDEX "idx_students_mode" ON "public"."students" USING "btree" ("mode");



CREATE INDEX "idx_user_answers_attempt_challenge" ON "public"."user_answers" USING "btree" ("attempt_id", "challenge_id");



CREATE INDEX "idx_user_answers_attempt_id" ON "public"."user_answers" USING "btree" ("attempt_id");



CREATE INDEX "idx_user_answers_attempt_time" ON "public"."user_answers" USING "btree" ("attempt_id", "answered_at");



CREATE INDEX "idx_user_answers_challenge_id" ON "public"."user_answers" USING "btree" ("challenge_id");



CREATE INDEX "idx_user_answers_element_id" ON "public"."user_answers" USING "btree" ("element_id");



CREATE INDEX "idx_user_answers_user_id" ON "public"."user_answers" USING "btree" ("user_id");



CREATE INDEX "idx_user_answers_user_question" ON "public"."user_answers" USING "btree" ("user_id", "question_id");



CREATE OR REPLACE TRIGGER "admin_username_check" BEFORE INSERT OR UPDATE ON "public"."admins" FOR EACH ROW EXECUTE FUNCTION "public"."validate_admin_username"();



CREATE OR REPLACE TRIGGER "challenge_progress_updated_at_trigger" BEFORE UPDATE ON "public"."student_challenge_progress" FOR EACH ROW EXECUTE FUNCTION "public"."update_challenge_progress_updated_at"();



CREATE OR REPLACE TRIGGER "enforce_student_role" BEFORE INSERT ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."enforce_default_role"();



CREATE OR REPLACE TRIGGER "student_adventure_doubloons_update_total_trigger" AFTER INSERT OR DELETE OR UPDATE ON "public"."student_adventure_doubloons" FOR EACH ROW EXECUTE FUNCTION "public"."update_student_total_doubloons"();



CREATE OR REPLACE TRIGGER "student_adventure_doubloons_updated_at_trigger" BEFORE UPDATE ON "public"."student_adventure_doubloons" FOR EACH ROW EXECUTE FUNCTION "public"."update_student_adventure_doubloons_updated_at"();



CREATE OR REPLACE TRIGGER "student_doubloons_updated_at_trigger" BEFORE UPDATE ON "public"."student_doubloons" FOR EACH ROW EXECUTE FUNCTION "public"."update_student_doubloons_updated_at"();



CREATE OR REPLACE TRIGGER "student_username_check" BEFORE INSERT OR UPDATE ON "public"."students" FOR EACH ROW EXECUTE FUNCTION "public"."validate_student_username"();



CREATE OR REPLACE TRIGGER "superadmin_username_check" BEFORE INSERT OR UPDATE ON "public"."superadmins" FOR EACH ROW EXECUTE FUNCTION "public"."validate_superadmin_username"();



CREATE OR REPLACE TRIGGER "trigger_character_expressions_updated_at" BEFORE UPDATE ON "public"."character_expressions" FOR EACH ROW EXECUTE FUNCTION "public"."update_character_expressions_updated_at"();



CREATE OR REPLACE TRIGGER "trigger_clean_world_audio_on_delete" BEFORE DELETE ON "public"."worlds" FOR EACH ROW EXECUTE FUNCTION "public"."clean_world_audio_on_delete"();



CREATE OR REPLACE TRIGGER "trigger_clean_world_audio_on_update" BEFORE UPDATE ON "public"."worlds" FOR EACH ROW EXECUTE FUNCTION "public"."clean_world_audio_on_update"();



CREATE OR REPLACE TRIGGER "update_centers_updated_at" BEFORE UPDATE ON "public"."centers" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_classroom_access_mode_updated_at" BEFORE UPDATE ON "public"."classroom_access_mode" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_classroom_adventure_access_updated_at" BEFORE UPDATE ON "public"."classroom_adventure_access" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_classrooms_updated_at" BEFORE UPDATE ON "public"."classrooms" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_student_adventure_access_updated_at" BEFORE UPDATE ON "public"."student_adventure_access" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "user_answers_updated_at_trigger" BEFORE UPDATE ON "public"."user_answers" FOR EACH ROW EXECUTE FUNCTION "public"."update_user_answers_updated_at"();



CREATE OR REPLACE TRIGGER "validate_challenge_question_compatibility" BEFORE INSERT OR UPDATE ON "public"."challenge_questions" FOR EACH ROW EXECUTE FUNCTION "public"."validate_question_type_compatibility"();



ALTER TABLE ONLY "public"."additional_forms"
    ADD CONSTRAINT "additional_forms_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."admins"
    ADD CONSTRAINT "admins_id_fkey" FOREIGN KEY ("id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."adventure_config"
    ADD CONSTRAINT "adventure_config_adventure_id_fkey" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."adventures"
    ADD CONSTRAINT "adventures_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."adventures"
    ADD CONSTRAINT "adventures_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."answer_options"
    ADD CONSTRAINT "answer_options_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."answer_options"
    ADD CONSTRAINT "answer_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."challenge_questions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."centers"
    ADD CONSTRAINT "centers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."challenge_questions"
    ADD CONSTRAINT "challenge_questions_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."challenge_questions"
    ADD CONSTRAINT "challenge_questions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."challenge_status"
    ADD CONSTRAINT "challenge_status_adventure_id_fkey" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id");



ALTER TABLE ONLY "public"."challenge_status"
    ADD CONSTRAINT "challenge_status_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id");



ALTER TABLE ONLY "public"."challenges"
    ADD CONSTRAINT "challenges_adventure_id_fkey" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."challenges"
    ADD CONSTRAINT "challenges_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."challenges"
    ADD CONSTRAINT "challenges_mechanic_type_id_fkey" FOREIGN KEY ("mechanic_type_id") REFERENCES "public"."mechanic_types"("id");



ALTER TABLE ONLY "public"."character_expressions"
    ADD CONSTRAINT "character_expressions_character_id_fkey" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."character_expressions"
    ADD CONSTRAINT "character_expressions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."characters"
    ADD CONSTRAINT "characters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."chatbox_categories"
    ADD CONSTRAINT "chatbox_categories_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."chatbox_interactions"
    ADD CONSTRAINT "chatbox_interactions_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."chatbox_interactions"
    ADD CONSTRAINT "chatbox_interactions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."chatbox_interactions"
    ADD CONSTRAINT "chatbox_interactions_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."chatbox_options"
    ADD CONSTRAINT "chatbox_options_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."chatbox_categories"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."chatbox_options"
    ADD CONSTRAINT "chatbox_options_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."chatbox_options"
    ADD CONSTRAINT "chatbox_options_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."chatbox_options"
    ADD CONSTRAINT "chatbox_options_world_id_fkey" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."classroom_access_mode"
    ADD CONSTRAINT "classroom_access_mode_classroom_id_fkey" FOREIGN KEY ("classroom_id") REFERENCES "public"."classrooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."classroom_access_mode"
    ADD CONSTRAINT "classroom_access_mode_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."classroom_adventure_access"
    ADD CONSTRAINT "classroom_adventure_access_adventure_id_fkey" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."classroom_adventure_access"
    ADD CONSTRAINT "classroom_adventure_access_classroom_id_fkey" FOREIGN KEY ("classroom_id") REFERENCES "public"."classrooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."classroom_adventure_access"
    ADD CONSTRAINT "classroom_adventure_access_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."classroom_users"
    ADD CONSTRAINT "classroom_users_assigned_by_fkey" FOREIGN KEY ("assigned_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."classroom_users"
    ADD CONSTRAINT "classroom_users_classroom_id_fkey" FOREIGN KEY ("classroom_id") REFERENCES "public"."classrooms"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."classroom_users"
    ADD CONSTRAINT "classroom_users_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."classrooms"
    ADD CONSTRAINT "classrooms_center_id_fkey" FOREIGN KEY ("center_id") REFERENCES "public"."centers"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."classrooms"
    ADD CONSTRAINT "classrooms_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."dialogues"
    ADD CONSTRAINT "dialogues_character_id_fkey" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id");



ALTER TABLE ONLY "public"."dialogues"
    ADD CONSTRAINT "dialogues_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."dialogues"
    ADD CONSTRAINT "dialogues_scene_id_fkey" FOREIGN KEY ("scene_id") REFERENCES "public"."scenes"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."mechanic_types"
    ADD CONSTRAINT "mechanic_types_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."multimedia_resources"
    ADD CONSTRAINT "multimedia_resources_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scenes"
    ADD CONSTRAINT "scenes_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."scenes"
    ADD CONSTRAINT "scenes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."student_adventure_access"
    ADD CONSTRAINT "student_adventure_access_adventure_id_fkey" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_adventure_access"
    ADD CONSTRAINT "student_adventure_access_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."student_adventure_access"
    ADD CONSTRAINT "student_adventure_access_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_adventure_attempts"
    ADD CONSTRAINT "student_adventure_attempts_adventure_id_fkey" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_adventure_attempts"
    ADD CONSTRAINT "student_adventure_attempts_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_adventure_doubloons"
    ADD CONSTRAINT "student_adventure_doubloons_adventure_id_fkey" FOREIGN KEY ("adventure_id") REFERENCES "public"."adventures"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_adventure_doubloons"
    ADD CONSTRAINT "student_adventure_doubloons_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "public"."student_adventure_attempts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_adventure_doubloons"
    ADD CONSTRAINT "student_adventure_doubloons_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_challenge_progress"
    ADD CONSTRAINT "student_challenge_progress_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "public"."student_adventure_attempts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_challenge_progress"
    ADD CONSTRAINT "student_challenge_progress_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_challenge_progress"
    ADD CONSTRAINT "student_challenge_progress_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."student_doubloons"
    ADD CONSTRAINT "student_doubloons_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."students"
    ADD CONSTRAINT "students_id_fkey" FOREIGN KEY ("id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."superadmins"
    ADD CONSTRAINT "superadmins_id_fkey" FOREIGN KEY ("id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_after_challenge_answer"
    ADD CONSTRAINT "user_after_challenge_answer_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id");



ALTER TABLE ONLY "public"."user_after_challenge_answer"
    ADD CONSTRAINT "user_after_challenge_answer_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id");



ALTER TABLE ONLY "public"."user_answers"
    ADD CONSTRAINT "user_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "public"."student_adventure_attempts"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_answers"
    ADD CONSTRAINT "user_answers_challenge_id_fkey" FOREIGN KEY ("challenge_id") REFERENCES "public"."challenges"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_answers"
    ADD CONSTRAINT "user_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."challenge_questions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_answers"
    ADD CONSTRAINT "user_answers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."students"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."worlds"
    ADD CONSTRAINT "worlds_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id");



CREATE POLICY "Admins can view all interactions" ON "public"."chatbox_interactions" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."role" = ANY (ARRAY['admin'::"text", 'superadmin'::"text"]))))));



CREATE POLICY "Categories manageable by superadmin only" ON "public"."chatbox_categories" TO "authenticated" USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "Categories visible to all authenticated users" ON "public"."chatbox_categories" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Enable insert for authenticated users only" ON "public"."challenge_status" FOR INSERT TO "authenticated" WITH CHECK (("student_id" = "auth"."uid"()));



CREATE POLICY "Options manageable by superadmin only" ON "public"."chatbox_options" TO "authenticated" USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "Options visible to all authenticated users" ON "public"."chatbox_options" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Users can insert their own interactions" ON "public"."chatbox_interactions" FOR INSERT TO "authenticated" WITH CHECK ((("user_id" = "auth"."uid"()) OR ("user_id" IS NULL)));



CREATE POLICY "Users can view their own interactions" ON "public"."chatbox_interactions" FOR SELECT TO "authenticated" USING (("user_id" = "auth"."uid"()));



ALTER TABLE "public"."additional_forms" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."admins" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "admins_consolidated_select" ON "public"."admins" FOR SELECT USING (((( SELECT "auth"."uid"() AS "uid") = "id") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text")));



CREATE POLICY "admins_delete_superadmin" ON "public"."admins" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "admins_insert_superadmin" ON "public"."admins" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "admins_update_superadmin" ON "public"."admins" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



ALTER TABLE "public"."adventure_config" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "adventure_config_delete_superadmin" ON "public"."adventure_config" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "adventure_config_insert_superadmin" ON "public"."adventure_config" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "adventure_config_read_authenticated" ON "public"."adventure_config" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "adventure_config_update_superadmin" ON "public"."adventure_config" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



ALTER TABLE "public"."adventures" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."answer_options" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "attempts_consolidated_select" ON "public"."student_adventure_attempts" FOR SELECT USING ((("student_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "attempts_student_insert" ON "public"."student_adventure_attempts" FOR INSERT WITH CHECK (("student_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."centers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."challenge_questions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."challenges" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."character_expressions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "character_expressions_delete" ON "public"."character_expressions" FOR DELETE USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."role" = 'superadmin'::"text")))));



CREATE POLICY "character_expressions_insert" ON "public"."character_expressions" FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."role" = 'superadmin'::"text")))));



CREATE POLICY "character_expressions_select" ON "public"."character_expressions" FOR SELECT USING (true);



CREATE POLICY "character_expressions_update" ON "public"."character_expressions" FOR UPDATE USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."role" = 'superadmin'::"text")))));



ALTER TABLE "public"."characters" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."chatbox_categories" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."chatbox_interactions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."chatbox_options" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."classroom_access_mode" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "classroom_access_mode_admin_delete" ON "public"."classroom_access_mode" FOR DELETE USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_access_mode_admin_insert" ON "public"."classroom_access_mode" FOR INSERT WITH CHECK (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_access_mode_admin_update" ON "public"."classroom_access_mode" FOR UPDATE USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_access_mode_consolidated_select" ON "public"."classroom_access_mode" FOR SELECT USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text") OR (EXISTS ( SELECT 1
   FROM "public"."classroom_users" "cu"
  WHERE (("cu"."classroom_id" = "classroom_access_mode"."classroom_id") AND ("cu"."student_id" = ( SELECT "auth"."uid"() AS "uid")))))));



ALTER TABLE "public"."classroom_adventure_access" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "classroom_adventure_access_admin_delete" ON "public"."classroom_adventure_access" FOR DELETE USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_adventure_access_admin_insert" ON "public"."classroom_adventure_access" FOR INSERT WITH CHECK (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_adventure_access_admin_update" ON "public"."classroom_adventure_access" FOR UPDATE USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_adventure_access_consolidated_select" ON "public"."classroom_adventure_access" FOR SELECT USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text") OR (EXISTS ( SELECT 1
   FROM "public"."classroom_users" "cu"
  WHERE (("cu"."classroom_id" = "classroom_adventure_access"."classroom_id") AND ("cu"."student_id" = ( SELECT "auth"."uid"() AS "uid")))))));



ALTER TABLE "public"."classroom_users" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "classroom_users_admin_delete" ON "public"."classroom_users" FOR DELETE USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_users_admin_insert" ON "public"."classroom_users" FOR INSERT WITH CHECK (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_users_admin_update" ON "public"."classroom_users" FOR UPDATE USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "classroom_users_consolidated_select" ON "public"."classroom_users" FOR SELECT USING ((("student_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



ALTER TABLE "public"."classrooms" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."dialogues" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "doubloons_system_only" ON "public"."student_adventure_doubloons" FOR INSERT WITH CHECK (false);



CREATE POLICY "doubloons_system_only" ON "public"."student_doubloons" FOR INSERT WITH CHECK (false);



CREATE POLICY "educational_admin_policy" ON "public"."centers" USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "educational_admin_policy" ON "public"."classrooms" USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "forms_consolidated_select" ON "public"."additional_forms" FOR SELECT USING ((("student_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "forms_student_delete" ON "public"."additional_forms" FOR DELETE USING (("student_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "forms_student_insert" ON "public"."additional_forms" FOR INSERT WITH CHECK (("student_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "forms_student_update" ON "public"."additional_forms" FOR UPDATE USING (("student_id" = ( SELECT "auth"."uid"() AS "uid")));



CREATE POLICY "game_content_delete_superadmin" ON "public"."adventures" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."answer_options" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."challenge_questions" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."challenges" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."characters" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."dialogues" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."mechanic_types" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."multimedia_resources" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."scenes" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_delete_superadmin" ON "public"."worlds" FOR DELETE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."adventures" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."answer_options" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."challenge_questions" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."challenges" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."characters" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."dialogues" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."mechanic_types" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."multimedia_resources" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."scenes" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_insert_superadmin" ON "public"."worlds" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."adventures" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."answer_options" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."challenge_questions" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."challenges" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."characters" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."dialogues" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."mechanic_types" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."multimedia_resources" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."scenes" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_read_authenticated" ON "public"."worlds" FOR SELECT USING ((( SELECT "auth"."role"() AS "role") = 'authenticated'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."adventures" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."answer_options" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."challenge_questions" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."challenges" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."characters" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."dialogues" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."mechanic_types" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."multimedia_resources" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."scenes" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "game_content_update_superadmin" ON "public"."worlds" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



ALTER TABLE "public"."mechanic_types" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."multimedia_resources" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_consolidated_select" ON "public"."profiles" FOR SELECT USING (((( SELECT "auth"."uid"() AS "uid") = "id") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text") AND ("role" = 'student'::"text"))));



CREATE POLICY "profiles_insert_self" ON "public"."profiles" FOR INSERT WITH CHECK (((( SELECT "auth"."uid"() AS "uid") = "id") AND ("role" = 'student'::"text")));



CREATE POLICY "profiles_update_superadmin" ON "public"."profiles" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



ALTER TABLE "public"."scenes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."student_adventure_access" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "student_adventure_access_admin_delete" ON "public"."student_adventure_access" FOR DELETE USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "student_adventure_access_admin_insert" ON "public"."student_adventure_access" FOR INSERT WITH CHECK (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "student_adventure_access_admin_update" ON "public"."student_adventure_access" FOR UPDATE USING (("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "student_adventure_access_consolidated_select" ON "public"."student_adventure_access" FOR SELECT USING ((("student_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



ALTER TABLE "public"."student_adventure_attempts" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."student_adventure_doubloons" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "student_adventure_doubloons_consolidated_select" ON "public"."student_adventure_doubloons" FOR SELECT USING ((("student_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



ALTER TABLE "public"."student_doubloons" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "student_doubloons_consolidated_select" ON "public"."student_doubloons" FOR SELECT USING ((("student_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



ALTER TABLE "public"."students" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "students_consolidated_select" ON "public"."students" FOR SELECT USING (((( SELECT "auth"."uid"() AS "uid") = "id") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "students_insert_self" ON "public"."students" FOR INSERT WITH CHECK ((( SELECT "auth"."uid"() AS "uid") = "id"));



CREATE POLICY "students_update_superadmin" ON "public"."students" FOR UPDATE USING ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



ALTER TABLE "public"."superadmins" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "superadmins_consolidated_select" ON "public"."superadmins" FOR SELECT USING (((( SELECT "auth"."uid"() AS "uid") = "id") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text")));



CREATE POLICY "superadmins_insert_superadmin" ON "public"."superadmins" FOR INSERT WITH CHECK ("public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text"));



CREATE POLICY "superadmins_update_own" ON "public"."superadmins" FOR UPDATE USING ((( SELECT "auth"."uid"() AS "uid") = "id"));



ALTER TABLE "public"."user_answers" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "user_answers_consolidated_select" ON "public"."user_answers" FOR SELECT USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'superadmin'::"text") OR "public"."check_user_role"(( SELECT "auth"."uid"() AS "uid"), 'admin'::"text")));



CREATE POLICY "user_answers_student_insert" ON "public"."user_answers" FOR INSERT WITH CHECK (("user_id" = ( SELECT "auth"."uid"() AS "uid")));



ALTER TABLE "public"."worlds" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

























































































































































REVOKE ALL ON FUNCTION "public"."change_student_mode"("target_student_id" "uuid", "is_classroom_mode" boolean, "is_group_mode" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."change_student_mode"("target_student_id" "uuid", "is_classroom_mode" boolean, "is_group_mode" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."change_student_mode"("target_student_id" "uuid", "is_classroom_mode" boolean, "is_group_mode" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."change_student_mode"("target_student_id" "uuid", "is_classroom_mode" boolean, "is_group_mode" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."change_user_role"("target_user_id" "uuid", "new_role" "text", "new_username" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."change_user_role"("target_user_id" "uuid", "new_role" "text", "new_username" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."change_user_role"("target_user_id" "uuid", "new_role" "text", "new_username" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."change_user_role"("target_user_id" "uuid", "new_role" "text", "new_username" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."check_student_adventure_access_with_hierarchy"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."check_student_adventure_access_with_hierarchy"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_student_adventure_access_with_hierarchy"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."check_user_role"("user_uuid" "uuid", "check_role" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."check_user_role"("user_uuid" "uuid", "check_role" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_user_role"("user_uuid" "uuid", "check_role" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."check_username_unique"("new_username" "text", "exclude_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."check_username_unique"("new_username" "text", "exclude_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."check_username_unique"("new_username" "text", "exclude_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."clean_world_audio_on_delete"() TO "anon";
GRANT ALL ON FUNCTION "public"."clean_world_audio_on_delete"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."clean_world_audio_on_delete"() TO "service_role";



GRANT ALL ON FUNCTION "public"."clean_world_audio_on_update"() TO "anon";
GRANT ALL ON FUNCTION "public"."clean_world_audio_on_update"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."clean_world_audio_on_update"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."complete_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_score" integer, "p_success" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."complete_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_score" integer, "p_success" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."complete_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_score" integer, "p_success" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."complete_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_score" integer, "p_success" boolean) TO "service_role";



GRANT ALL ON FUNCTION "public"."complete_challenge_progress_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid", "p_score" integer, "p_doubloons_earned" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."complete_challenge_progress_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid", "p_score" integer, "p_doubloons_earned" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."complete_challenge_progress_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid", "p_score" integer, "p_doubloons_earned" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."create_user_profile"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_role" "text", "user_username" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."create_user_profile"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_role" "text", "user_username" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."create_user_profile"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_role" "text", "user_username" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."debug_classroom_info"("p_classroom_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."debug_classroom_info"("p_classroom_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."debug_classroom_info"("p_classroom_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."debug_student_adventure_access"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."debug_student_adventure_access"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."debug_student_adventure_access"("p_student_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."debug_student_adventure_specific"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."debug_student_adventure_specific"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."debug_student_adventure_specific"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."enforce_default_role"() TO "anon";
GRANT ALL ON FUNCTION "public"."enforce_default_role"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."enforce_default_role"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."finalize_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_total_score" integer, "p_total_doubloons" integer, "p_success" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."finalize_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_total_score" integer, "p_total_doubloons" integer, "p_success" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."finalize_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_total_score" integer, "p_total_doubloons" integer, "p_success" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."finalize_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid", "p_total_score" integer, "p_total_doubloons" integer, "p_success" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_admin_center_statistics"("center_id_param" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_admin_center_statistics"("center_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_admin_center_statistics"("center_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_admin_center_statistics"("center_id_param" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_admin_doubloons_distribution"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_admin_doubloons_distribution"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_admin_doubloons_distribution"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_admin_doubloons_distribution"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_admin_global_statistics"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_admin_global_statistics"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_admin_global_statistics"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_admin_global_statistics"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_admin_ranking_by_center"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_classroom" "text", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_admin_ranking_by_center"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_classroom" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_admin_ranking_by_center"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_classroom" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_admin_ranking_by_center"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_classroom" "text", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_admin_ranking_by_classroom"("classroom_id_param" "uuid", "filter_username" "text", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_admin_ranking_by_classroom"("classroom_id_param" "uuid", "filter_username" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_admin_ranking_by_classroom"("classroom_id_param" "uuid", "filter_username" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_admin_ranking_by_classroom"("classroom_id_param" "uuid", "filter_username" "text", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_admin_ranking_global"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_admin_ranking_global"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_admin_ranking_global"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_admin_ranking_global"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_admin_student_progress"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_username" "text", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_admin_student_progress"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_username" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_admin_student_progress"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_username" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_admin_student_progress"("center_id_param" "uuid", "filter_course" "text", "filter_stage" "text", "filter_username" "text", "page_size" integer, "page_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_allowed_question_types_for_mechanic"("mechanic_name" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."get_allowed_question_types_for_mechanic"("mechanic_name" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_allowed_question_types_for_mechanic"("mechanic_name" character varying) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_answered_questions_for_challenge_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_answered_questions_for_challenge_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_answered_questions_for_challenge_v2"("p_attempt_id" "uuid", "p_challenge_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_attempt_statistics"("attempt_id_param" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_attempt_statistics"("attempt_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_attempt_statistics"("attempt_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_attempt_statistics"("attempt_id_param" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_challenge_progress_summary_v2"("p_attempt_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_challenge_progress_summary_v2"("p_attempt_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_challenge_progress_summary_v2"("p_attempt_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_character_avatar_url"("file_path" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_character_avatar_url"("file_path" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_character_avatar_url"("file_path" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_character_expression_avatar_url"("file_path" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_character_expression_avatar_url"("file_path" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_character_expression_avatar_url"("file_path" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_dialogue_avatar_url"("p_character_id" "uuid", "p_emotion" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."get_dialogue_avatar_url"("p_character_id" "uuid", "p_emotion" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_dialogue_avatar_url"("p_character_id" "uuid", "p_emotion" character varying) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_largest_orphaned_files"("p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_largest_orphaned_files"("p_limit" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_largest_orphaned_files"("p_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_largest_orphaned_files"("p_limit" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_last_incomplete_challenge_v2"("p_attempt_id" "uuid", "p_adventure_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_last_incomplete_challenge_v2"("p_attempt_id" "uuid", "p_adventure_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_last_incomplete_challenge_v2"("p_attempt_id" "uuid", "p_adventure_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_or_create_challenge_progress_v2"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_challenge_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_or_create_challenge_progress_v2"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_challenge_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_or_create_challenge_progress_v2"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_challenge_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_orientation_academic_progress"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "performance_level_filter" "text", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_orientation_academic_progress"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "performance_level_filter" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_orientation_academic_progress"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "performance_level_filter" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orientation_academic_progress"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "performance_level_filter" "text", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_orientation_activity_patterns"("center_id_param" "uuid", "date_start" "date", "date_end" "date", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_orientation_activity_patterns"("center_id_param" "uuid", "date_start" "date", "date_end" "date", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_orientation_activity_patterns"("center_id_param" "uuid", "date_start" "date", "date_end" "date", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orientation_activity_patterns"("center_id_param" "uuid", "date_start" "date", "date_end" "date", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_orientation_comparative_analysis"("center_id_param" "uuid", "comparison_type" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_orientation_comparative_analysis"("center_id_param" "uuid", "comparison_type" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_orientation_comparative_analysis"("center_id_param" "uuid", "comparison_type" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orientation_comparative_analysis"("center_id_param" "uuid", "comparison_type" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_orientation_demographic_stats"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_orientation_demographic_stats"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orientation_demographic_stats"("center_id_param" "uuid", "filter_stage" "text", "filter_course" "text", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_orientation_engagement_metrics"("center_id_param" "uuid", "days_period" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_orientation_engagement_metrics"("center_id_param" "uuid", "days_period" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_orientation_engagement_metrics"("center_id_param" "uuid", "days_period" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orientation_engagement_metrics"("center_id_param" "uuid", "days_period" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_orientation_risk_indicators"("center_id_param" "uuid", "risk_level_filter" "text", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_orientation_risk_indicators"("center_id_param" "uuid", "risk_level_filter" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_orientation_risk_indicators"("center_id_param" "uuid", "risk_level_filter" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orientation_risk_indicators"("center_id_param" "uuid", "risk_level_filter" "text", "page_size" integer, "page_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_orientation_student_profiles"("center_id_param" "uuid", "filter_learning_style" "text", "filter_has_disabilities" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_orientation_student_profiles"("center_id_param" "uuid", "filter_learning_style" "text", "filter_has_disabilities" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orientation_student_profiles"("center_id_param" "uuid", "filter_learning_style" "text", "filter_has_disabilities" "text", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_orphaned_files_stats"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_orphaned_files_stats"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_orphaned_files_stats"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orphaned_files_stats"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_orphaned_files_summary"() FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_orphaned_files_summary"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_orphaned_files_summary"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_orphaned_files_summary"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_ranking_aula_grupal"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_ranking_aula_grupal"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_ranking_aula_grupal"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "page_size" integer, "page_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_ranking_aula_individual"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_ranking_aula_individual"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_ranking_aula_individual"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_ranking_estudiantes_grupales"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_ranking_estudiantes_grupales"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_ranking_estudiantes_grupales"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_ranking_estudiantes_grupales"("user_id" "uuid", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_ranking_libre"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_ranking_libre"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_ranking_libre"("filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text", "page_size" integer, "page_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_student_accessible_adventures_with_hierarchy"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_accessible_adventures_with_hierarchy"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_accessible_adventures_with_hierarchy"("p_student_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_student_adventure_access_summary"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_adventure_access_summary"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_adventure_access_summary"("p_student_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_student_adventure_progress"("student_id_param" "uuid", "adventure_id_param" "uuid", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_adventure_progress"("student_id_param" "uuid", "adventure_id_param" "uuid", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_adventure_progress"("student_id_param" "uuid", "adventure_id_param" "uuid", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_adventure_progress"("student_id_param" "uuid", "adventure_id_param" "uuid", "page_size" integer, "page_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_student_adventure_status_and_worlds"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_adventure_status_and_worlds"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_adventure_status_and_worlds"("p_student_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_student_attempt_analysis"("attempt_id_param" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_attempt_analysis"("attempt_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_attempt_analysis"("attempt_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_attempt_analysis"("attempt_id_param" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_student_attempt_status"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_attempt_status"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_attempt_status"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_student_attempts_optimized"("student_id_param" "uuid", "adventure_id_param" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_attempts_optimized"("student_id_param" "uuid", "adventure_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_attempts_optimized"("student_id_param" "uuid", "adventure_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_attempts_optimized"("student_id_param" "uuid", "adventure_id_param" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_student_challenge_performance"("student_id_param" "uuid", "challenge_id_param" "uuid", "adventure_id_param" "uuid", "mechanic_type_filter" "text", "page_size" integer, "page_offset" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_challenge_performance"("student_id_param" "uuid", "challenge_id_param" "uuid", "adventure_id_param" "uuid", "mechanic_type_filter" "text", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_challenge_performance"("student_id_param" "uuid", "challenge_id_param" "uuid", "adventure_id_param" "uuid", "mechanic_type_filter" "text", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_challenge_performance"("student_id_param" "uuid", "challenge_id_param" "uuid", "adventure_id_param" "uuid", "mechanic_type_filter" "text", "page_size" integer, "page_offset" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_student_comparative_analysis"("student_id_param" "uuid", "comparison_scope" "text", "adventure_id_param" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_comparative_analysis"("student_id_param" "uuid", "comparison_scope" "text", "adventure_id_param" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_comparative_analysis"("student_id_param" "uuid", "comparison_scope" "text", "adventure_id_param" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_comparative_analysis"("student_id_param" "uuid", "comparison_scope" "text", "adventure_id_param" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_student_detail"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_detail"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_detail"("p_student_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_student_doubloons_history"("p_student_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_doubloons_history"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_doubloons_history"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_doubloons_history"("p_student_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_student_individual_access_rules"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_individual_access_rules"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_individual_access_rules"("p_student_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_student_question_responses"("student_id_param" "uuid", "question_id_param" "uuid", "adventure_id_param" "uuid", "challenge_id_param" "uuid", "page_size" integer, "page_offset" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_question_responses"("student_id_param" "uuid", "question_id_param" "uuid", "adventure_id_param" "uuid", "challenge_id_param" "uuid", "page_size" integer, "page_offset" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_question_responses"("student_id_param" "uuid", "question_id_param" "uuid", "adventure_id_param" "uuid", "challenge_id_param" "uuid", "page_size" integer, "page_offset" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_student_question_responses"("p_student_id" "uuid", "p_center_id" "uuid", "p_classroom_id" "uuid", "p_adventure_id" "uuid", "p_challenge_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone) TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_question_responses"("p_student_id" "uuid", "p_center_id" "uuid", "p_classroom_id" "uuid", "p_adventure_id" "uuid", "p_challenge_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_question_responses"("p_student_id" "uuid", "p_center_id" "uuid", "p_classroom_id" "uuid", "p_adventure_id" "uuid", "p_challenge_id" "uuid", "p_start_date" timestamp with time zone, "p_end_date" timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_student_response_patterns"("student_id_param" "uuid", "date_from" timestamp with time zone, "date_to" timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_response_patterns"("student_id_param" "uuid", "date_from" timestamp with time zone, "date_to" timestamp with time zone) TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_response_patterns"("student_id_param" "uuid", "date_from" timestamp with time zone, "date_to" timestamp with time zone) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_response_patterns"("student_id_param" "uuid", "date_from" timestamp with time zone, "date_to" timestamp with time zone) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_student_total_doubloons"("p_student_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_student_total_doubloons"("p_student_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_student_total_doubloons"("p_student_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_student_total_doubloons"("p_student_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_students_with_filters"("p_search" "text", "p_center_id" "uuid", "p_classroom_id" "uuid", "p_mode" "text", "p_gender" "text", "p_abilities" "text"[], "p_personal_state" "text", "p_influence_of_others" "text", "p_guidance_needs" "text"[], "p_interest_topics" "text"[], "p_page" integer, "p_limit" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_students_with_filters"("p_search" "text", "p_center_id" "uuid", "p_classroom_id" "uuid", "p_mode" "text", "p_gender" "text", "p_abilities" "text"[], "p_personal_state" "text", "p_influence_of_others" "text", "p_guidance_needs" "text"[], "p_interest_topics" "text"[], "p_page" integer, "p_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_students_with_filters"("p_search" "text", "p_center_id" "uuid", "p_classroom_id" "uuid", "p_mode" "text", "p_gender" "text", "p_abilities" "text"[], "p_personal_state" "text", "p_influence_of_others" "text", "p_guidance_needs" "text"[], "p_interest_topics" "text"[], "p_page" integer, "p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."get_user_management"("search_term" "text", "page" integer, "page_size" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."get_user_management"("search_term" "text", "page" integer, "page_size" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_management"("search_term" "text", "page" integer, "page_size" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_management"("search_term" "text", "page" integer, "page_size" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_position_in_ranking"("user_id" "uuid", "ranking_mode" "text", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_position_in_ranking"("user_id" "uuid", "ranking_mode" "text", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_position_in_ranking"("user_id" "uuid", "ranking_mode" "text", "filter_course" "text", "filter_center" "text", "filter_stage" "text", "filter_province" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_recommended_ranking_mode"("user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_recommended_ranking_mode"("user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_recommended_ranking_mode"("user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."is_question_type_compatible"("mechanic_name" character varying, "question_type" character varying) TO "anon";
GRANT ALL ON FUNCTION "public"."is_question_type_compatible"("mechanic_name" character varying, "question_type" character varying) TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_question_type_compatible"("mechanic_name" character varying, "question_type" character varying) TO "service_role";



REVOKE ALL ON FUNCTION "public"."list_orphaned_storage_files"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_limit" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."list_orphaned_storage_files"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_limit" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."list_orphaned_storage_files"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."list_orphaned_storage_files"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_limit" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."prepare_orphaned_files_batch"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_max_files" integer, "p_max_size_mb" integer) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."prepare_orphaned_files_batch"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_max_files" integer, "p_max_size_mb" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."prepare_orphaned_files_batch"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_max_files" integer, "p_max_size_mb" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."prepare_orphaned_files_batch"("p_bucket_filter" "text", "p_days_old_minimum" integer, "p_max_files" integer, "p_max_size_mb" integer) TO "service_role";



REVOKE ALL ON FUNCTION "public"."register_new_user"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_username" "text", "is_classroom_mode" boolean, "is_group_mode" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."register_new_user"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_username" "text", "is_classroom_mode" boolean, "is_group_mode" boolean) TO "anon";
GRANT ALL ON FUNCTION "public"."register_new_user"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_username" "text", "is_classroom_mode" boolean, "is_group_mode" boolean) TO "authenticated";
GRANT ALL ON FUNCTION "public"."register_new_user"("user_id" "uuid", "user_name" "text", "user_last_name" "text", "user_username" "text", "is_classroom_mode" boolean, "is_group_mode" boolean) TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_adventure_answers"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_answers" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_adventure_answers"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_answers" "jsonb") TO "anon";
GRANT ALL ON FUNCTION "public"."save_adventure_answers"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_answers" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_adventure_answers"("p_student_id" "uuid", "p_attempt_id" "uuid", "p_answers" "jsonb") TO "service_role";



GRANT ALL ON FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "uuid", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "uuid", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "uuid", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_user_answer"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_selected_option_id" "uuid", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."save_user_answer_v2"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_challenge_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "anon";
GRANT ALL ON FUNCTION "public"."save_user_answer_v2"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_challenge_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."save_user_answer_v2"("p_user_id" "uuid", "p_attempt_id" "uuid", "p_question_id" "uuid", "p_challenge_id" "uuid", "p_selected_option_id" "jsonb", "p_answer_text" "text", "p_is_correct" boolean, "p_answer_data" "jsonb", "p_element_id" "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."search_students"("search_term" "text", "search_limit" integer) TO "anon";
GRANT ALL ON FUNCTION "public"."search_students"("search_term" "text", "search_limit" integer) TO "authenticated";
GRANT ALL ON FUNCTION "public"."search_students"("search_term" "text", "search_limit" integer) TO "service_role";



GRANT ALL ON FUNCTION "public"."start_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."start_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."start_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."start_or_continue_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."start_or_continue_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."start_or_continue_adventure_attempt"("p_student_id" "uuid", "p_adventure_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_challenge_progress_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_challenge_progress_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_challenge_progress_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_character_expressions_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_character_expressions_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_character_expressions_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_chatbox_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_chatbox_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_chatbox_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_student_adventure_doubloons_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_student_adventure_doubloons_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_student_adventure_doubloons_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_student_doubloons_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_student_doubloons_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_student_doubloons_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_student_total_doubloons"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_student_total_doubloons"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_student_total_doubloons"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



GRANT ALL ON FUNCTION "public"."update_user_answers_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_user_answers_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_user_answers_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."validate_admin_username"() TO "anon";
GRANT ALL ON FUNCTION "public"."validate_admin_username"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_admin_username"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."validate_orphaned_files"("p_files" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."validate_orphaned_files"("p_files" "jsonb") TO "anon";
GRANT ALL ON FUNCTION "public"."validate_orphaned_files"("p_files" "jsonb") TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_orphaned_files"("p_files" "jsonb") TO "service_role";



GRANT ALL ON FUNCTION "public"."validate_question_type_compatibility"() TO "anon";
GRANT ALL ON FUNCTION "public"."validate_question_type_compatibility"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_question_type_compatibility"() TO "service_role";



GRANT ALL ON FUNCTION "public"."validate_student_username"() TO "anon";
GRANT ALL ON FUNCTION "public"."validate_student_username"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_student_username"() TO "service_role";



GRANT ALL ON FUNCTION "public"."validate_superadmin_username"() TO "anon";
GRANT ALL ON FUNCTION "public"."validate_superadmin_username"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_superadmin_username"() TO "service_role";


















GRANT ALL ON TABLE "public"."additional_forms" TO "anon";
GRANT ALL ON TABLE "public"."additional_forms" TO "authenticated";
GRANT ALL ON TABLE "public"."additional_forms" TO "service_role";



GRANT ALL ON TABLE "public"."admins" TO "anon";
GRANT ALL ON TABLE "public"."admins" TO "authenticated";
GRANT ALL ON TABLE "public"."admins" TO "service_role";



GRANT ALL ON TABLE "public"."adventure_config" TO "anon";
GRANT ALL ON TABLE "public"."adventure_config" TO "authenticated";
GRANT ALL ON TABLE "public"."adventure_config" TO "service_role";



GRANT ALL ON TABLE "public"."adventures" TO "anon";
GRANT ALL ON TABLE "public"."adventures" TO "authenticated";
GRANT ALL ON TABLE "public"."adventures" TO "service_role";



GRANT ALL ON TABLE "public"."answer_options" TO "anon";
GRANT ALL ON TABLE "public"."answer_options" TO "authenticated";
GRANT ALL ON TABLE "public"."answer_options" TO "service_role";



GRANT ALL ON TABLE "public"."centers" TO "anon";
GRANT ALL ON TABLE "public"."centers" TO "authenticated";
GRANT ALL ON TABLE "public"."centers" TO "service_role";



GRANT ALL ON TABLE "public"."challenge_questions" TO "anon";
GRANT ALL ON TABLE "public"."challenge_questions" TO "authenticated";
GRANT ALL ON TABLE "public"."challenge_questions" TO "service_role";



GRANT ALL ON TABLE "public"."challenge_status" TO "anon";
GRANT ALL ON TABLE "public"."challenge_status" TO "authenticated";
GRANT ALL ON TABLE "public"."challenge_status" TO "service_role";



GRANT ALL ON SEQUENCE "public"."challenge_status_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."challenge_status_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."challenge_status_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."challenges" TO "anon";
GRANT ALL ON TABLE "public"."challenges" TO "authenticated";
GRANT ALL ON TABLE "public"."challenges" TO "service_role";



GRANT ALL ON TABLE "public"."character_expressions" TO "anon";
GRANT ALL ON TABLE "public"."character_expressions" TO "authenticated";
GRANT ALL ON TABLE "public"."character_expressions" TO "service_role";



GRANT ALL ON TABLE "public"."characters" TO "anon";
GRANT ALL ON TABLE "public"."characters" TO "authenticated";
GRANT ALL ON TABLE "public"."characters" TO "service_role";



GRANT ALL ON TABLE "public"."character_expressions_with_urls" TO "anon";
GRANT ALL ON TABLE "public"."character_expressions_with_urls" TO "authenticated";
GRANT ALL ON TABLE "public"."character_expressions_with_urls" TO "service_role";



GRANT ALL ON TABLE "public"."characters_with_urls" TO "anon";
GRANT ALL ON TABLE "public"."characters_with_urls" TO "authenticated";
GRANT ALL ON TABLE "public"."characters_with_urls" TO "service_role";



GRANT ALL ON TABLE "public"."chatbox_categories" TO "anon";
GRANT ALL ON TABLE "public"."chatbox_categories" TO "authenticated";
GRANT ALL ON TABLE "public"."chatbox_categories" TO "service_role";



GRANT ALL ON TABLE "public"."chatbox_interactions" TO "anon";
GRANT ALL ON TABLE "public"."chatbox_interactions" TO "authenticated";
GRANT ALL ON TABLE "public"."chatbox_interactions" TO "service_role";



GRANT ALL ON TABLE "public"."chatbox_options" TO "anon";
GRANT ALL ON TABLE "public"."chatbox_options" TO "authenticated";
GRANT ALL ON TABLE "public"."chatbox_options" TO "service_role";



GRANT ALL ON TABLE "public"."classroom_access_mode" TO "anon";
GRANT ALL ON TABLE "public"."classroom_access_mode" TO "authenticated";
GRANT ALL ON TABLE "public"."classroom_access_mode" TO "service_role";



GRANT ALL ON TABLE "public"."classroom_adventure_access" TO "anon";
GRANT ALL ON TABLE "public"."classroom_adventure_access" TO "authenticated";
GRANT ALL ON TABLE "public"."classroom_adventure_access" TO "service_role";



GRANT ALL ON TABLE "public"."classroom_users" TO "anon";
GRANT ALL ON TABLE "public"."classroom_users" TO "authenticated";
GRANT ALL ON TABLE "public"."classroom_users" TO "service_role";



GRANT ALL ON TABLE "public"."classrooms" TO "anon";
GRANT ALL ON TABLE "public"."classrooms" TO "authenticated";
GRANT ALL ON TABLE "public"."classrooms" TO "service_role";



GRANT ALL ON TABLE "public"."dialogues" TO "anon";
GRANT ALL ON TABLE "public"."dialogues" TO "authenticated";
GRANT ALL ON TABLE "public"."dialogues" TO "service_role";



GRANT ALL ON TABLE "public"."dialogues_with_avatars" TO "anon";
GRANT ALL ON TABLE "public"."dialogues_with_avatars" TO "authenticated";
GRANT ALL ON TABLE "public"."dialogues_with_avatars" TO "service_role";



GRANT ALL ON TABLE "public"."mechanic_types" TO "anon";
GRANT ALL ON TABLE "public"."mechanic_types" TO "authenticated";
GRANT ALL ON TABLE "public"."mechanic_types" TO "service_role";



GRANT ALL ON TABLE "public"."multimedia_resources" TO "anon";
GRANT ALL ON TABLE "public"."multimedia_resources" TO "authenticated";
GRANT ALL ON TABLE "public"."multimedia_resources" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."scenes" TO "anon";
GRANT ALL ON TABLE "public"."scenes" TO "authenticated";
GRANT ALL ON TABLE "public"."scenes" TO "service_role";



GRANT ALL ON TABLE "public"."student_adventure_access" TO "anon";
GRANT ALL ON TABLE "public"."student_adventure_access" TO "authenticated";
GRANT ALL ON TABLE "public"."student_adventure_access" TO "service_role";



GRANT ALL ON TABLE "public"."student_adventure_attempts" TO "anon";
GRANT ALL ON TABLE "public"."student_adventure_attempts" TO "authenticated";
GRANT ALL ON TABLE "public"."student_adventure_attempts" TO "service_role";



GRANT ALL ON TABLE "public"."student_adventure_doubloons" TO "anon";
GRANT ALL ON TABLE "public"."student_adventure_doubloons" TO "authenticated";
GRANT ALL ON TABLE "public"."student_adventure_doubloons" TO "service_role";



GRANT ALL ON TABLE "public"."student_challenge_progress" TO "anon";
GRANT ALL ON TABLE "public"."student_challenge_progress" TO "authenticated";
GRANT ALL ON TABLE "public"."student_challenge_progress" TO "service_role";



GRANT ALL ON TABLE "public"."student_doubloons" TO "anon";
GRANT ALL ON TABLE "public"."student_doubloons" TO "authenticated";
GRANT ALL ON TABLE "public"."student_doubloons" TO "service_role";



GRANT ALL ON TABLE "public"."students" TO "anon";
GRANT ALL ON TABLE "public"."students" TO "authenticated";
GRANT ALL ON TABLE "public"."students" TO "service_role";



GRANT ALL ON TABLE "public"."superadmins" TO "anon";
GRANT ALL ON TABLE "public"."superadmins" TO "authenticated";
GRANT ALL ON TABLE "public"."superadmins" TO "service_role";



GRANT ALL ON TABLE "public"."user_after_challenge_answer" TO "anon";
GRANT ALL ON TABLE "public"."user_after_challenge_answer" TO "authenticated";
GRANT ALL ON TABLE "public"."user_after_challenge_answer" TO "service_role";



GRANT ALL ON SEQUENCE "public"."user_after_challenge_answer_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."user_after_challenge_answer_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."user_after_challenge_answer_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."user_answers" TO "anon";
GRANT ALL ON TABLE "public"."user_answers" TO "authenticated";
GRANT ALL ON TABLE "public"."user_answers" TO "service_role";



GRANT ALL ON TABLE "public"."worlds" TO "anon";
GRANT ALL ON TABLE "public"."worlds" TO "authenticated";
GRANT ALL ON TABLE "public"."worlds" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































drop extension if exists "pg_net";


