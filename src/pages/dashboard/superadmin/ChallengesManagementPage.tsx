import React, { useState, useEffect, useMemo } from "react";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Settings,
  BarChart3,
  Target,
  PlayCircle,
  Image,
  HelpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { gameContentService } from "@/services/game-content.service";
import {
  Challenge,
  Adventure,
  MechanicType,
  ChallengeFilters,
} from "@/types/game-content";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChallengeDialog } from "@/components/ChallengeDialog";
import { ChallengeQuestionManager } from "@/components/ChallengeQuestionManager";
import { MultimediaResourceManager } from "@/components/MultimediaResourceManager";
import { ChallengeAnswersManager } from "@/components/ChallengeAnswersManager";

interface ChallengesManagementPageProps {}

export const ChallengesManagementPage: React.FC<
  ChallengesManagementPageProps
> = () => {
  const { toast } = useToast();
  const [verifiedAnswer, setVerifiedAnswer] = useState(0);
  // Estados principales
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [mechanicTypes, setMechanicTypes] = useState<MechanicType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(
    null
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  // Estados para filtros y búsqueda
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAdventure, setSelectedAdventure] = useState<string>("all");
  const [selectedMechanicType, setSelectedMechanicType] =
    useState<string>("all");
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>(
    undefined
  );

  // Cargar datos iniciales
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [challengesResult, adventuresResult, mechanicTypesResult] =
        await Promise.all([
          gameContentService.getAllChallenges(),
          gameContentService.getAllAdventures(),
          gameContentService.getAllMechanicTypes(),
        ]);

      if (challengesResult.error) {
        toast({
          title: "Error",
          description: challengesResult.error,
          variant: "destructive",
        });
      } else {
        setChallenges(challengesResult.data || []);
      }

      if (adventuresResult.error) {
        toast({
          title: "Error",
          description: adventuresResult.error,
          variant: "destructive",
        });
      } else {
        setAdventures(adventuresResult.data || []);
      }

      if (mechanicTypesResult.error) {
        toast({
          title: "Error",
          description: mechanicTypesResult.error,
          variant: "destructive",
        });
      } else {
        setMechanicTypes(mechanicTypesResult.data || []);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar los datos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Recargar challenges con filtros
  const loadChallenges = async (filters?: ChallengeFilters) => {
    try {
      const result = await gameContentService.getAllChallenges(filters);
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      } else {
        setChallenges(result.data || []);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar los retos",
        variant: "destructive",
      });
    }
  };
  // Filtros aplicados
  const appliedFilters = useMemo((): ChallengeFilters => {
    const filters: ChallengeFilters = {};

    if (searchTerm.trim()) {
      filters.search = searchTerm.trim();
    }

    if (selectedAdventure && selectedAdventure !== "all") {
      filters.adventure_id = selectedAdventure;
    }

    if (selectedMechanicType && selectedMechanicType !== "all") {
      filters.mechanic_type_id = selectedMechanicType;
    }

    if (activeFilter !== undefined) {
      filters.active = activeFilter;
    }

    return filters;
  }, [searchTerm, selectedAdventure, selectedMechanicType, activeFilter]);

  // Aplicar filtros cuando cambien
  useEffect(() => {
    if (!loading) {
      loadChallenges(appliedFilters);
    }
  }, [appliedFilters, loading]);

  // Handlers para acciones
  const handleCreateChallenge = () => {
    setSelectedChallenge(null);
    setIsDialogOpen(true);
  };

  const handleEditChallenge = (challenge: Challenge) => {
    setSelectedChallenge(challenge);
    setIsDialogOpen(true);
  };

  const handleDeleteChallenge = async (challenge: Challenge) => {
    if (
      !window.confirm(
        `¿Estás seguro de que quieres eliminar el reto "${challenge.name}"?`
      )
    ) {
      return;
    }

    try {
      const result = await gameContentService.deleteChallenge(challenge.id);
      if (result.error) {
        toast({
          title: "Error",
          description: result.error,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Éxito",
          description: "Reto eliminado correctamente",
        });
        loadChallenges(appliedFilters);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al eliminar el reto",
        variant: "destructive",
      });
    }
  };

  const handleChallengeSuccess = () => {
    setIsDialogOpen(false);
    loadChallenges(appliedFilters);
    toast({
      title: "Éxito",
      description: selectedChallenge
        ? "Reto actualizado correctamente"
        : "Reto creado correctamente",
    });
  };
  const clearFilters = () => {
    setSearchTerm("");
    setSelectedAdventure("all");
    setSelectedMechanicType("all");
    setActiveFilter(undefined);
  };

  const getMechanicTypeName = (mechanicTypeId: string) => {
    const mechanicType = mechanicTypes.find((mt) => mt.id === mechanicTypeId);
    return mechanicType?.name || "Desconocido";
  };

  const getAdventureName = (adventureId: string) => {
    const adventure = adventures.find((a) => a.id === adventureId);
    return adventure?.name || "Desconocida";
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Gestión de Retos</h1>
          <p className="text-muted-foreground">
            Administra los retos, preguntas, recursos multimedia y diálogos del
            juego
          </p>
        </div>
        <Button
          onClick={handleCreateChallenge}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Nuevo Reto
        </Button>{" "}
      </div>

      {/* Nueva interfaz integrada */}
      {selectedChallenge ? (
        <div className="space-y-6">
          {/* Header del reto seleccionado */}
          <Card className="border-2 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Target className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold">
                      {selectedChallenge.name}
                    </h2>
                    <p className="text-muted-foreground">
                      {getAdventureName(selectedChallenge.adventure_id)} •{" "}
                      {getMechanicTypeName(
                        selectedChallenge.mechanic_type_id || ""
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setSelectedChallenge(null)}
                  >
                    ← Volver a la lista
                  </Button>
                  <Button
                    onClick={() => handleEditChallenge(selectedChallenge)}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Editar Reto
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Grid de componentes integrados */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Panel principal - Preguntas */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center">
                        <HelpCircle className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <CardTitle>Preguntas del Reto</CardTitle>
                        <CardDescription>
                          Gestiona las preguntas y respuestas
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary">Principal</Badge>
                  </div>
                </CardHeader>{" "}
                <CardContent>
                  <ChallengeQuestionManager
                    challengeId={selectedChallenge.id}
                    challenge={selectedChallenge}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-blue-100 flex items-center justify-center">
                        <HelpCircle className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <CardTitle>Respuestas del Reto</CardTitle>
                        <CardDescription>
                          Verifique hasta 10 respuestas dadas por los alumnos
                        </CardDescription>
                      </div>
                    </div>
                    <h6 className="flex text-sm gap-1">
                      <p className="text-pretty">Verificadas</p>
                      <Badge variant="secondary">{verifiedAnswer}</Badge>
                    </h6>
                  </div>
                </CardHeader>
                <CardContent>
                  <ChallengeAnswersManager
                    challengeId={selectedChallenge.id}
                    onVerified={setVerifiedAnswer}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Panel lateral - Multimedia */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-purple-100 flex items-center justify-center">
                      <Image className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <CardTitle>Recursos</CardTitle>
                      <CardDescription>Multimedia del reto</CardDescription>
                    </div>
                  </div>
                </CardHeader>{" "}
                <CardContent>
                  <MultimediaResourceManager
                    challengeId={selectedChallenge.id}
                    challenge={selectedChallenge}
                  />
                </CardContent>
              </Card>

              {/* Panel de estadísticas/información */}
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-green-100 flex items-center justify-center">
                      <BarChart3 className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <CardTitle>Resumen</CardTitle>
                      <CardDescription>Estado del reto</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">0</div>
                      <div className="text-xs text-blue-600">Preguntas</div>
                    </div>
                    <div className="text-center p-3 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">
                        0
                      </div>
                      <div className="text-xs text-purple-600">Recursos</div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>Recompensa:</span>
                      <span className="font-mono">
                        {selectedChallenge.reward_amount || 0} doblones
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Orden:</span>
                      <Badge variant="outline">
                        {selectedChallenge.order_num}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span>Estado:</span>
                      <Badge
                        variant={
                          selectedChallenge.active ? "default" : "secondary"
                        }
                      >
                        {selectedChallenge.active ? "Activo" : "Inactivo"}
                      </Badge>
                    </div>
                  </div>

                  <Button variant="outline" className="w-full" size="sm">
                    <PlayCircle className="h-4 w-4 mr-2" />
                    Vista Previa
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      ) : (
        /* Vista principal - Lista de retos */
        <div className="space-y-6">
          {/* Filtros */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Search className="h-5 w-5 text-muted-foreground" />
                <div>
                  <CardTitle>Explorar Retos</CardTitle>
                  <CardDescription>
                    Encuentra y gestiona tus retos de manera eficiente
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Buscar retos..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>

                <Select
                  value={selectedAdventure}
                  onValueChange={setSelectedAdventure}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todas las aventuras" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las aventuras</SelectItem>
                    {adventures.map((adventure) => (
                      <SelectItem key={adventure.id} value={adventure.id}>
                        {adventure.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={selectedMechanicType}
                  onValueChange={setSelectedMechanicType}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todos los tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los tipos</SelectItem>
                    {mechanicTypes.map((mechanicType) => (
                      <SelectItem key={mechanicType.id} value={mechanicType.id}>
                        {mechanicType.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={activeFilter?.toString() || "all"}
                  onValueChange={(value) =>
                    setActiveFilter(
                      value === "all" ? undefined : value === "true"
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todos los estados" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los estados</SelectItem>
                    <SelectItem value="true">Activos</SelectItem>
                    <SelectItem value="false">Inactivos</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(searchTerm ||
                (selectedAdventure && selectedAdventure !== "all") ||
                (selectedMechanicType && selectedMechanicType !== "all") ||
                activeFilter !== undefined) && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">
                    Mostrando {challenges.length} retos
                  </span>
                  <Button variant="outline" size="sm" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Grid de retos - Vista más visual */}
          {challenges.length === 0 ? (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <div className="h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                    <Target className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">
                    No hay retos disponibles
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    Comienza creando tu primer reto educativo
                  </p>
                  <Button onClick={handleCreateChallenge}>
                    <Plus className="h-4 w-4 mr-2" />
                    Crear primer reto
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {challenges.map((challenge) => (
                <Card
                  key={challenge.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer group"
                >
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      {/* Header de la tarjeta */}
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Target className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold group-hover:text-primary transition-colors">
                              {challenge.name}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {getAdventureName(challenge.adventure_id)}
                            </p>
                          </div>
                        </div>
                        <Badge
                          variant={challenge.active ? "default" : "secondary"}
                          className="text-xs"
                        >
                          {challenge.active ? "Activo" : "Inactivo"}
                        </Badge>
                      </div>

                      {/* Descripción */}
                      {challenge.instructions && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {challenge.instructions}
                        </p>
                      )}

                      {/* Botones de acción */}
                      <div className="flex items-center gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          className="flex-1"
                          onClick={() => setSelectedChallenge(challenge)}
                        >
                          <Settings className="h-4 w-4 mr-2" />
                          Gestionar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditChallenge(challenge);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteChallenge(challenge);
                          }}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dialog para crear/editar retos */}
      <ChallengeDialog
        challenge={selectedChallenge}
        adventures={adventures}
        mechanicTypes={mechanicTypes}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSuccess={handleChallengeSuccess}
      />
    </div>
  );
};

export default ChallengesManagementPage;
