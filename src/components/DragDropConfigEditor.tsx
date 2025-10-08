import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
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

// Interfaces para los tipos de configuración
interface DragItem {
  id: string;
  content: string;
  correct_target_id?: string;
}

interface DropTarget {
  id: string;
  label: string;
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
  // Estados para manejar los elementos arrastrables y zonas de destino
  const [dragItems, setDragItems] = useState<DragItem[]>([]);
  const [dropTargets, setDropTargets] = useState<DropTarget[]>([]);

  // Cargar configuración inicial si existe
  useEffect(() => {
    if (initialConfig) {
      setDragItems(initialConfig.drag_items || []);
      setDropTargets(initialConfig.drop_targets || []);
    }
  }, [initialConfig]);

  // Actualizar la configuración cuando cambian los estados
  useEffect(() => {
    const newConfig: DragDropConfig = {
      drag_items: dragItems,
      drop_targets: dropTargets,
    };
    onChange(newConfig);
  }, [dragItems, dropTargets, onChange]);

  // Métodos para manejar elementos arrastrables
  const handleAddDragItem = () => {
    const newItem: DragItem = {
      id: `drag-${Date.now()}`,
      content: '',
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

  const handleDeleteDragItem = (id: string) => {
    setDragItems(dragItems.filter((item) => item.id !== id));
  };

  // Métodos para manejar zonas de destino
  const handleAddDropTarget = () => {
    const newTarget: DropTarget = {
      id: `target-${Date.now()}`,
      label: '',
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

  const handleDeleteDropTarget = (id: string) => {
    // Comprobar si hay elementos que referencian esta zona
    const isUsed = dragItems.some((item) => item.correct_target_id === id);
    if (isUsed) {
      // Si está en uso, mostrar alerta o deshabilitar el botón (ya manejado en la UI)
      return;
    }
    
    // Si no está en uso, eliminar la zona
    setDropTargets(dropTargets.filter((target) => target.id !== id));
    
    // Limpiar referencias a esta zona en elementos arrastables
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

  const isValid = () => {
    return (
      dragItems.length > 0 &&
      dropTargets.length > 0 &&
      dragItems.every((item) => item.content?.trim() && item.correct_target_id) &&
      dropTargets.every((target) => target.label?.trim())
    );
  };

  return (
    <div className="space-y-6">
      {/* Elementos arrastrables (drag items) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle>Elementos Arrastrables</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddDragItem}
              disabled={dragItems.length >= 15}
              className="h-8"
            >
              <PlusCircle className="h-4 w-4 mr-1" />
              Añadir Elemento
            </Button>
          </div>
          <CardDescription>
            Define los elementos que los estudiantes podrán arrastrar
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {dragItems.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-md">
              Aún no hay elementos arrastrables. Haz clic en "Añadir Elemento".
            </p>
          )}
          
          {dragItems.map((item, index) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row gap-3 p-3 border rounded-lg bg-green-50 shadow-sm"
            >              <div className="flex-grow space-y-1">
                <label htmlFor={`drag-item-${item.id}`} className="text-sm font-medium">
                  Texto del elemento {index + 1}
                </label>
                <Input
                  id={`drag-item-${item.id}`}
                  placeholder="Ej: Concepto 1"
                  value={item.content || ''}
                  onChange={(e) => handleDragItemChange(index, 'content', e.target.value)}
                />
              </div>
                <div className="sm:w-1/3 space-y-1">
                <label htmlFor={`drag-target-${item.id}`} className="text-sm font-medium">Destino correcto</label>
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
                        {target.label || `Zona ${dropTargets.indexOf(target) + 1}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleDeleteDragItem(item.id)}
                className="self-center shrink-0"
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
      
      {/* Zonas de destino (drop targets) */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle>Zonas de Destino</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddDropTarget}
              disabled={dropTargets.length >= 10}
              className="h-8"
            >
              <PlusCircle className="h-4 w-4 mr-1" />
              Añadir Zona
            </Button>
          </div>
          <CardDescription>
            Define las zonas donde los elementos pueden ser colocados
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {dropTargets.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-md">
              Aún no hay zonas de destino. Haz clic en "Añadir Zona".
            </p>
          )}
          
          {dropTargets.map((target, index) => (
            <div
              key={target.id}
              className="flex gap-3 p-3 border rounded-lg bg-blue-50 shadow-sm"
            >              <div className="flex-grow space-y-1">
                <label htmlFor={`drop-target-${target.id}`} className="text-sm font-medium">
                  Nombre de la zona {index + 1}
                </label>
                <Input
                  id={`drop-target-${target.id}`}
                  placeholder="Ej: Categoría A"
                  value={target.label || ''}
                  onChange={(e) => handleDropTargetChange(index, e.target.value)}
                />
              </div>
              
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleDeleteDropTarget(target.id)}
                disabled={dragItems.some((item) => item.correct_target_id === target.id)}
                title={
                  dragItems.some((item) => item.correct_target_id === target.id)
                    ? 'No se puede eliminar: hay elementos asignados a esta zona'
                    : 'Eliminar zona'
                }
                className="self-center shrink-0"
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
          ))}
        </CardContent>
      </Card>
      
      {/* Vista previa de asignaciones */}
      {dragItems.length > 0 && dropTargets.length > 0 && (
        <Card className="bg-yellow-50 border-yellow-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-yellow-800">Vista previa de asignaciones</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {dragItems.map((item, index) => {
                const targetLabel = dropTargets.find((t) => t.id === item.correct_target_id)?.label || 'Sin asignar';
                return (
                  <li
                    key={item.id}
                    className="flex items-center gap-2 text-sm p-2 bg-white bg-opacity-60 rounded-md"
                  >
                    <span className="font-medium truncate">
                      {item.content || `Elemento ${index + 1}`}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 flex-shrink-0" />
                    <span
                      className={`${
                        item.correct_target_id ? 'text-green-600' : 'text-red-500'
                      } truncate`}
                    >
                      {targetLabel}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
          <CardFooter>
            <div className={`text-xs ${isValid() ? 'text-green-600' : 'text-amber-700'}`}>
              {isValid() ? '✓ Configuración válida' : '⚠️ Faltan asignaciones por completar'}
            </div>
          </CardFooter>
        </Card>
      )}
    </div>
  );
};

export default DragDropConfigEditor;
