import React from 'react'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Volume2, VolumeX, Music } from 'lucide-react'
import { useSoundContext } from '@/contexts/SoundContext'

interface SoundSettingsProps {
  className?: string
}

const SoundSettings: React.FC<SoundSettingsProps> = ({ className }) => {
  const { settings, toggleSound, toggleMusic } = useSoundContext()

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 className="h-5 w-5" />
          Configuración de Audio
        </CardTitle>
        <CardDescription>
          Controla los sonidos y música del juego
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Control de Efectos de Sonido */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {settings.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-green-600" />
            ) : (
              <VolumeX className="h-4 w-4 text-red-600" />
            )}
            <div>
              <span className="font-medium">Efectos de sonido</span>
              <p className="text-xs text-muted-foreground">Clicks, botones, notificaciones</p>
            </div>
          </div>
          <Switch
            checked={settings.soundEnabled}
            onCheckedChange={toggleSound}
          />
        </div>

        {/* Control de Música de Fondo */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {settings.musicEnabled ? (
              <Music className="h-4 w-4 text-green-600" />
            ) : (
              <VolumeX className="h-4 w-4 text-red-600" />
            )}
            <div>
              <span className="font-medium">Música de fondo</span>
              <p className="text-xs text-muted-foreground">Audio de páginas y aventuras</p>
            </div>
          </div>
          <Switch
            checked={settings.musicEnabled}
            onCheckedChange={toggleMusic}
          />
        </div>
      </CardContent>
    </Card>
  )
}

export default SoundSettings
