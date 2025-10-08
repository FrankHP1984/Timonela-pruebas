import React, { useState } from 'react'
import { User } from 'lucide-react'
import { Character } from '@/types/game-content'
import { getAvatarUrl, getExpressionAvatarUrl } from '../utils/character-helpers'

interface CharacterAvatarProps {
  character: Character
  size?: string
  className?: string
  showExpressionAvatar?: boolean
  objectPosition?: string
}

const CharacterAvatar: React.FC<CharacterAvatarProps> = ({ 
  character, 
  size = "w-12 h-12", 
  className = "",
  showExpressionAvatar = true,
  objectPosition = "object-center"
}) => {
  const [hasImageError, setHasImageError] = useState(false)
  const [hasDefaultError, setHasDefaultError] = useState(false)

  // Determinar qué avatar mostrar
  const getAvatarSrc = (): string | null => {
    if (showExpressionAvatar && character.expressions?.length) {
      const defaultExpression = character.expressions.find(exp => exp.is_default) || character.expressions[0]
      if (defaultExpression) {
        const expressionAvatarUrl = getExpressionAvatarUrl(defaultExpression)
        if (expressionAvatarUrl && expressionAvatarUrl !== '/avatars/default.png') {
          return expressionAvatarUrl
        }
      }
    }
    
    // Fallback al avatar principal del personaje
    const mainAvatarUrl = getAvatarUrl(character)
    if (mainAvatarUrl && mainAvatarUrl !== '/avatars/default.png') {
      return mainAvatarUrl
    }
    
    return null
  }

  const avatarSrc = getAvatarSrc()

  const handleImageError = () => {
    if (!hasImageError) {
      setHasImageError(true)
    } else if (!hasDefaultError) {
      setHasDefaultError(true)
    }
  }

  // Si no hay imagen disponible o ha fallado la carga, mostrar placeholder
  if (!avatarSrc || hasImageError) {
    return (
      <div className={`${size} rounded-full bg-gradient-to-br from-purple-100 to-blue-100 flex items-center justify-center ${className}`}>
        <User className="h-6 w-6 text-purple-600" />
      </div>
    )
  }

  return (
    <img 
      src={avatarSrc}
      alt={character.name}
      className={`${size} rounded-full object-cover ${objectPosition} ${className}`}
      onError={handleImageError}
    />
  )
}

export default CharacterAvatar
