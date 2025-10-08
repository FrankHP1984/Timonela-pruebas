import { Filter, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';

// =====================================
// TIPOS
// =====================================

export interface RankingFilters {
  course?: string;
  center?: string;
  stage?: string;
  province?: string;
}

interface RankingFiltersProps {
  filters: RankingFilters;
  onFiltersChange: (filters: RankingFilters) => void;
  disabled?: boolean;
  className?: string;
}

// =====================================
// COMPONENTE PRINCIPAL
// =====================================

export function RankingFilters({ 
  filters, 
  onFiltersChange, 
  disabled,
  className 
}: RankingFiltersProps) {

  // Estado local para los filtros mientras el usuario los edita
  const [localFilters, setLocalFilters] = useState<RankingFilters>(filters);

  // Sincronizar el estado local cuando cambien los filtros externos
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  // Manejar cambio en filtros locales (sin enviar al padre inmediatamente)
  const handleLocalFilterChange = (key: keyof RankingFilters, value: string) => {
    setLocalFilters(prev => ({
      ...prev,
      [key]: value || undefined
    }));
  };

  // Aplicar los filtros locales al componente padre (búsqueda)
  const handleSearch = () => {
    onFiltersChange(localFilters);
  };

  // Limpiar todos los filtros
  const handleClearFilters = () => {
    const clearedFilters = {};
    setLocalFilters(clearedFilters);
    onFiltersChange(clearedFilters);
  };

  // Verificar si hay filtros locales activos
  const hasLocalFilters = Object.values(localFilters).some(value => value && value.trim() !== '');
  
  // Verificar si hay filtros aplicados
  const hasAppliedFilters = Object.values(filters).some(value => value && value.trim() !== '');

  // Verificar si los filtros locales son diferentes a los aplicados
  const hasChangesToApply = JSON.stringify(localFilters) !== JSON.stringify(filters);

  return (
    <Card className={`bg-black/40 border-indigo-500/30 ${className || ''}`}>
      <CardHeader className="pb-3">
        <CardTitle className="text-white font-timonela-title flex items-center gap-2">
          <Filter className="w-5 h-5" />
          Filtros
          {hasAppliedFilters && (
            <span className="bg-amber-500 text-black text-xs px-2 py-1 rounded-full">
              Activos
            </span>
          )}
          {hasChangesToApply && (
            <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full">
              Cambios pendientes
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Filtro por Curso */}
          <div className="space-y-2">
            <label className="text-white text-sm font-medium">Curso</label>
            <Input
              placeholder="Ej: 2º ESO"
              value={localFilters.course || ''}
              onChange={(e) => handleLocalFilterChange('course', e.target.value)}
              disabled={disabled}
              className="bg-black/50 border-indigo-500/30 text-white placeholder:text-gray-400"
            />
          </div>

          {/* Filtro por Centro */}
          <div className="space-y-2">
            <label className="text-white text-sm font-medium">Centro</label>
            <Input
              placeholder="Nombre del centro"
              value={localFilters.center || ''}
              onChange={(e) => handleLocalFilterChange('center', e.target.value)}
              disabled={disabled}
              className="bg-black/50 border-indigo-500/30 text-white placeholder:text-gray-400"
            />
          </div>

          {/* Filtro por Etapa */}
          <div className="space-y-2">
            <label className="text-white text-sm font-medium">Etapa</label>
            <Select
              value={localFilters.stage || 'all'}
              onValueChange={(value) => handleLocalFilterChange('stage', value === 'all' ? '' : value)}
              disabled={disabled}
            >
              <SelectTrigger className="bg-black/50 border-indigo-500/30 text-white">
                <SelectValue placeholder="Seleccionar etapa" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las etapas</SelectItem>
                <SelectItem value="eso">ESO</SelectItem>
                <SelectItem value="bachillerato">Bachillerato</SelectItem>
                <SelectItem value="fp_basico">FP Básico</SelectItem>
                <SelectItem value="fp_medio">FP Medio</SelectItem>
                <SelectItem value="fp_superior">FP Superior</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Filtro por Provincia */}
          <div className="space-y-2">
            <label className="text-white text-sm font-medium">Provincia</label>
            <Input
              placeholder="Provincia"
              value={localFilters.province || ''}
              onChange={(e) => handleLocalFilterChange('province', e.target.value)}
              disabled={disabled}
              className="bg-black/50 border-indigo-500/30 text-white placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex gap-2">
          <Button
            onClick={handleSearch}
            disabled={disabled}
            className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-2"
          >
            <Search className="w-4 h-4" />
            Buscar
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleClearFilters}
            disabled={disabled || !hasLocalFilters}
            className="bg-black/50 border-indigo-500/30 text-white hover:bg-white/10"
          >
            Limpiar filtros
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
