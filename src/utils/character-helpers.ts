import { Character, CharacterExpression /* , Dialogue */ } from '@/types/game-content'
import { imageStorageService } from '@/services/image-storage.service'

/**
 * Utilities para manejo de avatares y expresiones de personajes
 */

/**
 * Helper function para obtener la URL del avatar principal de un personaje
 */
export function getAvatarUrl(character: Character): string {
  // Prioridad: archivo subido > default
  if (character.avatar_file_path) {
    return imageStorageService.getPublicUrl(character.avatar_file_path)
  }
  return '/avatars/default.png'
}

/**
 * Helper function para obtener la URL del avatar de una expresión
 */
export function getExpressionAvatarUrl(expression: CharacterExpression): string {
  // Prioridad: archivo subido > default
  if (expression.avatar_file_path) {
    return imageStorageService.getPublicUrl(expression.avatar_file_path)
  }
  return '/avatars/default.png'
}

/**
 * Obtiene la URL del avatar correcto según la emoción
 */
export function getCharacterAvatar(character: Character, emotion?: string): string {
  // Si no hay expresiones, usar avatar principal
  if (!character.expressions || character.expressions.length === 0) {
    return getAvatarUrl(character)
  }

  // Si se especifica una emoción, buscarla
  if (emotion && emotion.trim() !== '' && emotion.toLowerCase() !== 'sin emoción específica') {
    const expression = character.expressions.find(exp => 
      exp.emotion.toLowerCase() === emotion.toLowerCase()
    )
    
    if (expression) {
      // Si la expresión existe pero no tiene imagen, usar avatar principal
      if (expression.avatar_file_path) {
        return getExpressionAvatarUrl(expression)
      } else {
        return getAvatarUrl(character)
      }
    }
    
    // Si no encuentra la expresión, intentar usar la por defecto como fallback
    const defaultExpression = getDefaultExpression(character)
    if (defaultExpression && defaultExpression.avatar_file_path) {
      return getExpressionAvatarUrl(defaultExpression)
    }
    
    // Si no hay expresión por defecto, usar avatar principal
    return getAvatarUrl(character)
  }

  // Si no se especifica emoción, usar expresión por defecto si existe
  const defaultExpression = getDefaultExpression(character)
  if (defaultExpression && defaultExpression.avatar_file_path) {
    return getExpressionAvatarUrl(defaultExpression)
  }

  // Si no hay expresión por defecto, usar avatar principal
  return getAvatarUrl(character)
}

/**
 * Extrae la emoción del context_description de un diálogo
 */
export function parseEmotionFromContext(contextDescription?: string): {
  emotion: string | null
  cleanDescription: string
} {
  if (!contextDescription) {
    return { emotion: null, cleanDescription: '' }
  }

  // Buscar patrón (Emoción) al inicio
  const emotionMatch = contextDescription.match(/^\(([^)]+)\)/)
  
  if (emotionMatch) {
    return {
      emotion: emotionMatch[1].toLowerCase(),
      cleanDescription: contextDescription.replace(/^\([^)]+\)\s*/, '').trim()
    }
  }

  // Buscar palabras clave de emociones en cualquier parte del texto
  const emotions = [
    'sonriente', 'desafiante', 'preocupada', 'pensativa', 
    'enojada', 'triste', 'determinada', 'feliz', 'confundida', 
    'orgullosa', 'sorprendida', 'neutral'
  ]
  
  const lowerDescription = contextDescription.toLowerCase()
  const foundEmotion = emotions.find(emotion => 
    lowerDescription.includes(emotion)
  )

  return {
    emotion: foundEmotion || null,
    cleanDescription: contextDescription
  }
}

/**
 * Extrae emoción desde un diálogo y obtiene el avatar correcto
 */
export function getDialogueAvatar(/* dialogue: Dialogue, */ character?: Character, emotion?: string): string {  // Commented out unused parameter
  if (!character) {
    return '/avatars/default.png'
  }

  // Usar la emoción proporcionada como parámetro
  // En el futuro, cuando el tipo Dialogue tenga campos de emoción, se puede usar aquí
  return getCharacterAvatar(character, emotion)
}

/**
 * Obtiene todas las emociones disponibles para un personaje
 */
export function getAvailableEmotions(character: Character): string[] {
  if (!character.expressions) return []
  return character.expressions.map(exp => exp.emotion)
}

/**
 * Verifica si un personaje tiene una expresión específica
 */
export function hasExpression(character: Character, emotion: string): boolean {
  if (!character.expressions) return false
  return character.expressions.some(exp => 
    exp.emotion.toLowerCase() === emotion.toLowerCase()
  )
}

/**
 * Obtiene la expresión por defecto de un personaje
 */
export function getDefaultExpression(character: Character): CharacterExpression | null {
  if (!character.expressions) return null
  return character.expressions.find(exp => exp.is_default) || null
}

/**
 * Obtiene estadísticas de expresiones de un personaje
 */
export function getExpressionStats(character: Character): {
  total: number
  hasDefault: boolean
  emotions: string[]
  missingBasicEmotions: string[]
} {
  const basicEmotions = ['neutral', 'sonriente', 'enojada', 'triste']
  const expressions = character.expressions || []
  
  const availableEmotions = expressions.map(exp => exp.emotion.toLowerCase())
  const missingBasicEmotions = basicEmotions.filter(emotion => 
    !availableEmotions.includes(emotion)
  )

  return {
    total: expressions.length,
    hasDefault: expressions.some(exp => exp.is_default),
    emotions: availableEmotions,
    missingBasicEmotions
  }
}

/**
 * Valida si un personaje está listo para usar en diálogos
 */
export function isCharacterReady(character: Character): {
  ready: boolean
  issues: string[]
} {
  const issues: string[] = []
  
  if (!character.name?.trim()) {
    issues.push('Falta el nombre del personaje')
  }
  
  if (!character.expressions || character.expressions.length === 0) {
    issues.push('No tiene expresiones configuradas')
  } else {
    const stats = getExpressionStats(character)
    const defaultValidation = validateDefaultExpression(character)
    
    // Usar la nueva validación de expresión por defecto
    issues.push(...defaultValidation.issues)
    
    if (!stats.emotions.includes('neutral')) {
      issues.push('Falta la expresión neutral (recomendada)')
    }
  }
  
  return {
    ready: issues.length === 0,
    issues
  }
}

/**
 * Genera ruta sugerida para subir avatar
 */
export function generateAvatarPath(characterName: string, emotion: string): string {
  const sanitizedName = characterName.toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  
  const sanitizedEmotion = emotion.toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  
  return `characters/${sanitizedName}/${sanitizedEmotion}`
}

/**
 * Formatea el tamaño de archivo en formato legible
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

/**
 * Valida formato de archivo de imagen
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  const maxSize = 5 * 1024 * 1024 // 5MB
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  
  if (file.size > maxSize) {
    return { valid: false, error: `Archivo muy grande. Máximo ${formatFileSize(maxSize)}` }
  }
  
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: `Tipo no válido. Permitidos: ${allowedTypes.join(', ')}` }
  }
  
  return { valid: true }
}

/**
 * Obtiene la URL del avatar principal del personaje
 * Prioriza avatar en storage sobre URL externa
 * @deprecated Usar getAvatarUrl() en su lugar para consistencia
 */
export function getCharacterMainAvatar(character: Character): string {
  return getAvatarUrl(character)
}

/**
 * Determina si un personaje tiene un avatar configurado
 */
export function hasCharacterAvatar(character: Character): boolean {
  return !!(
    character.computed_avatar_url ||
    character.avatar_file_path ||
    (character.expressions && character.expressions.length > 0)
  )
}

/**
 * Valida que solo haya una expresión por defecto por personaje
 */
export function validateDefaultExpression(character: Character): {
  valid: boolean
  issues: string[]
} {
  const issues: string[] = []
  
  if (!character.expressions || character.expressions.length === 0) {
    issues.push('No tiene expresiones configuradas')
    return { valid: false, issues }
  }

  const defaultExpressions = character.expressions.filter(exp => exp.is_default)
  
  if (defaultExpressions.length === 0) {
    issues.push('No tiene ninguna expresión marcada como por defecto')
  } else if (defaultExpressions.length > 1) {
    issues.push(`Tiene ${defaultExpressions.length} expresiones marcadas como por defecto. Solo debe tener una.`)
    issues.push(`Expresiones por defecto: ${defaultExpressions.map(exp => exp.emotion).join(', ')}`)
  }

  return {
    valid: issues.length === 0,
    issues
  }
}

/**
 * Obtiene la expresión por defecto de un personaje con validación
 */
export function getDefaultExpressionSafe(character: Character): {
  expression: CharacterExpression | null
  warning?: string
} {
  if (!character.expressions || character.expressions.length === 0) {
    return { expression: null }
  }

  const defaultExpressions = character.expressions.filter(exp => exp.is_default)
  
  if (defaultExpressions.length === 0) {
    return { 
      expression: null, 
      warning: 'No hay expresión por defecto definida' 
    }
  }
  
  if (defaultExpressions.length > 1) {
    return { 
      expression: defaultExpressions[0], 
      warning: `Múltiples expresiones por defecto encontradas (${defaultExpressions.length}). Usando: ${defaultExpressions[0].emotion}` 
    }
  }

  return { expression: defaultExpressions[0] }
}

/**
 * Obtiene el avatar más representativo del personaje
 * Prioriza: expresión por defecto > avatar principal > default.png
 */
export function getRepresentativeAvatar(character: Character): string {
  // Si tiene expresiones, intentar usar la por defecto
  if (character.expressions && character.expressions.length > 0) {
    const defaultExpression = getDefaultExpression(character)
    if (defaultExpression && defaultExpression.avatar_file_path) {
      return getExpressionAvatarUrl(defaultExpression)
    }
  }
  
  // Si no hay expresión por defecto, usar avatar principal
  return getAvatarUrl(character)
}
