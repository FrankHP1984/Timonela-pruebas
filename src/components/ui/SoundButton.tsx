import React from 'react'
import { Button as BaseButton } from '@/components/ui/button'
import { useSoundEffect } from '@/hooks/useSound'
import { cn } from '@/lib/utils'

interface SoundButtonProps extends React.ComponentProps<typeof BaseButton> {
  soundType?: 'primary' | 'secondary' | 'destructive' | 'none'
  soundVolume?: number
}

export const SoundButton = React.forwardRef<
  React.ElementRef<typeof BaseButton>,
  SoundButtonProps
>(({ 
  className, 
  onClick, 
  soundType = 'primary', 
  soundVolume = 0.6,
  variant,
  ...props 
}, ref) => {
  const { playSoundEffect } = useSoundEffect()

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    // Reproducir sonido basado en el tipo
    if (soundType !== 'none') {
      if (soundType === 'destructive' || variant === 'destructive') {
        playSoundEffect('click-2', soundVolume)
      } else if (soundType === 'secondary' || variant === 'outline' || variant === 'ghost') {
        playSoundEffect('click-2', soundVolume * 0.8)
      } else {
        // Primary y default
        playSoundEffect('click-1', soundVolume)
      }
    }

    // Llamar al onClick original si existe
    if (onClick) {
      onClick(event)
    }
  }

  return (
    <BaseButton
      ref={ref}
      className={cn(className)}
      onClick={handleClick}
      variant={variant}
      {...props}
    />
  )
})

SoundButton.displayName = 'SoundButton'
