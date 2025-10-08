import { useState, useEffect } from 'react'
import { DragDropImageService } from '@/services/drag-drop-image.service'

/**
 * Hook para verificar si el usuario actual tiene permisos de superadmin
 * para gestionar imágenes de drag & drop
 */
export const useSuperadminPermissions = () => {
  const [isSuperadmin, setIsSuperadmin] = useState<boolean>(false)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const checkPermissions = async () => {
      setIsLoading(true)
      setError(null)
      
      const result = await DragDropImageService.checkSuperadminPermissions()
      
      if (result.error) {
        setError(result.error)
        setIsSuperadmin(false)
      } else {
        setIsSuperadmin(result.isSuperadmin)
      }
      
      setIsLoading(false)
    }

    checkPermissions()
  }, [])

  return {
    isSuperadmin,
    isLoading,
    error
  }
}

export default useSuperadminPermissions
