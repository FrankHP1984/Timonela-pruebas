import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { gameContentService } from "@/services/game-content.service";
import {
  Adventure,
  World,
  CreateAdventureData,
  UpdateAdventureData,
} from "@/types/game-content";
import { useAuth } from "@/contexts/AuthContext";

interface AdventureEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  adventure?: Adventure | null;
  worlds: World[];
  onSuccess?: () => void;
}

export function AdventureEditModal({
  isOpen,
  onClose,
  adventure,
  worlds,
  onSuccess,
}: AdventureEditModalProps) {
  const { profile } = useAuth();
  const [formData, setFormData] = useState<CreateAdventureData>({
    name: "",
    block: "",
    description: "",
    world_id: "",
    order_num: 0,
    active: true,
  });

  const canEdit = profile?.role === "superadmin";

  // Resetear formulario cuando cambia la aventura o se abre el modal
  useEffect(() => {
    if (isOpen) {
      if (adventure) {
        setFormData({
          name: adventure.name,
          block: adventure.block,
          description: adventure.description || "",
          world_id: adventure.world_id,
          order_num: adventure.order_num,
          active: adventure.active,
        });
      } else {
        resetForm();
      }
    }
  }, [isOpen, adventure]);

  const resetForm = () => {
    setFormData({
      name: "",
      block: "",
      description: "",
      world_id: "",
      order_num: 0,
      active: true,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canEdit) {
      toast.error("Solo los superadministradores pueden gestionar aventuras");
      return;
    }

    if (!formData.name.trim()) {
      toast.error("El nombre de la aventura es requerido");
      return;
    }

    if (!formData.block.trim()) {
      toast.error("El nombre del bloque es requerido");
      return;
    }

    if (!formData.world_id) {
      toast.error("Debe seleccionar un mundo");
      return;
    }

    try {
      if (adventure) {
        const updateData: UpdateAdventureData = {
          name: formData.name,
          block: formData.block,
          description: formData.description,
          world_id: formData.world_id,
          active: formData.active,
          order_num: formData.order_num,
        };

        const result = await gameContentService.updateAdventure(
          adventure.id,
          updateData
        );

        if (!result.error) {
          toast.success("Aventura actualizada exitosamente");
          onClose();
          resetForm();
          onSuccess?.();
        } else {
          toast.error(result.error || "Error al actualizar la aventura");
        }
      } else {
        const result = await gameContentService.createAdventure(formData);

        if (!result.error) {
          toast.success("Aventura creada exitosamente");
          onClose();
          resetForm();
          onSuccess?.();
        } else {
          toast.error(result.error || "Error al crear la aventura");
        }
      }
    } catch (error) {
      toast.error("Error inesperado");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {adventure ? "Editar Aventura" : "Nueva Aventura"}
          </DialogTitle>
          <DialogDescription>
            {adventure
              ? "Modifica los datos de la aventura seleccionada"
              : "Completa los datos para crear una nueva aventura"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="block">Bloque *</Label>
              <Input
                id="block"
                value={formData.block}
                onChange={(e) =>
                  setFormData({ ...formData, block: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="world">Mundo *</Label>
              <Select
                value={formData.world_id}
                onValueChange={(value) =>
                  setFormData({ ...formData, world_id: value })
                }
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un mundo" />
                </SelectTrigger>
                <SelectContent>
                  {worlds.map((world) => (
                    <SelectItem key={world.id} value={world.id}>
                      {world.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Describe la aventura..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="order">Orden</Label>
              <Input
                id="order"
                type="number"
                min="0"
                value={formData.order_num}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    order_num: parseInt(e.target.value) || 0,
                  })
                }
              />
            </div>

            <div className="flex items-center space-x-2 pt-6">
              <Switch
                id="active"
                checked={formData.active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, active: checked })
                }
              />
              <Label htmlFor="active">Aventura activa</Label>
            </div>
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">
              {adventure ? "Actualizar" : "Crear"} Aventura
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
