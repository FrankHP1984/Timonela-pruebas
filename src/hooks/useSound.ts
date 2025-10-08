import { useCallback, useRef, useEffect } from 'react'
import { useSoundContext } from '@/contexts/SoundContext'

// Tipos de sonidos disponibles
export type SoundType = 
  | 'aventura-comienza'
  | 'aventura-completada'
  | 'click-1'
  | 'click-2'
  | 'continuar-dialogo'
  | 'dialogue-tipeo'
  | 'doblones-conseguidos'
  | 'bien-hecho'
  | 'propulsor-nave'
  | 'por-poco'
  | 'pop-up'

// Mapa de sonidos con sus rutas
const SOUND_MAP: Record<SoundType, string> = {
  'aventura-comienza': '/sounds/fx/aventura comienza.mp3',
  'aventura-completada': '/sounds/fx/aventura completada.mp3',
  'click-1': '/sounds/fx/click 1.mp3',
  'click-2': '/sounds/fx/click 2(alternativo).mp3',
  'continuar-dialogo': '/sounds/fx/continuar dialogo.mp3',
  'dialogue-tipeo': '/sounds/fx/dialogue tipeo.mp3',
  'doblones-conseguidos': '/sounds/fx/doblones conseguidos.wav',
  'bien-hecho': '/sounds/fx/bien hecho.wav',
  'propulsor-nave': '/sounds/fx/propulsor nave.wav',
  'por-poco': '/sounds/fx/por poco.wav',
  'pop-up': '/sounds/fx/pop up.mp3'
}

interface UseSoundOptions {
  volume?: number
  loop?: boolean
  preload?: boolean
  playbackRate?: number
}

interface SoundControllers {
  play: () => void
  pause: () => void
  stop: () => void
  setVolume: (volume: number) => void
  setPlaybackRate: (rate: number) => void
  isPlaying: boolean
  duration: number
  currentTime: number
}

export const useSound = (soundType: SoundType, options: UseSoundOptions = {}) => {
  const {
    volume = 0.7,
    loop = false,
    preload = true,
    playbackRate = 1
  } = options

  const { getEffectiveVolume } = useSoundContext()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const isPlayingRef = useRef(false)

  // Inicializar el audio
  useEffect(() => {
    const audio = new Audio(SOUND_MAP[soundType])
    const effectiveVolume = getEffectiveVolume(volume, 'fx')
    audio.volume = effectiveVolume
    audio.loop = loop
    audio.playbackRate = playbackRate

    if (preload) {
      audio.preload = 'auto'
    }

    // Event listeners
    const handlePlay = () => {
      isPlayingRef.current = true
    }

    const handlePause = () => {
      isPlayingRef.current = false
    }

    const handleEnded = () => {
      isPlayingRef.current = false
    }

    const handleError = (e: Event) => {
      console.error(`Error al cargar el sonido ${soundType}:`, e)
      isPlayingRef.current = false
    }

    audio.addEventListener('play', handlePlay)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('error', handleError)

    audioRef.current = audio

    return () => {
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('error', handleError)
      audio.pause()
      audio.src = ''
    }
  }, [soundType, volume, loop, playbackRate, preload, getEffectiveVolume])

  const play = useCallback(() => {
    if (audioRef.current) {
      // Actualizar volumen en tiempo real
      const effectiveVolume = getEffectiveVolume(volume, 'fx')
      audioRef.current.volume = effectiveVolume
      
      audioRef.current.currentTime = 0
      const playPromise = audioRef.current.play()
      
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          console.error(`Error al reproducir el sonido ${soundType}:`, error)
        })
      }
    }
  }, [soundType, volume, getEffectiveVolume])

  const pause = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
    }
  }, [])

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.currentTime = 0
    }
  }, [])

  const setVolume = useCallback((newVolume: number) => {
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, newVolume))
    }
  }, [])

  const setPlaybackRate = useCallback((rate: number) => {
    if (audioRef.current) {
      audioRef.current.playbackRate = Math.max(0.25, Math.min(4, rate))
    }
  }, [])

  return {
    play,
    pause,
    stop,
    setVolume,
    setPlaybackRate,
    get isPlaying() {
      return isPlayingRef.current
    },
    get duration() {
      return audioRef.current?.duration || 0
    },
    get currentTime() {
      return audioRef.current?.currentTime || 0
    }
  } as SoundControllers
}

// Hook para múltiples sonidos
export const useSounds = (soundTypes: SoundType[], options: UseSoundOptions = {}) => {
  const sounds = soundTypes.reduce((acc, soundType) => {
    acc[soundType] = useSound(soundType, options)
    return acc
  }, {} as Record<SoundType, SoundControllers>)

  const playSound = useCallback((soundType: SoundType) => {
    if (sounds[soundType]) {
      sounds[soundType].play()
    }
  }, [sounds])

  const stopAllSounds = useCallback(() => {
    Object.values(sounds).forEach(sound => sound.stop())
  }, [sounds])

  return {
    sounds,
    playSound,
    stopAllSounds
  }
}

// Hook simplificado para efectos de sonido rápidos
export const useSoundEffect = () => {
  const { getEffectiveVolume } = useSoundContext()
  const audioCache = useRef<Record<string, HTMLAudioElement>>({})

  const playSoundEffect = useCallback((soundType: SoundType, volume: number = 0.7) => {
    const soundPath = SOUND_MAP[soundType]
    const effectiveVolume = getEffectiveVolume(volume, 'fx')
    
    // No reproducir si el volumen efectivo es 0
    if (effectiveVolume === 0) return
    
    // Usar cache para evitar crear múltiples instancias
    if (!audioCache.current[soundType]) {
      audioCache.current[soundType] = new Audio(soundPath)
    }

    const audio = audioCache.current[soundType]
    audio.volume = effectiveVolume
    audio.currentTime = 0
    
    const playPromise = audio.play()
    if (playPromise !== undefined) {
      playPromise.catch(error => {
        console.error(`Error al reproducir efecto de sonido ${soundType}:`, error)
      })
    }
  }, [getEffectiveVolume])

  // Limpiar cache al desmontar
  useEffect(() => {
    return () => {
      Object.values(audioCache.current).forEach(audio => {
        audio.pause()
        audio.src = ''
      })
      audioCache.current = {}
    }
  }, [])

  return { playSoundEffect }
}
