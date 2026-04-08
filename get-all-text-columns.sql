-- Script para obtener TODAS las columnas de tipo texto de TODAS las tablas
SELECT 
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (data_type IN ('text', 'character varying', 'varchar', 'char'))
  AND table_name NOT LIKE 'pg_%'
ORDER BY table_name, ordinal_position;
