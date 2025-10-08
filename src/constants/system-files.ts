/**
 * Configuración de archivos de sistema que no deben ser eliminados
 * durante la limpieza de archivos huérfanos
 */

export const SYSTEM_FILES = {
  /**
   * Nombres exactos de archivos de sistema
   */
  EXACT_NAMES: [
    '.emptyFolderPlaceholder',
    '.gitkeep',
    '.gitignore',
    'readme.txt',
    'README.md',
    'index.html',
    '.DS_Store',
    'Thumbs.db',
    'desktop.ini'
  ] as const,

  /**
   * Patrones regex para archivos de sistema
   */
  PATTERNS: [
    /^\./, // archivos que empiezan con punto
    /\.placeholder$/i,
    /\.keep$/i,
    /\.gitkeep$/i,
    /\.gitignore$/i,
    /\.DS_Store$/i,
    /^Thumbs\.db$/i,
    /^desktop\.ini$/i,
    /^\.env/, // archivos de entorno
    /^\.vscode/, // configuración de VS Code
    /^node_modules/, // dependencias (por si acaso)
  ],

  /**
   * Buckets o rutas específicas que contienen archivos de sistema
   */
  SYSTEM_PATHS: [
    'system/',
    'config/',
    'templates/',
    '.git/',
    '.vscode/',
    'node_modules/'
  ]
} as const

/**
 * Verifica si un archivo es un archivo de sistema que no debe eliminarse
 */
export function isSystemFile(filePath: string): boolean {
  const fileName = filePath.split('/').pop() || ''
  const fullPath = filePath.toLowerCase()
  
  // Verificar nombres exactos
  if ((SYSTEM_FILES.EXACT_NAMES as readonly string[]).includes(fileName)) {
    return true
  }
  
  // Verificar patrones
  if (SYSTEM_FILES.PATTERNS.some(pattern => pattern.test(fileName))) {
    return true
  }
  
  // Verificar rutas de sistema
  if (SYSTEM_FILES.SYSTEM_PATHS.some(path => fullPath.includes(path.toLowerCase()))) {
    return true
  }
  
  return false
}

/**
 * Filtra archivos de sistema de una lista de archivos
 */
export function filterSystemFiles<T extends { file_path: string }>(files: T[]): T[] {
  return files.filter(file => !isSystemFile(file.file_path))
}
