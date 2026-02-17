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
import {
  StudentDetail,
  StudentAdventureStatusAndWorlds,
} from "@/types/centers";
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
  const [isLoading, setIsLoading] = useState(true);
  // Estado para saber si los datos de aventuras y mundos ya están listos
  const [dataReady, setDataReady] = useState(false);
  const [showSoundSettings, setShowSoundSettings] = useState(false);
  const centerService = new CenterManagementService();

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
        className="w-full min-h-screen min-h-[100svh] flex items-center justify-center"
        style={{
          backgroundImage: 'url("/bg/mapaIslasFondo.webp")',
          backgroundSize: "cover",
          backgroundPosition: "center",
          minWidth: "100vw",
        }}
      >
        <div className="text-white text-xl drop-shadow-lg bg-black/40 px-6 py-4 rounded-lg animate-pulse">
          Cargando...
        </div>
      </div>
    );
  }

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
      className="w-full min-h-screen min-h-[100svh] flex flex-col "
      style={{
        backgroundImage: 'url("/bg/mapaIslasFondo.webp")',
        backgroundSize: "cover",
        backgroundPosition: "center",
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
        <div className="w-full h-full max-h-[calc(100svh-120px)] p-5 overflow-y-auto relative z-10 rounded-lg shadow-2xl flex items-center">
          <div className="w-full my-auto overflow-x-auto">
            <table className="w-full min-w-[500px] sm:min-w-0">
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
