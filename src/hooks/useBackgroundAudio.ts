import { useEffect, useState, useRef } from 'react'
import { useSoundContext } from '@/contexts/SoundContext'

interface UseBackgroundAudioOptions {
  volume?: number
  loop?: boolean
  autoplay?: boolean
}

export const useBackgroundAudio = (
  audioSrc: string | null, 
  options: UseBackgroundAudioOptions = {}
) => {
  const { settings, getEffectiveVolume } = useSoundContext()
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playRequested, setPlayRequested] = useState(false)

  const {
    volume = 0.3,
    loop = true,
    autoplay = true
  } = options

  // Log inicial para diagnóstico
  useEffect(() => {
    console.log('useBackgroundAudio initialized:', {
      audioSrc,
      options,
      musicEnabled: settings.musicEnabled,
      masterVolume: settings.masterVolume,
      musicVolume: settings.musicVolume
    })
  }, [audioSrc, options, settings.musicEnabled, settings.masterVolume, settings.musicVolume])

  // Inicializar audio element
  useEffect(() => {
    if (!audioSrc) {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ''
        audioRef.current = null
      }
      setIsLoaded(false)
      setIsPlaying(false)
      setError(null)
      return
    }

    console.log('Initializing background audio:', audioSrc)
    
    const audio = new Audio(audioSrc)
    audio.loop = loop
    audio.preload = 'auto'
    
    const handleCanPlayThrough = () => {
      console.log('Background audio loaded successfully')
      setIsLoaded(true)
      setError(null)
    }
    
    const handleError = (e: Event) => {
      console.error('Background audio loading error:', e)
      setError('Error loading audio file')
      setIsLoaded(false)
    }
    
    const handlePlay = () => {
      setIsPlaying(true)
    }
    
    const handlePause = () => {
      setIsPlaying(false)
    }
    
    audio.addEventListener('canplaythrough', handleCanPlayThrough)
    audio.addEventListener('error', handleError)
    audio.addEventListener('play', handlePlay)
    audio.addEventListener('pause', handlePause)
    
    audioRef.current = audio
    
    // Force loading
    audio.load()
    
    return () => {
      audio.removeEventListener('canplaythrough', handleCanPlayThrough)
      audio.removeEventListener('error', handleError)
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('pause', handlePause)
      audio.pause()
      audio.src = ''
      audioRef.current = null
    }
  }, [audioSrc, loop])

  // Manejar volumen y configuraciones de música
  useEffect(() => {
    if (!audioRef.current) return
    
    const effectiveVolume = getEffectiveVolume(volume, 'music')
    audioRef.current.volume = effectiveVolume
    
    console.log('Background audio volume updated:', {
      baseVolume: volume,
      effectiveVolume,
      musicEnabled: settings.musicEnabled,
      masterVolume: settings.masterVolume,
      musicVolume: settings.musicVolume
    })
  }, [settings.musicEnabled, settings.masterVolume, settings.musicVolume, volume, getEffectiveVolume])

  // Manejar autoplay y configuraciones de música
  useEffect(() => {
    console.log('Autoplay effect triggered:', {
      hasAudio: !!audioRef.current,
      isLoaded,
      autoplay,
      musicEnabled: settings.musicEnabled,
      playRequested,
      isPlaying
    })
    
    if (!audioRef.current || !isLoaded) {
      console.log('Autoplay skipped: audio not ready')
      return
    }
    
    const shouldPlay = autoplay && settings.musicEnabled && !isPlaying
    const shouldStop = !settings.musicEnabled && isPlaying
    
    console.log('Autoplay decision:', { shouldPlay, shouldStop })
    
    if (shouldPlay) {
      console.log('Triggering autoplay...')
      setPlayRequested(true)
      play()
    } else if (shouldStop) {
      console.log('Stopping audio due to settings...')
      stop()
    }
  }, [isLoaded, settings.musicEnabled, autoplay, isPlaying])

  const play = async () => {
    console.log('play() called with state:', {
      hasAudio: !!audioRef.current,
      isLoaded,
      musicEnabled: settings.musicEnabled,
      audioSrc,
      readyState: audioRef.current?.readyState,
      networkState: audioRef.current?.networkState
    })
    
    if (!audioRef.current || !isLoaded) {
      console.log('Cannot play: audio not ready', { 
        hasAudio: !!audioRef.current, 
        isLoaded,
        musicEnabled: settings.musicEnabled 
      })
      return
    }
    
    if (!settings.musicEnabled) {
      console.log('Cannot play: music disabled in settings')
      return
    }
    
    try {
      console.log('Attempting to play background audio:', audioRef.current.src)
      await audioRef.current.play()
      console.log('Background audio started successfully')
    } catch (error) {
      console.error('Error playing background audio:', error)
      
      // Handle autoplay restrictions
      if (error instanceof Error && error.name === 'NotAllowedError') {
        console.log('Background audio blocked by autoplay policy')
        
        // Add click listener to enable audio on user interaction
        const handleUserInteraction = async () => {
          console.log('User interaction detected, attempting to play audio')
          if (audioRef.current && settings.musicEnabled) {
            try {
              await audioRef.current.play()
              console.log('Audio started after user interaction')
              document.removeEventListener('click', handleUserInteraction)
              document.removeEventListener('keydown', handleUserInteraction)
            } catch (err) {
              console.error('Still failed to play after user interaction:', err)
            }
          }
        }
        
        document.addEventListener('click', handleUserInteraction)
        document.addEventListener('keydown', handleUserInteraction)
      }
    }
  }

  const stop = () => {
    if (!audioRef.current) return
    
    console.log('Stopping background audio')
    audioRef.current.pause()
    audioRef.current.currentTime = 0
    setPlayRequested(false) // Reset para permitir reproducir nuevamente
  }

  const pause = () => {
    if (!audioRef.current) return
    
    console.log('Pausing background audio')
    audioRef.current.pause()
  }

  const resume = async () => {
    if (!audioRef.current || !settings.musicEnabled) return
    
    try {
      console.log('Resuming background audio')
      await audioRef.current.play()
    } catch (error) {
      console.error('Error resuming background audio:', error)
    }
  }

  return {
    isPlaying,
    isLoaded,
    error,
    play,
    stop,
    pause,
    resume,
    volume: audioRef.current?.volume || 0,
    duration: audioRef.current?.duration || 0,
    currentTime: audioRef.current?.currentTime || 0,
    // Debug info
    debug: {
      audioSrc,
      hasAudio: !!audioRef.current,
      playRequested,
      settings: {
        musicEnabled: settings.musicEnabled,
        masterVolume: settings.masterVolume,
        musicVolume: settings.musicVolume
      }
    }
  }
}

export default useBackgroundAudio
