import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface SoundSettings {
  masterVolume: number
  fxVolume: number
  musicVolume: number
  soundEnabled: boolean
  musicEnabled: boolean
  globalClickSoundEnabled: boolean
  clickVolume: number
}

interface SoundContextType {
  settings: SoundSettings
  updateSettings: (newSettings: Partial<SoundSettings>) => void
  toggleSound: () => void
  toggleMusic: () => void
  toggleGlobalClickSound: () => void
  setMasterVolume: (volume: number) => void
  setFxVolume: (volume: number) => void
  setMusicVolume: (volume: number) => void
  setClickVolume: (volume: number) => void
  getEffectiveVolume: (baseVolume: number, type: 'fx' | 'music') => number
  getEffectiveClickVolume: (baseVolume: number) => number
}

const defaultSettings: SoundSettings = {
  masterVolume: 0.7,
  fxVolume: 0.8,
  musicVolume: 0.6,
  soundEnabled: true,
  musicEnabled: true,
  globalClickSoundEnabled: true,
  clickVolume: 0.5
}

const STORAGE_KEY = 'timonela-sound-settings'

const SoundContext = createContext<SoundContextType | undefined>(undefined)

interface SoundProviderProps {
  children: ReactNode
}

export const SoundProvider: React.FC<SoundProviderProps> = ({ children }) => {
  const [settings, setSettings] = useState<SoundSettings>(defaultSettings)

  // Cargar configuraciones desde localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsedSettings = JSON.parse(saved)
        setSettings({ ...defaultSettings, ...parsedSettings })
      }
    } catch (error) {
      console.error('Error al cargar configuraciones de sonido:', error)
    }
  }, [])

  // Guardar configuraciones en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    } catch (error) {
      console.error('Error al guardar configuraciones de sonido:', error)
    }
  }, [settings])

  const updateSettings = (newSettings: Partial<SoundSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }))
  }

  const toggleSound = () => {
    setSettings(prev => ({ ...prev, soundEnabled: !prev.soundEnabled }))
  }

  const toggleMusic = () => {
    setSettings(prev => ({ ...prev, musicEnabled: !prev.musicEnabled }))
  }

  const toggleGlobalClickSound = () => {
    setSettings(prev => ({ ...prev, globalClickSoundEnabled: !prev.globalClickSoundEnabled }))
  }

  const setMasterVolume = (volume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, volume))
    setSettings(prev => ({ ...prev, masterVolume: clampedVolume }))
  }

  const setFxVolume = (volume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, volume))
    setSettings(prev => ({ ...prev, fxVolume: clampedVolume }))
  }

  const setMusicVolume = (volume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, volume))
    setSettings(prev => ({ ...prev, musicVolume: clampedVolume }))
  }

  const setClickVolume = (volume: number) => {
    const clampedVolume = Math.max(0, Math.min(1, volume))
    setSettings(prev => ({ ...prev, clickVolume: clampedVolume }))
  }

  const getEffectiveVolume = (baseVolume: number, type: 'fx' | 'music') => {
    if (type === 'fx' && !settings.soundEnabled) return 0
    if (type === 'music' && !settings.musicEnabled) return 0
    
    const typeVolume = type === 'fx' ? settings.fxVolume : settings.musicVolume
    return baseVolume * typeVolume * settings.masterVolume
  }

  const getEffectiveClickVolume = (baseVolume: number) => {
    if (!settings.soundEnabled || !settings.globalClickSoundEnabled) return 0
    return baseVolume * settings.clickVolume * settings.masterVolume
  }

  const value: SoundContextType = {
    settings,
    updateSettings,
    toggleSound,
    toggleMusic,
    toggleGlobalClickSound,
    setMasterVolume,
    setFxVolume,
    setMusicVolume,
    setClickVolume,
    getEffectiveVolume,
    getEffectiveClickVolume
  }

  return (
    <SoundContext.Provider value={value}>
      {children}
    </SoundContext.Provider>
  )
}

export const useSoundContext = () => {
  const context = useContext(SoundContext)
  if (context === undefined) {
    throw new Error('useSoundContext debe ser usado dentro de un SoundProvider')
  }
  return context
}
