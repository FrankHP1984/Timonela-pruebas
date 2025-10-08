import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Trash2, ArrowRight, PlusCircle } from 'lucide-react';
import ImageUploader from './ImageUploader';

// Interfaces mejoradas con soporte para imágenes y carga diferida
interface DragItem {
  id: string;
  content?: string;           // Texto opcional
  image_url?: string;         // URL de imagen opcional
  correct_target_id?: string;
  // Campos para carga diferida
  selected_file?: File;       // Archivo seleccionado pendiente de subida
  preview_url?: string;       // URL temporal para previsualización
}

interface DropTarget {
  id: string;
  label?: string;             // Texto opcional
  image_url?: string;         // URL de imagen opcional
  // Campos para carga diferida
  selected_file?: File;       // Archivo seleccionado pendiente de subida
  preview_url?: string;       // URL temporal para previsualización
}

interface DragDropConfig {
  drag_items: DragItem[];
  drop_targets: DropTarget[];
}

interface DragDropConfigEditorProps {
  initialConfig?: DragDropConfig;
  onChange: (config: DragDropConfig) => void;
}

const DragDropConfigEditor: React.FC<DragDropConfigEditorProps> = ({
  initialConfig,
  onChange,
}) => {
  const [dragItems, setDragItems] = useState<DragItem[]>([]);
  const [dropTargets, setDropTargets] = useState<DropTarget[]>([]);
  // Función para validar la configuración
  const isValid = () => {
    return (
      dragItems.length > 0 &&
      dropTargets.length > 0 &&
      dragItems.every((item) => 
        (item.content?.trim() || item.image_url || item.selected_file) && item.correct_target_id
      ) &&
      dropTargets.every((target) => 
        target.label?.trim() || target.image_url || target.selected_file
      )
    );
  };

  useEffect(() => {
    if (initialConfig) {
      setDragItems(initialConfig.drag_items || []);
      setDropTargets(initialConfig.drop_targets || []);
    }
  }, [initialConfig]);

  // Limpiar URLs de previsualización al desmontar el componente
  useEffect(() => {
    return () => {
      dragItems.forEach(item => {
        if (item.preview_url) {
          URL.revokeObjectURL(item.preview_url);
        }
      });
      dropTargets.forEach(target => {
        if (target.preview_url) {
          URL.revokeObjectURL(target.preview_url);
        }
      });
    };
  }, []);  useEffect(() => {
    // Only call onChange if we have actual data to prevent unnecessary updates
    if (dragItems.length > 0 || dropTargets.length > 0) {
      const newConfig: DragDropConfig = {
        drag_items: dragItems,
        drop_targets: dropTargets,
      };
      onChange(newConfig);
    }
  }, [dragItems, dropTargets]); // Removed onChange from dependencies to prevent infinite loop
  const handleAddDragItem = () => {
    const newItem: DragItem = {
      id: `drag-${Date.now()}`,
      content: '',
      image_url: undefined,
      correct_target_id: undefined,
    };
    setDragItems([...dragItems, newItem]);
  };

  const handleDragItemChange = (index: number, key: keyof DragItem, value: string) => {
    const newDragItems = [...dragItems];
    newDragItems[index] = {
      ...newDragItems[index],
      [key]: value,
    };
    setDragItems(newDragItems);
  };

  const handleDragItemImageUpload = (index: number, file: File) => {
    const newDragItems = [...dragItems];
    // Crear URL de previsualización
    const previewUrl = URL.createObjectURL(file);
    newDragItems[index] = {
      ...newDragItems[index],
      selected_file: file,
      preview_url: previewUrl,
      image_url: undefined, // Limpiar URL anterior si existe
    };
    setDragItems(newDragItems);
  };

  const handleDragItemImageRemove = (index: number) => {
    const newDragItems = [...dragItems];
    // Limpiar URL de previsualización si existe
    if (newDragItems[index].preview_url) {
      URL.revokeObjectURL(newDragItems[index].preview_url!);
    }
    newDragItems[index] = {
      ...newDragItems[index],
      selected_file: undefined,
      preview_url: undefined,
      image_url: undefined,
    };
    setDragItems(newDragItems);
  };

  const handleDeleteDragItem = (id: string) => {
    // Limpiar URL de previsualización si existe
    const itemToDelete = dragItems.find(item => item.id === id);
    if (itemToDelete?.preview_url) {
      URL.revokeObjectURL(itemToDelete.preview_url);
    }
    setDragItems(dragItems.filter((item) => item.id !== id));
  };
  const handleAddDropTarget = () => {
    const newTarget: DropTarget = {
      id: `target-${Date.now()}`,
      label: '',
      image_url: undefined,
    };
    setDropTargets([...dropTargets, newTarget]);
  };

  const handleDropTargetChange = (index: number, value: string) => {
    const newDropTargets = [...dropTargets];
    newDropTargets[index] = {
      ...newDropTargets[index],
      label: value,
    };
    setDropTargets(newDropTargets);
  };

  const handleDropTargetImageUpload = (index: number, file: File) => {
    const newDropTargets = [...dropTargets];
    // Crear URL de previsualización
    const previewUrl = URL.createObjectURL(file);
    newDropTargets[index] = {
      ...newDropTargets[index],
      selected_file: file,
      preview_url: previewUrl,
      image_url: undefined, // Limpiar URL anterior si existe
    };
    setDropTargets(newDropTargets);
  };

  const handleDropTargetImageRemove = (index: number) => {
    const newDropTargets = [...dropTargets];
    // Limpiar URL de previsualización si existe
    if (newDropTargets[index].preview_url) {
      URL.revokeObjectURL(newDropTargets[index].preview_url!);
    }
    newDropTargets[index] = {
      ...newDropTargets[index],
      selected_file: undefined,
      preview_url: undefined,
      image_url: undefined,
    };
    setDropTargets(newDropTargets);
  };

  const handleDeleteDropTarget = (id: string) => {
    const isUsed = dragItems.some((item) => item.correct_target_id === id);
    if (isUsed) {
      return;
    }
    
    // Limpiar URL de previsualización si existe
    const targetToDelete = dropTargets.find(target => target.id === id);
    if (targetToDelete?.preview_url) {
      URL.revokeObjectURL(targetToDelete.preview_url);
    }
    
    setDropTargets(dropTargets.filter((target) => target.id !== id));
    
    setDragItems(
      dragItems.map((item) => {
        if (item.correct_target_id === id) {
          return {
            ...item,
            correct_target_id: undefined,
          };
        }
        return item;
      })
    );
  };
  return (
    <div className="space-y-6">
      {/* Mensaje inicial cuando no hay nada configurado */}
      {dragItems.length === 0 && dropTargets.length === 0 && (
        <div className="text-center py-8 px-4 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50">
          <h3 className="text-lg font-medium text-gray-700 mb-2">Configura tu pregunta de arrastrar y soltar</h3>
          <p className="text-sm text-gray-500 mb-4">
            Crea elementos que los estudiantes puedan arrastrar y las zonas donde deben colocarlos
          </p>
          <div className="flex gap-3 justify-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddDragItem}
              className="bg-green-50 hover:bg-green-100 border-green-200"
            >
              <PlusCircle className="h-4 w-4 mr-1" />
              Añadir Primer Elemento
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddDropTarget}
              className="bg-blue-50 hover:bg-blue-100 border-blue-200"
            >
              <PlusCircle className="h-4 w-4 mr-1" />
              Añadir Primera Zona
            </Button>
          </div>
        </div>
      )}

      {/* Elementos arrastrables */}
      <div className="border rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-lg font-medium">Elementos Arrastrables</h4>
            <p className="text-sm text-muted-foreground">Define los elementos que los estudiantes podrán arrastrar</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddDragItem}
            disabled={dragItems.length >= 15}
          >
            <PlusCircle className="h-4 w-4 mr-1" />
            Añadir Elemento
          </Button>
        </div>
          {dragItems.length === 0 && (
          <div className="text-center py-6 border border-dashed rounded-md bg-gray-50">
            <p className="text-sm text-muted-foreground mb-2">Aún no hay elementos arrastrables</p>
            <p className="text-xs text-muted-foreground">Haz clic en "Añadir Elemento" para comenzar a configurar tu pregunta</p>
          </div>
        )}        {dragItems.map((item, index) => (
          <div key={item.id} className="flex flex-col gap-4 p-4 border rounded-lg bg-green-50 shadow-sm mb-3">
            {/* Fila superior: Texto e imagen */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-grow">
                <label htmlFor={`drag-item-${item.id}`} className="text-sm font-medium block mb-1">
                  Texto del elemento {index + 1}
                </label>
                <Input
                  id={`drag-item-${item.id}`}
                  placeholder="Ej: Tablet (opcional si hay imagen)"
                  value={item.content || ''}
                  onChange={(e) => handleDragItemChange(index, 'content', e.target.value)}
                />
              </div>
              
              <div className="sm:w-1/3">
                <label className="text-sm font-medium block mb-1">Imagen (opcional)</label>
                <ImageUploader
                  currentImageUrl={item.image_url}
                  onImageUploaded={() => {}} // No usado en carga diferida
                  onImageRemoved={() => {}} // No usado en carga diferida
                  onFileSelected={(file) => file ? handleDragItemImageUpload(index, file) : handleDragItemImageRemove(index)}
                  previewUrl={item.preview_url}
                  folder="drag-items"
                  placeholder="Subir imagen"
                  className="w-full"
                />
              </div>
            </div>
            
            {/* Fila inferior: Destino y botón eliminar */}
            <div className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-grow">
                <label htmlFor={`drag-target-${item.id}`} className="text-sm font-medium block mb-1">Destino correcto</label>
                <Select
                  value={item.correct_target_id}
                  onValueChange={(value) => handleDragItemChange(index, 'correct_target_id', value)}
                  disabled={dropTargets.length === 0}
                >
                  <SelectTrigger id={`drag-target-${item.id}`}>
                    <SelectValue placeholder="Selecciona una zona" />
                  </SelectTrigger>
                  <SelectContent>
                    {dropTargets.map((target) => (
                      <SelectItem key={target.id} value={target.id}>
                        {target.label || target.image_url ? 
                          `${target.label || 'Imagen'} (Zona ${dropTargets.indexOf(target) + 1})` :
                          `Zona ${dropTargets.indexOf(target) + 1}`
                        }
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleDeleteDragItem(item.id)}
                className="shrink-0"
                title="Eliminar elemento"
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
            
            {/* Nota de validación */}
            {!item.content?.trim() && !item.image_url && !item.selected_file && (
              <p className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
                ⚠️ Debe añadir texto o imagen (o ambos)
              </p>
            )}
          </div>
        ))}
      </div>
        {/* Zonas de destino */}
      <div className="border rounded-lg p-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h4 className="text-lg font-medium">Zonas de Destino</h4>
            <p className="text-sm text-muted-foreground">Define las zonas donde los elementos pueden ser colocados</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddDropTarget}
            disabled={dropTargets.length >= 10}
          >
            <PlusCircle className="h-4 w-4 mr-1" />
            Añadir Zona
          </Button>
        </div>
          {dropTargets.length === 0 && (
          <div className="text-center py-6 border border-dashed rounded-md bg-gray-50">
            <p className="text-sm text-muted-foreground mb-2">Aún no hay zonas de destino</p>
            <p className="text-xs text-muted-foreground">Añade zonas donde los estudiantes podrán soltar los elementos</p>
          </div>
        )}        {dropTargets.map((target, index) => (
          <div key={target.id} className="flex flex-col gap-4 p-4 border rounded-lg bg-blue-50 shadow-sm mb-3">
            {/* Fila superior: Texto e imagen */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-grow">
                <label htmlFor={`drop-target-${target.id}`} className="text-sm font-medium block mb-1">
                  Nombre de la zona {index + 1}
                </label>
                <Input
                  id={`drop-target-${target.id}`}
                  placeholder="Ej: 45 minutos (opcional si hay imagen)"
                  value={target.label || ''}
                  onChange={(e) => handleDropTargetChange(index, e.target.value)}
                />
              </div>
              
              <div className="sm:w-1/3">
                <label className="text-sm font-medium block mb-1">Imagen (opcional)</label>
                <ImageUploader
                  currentImageUrl={target.image_url}
                  onImageUploaded={() => {}} // No usado en carga diferida
                  onImageRemoved={() => {}} // No usado en carga diferida
                  onFileSelected={(file) => file ? handleDropTargetImageUpload(index, file) : handleDropTargetImageRemove(index)}
                  previewUrl={target.preview_url}
                  folder="drop-targets"
                  placeholder="Subir imagen"
                  className="w-full"
                />
              </div>
            </div>
            
            {/* Fila inferior: Botón eliminar */}
            <div className="flex justify-between items-center">
              {/* Nota de validación */}
              {!target.label?.trim() && !target.image_url && !target.selected_file && (
                <p className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
                  ⚠️ Debe añadir texto o imagen (o ambos)
                </p>
              )}
              
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => handleDeleteDropTarget(target.id)}
                disabled={dragItems.some((item) => item.correct_target_id === target.id)}
                title={
                  dragItems.some((item) => item.correct_target_id === target.id)
                    ? 'No se puede eliminar: hay elementos asignados a esta zona'
                    : 'Eliminar zona'
                }
                className="shrink-0 ml-auto"
              >
                <Trash2
                  className={`h-4 w-4 ${
                    dragItems.some((item) => item.correct_target_id === target.id)
                      ? 'text-gray-400'
                      : 'text-red-500'
                  }`}
                />
              </Button>
            </div>
          </div>
        ))}
      </div>
        {/* Vista previa de asignaciones */}
      {dragItems.length > 0 && dropTargets.length > 0 && (
        <div className="border rounded-lg p-4 bg-yellow-50 border-yellow-200">
          <h4 className="text-base font-medium text-yellow-800 mb-2">Vista previa de asignaciones</h4>          <ul className="space-y-2 mb-3">
            {dragItems.map((item, index) => {
              const target = dropTargets.find((t) => t.id === item.correct_target_id);
              const targetDisplay = target 
                ? (target.label || 'Imagen') 
                : 'Sin asignar';
              
              return (
                <li key={item.id} className="flex items-center gap-2 text-sm p-2 bg-white bg-opacity-60 rounded-md">
                  {/* Elemento arrastrable */}
                  <div className="flex items-center gap-2 font-medium truncate">
                    {(item.preview_url || item.image_url) && (
                      <img 
                        src={item.preview_url || item.image_url} 
                        alt="Elemento" 
                        className="w-6 h-6 object-cover rounded border"
                      />
                    )}
                    <span>{item.content || `Elemento ${index + 1}`}</span>
                    {item.selected_file && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-1 rounded">Pendiente</span>
                    )}
                  </div>
                  
                  <ArrowRight className="h-3.5 w-3.5 flex-shrink-0" />
                  
                  {/* Zona de destino */}
                  <div className={`flex items-center gap-2 truncate ${item.correct_target_id ? 'text-green-600' : 'text-red-500'}`}>
                    {(target?.preview_url || target?.image_url) && (
                      <img 
                        src={target.preview_url || target.image_url} 
                        alt="Destino" 
                        className="w-6 h-6 object-cover rounded border"
                      />
                    )}
                    <span>{targetDisplay}</span>
                    {target?.selected_file && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-1 rounded">Pendiente</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {/* Indicador de validación */}
          <div className={`text-xs px-2 py-1 rounded-md ${isValid() ? 'text-green-700 bg-green-100' : 'text-amber-700 bg-amber-100'}`}>
            {isValid() ? '✓ Configuración válida y lista para usar' : '⚠️ Faltan asignaciones por completar'}
          </div>
        </div>
      )}
    </div>
  );
};

export default DragDropConfigEditor;
