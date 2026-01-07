import ProgressBar from "@/components/ui/ProgressBar";
import DoblonIndicator from "@/components/DoblonIndicator";
import NameBox from "@/components/nameBox";
import { FloatingActionButton } from "@/components/ui/floating-action-button";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import SoundSettings from "@/components/SoundSettings";
import { useSoundEffect } from "@/hooks/useSound";
import { useBackgroundAudio } from "@/hooks/useBackgroundAudio";
import { CenterManagementService } from "@/services/center-management.service";
import { GameContentService } from "@/services/game-content.service";
import {
  StudentDetail,
  StudentAdventureStatusAndWorlds,
} from "@/types/centers";
import { World } from "@/types/game-content";
import { SupabaseStorageService } from "@/lib/supabase/storage";
import { toast } from "sonner";
import { ROUTES } from "@/constants/routes";

interface Adventure {
  id: string;
  title: string;
  description: string;
  status: "completada" | "búsqueda" | "badge" | "bloqueada";
  progress: string;
  island: string;
  has_access: boolean;
  access_source: "individual" | "classroom" | "default" | "blocked";
  order_num: number;
  block: string;
}

export default function StudentDashboardPage() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [selectedAdventure, setSelectedAdventure] = useState<string | null>(
    null
  );
  const [adventures, setAdventures] = useState<Adventure[]>([]);
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [doubloons, setDoubloons] = useState<number>(0);
  const [worlds, setWorlds] = useState<World[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // Estado para saber si los datos de aventuras y mundos ya están listos
  const [dataReady, setDataReady] = useState(false);
  const [showSoundSettings, setShowSoundSettings] = useState(false);
  const centerService = new CenterManagementService();
  const gameContentService = new GameContentService();

  // Hook para efectos de sonido
  const { playSoundEffect } = useSoundEffect();

  // Audio de fondo para el dashboard del estudiante
  const backgroundAudio = useBackgroundAudio("/sounds/temas/Main menu.mp3", {
    volume: 0.4,
    loop: true,
    autoplay: true,
  });

  // Debug en desarrollo
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      (window as any).debugDashboardAudio = {
        ...backgroundAudio,
        forcePlay: backgroundAudio.play,
        forceStop: backgroundAudio.stop,
      };
      console.log("Dashboard audio debug info:", backgroundAudio.debug);
    }
  }, [backgroundAudio]);

  useEffect(() => {
    let isMounted = true;
    if (user && profile?.role === "student") {
      setDataReady(false);
      fetchStudentData().then(() => {
        if (isMounted) setDataReady(true);
      });
    }
    return () => {
      isMounted = false;
    };
  }, [user, profile]);

  const fetchStudentData = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Obtener detalles del estudiante
      const studentResult = await centerService.getStudentDetail(user.id);
      if (studentResult.error) {
        toast.error(studentResult.error);
        return;
      }
      setStudent(studentResult.data || null);

      // Obtener aventuras con estado de acceso
      const adventuresResult =
        await centerService.getStudentAdventureStatusAndWorlds(user.id);
      if (adventuresResult.error) {
        toast.error(adventuresResult.error);
        return;
      }

      // Obtener todos los mundos con sus imágenes
      const worldsResult = await gameContentService.getAllWorlds({
        active: true,
      });
      if (worldsResult.error) {
        console.warn("Error loading worlds:", worldsResult.error);
        // No mostrar toast de error para mundos, continuar sin imágenes dinámicas
      } else {
        setWorlds(worldsResult.data || []);
      }

      // Obtener doblones del estudiante
      const doubloonsResult = await centerService.getStudentDoubloons(user.id);
      if (doubloonsResult.data !== undefined) {
        setDoubloons(doubloonsResult.data);
      }
      // Transformar los datos de aventuras al formato necesario
      const transformedAdventures: Adventure[] = (
        adventuresResult.data || []
      ).map((adv: StudentAdventureStatusAndWorlds) => ({
        id: adv.adventure_id,
        title: adv.adventure_title,
        block: adv.adventure_block,
        description: adv.world_name,
        status: getAdventureStatus(adv),
        progress: getProgressDisplay(adv),
        island: adv.world_name,
        has_access: adv.has_access,
        access_source: adv.access_source,
        order_num: adv.adventure_order_num, // Agregar el número de orden
      }));

      // Ordenar aventuras por número de orden (order_num) de menor a mayor
      const sortedAdventures = transformedAdventures.sort(
        (a, b) => a.order_num - b.order_num
      );

      setAdventures(sortedAdventures);
    } catch (error) {
      console.error("Error fetching student data:", error);
      toast.error("Error al cargar los datos del estudiante");
    } finally {
      setIsLoading(false);
    }
  };

  const getAdventureStatus = (
    adv: StudentAdventureStatusAndWorlds
  ): "completada" | "búsqueda" | "badge" | "bloqueada" => {
    if (!adv.has_access) return "bloqueada";
    if (adv.adventure_status === "completed") return "completada";
    if (adv.adventure_status === "in_progress") return "búsqueda";
    return "badge"; // Nuevo estado para aventuras disponibles sin progreso
  };

  const getProgressDisplay = (adv: StudentAdventureStatusAndWorlds): string => {
    if (adv.attempts_total === null) {
      // Intentos ilimitados
      return `${adv.attempts_used}/∞`;
    } else {
      // Intentos limitados
      return `${adv.attempts_used}/${adv.attempts_total}`;
    }
  };

  const handleAdventureClick = (adventure: Adventure) => {
    // Reproducir sonido de clic
    playSoundEffect("click-1", 0.6);

    // Actualizar selección visual
    setSelectedAdventure(adventure.id);

    // Verificar si puede jugar la aventura
    if (!adventure.has_access) {
      toast.error("No tienes acceso a esta aventura");
      return;
    }

    if (adventure.status === "bloqueada") {
      toast.error("Esta aventura está bloqueada");
      return;
    }

    // Navegar a la página de juego
    navigate(`/play/${adventure.id}`);
  };

  if (isLoading || !dataReady) {
    // Siempre mostrar el fondo, incluso durante el loading
    return (
      <div
        className="w-full h-screen flex items-center justify-center"
        style={{
          backgroundImage: 'url("/bg/mapaIslasFondo.webp")',
          backgroundSize: "cover",
          backgroundPosition: "center",
          minHeight: "100vh",
          minWidth: "100vw",
        }}
      >
        <div className="text-white text-xl drop-shadow-lg bg-black/40 px-6 py-4 rounded-lg animate-pulse">
          Cargando...
        </div>
      </div>
    );
  }

  // Función helper para obtener la URL de imagen de un mundo
  const getWorldImageUrl = (worldName: string): string | null => {
    const world = worlds.find((w) => w.name === worldName);
    if (world?.menu_image) {
      // Si la imagen ya es una URL completa, usarla directamente
      if (world.menu_image.startsWith("http")) {
        return world.menu_image;
      }
      // Si no, generar la URL pública desde el storage
      return SupabaseStorageService.getPublicUrl(world.menu_image);
    }

    // No hay imagen disponible, retornar null para mostrar fallback
    return null;
  };

  // Función helper para renderizar la imagen o fallback de un mundo
  const renderWorldImage = (worldName: string, className: string) => {
    const imageUrl = getWorldImageUrl(worldName);

    if (imageUrl) {
      return (
        <img
          src={imageUrl}
          alt={worldName}
          className={className}
          onError={(e) => {
            console.warn(`Error loading world image for ${worldName}`);
            // Reemplazar con círculo fallback cuando falla la carga
            const target = e.currentTarget;
            const parent = target.parentElement;
            if (parent) {
              // Extraer dimensiones del className para el fallback
              const fallbackHeight = className.includes("w-16")
                ? "h-16"
                : className.includes("w-18")
                ? "h-18"
                : className.includes("w-20")
                ? "h-20"
                : className.includes("w-24")
                ? "h-24"
                : className.includes("w-28")
                ? "h-28"
                : className.includes("w-32")
                ? "h-32"
                : "h-24";

              const textSize =
                className.includes("w-16") ||
                className.includes("w-18") ||
                className.includes("w-20")
                  ? "text-xs"
                  : "text-xs sm:text-sm";

              parent.innerHTML = `
                <div class="${className.replace(
                  "h-auto",
                  fallbackHeight
                )} bg-white/20 backdrop-blur-sm border-2 border-white/40 rounded-full flex items-center justify-center">
                  <span class="text-white font-bold ${textSize} text-center px-1 font-timonela-subtitle [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)]">
                    ${worldName}
                  </span>
                </div>
              `;
            }
          }}
        />
      );
    } else {
      // Mostrar círculo fallback directamente
      const fallbackHeight = className.includes("w-16")
        ? "h-16"
        : className.includes("w-18")
        ? "h-18"
        : className.includes("w-20")
        ? "h-20"
        : className.includes("w-24")
        ? "h-24"
        : className.includes("w-28")
        ? "h-28"
        : className.includes("w-32")
        ? "h-32"
        : "h-24";

      const textSize =
        className.includes("w-16") ||
        className.includes("w-18") ||
        className.includes("w-20")
          ? "text-xs"
          : "text-xs sm:text-sm";

      return (
        <div
          className={`${className.replace(
            "h-auto",
            fallbackHeight
          )} bg-white/20 backdrop-blur-sm border-2 border-white/40 rounded-full flex items-center justify-center`}
        >
          <span
            className={`text-white font-bold ${textSize} text-center px-1 font-timonela-subtitle [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)]`}
          >
            {worldName}
          </span>
        </div>
      );
    }
  };

  // Función helper para obtener aventuras de un mundo específico
  const getAdventuresForWorld = (worldName: string) => {
    return adventures.filter((adv) => adv.island === worldName);
  };

  // Función helper para verificar si una aventura está seleccionada en un mundo
  const isWorldSelected = (worldName: string) => {
    if (!selectedAdventure) return false;
    const worldAdventures = getAdventuresForWorld(worldName);
    return worldAdventures.some((adv) => adv.id === selectedAdventure);
  };

  // Función helper para obtener mundos únicos de las aventuras
  const getUniqueWorlds = () => {
    const uniqueWorldNames = [...new Set(adventures.map((adv) => adv.island))];
    return uniqueWorldNames.filter(
      (worldName) => worldName && worldName.trim() !== ""
    );
  };

  // Función helper para obtener posición dinámica de mundos
  const getWorldPosition = (index: number, total: number) => {
    // Para un solo mundo, centrarlo
    if (total === 1) {
      return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
    }

    // Para múltiples mundos: uno en el centro y los demás alrededor
    if (index === 0) {
      // El primer mundo siempre va en el centro
      return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };
    }

    // Los demás mundos se distribuyen en círculo alrededor del centro
    const remainingWorlds = total - 1; // Excluir el mundo central
    const angleStep = (2 * Math.PI) / remainingWorlds; // Dividir el círculo en partes iguales
    const currentAngle = (index - 1) * angleStep; // index-1 porque el primer mundo (index 0) está en el centro

    // Radio del círculo - aumentado para más separación
    let baseRadius = 30; // Aumentado de 22 a 30

    // Ajustar radio según la cantidad de mundos para evitar solapamientos
    if (remainingWorlds > 6) {
      baseRadius = 35; // Aumentado de 28 a 35
    } else if (remainingWorlds > 3) {
      baseRadius = 32; // Aumentado de 25 a 32
    }

    // Calcular posición usando trigonometría
    // Agregamos -90° (π/2) para que el primer mundo aparezca arriba
    const adjustedAngle = currentAngle - Math.PI / 2;

    // Usar el radio base para calcular posiciones
    const x = 50 + baseRadius * Math.cos(adjustedAngle); // 50% es el centro horizontal
    const y = 50 + baseRadius * Math.sin(adjustedAngle); // 50% es el centro vertical

    return {
      top: `${Math.max(10, Math.min(90, y))}%`, // Limitar entre 10% y 90% para evitar desbordamiento
      left: `${Math.max(10, Math.min(90, x))}%`,
      transform: "translate(-50%, -50%)", // Centrar el elemento en su posición
    };
  };

  const handleSignOut = async () => {
    playSoundEffect("click-1", 0.7);
    await signOut();
    navigate("/login");
  };

  const handleShowSoundSettings = () => {
    playSoundEffect("pop-up", 0.6);
    setShowSoundSettings(true);
  };

  // Calcular progreso basado en los datos reales de adventures
  const completedAdventures = adventures.filter(
    (adv) => adv.status === "completada"
  ).length;
  const totalAdventures = adventures.length;
  const progressPercentage =
    totalAdventures > 0
      ? Math.round((completedAdventures / totalAdventures) * 100)
      : 0;

  return (
    <div
      className="w-full h-screen flex flex-col "
      style={{
        backgroundImage: 'url("/bg/mapaIslasFondo.webp")',
        backgroundSize: "cover",
        backgroundPosition: "center",
        minHeight: "100vh",
        minWidth: "100vw",
      }}
    >
      {/* Header con logo y stats */}
      <header className="flex flex-col  sm:flex-row justify-between items-center sm:items-baseline-last shadow-lg p-3 relative gap-4 sm:gap-0">
        {/* Logo */}
        <div className="flex-shrink-0">
          <a href="/">
            <img
              src="/logo/logo.png"
              alt="Timonela"
              className="w-32 sm:w-full max-w-48 cursor-pointer"
            />
          </a>
        </div>

        {/* Stats + Botón flotante */}
        <div className="flex sm:flex-row items-center sm:items-baseline-last space-y-2 sm:space-y-0 sm:space-x-4 w-full sm:w-auto">
          <div className="order-2 sm:order-1">
            <DoblonIndicator amount={doubloons} />
          </div>
          <div className="flex flex-col-reverse items-center sm:items-start mr-0 sm:mr-28 order-1 sm:order-2">
            <ProgressBar progress={progressPercentage}>
              {completedAdventures}/{totalAdventures}
            </ProgressBar>
            <div className="rotate-6">
              <NameBox
                name={student?.username || profile?.name || "Estudiante"}
              />
            </div>
          </div>

          {/* Botón flotante */}
          <div className="absolute z-[200] top-1  sm:right-4 sm:top-4 order-3">
            <FloatingActionButton
              onAchievementsClick={() => {
                navigate(ROUTES.DASHBOARD.STUDENT_RANKING);
              }}
              onSettingsClick={handleShowSoundSettings}
              onLogoutClick={handleSignOut}
            />
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 flex flex-col lg:flex-row h-full gap-4 lg:gap-6">
        {/* Lista de aventuras - Responsive width: full en móvil, half en desktop */}
        <div className="w-full lg:w-1/2 h-full max-h-[calc(100vh-120px)] p-5 overflow-y-auto   relative z-10 rounded-lg shadow-2xl  flex items-center ">
          <table className="w-full my-auto min-w-[500px] sm:min-w-0">
            <thead className="hidden sm:table-header-group">
              <tr className="border-b-2 border-indigo-500/70">
                <th className="py-3 px-4 text-left text-white text-lg font-bold font-timonela-subtitle [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)]">
                  Aventura
                </th>
                <th className="py-3 px-4 text-left text-white text-lg font-bold font-timonela-subtitle [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)]">
                  Bloque
                </th>

                <th className="py-3 px-4 text-left text-white text-lg font-bold font-timonela-subtitle [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)]">
                  Mundo
                </th>
                <th className="py-3 px-4 text-center text-white text-lg font-bold font-timonela-subtitle [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)]">
                  Estado
                </th>
                <th className="py-3 px-4 text-center text-white text-lg font-bold font-timonela-subtitle [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)]">
                  Intentos
                </th>
              </tr>
            </thead>
            <tbody>
              {adventures.map((adventure) => (
                <tr
                  key={adventure.id}
                  className={`border-b border-indigo-500/50 hover:bg-indigo-900/50 transition-colors cursor-pointer ${
                    selectedAdventure === adventure.id ? "bg-indigo-900/70" : ""
                  }`}
                  onClick={() => handleAdventureClick(adventure)}
                  onMouseEnter={() => playSoundEffect("click-2", 0.3)}
                >
                  <td className="py-2 sm:py-3 px-2 sm:px-4 text-white text-sm sm:text-xl lg:text-2xl font-bold [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)] font-timonela-subtitle align-middle max-w-[120px] sm:max-w-[200px] break-words">
                    {adventure.title}
                  </td>
                  <td className="py-2 sm:py-3 px-2 sm:px-4 text-white text-sm sm:text-xl lg:text-2xl font-bold [text-shadow:_2px_4px_0px_rgb(0_0_0_/_1.00)] font-timonela-subtitle align-middle max-w-[120px] sm:max-w-[200px] break-words">
                    {adventure.block}
                  </td>
                  <td className="py-2 sm:py-3 px-2 sm:px-4 text-white text-xs sm:text-lg lg:text-xl font-bold font-timonela-title align-middle max-w-[100px] sm:max-w-[180px] break-words">
                    {adventure.description}
                  </td>
                  <td className="py-2 sm:py-3 px-2 sm:px-4 text-center text-white align-middle">
                    {adventure.status === "badge" ? (
                      <span className="inline-flex items-center justify-center bg-yellow-900/50 text-yellow-300 px-1 sm:px-3 py-1 rounded-md text-xs font-medium font-inter whitespace-nowrap">
                        Disponible
                      </span>
                    ) : adventure.status === "completada" ? (
                      <span className="inline-flex items-center justify-center bg-sky-900/50 text-sky-300 px-1 sm:px-3 py-1 rounded-md text-xs font-medium font-inter whitespace-nowrap">
                        Completada
                      </span>
                    ) : adventure.status === "búsqueda" ? (
                      <span className="inline-flex items-center justify-center bg-purple-900/50 text-purple-300 px-1 sm:px-3 py-1 rounded-md text-xs font-medium font-inter whitespace-nowrap">
                        En Progreso
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-center bg-gray-800/70 text-gray-300 px-1 sm:px-3 py-1 rounded-md text-xs font-medium font-inter whitespace-nowrap">
                        Bloqueada
                      </span>
                    )}
                  </td>
                  <td className="py-2 sm:py-3 px-2 sm:px-4 text-center font-medium text-xs sm:text-base text-white align-middle">
                    <span className="inline-flex items-center justify-center bg-gray-800/70 px-1 sm:px-3 py-1 rounded-md text-xs font-medium font-inter whitespace-nowrap">
                      {adventure.progress}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Menú de islas - Oculto en móvil, visible solo en desktop */}
        <div className="hidden lg:block w-1/2 h-full max-h-[calc(100vh-90px)] relative rounded-lg shadow-2xl overflow-hidden">
          <div className="w-full h-full relative bg-gradient-to-b from-transparent to-black/10">
            {/* Mundos dinámicos */}
            <div
              className="absolute inset-0 w-full h-full p-2"
              style={
                {
                  "--radius-sm": "28%",
                  "--radius-md": "32%",
                  "--radius-lg": "35%",
                  "--radius-xl": "38%",
                } as React.CSSProperties
              }
            >
              {/* Círculo sutil alrededor del mundo central */}
              {getUniqueWorlds().length > 1 && (
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-0">
                  <div
                    className="border border-white/20 rounded-full"
                    style={{
                      width: `${
                        getUniqueWorlds().length > 6
                          ? 70
                          : getUniqueWorlds().length > 3
                          ? 64
                          : 60
                      }%`,
                      height: `${
                        getUniqueWorlds().length > 6
                          ? 70
                          : getUniqueWorlds().length > 3
                          ? 64
                          : 60
                      }%`,
                      aspectRatio: "1",
                    }}
                  />
                </div>
              )}

              {getUniqueWorlds().map((worldName, index) => {
                const position = getWorldPosition(
                  index,
                  getUniqueWorlds().length
                );
                const totalWorlds = getUniqueWorlds().length;

                // Todos los mundos del mismo tamaño, más grandes y responsivos
                let sizeClasses = "";
                if (totalWorlds > 6) {
                  // Para muchos mundos, un poco más pequeños para evitar solapamiento
                  sizeClasses = "w-20 sm:w-28 md:w-32 lg:w-36 xl:w-40 h-auto";
                } else if (totalWorlds > 3) {
                  // Tamaño medio para 4-6 mundos
                  sizeClasses = "w-24 sm:w-32 md:w-36 lg:w-40 xl:w-44 h-auto";
                } else {
                  // Tamaño grande para pocos mundos (1-3)
                  sizeClasses = "w-28 sm:w-36 md:w-40 lg:w-44 xl:w-48 h-auto";
                }

                return (
                  <div
                    key={worldName}
                    className={`absolute transition-all duration-300 ease-in-out cursor-pointer ${
                      isWorldSelected(worldName)
                        ? "scale-110 animate-pulse z-30"
                        : "scale-100 z-20"
                    } hover:scale-105 hover:z-30 hover:drop-shadow-lg`}
                    style={position}
                    onClick={() => {
                      // Reproducir sonido de clic
                      playSoundEffect("click-2", 0.5);

                      const worldAdventures = getAdventuresForWorld(worldName);
                      if (worldAdventures.length > 0) {
                        setSelectedAdventure(worldAdventures[0].id);
                      }
                    }}
                    title={`${worldName} - ${
                      getAdventuresForWorld(worldName).length
                    } aventura(s)${index === 0 ? " (Principal)" : ""}`}
                  >
                    {renderWorldImage(worldName, sizeClasses)}
                  </div>
                );
              })}

              {/* Líneas de conexión sutil desde el centro a los mundos satélites */}
              {getUniqueWorlds().length > 2 &&
                getUniqueWorlds().length <= 6 && (
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-0">
                    {getUniqueWorlds()
                      .slice(1)
                      .map((_, satelliteIndex) => {
                        const remainingWorlds = getUniqueWorlds().length - 1;
                        const angleStep = (2 * Math.PI) / remainingWorlds;
                        const currentAngle =
                          satelliteIndex * angleStep - Math.PI / 2;
                        let radius = 30; // Actualizado de 22 a 30
                        if (remainingWorlds > 3) {
                          radius = 32; // Actualizado de 25 a 32
                        }

                        return (
                          <div
                            key={satelliteIndex}
                            className="absolute w-px bg-gradient-to-t from-white/30 to-transparent origin-bottom"
                            style={{
                              height: `${radius}%`,
                              transform: `rotate(${
                                (currentAngle * 180) / Math.PI
                              }deg)`,
                              transformOrigin: "bottom center",
                            }}
                          />
                        );
                      })}
                  </div>
                )}

              {/* Elemento decorativo solo si hay espacio */}
              {getUniqueWorlds().length <= 3 && (
                <div className="absolute bottom-[8%] right-[8%] hidden sm:block opacity-50 z-0">
                  <img
                    src="/mundos/asteroideRuinas.png"
                    alt="Asteroide"
                    className="w-12 sm:w-16 md:w-20 lg:w-24 h-auto opacity-80"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Sound Settings Modal */}
      <Dialog open={showSoundSettings} onOpenChange={setShowSoundSettings}>
        <DialogContent className="max-w-md">
          <SoundSettings />
        </DialogContent>
      </Dialog>
    </div>
  );
}
