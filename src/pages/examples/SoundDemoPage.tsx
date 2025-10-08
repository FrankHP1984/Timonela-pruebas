import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Play, Volume2 } from 'lucide-react'
import { useSoundEffect, SoundType } from '@/hooks/useSound'
import SoundSettings from '@/components/SoundSettings'

const SoundDemoPage: React.FC = () => {
  const { playSoundEffect } = useSoundEffect()

  const sounds: { type: SoundType; label: string; description: string }[] = [
    { 
      type: 'aventura-comienza', 
      label: 'Aventura Comienza', 
      description: 'Se reproduce al iniciar una nueva aventura' 
    },
    { 
      type: 'aventura-completada', 
      label: 'Aventura Completada', 
      description: 'Se reproduce al finalizar toda la aventura con éxito' 
    },
    { 
      type: 'click-1', 
      label: 'Click Principal', 
      description: 'Sonido para botones principales y navegación' 
    },
    { 
      type: 'click-2', 
      label: 'Click Alternativo', 
      description: 'Sonido para acciones secundarias y confirmaciones' 
    },
    { 
      type: 'continuar-dialogo', 
      label: 'Continuar Diálogo', 
      description: 'Se reproduce al avanzar en conversaciones y escenas' 
    },
    { 
      type: 'dialogue-tipeo', 
      label: 'Tipeo de Diálogo', 
      description: 'Efecto de texto apareciendo durante diálogos' 
    },
    { 
      type: 'doblones-conseguidos', 
      label: 'Doblones Conseguidos', 
      description: 'Se reproduce al recibir recompensas de doblones' 
    },
    { 
      type: 'bien-hecho', 
      label: 'Bien Hecho', 
      description: 'Se reproduce al completar un reto correctamente' 
    },
    { 
      type: 'propulsor-nave', 
      label: 'Propulsor de Nave', 
      description: 'Efecto de sonido ambiental para navegación espacial' 
    },
    { 
      type: 'por-poco', 
      label: 'Por Poco', 
      description: 'Se reproduce cuando se completa un reto sin recompensa' 
    },
    { 
      type: 'pop-up', 
      label: 'Pop-up', 
      description: 'Se reproduce al abrir modales y ventanas emergentes' 
    }
  ]

  const handleTestSound = (soundType: SoundType) => {
    playSoundEffect(soundType, 0.8)
  }

  const handleTestAll = () => {
    let delay = 0
    sounds.forEach((sound) => {
      setTimeout(() => {
        playSoundEffect(sound.type, 0.6)
      }, delay)
      delay += 800 // Esperar 800ms entre cada sonido
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Demo de Sistema de Sonidos
          </h1>
          <p className="text-lg text-gray-600">
            Prueba todos los efectos de sonido del juego Timonela
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Panel de configuración */}
          <div className="lg:col-span-1">
            <SoundSettings />
          </div>

          {/* Panel de pruebas de sonido */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Play className="h-5 w-5" />
                  Pruebas de Sonido
                </CardTitle>
                <CardDescription>
                  Haz clic en cualquier sonido para probarlo. Ajusta el volumen en el panel de configuración.
                </CardDescription>
                <div className="pt-4">
                  <Button 
                    onClick={handleTestAll}
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    <Volume2 className="mr-2 h-4 w-4" />
                    Reproducir Todos los Sonidos
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  {sounds.map(({ type, label, description }) => (
                    <div
                      key={type}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900">{label}</h3>
                        <p className="text-sm text-gray-600 mt-1">{description}</p>
                        <p className="text-xs text-gray-400 mt-1 font-mono">
                          Archivo: /sounds/fx/{type.replace(/-/g, ' ')}.{type.includes('doblones') || type.includes('bien-hecho') || type.includes('propulsor') || type.includes('por-poco') ? 'wav' : 'mp3'}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleTestSound(type)}
                        className="ml-4 min-w-[80px]"
                      >
                        <Play className="mr-1 h-3 w-3" />
                        Probar
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Información técnica */}
        <Card>
          <CardHeader>
            <CardTitle>Información Técnica</CardTitle>
            <CardDescription>
              Detalles sobre la implementación del sistema de sonidos
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Hooks Disponibles</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li><code>useSound()</code> - Control completo de audio</li>
                  <li><code>useSounds()</code> - Múltiples sonidos</li>
                  <li><code>useSoundEffect()</code> - Efectos rápidos</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Contexto Global</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li><code>SoundProvider</code> - Proveedor de contexto</li>
                  <li><code>useSoundContext()</code> - Configuraciones</li>
                  <li>Volumen maestro, FX y música</li>
                  <li>Persistencia en localStorage</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Características</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>Cache de audio para rendimiento</li>
                  <li>Control de volumen en tiempo real</li>
                  <li>Manejo de errores robusto</li>
                  <li>Integración con React</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default SoundDemoPage
