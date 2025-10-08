import React, { useState, useRef } from 'react'
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { SupabaseStorageService } from '@/lib/supabase/storage'

interface ImageUploadProps {
  value?: string
  onChange: (value: string) => void
  label?: string
  disabled?: boolean
  required?: boolean
  onRemove?: () => Promise<void> | void // Optional custom remove handler
}

export function ImageUpload({
  value,
  onChange,
  label = 'Imagen',
  disabled = false,
  required = false,
  onRemove
}: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (file: File) => {
    if (disabled) return

    setIsUploading(true)
    try {
      const result = await SupabaseStorageService.uploadImage(file, 'worlds')
      
      if (result.error) {
        toast.error(result.error)
      } else if (result.data) {
        const newPath = result.data.path
        onChange(newPath) // Store the path in the form
        toast.success('Imagen subida correctamente')
      }
    } catch (error) {
      toast.error('Error inesperado al subir la imagen')
    } finally {
      setIsUploading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files[0]) {
      handleFileUpload(files[0])
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    
    const files = e.dataTransfer.files
    if (files && files[0]) {
      handleFileUpload(files[0])
    }
  }
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(true)
  }
  
  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
  }
    const handleRemoveImage = async () => {
    if (disabled) return
    
    // If a custom remove handler is provided, use it (for existing records)
    if (onRemove) {
      await onRemove()
    } else {
      // Default behavior: just clear the form field (for new records)
      onChange('')
    }
    
    // Clear the file input in either case
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const getImageUrl = () => {
    if (!value) return null
    
    // If it's already a full URL, return it
    if (value.startsWith('http')) {
      return value
    }
    
    // If it's a storage path, get the public URL
    return SupabaseStorageService.getPublicUrl(value)
  }

  const imageUrl = getImageUrl()

  return (
    <div className="space-y-3">
      <Label htmlFor="image-input">
        {label} {required && <span className="text-red-500">*</span>}
      </Label>
      
      {/* Image preview */}
      {imageUrl && (
        <div className="relative group">
          <div className="aspect-video bg-muted rounded-md overflow-hidden border">
            <img
              src={imageUrl}
              alt="Preview"
              className="w-full h-full object-cover"
              onError={() => {
                toast.error('Error cargando la imagen')
                handleRemoveImage()
              }}
            />
          </div>
          {!disabled && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={handleRemoveImage}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}

      {/* Upload area */}
      {!imageUrl && !disabled && (
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            dragActive
              ? 'border-primary bg-primary/10'
              : 'border-muted-foreground/25 hover:border-muted-foreground/50'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDragEnter={handleDragOver}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Subiendo imagen...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">              <div className="flex flex-col items-center gap-2">
                <Upload className="h-8 w-8 text-muted-foreground" />
                <div className="text-sm">
                  <p className="font-medium">Arrastra y suelta una imagen aquí</p>
                  <p className="text-muted-foreground">o haz clic para seleccionar archivo</p>
                </div>
              </div>
              
              <Button
                type="button"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                className="gap-2"
              >
                <ImageIcon className="h-4 w-4" />
                Seleccionar imagen
              </Button>
              
              <p className="text-xs text-muted-foreground">
                PNG, JPG, GIF hasta 5MB
              </p>
            </div>
          )}
        </div>      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled || isUploading}
      />
    </div>
  )
}
