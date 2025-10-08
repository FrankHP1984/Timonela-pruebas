import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Upload, X, Image as ImageIcon, Lock } from 'lucide-react';
import { DragDropImageService } from '@/services/drag-drop-image.service';
import { useSuperadminPermissions } from '@/hooks/useSuperadminPermissions';

interface ImageUploaderProps {
  currentImageUrl?: string;
  onImageUploaded: (imageUrl: string) => void;
  onImageRemoved: () => void;
  onFileSelected?: (file: File | null) => void; // Callback para carga diferida
  previewUrl?: string | null; // URL de previsualización local
  folder?: 'drag-items' | 'drop-targets';
  placeholder?: string;
  className?: string;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  currentImageUrl,
  onImageUploaded,
  onImageRemoved,
  onFileSelected,
  previewUrl,
  folder = 'drag-items',
  placeholder = 'Subir imagen',
  className = ''
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
    // Verificar permisos de superadmin
  const { isSuperadmin, error: permissionsError } = useSuperadminPermissions();

  // Si no tiene permisos, mostrar estado deshabilitado
  const isDisabled = !isSuperadmin || isUploading;

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Limpiar errores previos
    setUploadError(null);

    // Validar archivo
    const validation = DragDropImageService.validateImageFile(file);
    if (!validation.isValid) {
      setUploadError(validation.error || 'Archivo inválido');
      return;
    }

    // Si hay callback para manejar selección diferida, usarlo
    if (onFileSelected) {
      onFileSelected(file);
      
      // Limpiar el input para permitir seleccionar el mismo archivo de nuevo
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    // Flujo legacy: subir inmediatamente (para compatibilidad hacia atrás)
    setIsUploading(true);

    try {
      const result = await DragDropImageService.uploadImage(file, folder);
      
      if (result.error || !result.data) {
        setUploadError(result.error || 'Error al subir imagen');
        return;
      }

      onImageUploaded(result.data.url);
      
      // Limpiar el input para permitir subir el mismo archivo de nuevo
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error) {
      setUploadError('Error inesperado al subir imagen');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    // Si estamos en modo diferido (hay un callback onFileSelected), notificar al padre
    if (onFileSelected) {
      onFileSelected(null);
      return;
    }

    // Flujo legacy: si hay imagen actual en storage, eliminarla
    if (currentImageUrl) {
      // Intentar eliminar del storage (opcional, no bloquear si falla)
      await DragDropImageService.deleteImage(currentImageUrl);
      onImageRemoved();
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Input oculto para seleccionar archivos */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      {/* Vista previa de imagen actual o previsualización */}
      {(previewUrl || currentImageUrl) && (
        <div className="relative inline-block">
          <img
            src={previewUrl || currentImageUrl}
            alt="Vista previa"
            className="w-20 h-20 object-cover rounded-lg border border-gray-200"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleRemoveImage}
            disabled={!isSuperadmin}
            className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 hover:bg-red-600 text-white disabled:bg-gray-400"
            title={isSuperadmin ? "Eliminar imagen" : "Solo superadministradores pueden eliminar imágenes"}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}      {/* Botón de subida */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={triggerFileSelect}
        disabled={isDisabled}
        className="w-full"
      >
        {isUploading ? (
          <div className="flex items-center gap-2">
            <div className="h-4 w-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            <span>Subiendo...</span>
          </div>        ) : !isSuperadmin ? (
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4" />
            <span>Solo superadministradores pueden subir imágenes</span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {(previewUrl || currentImageUrl) ? <ImageIcon className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
            <span>{(previewUrl || currentImageUrl) ? 'Cambiar imagen' : placeholder}</span>
          </div>
        )}
      </Button>

      {/* Error de permisos */}
      {permissionsError && (
        <p className="text-xs text-red-500">
          Error: {permissionsError}
        </p>
      )}

      {/* Error de subida */}
      {uploadError && (
        <p className="text-xs text-red-500">
          {uploadError}
        </p>
      )}

      {/* Información de ayuda */}
      {isSuperadmin ? (
        <p className="text-xs text-gray-500">
          Formatos: JPEG, PNG, GIF, WebP. Máximo 5MB.
        </p>
      ) : (        <p className="text-xs text-amber-600">
          ⚠️ Solo usuarios con rol de superadministrador pueden gestionar imágenes.
        </p>
      )}
    </div>
  );
};

export default ImageUploader;
