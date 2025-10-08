import { useEffect } from 'react'
import { useSoundEffect } from './useSound'
import { useSoundContext } from '@/contexts/SoundContext'

interface GlobalClickSoundOptions {
  skipSelectors?: string[] // Selectores CSS para elementos que no deben sonar
}

export const useGlobalClickSound = (options: GlobalClickSoundOptions = {}) => {
  const { skipSelectors = [] } = options
  const { playSoundEffect } = useSoundEffect()
  const { settings, getEffectiveClickVolume } = useSoundContext()

  useEffect(() => {
    if (!settings.globalClickSoundEnabled || !settings.soundEnabled) return

    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target) return

      // Lista de elementos que NO deben sonar
      const defaultSkipSelectors = [
        'input[type="range"]', // Sliders
        'input[type="checkbox"]',
        'input[type="radio"]',
        '.no-sound', // Clase especial para deshabilitar sonido
        '[data-no-sound]', // Atributo especial
        'video',
        'audio',
        '.slider', // Elementos de slider
        '.switch' // Elementos de switch
      ]

      const allSkipSelectors = [...defaultSkipSelectors, ...skipSelectors]

      // Verificar si el elemento o algún padre coincide con los selectores a omitir
      const shouldSkip = allSkipSelectors.some(selector => {
        try {
          return target.matches(selector) || target.closest(selector)
        } catch (e) {
          return false
        }
      })

      if (shouldSkip) return

      // Determinar el tipo de sonido basado en el elemento
      const baseVolume = 1.0

      // Botones principales - sonido más fuerte
      if (target.matches('button') || target.closest('button')) {
        const button = target.closest('button') || target
        
        // Botones destructivos/peligrosos
        if (button.matches('.destructive') || 
            button.classList.contains('destructive') ||
            button.getAttribute('variant') === 'destructive') {
          const effectiveVolume = getEffectiveClickVolume(baseVolume * 1.2)
          if (effectiveVolume > 0) playSoundEffect('click-2', effectiveVolume)
          return
        }
        
        // Botones secundarios/outline
        if (button.matches('.outline') || 
            button.classList.contains('outline') ||
            button.getAttribute('variant') === 'outline' ||
            button.getAttribute('variant') === 'ghost') {
          const effectiveVolume = getEffectiveClickVolume(baseVolume * 0.8)
          if (effectiveVolume > 0) playSoundEffect('click-2', effectiveVolume)
          return
        }
        
        // Botones primarios (default)
        const effectiveVolume = getEffectiveClickVolume(baseVolume)
        if (effectiveVolume > 0) playSoundEffect('click-1', effectiveVolume)
        return
      }

      // Enlaces - sonido suave
      if (target.matches('a') || target.closest('a')) {
        const effectiveVolume = getEffectiveClickVolume(baseVolume * 0.7)
        if (effectiveVolume > 0) playSoundEffect('click-1', effectiveVolume)
        return
      }

      // Elementos clicables generales - sonido muy suave
      if (target.matches('[role="button"]') || 
          target.matches('.clickable') ||
          target.style.cursor === 'pointer' ||
          window.getComputedStyle(target).cursor === 'pointer') {
        const effectiveVolume = getEffectiveClickVolume(baseVolume * 0.5)
        if (effectiveVolume > 0) playSoundEffect('click-1', effectiveVolume)
        return
      }

      // Elementos con onClick handlers - sonido mínimo
      if (target.onclick || target.getAttribute('onclick')) {
        const effectiveVolume = getEffectiveClickVolume(baseVolume * 0.3)
        if (effectiveVolume > 0) playSoundEffect('click-1', effectiveVolume)
      }
    }

    // Agregar el listener al documento
    document.addEventListener('click', handleClick, { passive: true })

    return () => {
      document.removeEventListener('click', handleClick)
    }
  }, [settings.globalClickSoundEnabled, settings.soundEnabled, skipSelectors, playSoundEffect, getEffectiveClickVolume])

  return {
    // Función para marcar elementos específicos como "sin sonido"
    markNoSound: (element: HTMLElement) => {
      element.setAttribute('data-no-sound', 'true')
    },
    
    // Función para desmarcar elementos
    unmarkNoSound: (element: HTMLElement) => {
      element.removeAttribute('data-no-sound')
    }
  }
}
