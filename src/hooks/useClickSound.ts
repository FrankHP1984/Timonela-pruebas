import { useCallback } from 'react'
import { useSoundEffect, SoundType } from './useSound'

type ClickSoundType = 'primary' | 'secondary' | 'destructive' | 'success' | 'navigation'

export const useClickSound = () => {
  const { playSoundEffect } = useSoundEffect()

  const playClickSound = useCallback((type: ClickSoundType = 'primary', volume: number = 0.6) => {
    let soundType: SoundType
    
    switch (type) {
      case 'destructive':
        soundType = 'click-2'
        volume *= 1.2 // Hacer más audible para acciones importantes
        break
      case 'secondary':
        soundType = 'click-2'
        volume *= 0.8 // Más suave para acciones secundarias
        break
      case 'success':
        soundType = 'click-1'
        volume *= 1.1 // Ligeramente más fuerte para confirmaciones exitosas
        break
      case 'navigation':
        soundType = 'continuar-dialogo'
        volume *= 0.7 // Suave para navegación
        break
      case 'primary':
      default:
        soundType = 'click-1'
        break
    }

    playSoundEffect(soundType, volume)
  }, [playSoundEffect])

  // Función helper para envolver onClick handlers
  const withClickSound = useCallback((
    originalOnClick: ((event: any) => void) | undefined,
    soundType: ClickSoundType = 'primary',
    volume: number = 0.6
  ) => {
    return (event: any) => {
      playClickSound(soundType, volume)
      if (originalOnClick) {
        originalOnClick(event)
      }
    }
  }, [playClickSound])

  return {
    playClickSound,
    withClickSound
  }
}
