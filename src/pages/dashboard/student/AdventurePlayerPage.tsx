// ========================================
// ADVENTURE PLAYER PAGE - COMPONENTE PRINCIPAL
// ========================================
// Este componente maneja toda la experiencia de juego de aventuras para estudiantes.
// Incluye: navegación por retos, mecánicas de juego, escenas narrativas,
// sistema de recompensas, sonidos, videos y modales de progreso.

// === IMPORTS DE REACT ===
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";

// === CONTEXTOS Y HOOKS PERSONALIZADOS ===
import { useAuth } from "@/contexts/AuthContext";
import { useAdventureSession } from "@/hooks/useAdventureSession";
import { useChallengeBackground } from "@/hooks/useChallengeBackground";
import { useChallengeLoadingImage } from "@/hooks/useChallengeLoadingImage";
import { useAdventureRecommendations } from "@/hooks/useAdventureRecommendations";
import { useSoundEffect, useSound } from "@/hooks/useSound";
import { useGlobalClickSound } from "@/hooks/useGlobalClickSound";
import { useSoundContext } from "@/contexts/SoundContext";

// === SERVICIOS ===
import { gameContentService } from "@/services/game-content.service";
import { CenterManagementService } from "@/services/center-management.service";
import { SupabaseStorageService } from "@/lib/supabase/storage";
import { supabase } from "@/lib/supabase/client";

// === TIPOS Y INTERFACES ===
import {
  Adventure,
  Challenge,
  ChallengeQuestion,
  Scene,
  Dialogue,
  MultimediaResource,
  World,
  type ChallengeStored,
} from "@/types/game-content";
import { StudentDetail } from "@/types/centers";
import { UserAnswer } from "@/services/user-answers.service";
import { ChallengeRecommendationsResponse } from "@/types/challenge-recommendations";

// === COMPONENTES UI ===
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

// === COMPONENTES ESPECÍFICOS DE LA APLICACIÓN ===
import MechanicRenderer, {
  MechanicResults,
} from "@/components/mechanics/MechanicRenderer";
import SceneRenderer from "@/components/SceneRenderer";
import AdventureHeader from "@/components/AdventureHeader";
import ChallengeCompletedModal from "@/components/ui/ChallengeCompletedModal";
import ChatboxModal from "../../../components/ChatboxModal";
import { MultimediaResourcesModal } from "@/components/MultimediaResourcesModal";
import FloatingChatButton from "@/components/ui/FloatingChatButton";
import { ChallengeRecommendationsDisplay } from "@/components/ChallengeRecommendationsDisplay";
import QuestionAfterChallengeModal from "@/components/ui/QuestionAfterChallengeModal";
import FeedbackModal from "@/components/ui/FeedbackModal";
import FloatingChallengeAnswers from "@/components/ui/FloatingChallengeAnswers";
import AnswersModal from "@/components/AnswersModal";
import { ResumenIAanswers } from "@/components/ResumenIAanswers";

// === COMPONENTES COMENTADOS ===
/* import AdventureStats from '@/components/AdventureStats' */
// import { AdventureRecommendationsModal } from '@/components/AdventureRecommendationsModal'

// ========================================
// COMPONENTE PRINCIPAL
// ========================================
export default function AdventurePlayerPage() {
  // === OBTENER PARÁMETROS DE LA URL ===
  // Extrae el ID de la aventura desde la URL (ej: /adventure/123 → adventureId = "123")
  const { adventureId } = useParams<{ adventureId: string }>();

  // === HOOKS DE AUTENTICACIÓN Y NAVEGACIÓN ===
  const { user, profile } = useAuth(); // Información del usuario logueado
  const navigate = useNavigate(); // Para navegar programáticamente entre páginas

  // ========================================
  // ESTADOS PRINCIPALES DE LA AVENTURA
  // ========================================

  // === DATOS DEL ESTUDIANTE Y AVENTURA ===
  const [student, setStudent] = useState<StudentDetail | null>(null); // Información detallada del estudiante
  const [adventure, setAdventure] = useState<Adventure | null>(null); // Datos de la aventura seleccionada
  const [challenges, setChallenges] = useState<Challenge[]>([]); // Lista de todos los retos de la aventura
  const [currentSelectedChallenge, setCurrentSelectedChallenge] =
    useState<ChallengeStored | null>(null); // Ultimo reto visitado por el alumno
  const [currentChallengeIndex, setCurrentChallengeIndex] = useState(0); // Índice del reto actual (0, 1, 2...)
  const [currentQuestions, setCurrentQuestions] = useState<ChallengeQuestion[]>(
    []
  ); // Preguntas del reto actual

  // === ESTADOS DE CARGA Y NAVEGACIÓN ===
  const [isLoading, setIsLoading] = useState(true); // Indica si la app está cargando datos

  // === ESTADOS DE MODALES (VENTANAS EMERGENTES) ===
  const [showExitConfirmation, setShowExitConfirmation] = useState(false); // Modal para confirmar salida
  const [showFinalizationModal, setShowFinalizationModal] = useState(false); // Modal de aventura completada
  const [showChallengeCompletedModal, setShowChallengeCompletedModal] =
    useState(false); // Modal de reto completado
  const [showQuestionModal, setShowQuestionModal] = useState(false);
  const [showChatbox, setShowChatbox] = useState(false); // Modal del chatbox de ayuda
  const [showChallengeAnswers, setShowChallengeAnswers] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false); // Modal de feedback con IA para retos fallidos
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackText, setFeedbackText] = useState<string | null>(null);
  // === ESTADOS COMENTADOS (FUNCIONALIDADES DESHABILITADAS) ===
  // const [showRecommendationsModal, setShowRecommendationsModal] = useState(false)
  // const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(null)

  // === ESTADOS DE RECOMPENSAS ===
  const [currentChallengeReward, setCurrentChallengeReward] = useState(0); // Doblones ganados en el reto actual
  const [currentChallengeWasPassed, setCurrentChallengeWasPassed] = useState(false); // Si el reto fue superado (independiente de la recompensa)
  const [studentDoubloons, setStudentDoubloons] = useState(0); // Total de doblones del estudiante

  // ========================================
  // SISTEMA DE ESCENAS NARRATIVAS
  // ========================================
  // Las escenas son segmentos narrativos que aparecen antes/después de los retos
  // Incluyen diálogos, personajes y elementos visuales para contar la historia

  const [currentScenes, setCurrentScenes] = useState<Scene[]>([]); // Escenas del reto actual
  const [currentDialogues, setCurrentDialogues] = useState<Dialogue[]>([]); // Diálogos de la escena actual
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0); // Índice de la escena actual
  const [currentDialogueIndex, setCurrentDialogueIndex] = useState(0); // Índice del diálogo actual
  const [showScene, setShowScene] = useState(false); // Si se está mostrando una escena
  const [sceneType, setSceneType] = useState<"intro" | "closing" | null>(null); // Tipo de escena

  // === ESTADOS PARA TRANSICIONES SUAVES DE DIÁLOGOS ===
  const [isTransitioningDialogue, setIsTransitioningDialogue] = useState(false); // Control de transición entre diálogos

  // ========================================
  // SISTEMA DE RECURSOS MULTIMEDIA
  // ========================================
  // Algunos retos incluyen imágenes, videos o audios que el estudiante puede consultar

  const [currentMultimediaResources, setCurrentMultimediaResources] = useState<
    MultimediaResource[]
  >([]);
  const [showMultimediaModal, setShowMultimediaModal] = useState(false);

  // ========================================
  // SISTEMA DE CONTROL DE FLUJO
  // ========================================
  // FlowState controla qué pantalla/componente se muestra en cada momento
  // Es como un "director de orquesta" que decide qué parte de la aventura mostrar

  type FlowState =
    | "intro_video"
    | "loading"
    | "intro_scenes"
    | "recommendations"
    | "challenge"
    | "closing_scenes"
    | "outro_video"
    | "completed";
  const [flowState, setFlowState] = useState<FlowState>("intro_video");
  const prevFlowStateRef = useRef<FlowState | null>(null);

  /* EXPLICACIÓN DE FLOWSTATE:
   * - intro_video: Video de introducción de la aventura
   * - loading: Pantalla de carga entre retos
   * - intro_scenes: Escenas narrativas antes del reto
   * - recommendations: Consejos basados en otros estudiantes
   * - challenge: El reto/mecánica que debe resolver el estudiante
   * - closing_scenes: Escenas narrativas después del reto
   * - outro_video: Video de finalización de la aventura
   * - completed: Aventura terminada
   */

  // ========================================
  // SISTEMA DE VIDEOS
  // ========================================
  // Videos especiales que se reproducen al inicio y final de la aventura

  const [showIntroVideo, setShowIntroVideo] = useState(false); // Si se está reproduciendo video de intro
  const [showOutroVideo, setShowOutroVideo] = useState(false); // Si se está reproduciendo video de outro
  const [hasShownIntroVideo, setHasShownIntroVideo] = useState(false); // Para mostrar el intro solo una vez

  // ========================================
  // SISTEMA DE RECOMENDACIONES POR RETO
  // ========================================
  // Antes de cada reto, se pueden mostrar consejos basados en el rendimiento
  // de otros estudiantes que completaron el mismo reto

  const [showChallengeRecommendations, setShowChallengeRecommendations] =
    useState(false);

  // ========================================
  // SISTEMA DE AUDIO DE FONDO DEL MUNDO
  // ========================================
  // Audio de fondo que se reproduce durante toda la aventura, después del video de intro

  const [world, setWorld] = useState<World | null>(null); // Datos del mundo de la aventura
  const [backgroundAudio, setBackgroundAudio] =
    useState<HTMLAudioElement | null>(null); // Elemento de audio
  const [isBackgroundAudioLoaded, setIsBackgroundAudioLoaded] = useState(false); // Si el audio está listo
  const [isBackgroundAudioPlaying, setIsBackgroundAudioPlaying] =
    useState(false); // Si el audio está reproduciéndose
  const [audioStartPending, setAudioStartPending] = useState(false); // Si hay un intento pendiente de iniciar audio
  const [currentChallengeRecommendations, setCurrentChallengeRecommendations] =
    useState<ChallengeRecommendationsResponse | null>(null);

  // ========================================
  // INICIALIZACIÓN DE SERVICIOS Y HOOKS
  // ========================================

  // === SERVICIO DE GESTIÓN DE CENTROS ===
  // Maneja operaciones relacionadas con estudiantes, aventuras y doblones
  const centerService = new CenterManagementService();

  // ========================================
  // SISTEMA DE AUDIO Y SONIDOS
  // ========================================
  // La aplicación incluye efectos de sonido para mejorar la experiencia

  // === EFECTOS DE SONIDO GENERALES ===
  const { playSoundEffect } = useSoundEffect(); // Hook para reproducir efectos de sonido
  const { settings, getEffectiveVolume } = useSoundContext(); // Configuración de sonido del usuario

  // === SONIDO ESPECÍFICO DEL PROPULSOR ===
  // Se reproduce durante los videos de intro/outro para ambientación
  const propulsorSound = useSound("propulsor-nave", {
    volume: 0.5,
    loop: false, // Se reproduce solo una vez, no en bucle
  });

  // === SONIDOS GLOBALES DE CLICKS ===
  // Añade sonidos automáticos a todos los clicks, excepto en áreas específicas
  useGlobalClickSound({
    skipSelectors: [
      ".scene-content", // No sonido en diálogos (para no interrumpir la narrativa)
      "video", // No sonido en videos
      ".loading-content", // No sonido durante pantallas de carga
    ],
  });

  const removeStepChallenge = async (adventureId: string, userId: string) => {
    await gameContentService.deleteCurrentChallengeAdventureStudent(
      adventureId,
      userId
    );
  };

  // ========================================
  // FUNCIONES DE SONIDO PARA MODALES
  // ========================================
  // Estas funciones añaden sonidos específicos cuando se abren modales

  const handleShowExitConfirmation = () => {
    playSoundEffect("pop-up", 0.6); // Sonido suave para confirmación
    setShowExitConfirmation(true);
  };

  const handleShowMultimediaModal = () => {
    console.log('[MULTIMEDIA] handleShowMultimediaModal llamado. Recursos:', currentMultimediaResources.length);
    playSoundEffect("pop-up", 0.6); // Sonido para abrir recursos
    setShowMultimediaModal(true);
  };

  const handleShowChatbox = () => {
    playSoundEffect("pop-up", 0.6); // Sonido para abrir chatbox
    setShowChatbox(true);
  };

  const handleShowChallengeAnswers = () => {
    playSoundEffect("pop-up", 0.6); // Sonido para abrir chatbox
    setShowChallengeAnswers(true);
  };

  // === CONTROL DE APERTURA AUTOMÁTICA DEL MODAL DE RESPUESTAS ===
  // Usa useRef para evitar re-renders y condiciones de carrera
  const hasAutoOpenedAnswersRef = useRef(false);
  const autoOpenTimerRef = useRef<number | null>(null);

  const resetAutoOpen = () => {
    hasAutoOpenedAnswersRef.current = false;
    if (autoOpenTimerRef.current) {
      clearTimeout(autoOpenTimerRef.current);
      autoOpenTimerRef.current = null;
    }
  };

  const tryAutoOpenAnswers = () => {
    if (hasAutoOpenedAnswersRef.current || showChallengeAnswers) return;
    hasAutoOpenedAnswersRef.current = true;
    autoOpenTimerRef.current = window.setTimeout(() => {
      handleShowChallengeAnswers();
      autoOpenTimerRef.current = null;
    }, 1500);
  };

  // ========================================
  // HOOKS PARA MANEJO DE IMÁGENES
  // ========================================
  // Estos hooks manejan las URLs de imágenes de fondo y carga

  const { getChallengeBackgroundUrl } = useChallengeBackground(); // Fondos de retos
  const { getChallengeLoadingImageUrl } = useChallengeLoadingImage(); // Imágenes de carga

  // ========================================
  // SISTEMA DE SESIÓN DE AVENTURA
  // ========================================
  // Este hook maneja toda la lógica de progreso, respuestas y puntuación
  // de la aventura actual. Es como un "contador de progreso" inteligente.

  const {
    session, // Datos actuales de la sesión (puntos, respuestas, estado)
    startSession, // Función para iniciar una nueva sesión
    addAnswer, // Función para registrar respuestas individuales
    addMechanicInteraction, // Función para registrar interacciones completas con mecánicas
    finalizeAdventure, // Función para marcar la aventura como completada
    clearSession, // Función para limpiar/resetear la sesión
    getSessionStats, // Función para obtener estadísticas de la sesión
    registerChallengeAttempt, // Función para registrar intentos de retos
    calculateAdjustedReward, // Función para calcular recompensa ajustada según intentos
  } = useAdventureSession(user?.id || "", adventureId || "");

  // ========================================
  // SISTEMA DE RECOMENDACIONES
  // ========================================
  // Este hook maneja las recomendaciones basadas en el rendimiento de otros estudiantes

  const {
    error: recommendationsError, // Si hubo error al cargar recomendaciones
    getChallengeRecommendationsWithFallback, // Función para obtener recomendaciones con respaldo
  } = useAdventureRecommendations();

  const onChangeChallenge = async (challengeIndex: number) => {
    setFlowState("loading");
    const targetChallenge = challenges[challengeIndex];
    if (adventureId && user) {
      await gameContentService.setCurrentChallengeAdventureStudent(
        adventureId,
        user.id,
        targetChallenge.id
      );
      loadCurrentChallengeContentForIndex(challengeIndex);
    }
    setFlowState("challenge");
  };
  console.log("flowstate", flowState);
  // ========================================
  // EFECTOS DE INICIALIZACIÓN (useEffect)
  // ========================================
  // Los useEffect se ejecutan automáticamente cuando cambian ciertas variables
  // Son como "reacciones automáticas" a cambios en el estado

  // === EFECTO 1: CARGAR DATOS DEL ESTUDIANTE ===
  // Se ejecuta cuando el usuario se loguea o cambia su perfil
  useEffect(() => {
    if (user && profile?.role === "student") {
      fetchStudentData(); // Cargar información del estudiante y sus doblones
    }
  }, [user, profile]); // Se re-ejecuta si cambia user o profile

  // === EFECTO 2: CARGAR DATOS DE LA AVENTURA ===
  // Se ejecuta cuando se identifica el usuario y el ID de aventura
  useEffect(() => {
    if (adventureId && user) {
      loadAdventureData(); // Cargar la aventura, retos y iniciar sesión
    }
  }, [adventureId, user]); // Se re-ejecuta si cambia adventureId o user

  // === EFECTO 3: CONTROL DE CARGA DE RETOS ===
  // ⚠️ CRÍTICO: Este efecto controla cuándo cargar el contenido de cada reto
  // Incluye múltiples protecciones para evitar cargas innecesarias
  /*   useEffect(() => {
    console.log('🔄 Checking if we should load current challenge content...', flowState)
    // 🚨 PROTECCIÓN: Solo cargar si hay retos y no estamos en video de intro
    if (challenges.length > 0 && flowState !== 'intro_video') {
      
      // 🛡️ PROTECCIÓN 1: No cargar si la sesión ya está finalizada
      if (session?.isFinalized) {
        console.log('🚫 Skipping loadCurrentChallengeContent - session is finalized')
        return
      }
      
      // 🛡️ PROTECCIÓN 2: No cargar si se está mostrando modal de reto completado
      if (showChallengeCompletedModal) {
        console.log('🚫 Skipping loadCurrentChallengeContent - showing completed modal')
        return
      }

      // 🛡️ PROTECCIÓN 3: No cargar si se está mostrando modal de finalización
      if (showFinalizationModal) {
        console.log('🚫 Skipping loadCurrentChallengeContent - showing finalization modal')
        return
      }

      // 🛡️ PROTECCIÓN 4: No cargar si estamos en escenas (intro o closing)
      if (showScene) {
        console.log('🚫 Skipping loadCurrentChallengeContent - showing scenes')
        return
      }

      if (flowState === 'completed') {
        console.log('🚫 Skipping loadCurrentChallengeContent - flowState is completed')
        return
      }

      if(flowState === "loading") {
        return
      } 

      // 🛡️ PROTECCIÓN 5: No cargar si ya estamos en el reto actual
      if (flowState === 'challenge' && currentChallengeIndex < challenges.length) {
        console.log('🚫 Skipping loadCurrentChallengeContent - already in challenge state')
        return
      }


      
      // ✅ TODAS LAS PROTECCIONES PASADAS: Cargar contenido del reto
      console.log('✅ Loading challenge content for index:', currentChallengeIndex)
      loadCurrentChallengeContent()
    }
  }, [currentChallengeIndex, challenges, session?.isFinalized, showChallengeCompletedModal, showFinalizationModal, showScene,flowState]) */
  // ☝️ Se re-ejecuta cuando cambia cualquiera de estas variables

  // === EFECTO 4: MONITOREAR CAMBIOS DE FLOWSTATE ===
  // 🔍 Debug: Rastrear todos los cambios de flowState
  useEffect(() => {
    console.log("🎯 FlowState changed to:", flowState);
  }, [flowState]);

  // Abrir recursos multimedia automáticamente al entrar al reto (no en escenas)
  useEffect(() => {
    const prevFlowState = prevFlowStateRef.current;
    prevFlowStateRef.current = flowState;

    if (prevFlowState === "challenge" || flowState !== "challenge") {
      return;
    }

    if (showMultimediaModal || currentMultimediaResources.length === 0) {
      // Sin multimedia: disparar auto-apertura del modal de respuestas
      // (excepto reto 6, que espera a que se cierre ResumenIAanswers)
      if (currentMultimediaResources.length === 0 && currentChallengeIndex !== 5) {
        tryAutoOpenAnswers();
      }
      return;
    }

    const timeoutId = window.setTimeout(() => {
      // Verificar si el reto actual tiene botón "Comenzar Actividad"
      const currentChallenge = challenges[currentChallengeIndex];
      const mechanicType = currentChallenge?.mechanic_type?.name;
      const hasStartButton = mechanicType === "point_and_drag" || mechanicType === "point_and_click" || mechanicType === "point_click";

      if (
        flowState === "challenge" &&
        !showScene &&
        !showMultimediaModal &&
        currentMultimediaResources.length > 0 &&
        currentChallengeIndex !== 5 && // IMPORTANTE: Excluir reto 6 - tiene su propia lógica en ResumenIAanswers
        !hasStartButton // IMPORTANTE: Excluir Point and Drag/Click - multimedia se abre al pulsar "Comenzar"
      ) {
        handleShowMultimediaModal();
      }
    }, 2500); // Delay para que salgan las instrucciones primero

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    flowState,
    showScene,
    showMultimediaModal,
    currentMultimediaResources.length,
    currentChallengeIndex,
    challenges,
    handleShowMultimediaModal,
  ]);

  // ========================================
  // FUNCIÓN: CARGAR DATOS DEL ESTUDIANTE
  // ========================================
  // Esta función obtiene información detallada del estudiante logueado
  // incluyendo su cantidad actual de doblones

  const fetchStudentData = async () => {
    if (!user?.id) return; // Si no hay usuario, no hacer nada

    setIsLoading(true); // Mostrar indicador de carga
    try {
      // === PASO 1: Obtener información detallada del estudiante ===
      const studentResult = await centerService.getStudentDetail(user.id);
      if (studentResult.error) {
        toast.error(studentResult.error); // Mostrar error si algo falla
        return;
      }
      setStudent(studentResult.data || null); // Guardar datos del estudiante
      // === PASO 2: Obtener cantidad actual de doblones ===
      const doubloonsResult = await centerService.getStudentDoubloons(user.id);
      if (doubloonsResult.data !== undefined) {
        setStudentDoubloons(doubloonsResult.data); // Guardar cantidad de doblones
      }
    } catch (error) {
      console.error("Error fetching student data:", error);
      toast.error("Error al cargar los datos del estudiante");
    } finally {
      setIsLoading(false); // Ocultar indicador de carga
    }
  };

  // ========================================
  // FUNCIONES: MANEJO DE AUDIO DE FONDO DEL MUNDO
  // ========================================

  const loadWorldBackgroundAudio = async (worldId: string) => {
    try {
      console.log("Loading world data for background audio, worldId:", worldId);

      // Cargar datos del mundo
      const worldResult = await gameContentService.getWorldById(worldId);
      if (worldResult.error || !worldResult.data) {
        console.log(
          "World not found or error loading world data:",
          worldResult.error
        );
        return;
      }

      console.log("World data loaded:", worldResult.data);
      setWorld(worldResult.data);

      // Si el mundo tiene audio de fondo configurado
      if (worldResult.data.background_audio) {
        console.log(
          "World has background audio configured:",
          worldResult.data.background_audio
        );

        // Construir URL completa del audio
        let audioUrl = worldResult.data.background_audio;
        if (!audioUrl.startsWith("http")) {
          // Es un path de storage, construir URL pública
          audioUrl = SupabaseStorageService.getAudioPublicUrl(audioUrl);
          console.log("Constructed audio URL:", audioUrl);
        }

        // Crear elemento de audio
        const audio = new Audio(audioUrl);
        audio.loop = true; // Audio en bucle durante toda la aventura
        const effectiveVolume = getEffectiveVolume(0.3, "music"); // Volumen con configuración del usuario
        audio.volume = effectiveVolume;
        audio.preload = "auto"; // Precargar el audio

        console.log(
          "Audio volume set to:",
          effectiveVolume,
          "from base volume 0.3"
        );

        // Configurar event listeners
        audio.addEventListener("canplaythrough", () => {
          console.log("Background audio loaded and ready to play");
          setIsBackgroundAudioLoaded(true);
        });

        audio.addEventListener("loadstart", () => {
          console.log("Audio loading started");
        });

        audio.addEventListener("loadeddata", () => {
          console.log("Audio data loaded");
        });

        audio.addEventListener("error", (e) => {
          console.error("Error loading background audio:", e);
          console.error("Audio element error details:", {
            error: audio.error,
            networkState: audio.networkState,
            readyState: audio.readyState,
            src: audio.src,
          });
          setIsBackgroundAudioLoaded(false);
        });

        setBackgroundAudio(audio);
        console.log("Audio element created and configured");

        // Force loading to start
        audio.load();
      } else {
        console.log("World has no background audio configured");
      }
    } catch (error) {
      console.error("Error loading world background audio:", error);
    }
  };

  const startBackgroundAudio = async () => {
    console.log("startBackgroundAudio called", {
      backgroundAudio: !!backgroundAudio,
      isBackgroundAudioLoaded,
      isBackgroundAudioPlaying,
      audioSrc: backgroundAudio?.src,
      musicEnabled: settings.musicEnabled,
    });

    if (!backgroundAudio) {
      console.log("No background audio element available");
      return;
    }

    if (!settings.musicEnabled) {
      console.log("Background audio disabled by user settings");
      return;
    }

    if (!isBackgroundAudioLoaded) {
      console.log("Background audio not loaded yet, waiting...");
      // Try to load the audio if it's not loaded
      try {
        await new Promise((resolve, reject) => {
          const handleLoad = () => {
            console.log("Audio loaded via manual trigger");
            backgroundAudio.removeEventListener("canplaythrough", handleLoad);
            backgroundAudio.removeEventListener("error", handleError);
            setIsBackgroundAudioLoaded(true);
            resolve(void 0);
          };
          const handleError = (e: Event) => {
            console.error("Audio loading error:", e);
            backgroundAudio.removeEventListener("canplaythrough", handleLoad);
            backgroundAudio.removeEventListener("error", handleError);
            reject(e);
          };

          backgroundAudio.addEventListener("canplaythrough", handleLoad);
          backgroundAudio.addEventListener("error", handleError);

          // Force load
          backgroundAudio.load();
        });
      } catch (error) {
        console.error("Failed to load audio:", error);
        return;
      }
    }

    if (isBackgroundAudioPlaying) {
      console.log("Background audio already playing");
      return;
    }

    try {
      console.log("Attempting to play background audio");
      await backgroundAudio.play();
      setIsBackgroundAudioPlaying(true);
      console.log("Background audio started successfully");
    } catch (error) {
      console.error("Error starting background audio:", error);
      // Common browser autoplay restrictions
      if (error instanceof Error && error.name === "NotAllowedError") {
        console.log(
          "Audio blocked by browser autoplay policy. User interaction required."
        );
        setAudioStartPending(true);
        toast.info(
          "Haz clic en cualquier parte para activar el audio de fondo"
        );
      }
    }
  };

  // Manejar click del usuario para iniciar audio bloqueado por autoplay
  useEffect(() => {
    const handleUserInteraction = async () => {
      if (audioStartPending && backgroundAudio && !isBackgroundAudioPlaying) {
        try {
          console.log("Attempting to start audio after user interaction");
          await backgroundAudio.play();
          setIsBackgroundAudioPlaying(true);
          setAudioStartPending(false);
          console.log("Background audio started after user interaction");

          // Remove event listeners since we no longer need them
          document.removeEventListener("click", handleUserInteraction);
          document.removeEventListener("keydown", handleUserInteraction);
        } catch (error) {
          console.error(
            "Still failed to start audio after user interaction:",
            error
          );
        }
      }
    };

    if (audioStartPending) {
      document.addEventListener("click", handleUserInteraction);
      document.addEventListener("keydown", handleUserInteraction);

      return () => {
        document.removeEventListener("click", handleUserInteraction);
        document.removeEventListener("keydown", handleUserInteraction);
      };
    }
  }, [audioStartPending, backgroundAudio, isBackgroundAudioPlaying]);

  // Actualizar volumen del audio cuando cambien las configuraciones
  useEffect(() => {
    if (backgroundAudio) {
      const effectiveVolume = getEffectiveVolume(0.3, "music");
      backgroundAudio.volume = effectiveVolume;
      console.log("Background audio volume updated to:", effectiveVolume);

      // Si la música está deshabilitada, detener el audio
      if (!settings.musicEnabled && isBackgroundAudioPlaying) {
        stopBackgroundAudio();
      }
    }
  }, [
    settings.musicEnabled,
    settings.masterVolume,
    settings.musicVolume,
    backgroundAudio,
    isBackgroundAudioPlaying,
    getEffectiveVolume,
  ]);

  const stopBackgroundAudio = () => {
    if (backgroundAudio && isBackgroundAudioPlaying) {
      console.log("Stopping background audio");
      backgroundAudio.pause();
      backgroundAudio.currentTime = 0;
      setIsBackgroundAudioPlaying(false);
    }

    // Clear any pending audio start attempts
    setAudioStartPending(false);
  };

  // Limpiar audio al desmontar el componente
  useEffect(() => {
    return () => {
      if (backgroundAudio) {
        backgroundAudio.pause();
        backgroundAudio.src = "";
        backgroundAudio.load();
      }
    };
  }, [backgroundAudio]);

  // DEBUG: Función para testear audio manualmente (solo en desarrollo)
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      // Exponer funciones de debug globalmente
      (window as any).debugWorldAudio = {
        loadWorldAudio: loadWorldBackgroundAudio,
        startAudio: startBackgroundAudio,
        stopAudio: stopBackgroundAudio,
        getState: () => ({
          world,
          backgroundAudio: !!backgroundAudio,
          isBackgroundAudioLoaded,
          isBackgroundAudioPlaying,
          audioStartPending,
          audioSrc: backgroundAudio?.src,
        }),
        testAudio: (worldId: string) => {
          console.log("Testing audio for world:", worldId);
          loadWorldBackgroundAudio(worldId);
        },
      };
    }
  }, [
    world,
    backgroundAudio,
    isBackgroundAudioLoaded,
    isBackgroundAudioPlaying,
    audioStartPending,
  ]);

  // ========================================
  // FUNCIÓN: CARGAR DATOS DE LA AVENTURA
  // ========================================
  // Esta es una función CRÍTICA que inicializa toda la aventura.
  // Se ejecuta una sola vez cuando el estudiante entra a una aventura.

  const loadAdventureData = async () => {
    if (!adventureId || !user?.id) return; // Verificar que tenemos datos necesarios
    console.log("Loading adventure data for ID:", adventureId);

    try {
      setIsLoading(true); // Mostrar pantalla de carga

      // === PASO 1: Cargar información básica de la aventura ===
      const adventureResult = await gameContentService.getAdventureById(
        adventureId
      );
      if (adventureResult.error || !adventureResult.data) {
        toast.error("No se pudo cargar la aventura");
        navigate("/dashboard/student"); // Regresar al dashboard si falla
        return;
      }
      setAdventure(adventureResult.data); // Guardar datos de la aventura

      // === PASO 2.5: Cargar datos del mundo para audio de fondo ===
      if (adventureResult.data.world_id) {
        loadWorldBackgroundAudio(adventureResult.data.world_id);
      }

      // === PASO 3: Cargar todos los retos de la aventura ===
      const challengesResult =
        await gameContentService.getChallengesByAdventureId(adventureId);
      if (challengesResult.error) {
        toast.error("Error al cargar los retos");
        return;
      }
      // Ordenar retos por su número de orden (order_num)
      const sortedChallenges = (challengesResult.data || []).sort(
        (a, b) => a.order_num - b.order_num
      );
      setChallenges(sortedChallenges);

      // === PASO 3.A: Obtener el reto por el que se ha quedado el alumno

      const currentChallengeResult =
        user &&
        (await gameContentService.getCurrentChallengesByAdventureStudent(
          user.id,
          adventureId
        ));
      if (currentChallengeResult?.error) {
        toast.error("Error al cargar el estado del reto");
        return;
      }

      if (currentChallengeResult?.data) {
        setCurrentSelectedChallenge(currentChallengeResult.data);
      } else {
        await gameContentService.setCurrentChallengeAdventureStudent(
          adventureId,
          user.id,
          sortedChallenges[0].id
        );
      }

      // === PASO 3: Iniciar sesión de aventura en el servidor ===
      const attemptResult = await centerService.startAdventureAttempt(
        user.id,
        adventureId
      );
      if (attemptResult.error) {
        toast.error("Error al iniciar aventura: " + attemptResult.error);
        return;
      }
      console.log("Adventure attempt result:", attemptResult.data);

      // === PASO 4: Verificar que obtuvimos un ID de intento válido ===
      if (!attemptResult.data?.attempt_id) {
        console.error("No attempt ID received:", attemptResult.data);
        toast.error("Error: No se pudo obtener el ID del intento de aventura");
        return;
      }

      // === PASO 5: Iniciar sesión local de aventura ===
      console.log(
        "Starting session with attempt ID:",
        attemptResult.data.attempt_id
      );
      startSession(attemptResult.data.attempt_id);

      // === PASO 6: Reproducir sonido de inicio ===
      playSoundEffect("aventura-comienza", 0.8);

      // === PASO 7: Decidir si mostrar video de intro ===
      if (!hasShownIntroVideo) {
        // Primera vez: mostrar video de introducción
        setShowIntroVideo(true);
        setFlowState("intro_video");
        setHasShownIntroVideo(true);
        // El sonido del propulsor se reproducirá cuando inicie el video
      } else {
        // Ya se mostró antes: ir directo al contenido
        setFlowState("loading");

        // Iniciar audio de fondo del mundo si está disponible
        startBackgroundAudio();

        if (challenges.length > 0 && currentSelectedChallenge) {
          const selectedIndex = challenges.findIndex(
            (challenge) =>
              challenge.id === currentSelectedChallenge.challenge_id
          );

          loadCurrentChallengeContentForIndex(selectedIndex); // Empezar por el primer reto
        } else {
          loadCurrentChallengeContentForIndex(0);
        }
      }

      // NOTA: No llamamos loadCurrentChallengeContent aquí si hay video,
      // porque se llamará desde handleIntroVideoEnd()
    } catch (error) {
      console.error("Error loading adventure data:", error);
      toast.error("Error al cargar la aventura");
      navigate("/dashboard/student"); // Regresar al dashboard si hay error crítico
    } finally {
      setIsLoading(false); // Ocultar indicador de carga
    }
  };

  // ========================================
  // FUNCIONES DE MANEJO DE VIDEOS
  // ========================================
  // Estas funciones controlan qué sucede cuando terminan los videos

  // === FUNCIÓN: Fin del video de introducción ===
  const handleIntroVideoEnd = () => {
    // Detener sonido del propulsor cuando termine o se salte el video
    propulsorSound.stop();

    // Limpiar estados de video
    setShowIntroVideo(false);
    setHasShownIntroVideo(true); // Marcar que ya se mostró

    // Iniciar audio de fondo del mundo si está disponible
    startBackgroundAudio();

    // Continuar con el flujo normal: loading → escenas → retos
    setFlowState("loading");

    // Cargar contenido del primer reto
    if (challenges.length > 0 && currentSelectedChallenge) {
      if (challenges.length > 0 && currentSelectedChallenge) {
        const selectedIndex = challenges.findIndex(
          (challenge) => challenge.id === currentSelectedChallenge.challenge_id
        );

        loadCurrentChallengeContentForIndex(selectedIndex); // Empezar por el primer reto
      }
    } else if (challenges.length > 0 && !currentSelectedChallenge) {
      loadCurrentChallengeContentForIndex(0);
    }
  };

  // === FUNCIÓN: Fin del video de cierre ===
  const handleOutroVideoEnd = () => {
    // Detener sonido del propulsor
    propulsorSound.stop();

    // Detener audio de fondo
    stopBackgroundAudio();

    // Ocultar video y salir de la aventura
    setShowOutroVideo(false);
    navigate("/dashboard/student"); // Regresar al dashboard principal
  };

  // ========================================
  // FUNCIÓN: CARGAR CONTENIDO DEL RETO ACTUAL
  // ========================================
  // Esta es la función MÁS COMPLEJA del componente.
  // Se encarga de cargar y preparar todo lo necesario para mostrar un reto.
  // Maneja: loading, recomendaciones, escenas y el reto en sí.

  // ========================================
  // FUNCIÓN: CARGAR CONTENIDO DEL RETO POR ÍNDICE
  // ========================================
  // Versión optimizada que acepta un índice específico para evitar problemas de timing
  // Esta es la ÚNICA función que debería usarse para cargar retos

  const loadCurrentChallengeContentForIndex = async (
    challengeIndex: number
  ) => {
    resetAutoOpen(); // Reset auto-apertura del modal de respuestas para nuevo reto
    const targetChallenge = challenges[challengeIndex];
    setCurrentChallengeIndex(challengeIndex);
    console.log(
      "😀😀 [CARGANDO RETO POR ÍNDICE] loadCurrentChallengeContentForIndex called"
    );
    console.log(
      "📊 Target challenge index:",
      challengeIndex,
      "Total challenges:",
      challenges.length
    );
    console.log("🎯 Target challenge:", targetChallenge);
    getCurrentBackgroundImage();

    // === VERIFICACIÓN INICIAL ===
    if (!targetChallenge) {
      // Si no hay reto, limpiar todo y marcar como completado
      console.log(
        "🏁 No target challenge found - setting flowState to completed"
      );
      setCurrentQuestions([]);
      setCurrentScenes([]);
      setCurrentDialogues([]);
      setCurrentMultimediaResources([]);

      // Detener audio de fondo
      stopBackgroundAudio();

      setFlowState("completed");
      return;
    }

    // === PASO 1: MOSTRAR PANTALLA DE CARGA ===
    // 🎯 Cambiar a estado de loading con imagen específica del reto
    setFlowState("loading");

    try {
      // === PASO 2: CARGA PARALELA CON TIEMPO MÍNIMO ===
      // 🎨 Mostrar loading por mínimo 3 segundos para una buena experiencia visual
      const loadingPromise = new Promise((resolve) =>
        setTimeout(resolve, 3000)
      );

      // ⚡ Mientras tanto, cargar todos los datos en paralelo (más eficiente)
      const dataPromise = (async () => {
        // --- CARGAR PREGUNTAS DEL RETO ESPECÍFICO ---
        console.log(
          "🔍 Loading questions for challenge ID:",
          targetChallenge.id
        );
        const questionsResult = await gameContentService.getChallengeQuestions(
          targetChallenge.id
        );
        if (questionsResult.data && !questionsResult.error) {
          const sortedQuestions = questionsResult.data.sort(
            (a, b) => a.order_num - b.order_num
          );
          console.log(
            "✅ Loaded questions:",
            sortedQuestions.length,
            "for challenge:",
            targetChallenge.id
          );
          setCurrentQuestions(sortedQuestions);
        } else {
          console.log(
            "❌ No questions found for challenge:",
            targetChallenge.id
          );
          setCurrentQuestions([]);
        }

        // --- CARGAR RECURSOS MULTIMEDIA (si la mecánica los soporta) ---
        if (targetChallenge.mechanic_type?.supports_multimedia) {
          const multimediaResult =
            await gameContentService.getMultimediaResources(targetChallenge.id);
          if (multimediaResult.data && !multimediaResult.error) {
            setCurrentMultimediaResources(multimediaResult.data);
          } else {
            setCurrentMultimediaResources([]);
          }
        } else {
          setCurrentMultimediaResources([]);
        }

        // --- CARGAR ESCENAS DE INTRODUCCIÓN ---

        const scenesResult = await gameContentService.getScenes(
          targetChallenge.id
        );

        if (scenesResult.data?.length === 0) {
          setCurrentScenes([]);
        }
        if (scenesResult.data && !scenesResult.error) {
          const allScenes = scenesResult.data.sort(
            (a, b) => a.order_num - b.order_num
          );
          return allScenes.filter((s) => s.scene_type === "intro"); // Solo escenas de intro
        }
        return [];
      })();

      // === PASO 3: ESPERAR LOADING MÍNIMO Y CARGA DE DATOS ===
      // ⏳ Esperar que termine tanto el tiempo mínimo como la carga de datos
      const [, introScenes] = await Promise.all([loadingPromise, dataPromise]);

      // === PASO 4: DECIDIR QUÉ MOSTRAR DESPUÉS DEL LOADING ===
      // 🎬 El flujo puede ir por diferentes caminos dependiendo de lo que esté disponible

      // --- OPCIÓN A: MOSTRAR ESCENAS DE INTRODUCCIÓN PRIMERO ---
      if (introScenes.length > 0) {
        // Si hay escenas narrativas, mostrarlas antes de las recomendaciones
        await loadScenesAndDialogues(introScenes, "intro");
      } else {
        setFlowState("challenge");
        // --- OPCIÓN B: NO HAY ESCENAS, MOSTRAR RECOMENDACIONES ---
        // Si no hay escenas de intro, cargar recomendaciones directamente
        //  await loadRecommendationsOrChallenge(targetChallenge);
      }
    } catch (error) {
      console.error("Error loading challenge content:", error);
      // En caso de error, limpiar y mostrar reto básico
      setCurrentQuestions([]);
      setCurrentScenes([]);
      setFlowState("challenge");
    }
  };

  // ========================================
  // FUNCIÓN: CARGAR RECOMENDACIONES O RETO DIRECTAMENTE
  // ========================================
  // Esta función decide si mostrar recomendaciones antes del reto o ir directo al reto

  const loadRecommendationsOrChallenge = async (targetChallenge: Challenge) => {
    // --- INTENTAR CARGAR RECOMENDACIONES ---
    if (user?.id) {
      try {
        // === MOSTRAR ESTADO DE CARGA DE RECOMENDACIONES ===
        setFlowState("recommendations");
        setShowChallengeRecommendations(true);
        setCurrentChallengeRecommendations(null); // Limpiar recomendaciones anteriores

        const recommendations = await getChallengeRecommendationsWithFallback(
          targetChallenge.id,
          user.id
        );

        // Si hay recomendaciones, mostrarlas
        if (recommendations.recommendations.length > 0) {
          setCurrentChallengeRecommendations(recommendations);
          // El estado ya está en 'recommendations' y showChallengeRecommendations ya está en true
          return; // Salir aquí, el usuario continuará desde las recomendaciones
        } else {
          // Si no hay recomendaciones, ocultar el modal y continuar
          setShowChallengeRecommendations(false);
        }
      } catch (error) {
        console.error("Error loading challenge recommendations:", error);
        // Si hay error, ocultar el modal y continuar
        setShowChallengeRecommendations(false);
      }
    }

    // --- NO HAY RECOMENDACIONES: IR DIRECTO AL RETO ---
    setFlowState("challenge");
  };

  // ========================================
  // FUNCIÓN: CARGAR ESCENAS Y DIÁLOGOS
  // ========================================
  // Esta función prepara las escenas narrativas (intro o cierre) para mostrar
  // Las escenas cuentan la historia antes/después de cada reto

  const loadScenesAndDialogues = async (
    scenes: Scene[],
    type: "intro" | "closing"
  ) => {
    // === CONFIGURAR ESCENAS ===
    setCurrentScenes(scenes); // Guardar todas las escenas
    setCurrentSceneIndex(0); // Empezar por la primera escena
    setCurrentDialogueIndex(0); // Empezar por el primer diálogo
    setSceneType(type); // Recordar si son escenas de intro o cierre

    // === CARGAR DIÁLOGOS DE LA PRIMERA ESCENA ===
    if (scenes.length > 0) {
      try {
        const dialoguesResult = await gameContentService.getDialogues(
          scenes[0].id
        );
        if (dialoguesResult.data && !dialoguesResult.error) {
          const sortedDialogues = dialoguesResult.data.sort(
            (a, b) => a.order_num - b.order_num
          );
          setCurrentDialogues(sortedDialogues);
        } else {
          setCurrentDialogues([]);
        }
      } catch (error) {
        console.error("Error loading dialogues:", error);
        setCurrentDialogues([]);
      }
    }

    // === MOSTRAR ESCENAS ===
    setShowScene(true); // Activar visualización de escenas
    setFlowState(type === "intro" ? "intro_scenes" : "closing_scenes"); // Cambiar estado del flujo
  };
  // ========================================
  // FUNCIÓN: CONFIRMAR SALIDA DE LA AVENTURA
  // ========================================
  // Se ejecuta cuando el estudiante confirma que quiere abandonar la aventura

  const confirmExit = async () => {
    setShowExitConfirmation(false); // Cerrar modal de confirmación

    // === DETENER AUDIO DE FONDO ===
    stopBackgroundAudio();

    // === LIMPIAR SESIÓN ACTIVA ===
    if (session && !session.isFinalized) {
      // Si hay una sesión activa que no está finalizada, marcarla como fallida
      await finalizeAdventure(false); // false = aventura no completada exitosamente
      clearSession(); // Limpiar datos locales de la sesión
    }

    // === REGRESAR AL DASHBOARD ===
    navigate("/dashboard/student");
  };

  // ========================================
  // FUNCIÓN: CONTINUAR DESPUÉS DE RECOMENDACIONES
  // ========================================
  // Se ejecuta cuando el estudiante hace click en "Continuar al reto"
  // después de ver las recomendaciones

  const handleContinueAfterRecommendations = async () => {
    // === CERRAR RECOMENDACIONES ===
    setShowChallengeRecommendations(false);
    setFlowState("loading"); // Mostrar loading brevemente

    // === PEQUEÑA PAUSA PARA EFECTO VISUAL ===
    await new Promise((resolve) => setTimeout(resolve, 500));

    // === IR DIRECTO AL RETO ===
    // Las escenas de intro ya se mostraron antes de las recomendaciones
    setFlowState("challenge");
  };

  // ========================================
  // FUNCIONES AUXILIARES SIMPLES
  // ========================================

  // === FUNCIÓN: Obtener reto actual ===
  // Devuelve el reto que el estudiante debe resolver ahora
  // ⚠️ NOTA: Esta función solo debe usarse para lectura/display
  // Para cargar contenido, usar loadCurrentChallengeContentForIndex()
  const getCurrentChallenge = (): Challenge | null => {
    return challenges[currentChallengeIndex] || null;
  };

  // === FUNCIÓN: Avanzar al siguiente reto ===
  // Cambia al siguiente reto en la secuencia
  // ✅ OPTIMIZADA: Sin setTimeout, usa índices explícitos para evitar timing issues
  const nextChallenge = async () => {
    console.log(
      "🔄 nextChallenge called - currentChallengeIndex:",
      currentChallengeIndex,
      "challenges.length:",
      challenges.length
    );
    if (currentChallengeIndex < challenges.length - 1) {
      // Hay más retos: mostrar loading y avanzar al siguiente
      const nextIndex = currentChallengeIndex + 1;
      console.log("➡️ Moving to next challenge:", nextIndex);
      setFlowState("loading");
      onChangeChallenge(nextIndex);
      setCurrentChallengeIndex(nextIndex);

      // 🎯 SOLUCIÓN MEJORADA: Cargar contenido inmediatamente con índice explícito
      // No necesitamos setTimeout porque pasamos el índice directamente
      console.log("🔧 Loading content for challenge index:", nextIndex);
      const nextChallengeId = challenges[nextIndex].id;
      if (adventure && user) {
        await gameContentService.setCurrentChallengeAdventureStudent(
          adventure.id,
          user.id,
          nextChallengeId
        );

        loadCurrentChallengeContentForIndex(nextIndex);
      }
    } else {
      console.log(
        "🏁 No more challenges - this should not happen in nextChallenge"
      );
    }
  };

  // === FUNCIÓN: Completar reto ===
  // Decide si avanzar al siguiente reto o finalizar la aventura
  const completeChallenge = async () => {
    console.log(
      "🏁 completeChallenge called - currentChallengeIndex:",
      currentChallengeIndex,
      "challenges.length:",
      challenges.length
    );
    if (currentChallengeIndex < challenges.length - 1) {
      // Aún hay más retos: avanzar al siguiente
      console.log("➡️ Moving to next challenge");
      nextChallenge();
    } else {
      // Era el último reto: finalizar aventura
      console.log(
        "🎯 This was the last challenge, calling handleAdventureComplete"
      );
      await handleAdventureComplete();
    }
  };

  // ========================================
  // FUNCIÓN: MANEJAR FINALIZACIÓN DE AVENTURA
  // ========================================
  // Se ejecuta cuando el estudiante completa el último reto de la aventura

  const handleAdventureComplete = async () => {
    console.log("🎉 handleAdventureComplete called - session:", session);
    if (!session) {
      console.log("❌ No session found, returning early");
      return; // No hacer nada si no hay sesión activa
    }

    setIsLoading(true); // Mostrar indicador de carga
    try {
      // === PASO 1: Finalizar aventura en el servidor ===
      console.log("📡 Calling finalizeAdventure(true)...");
      const result = await finalizeAdventure(true); // true = completada exitosamente
      console.log("📡 finalizeAdventure result:", result);

      if (result) {
        // === PASO 2: Actualizar datos locales ===
        setStudentDoubloons(result.new_doubloons_total); // Actualizar total de doblones

        // COMENTADO: Sistema de recomendaciones de aventura deshabilitado
        // setCurrentAttemptId(result.result_attempt_id)

        // === PASO 3: Efectos de celebración ===
        playSoundEffect("aventura-completada", 1.0); // Sonido de éxito
        toast.success(
          `¡Aventura completada! +${session.totalDoubloons} doblones`
        ); // Notificación

        // === PASO 4: Mostrar modal de resumen ===
        // COMENTADO: Saltar modal de recomendaciones y ir directo al resumen
        // setShowRecommendationsModal(true)

        setShowFinalizationModal(true); // Mostrar modal de aventura completada
        setShowScene(false); // Asegurar que no se muestren escenas
        console.log("✅ Setting flowState to completed");

        // Detener audio de fondo al completar la aventura
        stopBackgroundAudio();
        if (adventure && user) {
          await removeStepChallenge(adventure.id, user.id);
        }

        setFlowState("completed"); // Marcar como completada
      } else {
        // Error al finalizar
        console.log("❌ finalizeAdventure returned falsy result");
        toast.error("Error al finalizar la aventura");
      }
    } catch (error) {
      console.error("Error completing adventure:", error);
      toast.error("Error al completar la aventura");
    } finally {
      setIsLoading(false); // Ocultar indicador de carga
    }
  };

  // ========================================
  // FUNCIÓN: MANEJAR COMPLETACIÓN DE MECÁNICA
  // ========================================
  // Esta función se ejecuta cuando el estudiante termina de resolver un reto
  // Recibe los resultados de la mecánica (respuestas, puntaje, etc.)

  const handleMechanicComplete = (results: MechanicResults) => {
    console.log("handleMechanicComplete called with results:", results);

    // === OBTENER DATOS ACTUALES ===
    const currentChallenge = getCurrentChallenge();
    console.log("currentChallenge:", currentChallenge);
    console.log("session:", session);
    console.log("challenges:", challenges);
    console.log("currentChallengeIndex:", currentChallengeIndex);

    // === VERIFICACIÓN DE DATOS CRÍTICOS ===
    if (!currentChallenge) {
      console.error("Missing currentChallenge - retrying in 100ms...");
      // 🔄 SISTEMA DE REINTENTO: A veces hay un delay en la actualización del estado
      setTimeout(() => {
        const retryChallenge = getCurrentChallenge();
        if (retryChallenge && session) {
          console.log("Retry successful, processing results...");
          processResults(results, retryChallenge); // Procesar con el retry
        } else {
          console.error("Retry failed - showing error message");
          toast.error("Error: No se encontró el reto actual");
        }
      }, 100);
      return;
    }

    if (!session) {
      console.error("Missing session");
      toast.error("Error: No hay sesión activa");
      return;
    }

    // === PROCESAR RESULTADOS NORMALMENTE ===
    processResults(results, currentChallenge);
  };

  // ========================================
  // FUNCIÓN: PROCESAR RESULTADOS DE LA MECÁNICA
  // ========================================
  // Esta función CRÍTICA procesa los resultados después de completar un reto
  // Maneja: registro de respuestas, cálculo de puntajes, doblones y efectos visuales/sonoros

  const processResults = (
    results: MechanicResults,
    currentChallenge: Challenge
  ) => {
    console.log("Processing results for challenge:", currentChallenge.id);
    console.log("=== ADVENTURE PLAYER DEBUG ===");
    console.log("Results received:", results);
    console.log("Reward earned:", results.rewardEarned);
    console.log("Challenge info:", currentChallenge);
    console.log("==============================");

    // ========================================
    // PASO 1: REGISTRAR RESPUESTAS INDIVIDUALES
    // ========================================
    // 📝 LÓGICA UNIFICADA: Para todas las mecánicas usamos "todo o nada"
    // Las respuestas individuales se registran SIN doblones (solo para estadísticas)

    if (currentQuestions.length > 0 && results.answers.length > 0) {
      console.log(
        "Processing answers for questions ADVENTURE:",
        results.answers
      );

      results.answers.forEach((answer, index) => {
        // === MAPEO DE RESPUESTAS A PREGUNTAS ===
        // Para mecánicas como drag&drop y point&click pueden haber múltiples elementos
        // por pregunta, por eso necesitamos mapear correctamente

        let targetQuestion: ChallengeQuestion | undefined;
        if (answer.questionId) {
          // La respuesta tiene ID de pregunta específico
          targetQuestion = currentQuestions.find(
            (q) => q.id === answer.questionId
          );
        } else {
          // Usar índice como fallback
          targetQuestion = currentQuestions[index];
        }

        if (targetQuestion) {
          // === CREAR OBJETO DE RESPUESTA DEL USUARIO ===
          const userAnswer: UserAnswer = {
            question_id: targetQuestion.id,
            selected_option_id: answer.answerId || answer.selectedOptionId,
            // Mapeo flexible de texto de respuesta (diferentes mecánicas usan diferentes campos)
            answer_text: answer.answerText || answer.text, // ReflectionMechanic usa 'text'
            is_correct: answer.isCorrect,
            // Estructura de datos específicos de la mecánica (evitar doble anidación)
            answer_data: {
              mechanic_type: results.mechanicType,
              ...answer.answerData, // Esparcir datos específicos de la mecánica
            },
            // ID único para diferenciar elementos en mecánicas múltiples
            element_id:
              answer.answerData?.item_id ||
              answer.answerData?.option_id ||
              answer.answerId ||
              `element_${index}`,
          };

          // 🚫 IMPORTANTE: No agregar doblones por respuesta individual
          // El sistema es "todo o nada" - los doblones se dan por reto completo
          addAnswer(userAnswer, 0); // 0 doblones por respuesta individual
        }
      });
    }

    // ========================================
    // PASO 2: REGISTRAR INTERACCIÓN COMPLETA DE MECÁNICA
    // ========================================
    // 💰 Los doblones se calculan por reto completo, no por respuesta individual
    // Los doblones ya vienen calculados correctamente desde cada mecánica

    const supportsQuestions =
      currentChallenge.mechanic_type?.supports_questions ?? true;

    // ========================================
    // CALCULAR RECOMPENSA AJUSTADA SEGÚN INTENTOS PREVIOS
    // ========================================
    // Sistema de recompensas por intentos:
    // - Primer intento exitoso: 100% de doblones
    // - Falló antes, ahora pasa: 50% de doblones (redondeado arriba)
    // - Ya pasó antes, repite: 25% de doblones (redondeado arriba)
    // - Falla (cualquier intento): 0 doblones

    // IMPORTANTE: Reflection y Pause NO otorgan doblones
    const mechanicType = currentChallenge.mechanic_type?.name;
    const isNonRewardMechanic = mechanicType === "reflection" || mechanicType === "pause";
    const baseReward = isNonRewardMechanic ? 0 : (currentChallenge.reward_amount || 0);
    const currentAttemptPassed = results.score >= 1.0; // Reto superado si score es 100%
    
    // === DEBUG: Estado ANTES de calcular recompensa ===
    console.log("🔍 ANTES de calculateAdjustedReward:");
    console.log("  Challenge ID:", currentChallenge.id);
    console.log("  Base reward:", baseReward);
    console.log("  Current attempt passed:", currentAttemptPassed);
    console.log("  Session challengeAttempts:", session?.challengeAttempts);
    console.log("  Attempt info for this challenge:", session?.challengeAttempts?.[currentChallenge.id]);
    
    // Calcular recompensa ajustada
    const adjustedReward = calculateAdjustedReward(
      currentChallenge.id,
      baseReward,
      currentAttemptPassed
    );

    console.log("🎯 DESPUÉS de calculateAdjustedReward:");
    console.log("  Adjusted reward:", adjustedReward);

    // Registrar este intento
    registerChallengeAttempt(currentChallenge.id, currentAttemptPassed);
    
    console.log("📝 DESPUÉS de registerChallengeAttempt:");
    console.log("  Session challengeAttempts:", session?.challengeAttempts);
    console.log("  Attempt info for this challenge:", session?.challengeAttempts?.[currentChallenge.id]);

    // === DEBUG DE DOBLONES ===
    console.log("=== DOUBLOONS DEBUG ===");
    console.log("Challenge reward_amount (base):", baseReward);
    console.log("Results rewardEarned (from mechanic):", results.rewardEarned);
    console.log("Adjusted reward (after attempts check):", adjustedReward);
    console.log("Current attempt passed:", currentAttemptPassed);
    console.log("Results score (mechanic):", results.score);
    console.log("Supports questions:", supportsQuestions);
    console.log("Current session totalScore BEFORE:", session?.totalScore || 0);
    console.log(
      "Current session totalDoubloons BEFORE:",
      session?.totalDoubloons || 0
    );
    console.log("=======================");

    // === REGISTRAR INTERACCIÓN COMPLETA ===
    // IMPORTANTE: Usar adjustedReward en lugar de results.rewardEarned
    addMechanicInteraction(
      currentChallenge.id, // ID del reto
      results.mechanicType, // Tipo de mecánica (drag-drop, multiple-choice, etc.)
      supportsQuestions, // Si la mecánica soporta preguntas
      adjustedReward, // 💰 Doblones ajustados según intentos previos
      results.score, // 📊 Score/puntaje de la mecánica (0-100)
      {
        // Datos adicionales para estadísticas
        score: results.score,
        totalQuestions: results.totalQuestions || results.answers.length,
        allCorrect: adjustedReward > 0,
        mechanicData: results.answers,
      }
    );

    // === DEBUG DESPUÉS DE LA INTERACCIÓN ===
    setTimeout(() => {
      console.log(
        "Current session totalScore AFTER:",
        session?.totalScore || 0
      );
      console.log(
        "Current session totalDoubloons AFTER:",
        session?.totalDoubloons || 0
      );
    }, 100);

    // ========================================
    // PASO 3: MOSTRAR RESULTADOS AL USUARIO
    // ========================================

    // === GUARDAR RECOMPENSA PARA EL MODAL ===
    // IMPORTANTE: Usar adjustedReward para mostrar en el modal
    setCurrentChallengeReward(adjustedReward);
    setCurrentChallengeWasPassed(currentAttemptPassed);

    // === MOSTRAR FEEDBACK CUANDO SE FALLA ===
    // Reflection y Pause no otorgan recompensa pero no son fallos — excluirlas
    const shouldShowFeedback = isNonRewardMechanic ? false : adjustedReward === 0;

    if (shouldShowFeedback) {
      // Reto fallido - mostrar modal de feedback con IA
      setFeedbackLoading(true);
      setFeedbackText(null);
      setShowFeedbackModal(true);

      // Construir lista de preguntas fallidas para la edge function
      const failedQuestions = results.answers
        .filter((a) => !a.isCorrect)
        .map((a) => {
          const q = currentQuestions.find((q) => q.id === a.questionId);
          return {
            question_text: q?.question ?? "",
            user_answer: a.answerText ?? "",
            correct_answer: "",
          };
        });

      const feedbackTimeout = new Promise<{ data: null; error: Error }>(
        (resolve) =>
          setTimeout(
            () => resolve({ data: null, error: new Error("timeout") }),
            15000 // 15 segundos para dar tiempo al sistema de fallback con múltiples modelos
          )
      );

      Promise.race([
        supabase.functions.invoke("feedback-respuesta-fallida", {
          body: {
            challenge_id: currentChallenge.id,
            mechanic_type: results.mechanicType,
            failed_questions:
              failedQuestions.length > 0
                ? failedQuestions
                : [{ question_text: "", user_answer: "", correct_answer: "" }],
            total_questions: results.totalQuestions,
          },
        }),
        feedbackTimeout,
      ]).then((result) => {
        console.log("🔍 Feedback API Response:", result);
        const { data, error } = result;
        console.log("🔍 Data:", data);
        console.log("🔍 Error:", error);
        
        setFeedbackLoading(false);
        if (!error && data?.feedback) {
          console.log("✅ Using AI feedback:", data.feedback);
          console.log("✅ Model used:", data.model);
          console.log("✅ Source:", data.source);
          setFeedbackText(data.feedback);
        } else {
          console.log("❌ Using fallback message");
          console.log("❌ Reason - Error:", error);
          console.log("❌ Reason - No data.feedback:", !data?.feedback);
          setFeedbackText(
            "¡Buen intento! Sigue practicando para mejorar. ¡Tú puedes!"
          );
        }
      });
    } else {
      // Reto exitoso o repetido - ir directo a modal de completado
      setShowChallengeCompletedModal(true);
    }

    // === EFECTOS DE SONIDO SEGÚN EL RESULTADO ===
    if (adjustedReward > 0) {
      playSoundEffect("bien-hecho", 0.9); // Sonido de éxito
    } else {
      playSoundEffect("por-poco", 0.7); // Sonido de "casi lo logras"
    }

    // === DEBUG DEL MODAL ===
    console.log("=== MODAL DEBUG ===");
    console.log("Setting currentChallengeReward to:", adjustedReward);
    console.log(
      "Showing challenge completed modal with reward:",
      adjustedReward
    );
    console.log("==================");

    // 🔄 IMPORTANTE: No avanzamos automáticamente
    // Esperamos a que el usuario haga clic en "Recoger" en el modal
  };

  // ========================================
  // FUNCIÓN: RECOGER RECOMPENSA
  // ========================================
  // Se ejecuta cuando el usuario hace click en "Recoger" en el modal de reto completado

  const handleFeedbackModalClose = () => {
    setShowFeedbackModal(false);
    setFeedbackText(null);
    setFeedbackLoading(false);
    // Delay de 400ms para esperar animación de cierre
    setTimeout(() => {
      setShowChallengeCompletedModal(true);
    }, 400);
  };

  const handleCollectReward = () => {
    console.log("💰 handleCollectReward called");
    // === CERRAR MODAL DE RETO COMPLETADO ===
    setShowChallengeCompletedModal(false);
    //FEATURE: aqui vamos a mandar a alguna tabla en el reto que estdmos
    // === EFECTOS DE SONIDO ===
    if (currentChallengeReward > 0) {
      playSoundEffect("doblones-conseguidos", 0.8); // Sonido de doblones si se ganaron
    }

    // === MOSTRAR MENSAJE DE CONFIRMACIÓN ===
    const message =
      currentChallengeReward > 0
        ? `¡Perfecto! +${currentChallengeReward} doblones recogidos`
        : `¡Reto completado! Sigue intentando para ganar doblones.`;
    toast.success(message);

    // === CONTINUAR CON EL FLUJO ===

    setShowQuestionModal(true);
  };

  // ========================================
  // FUNCIÓN: AVANZAR EN LAS ESCENAS
  // ========================================
  // Se ejecuta cuando el usuario hace click para continuar en las escenas narrativas
  // Maneja la navegación entre diálogos y escenas con transiciones suaves

  const nextScene = async () => {
    // === PREVENIR CLICKS MÚLTIPLES DURANTE TRANSICIÓN ===
    if (isTransitioningDialogue) {
      console.log(
        "[AdventurePlayerPage] Transition in progress, ignoring click"
      );
      return;
    }

    // === REPRODUCIR SONIDO DE CONTINUACIÓN ===
    playSoundEffect("continuar-dialogo", 0.5);

    // === DEBUG INFORMACIÓN ===
    console.log("[AdventurePlayerPage] nextScene called", {
      currentDialogueIndex,
      currentDialoguesLength: currentDialogues.length,
      currentSceneIndex,
      currentScenesLength: currentScenes.length,
      flowState,
      sceneType,
    });

    // ========================================
    // PASO 1: VERIFICAR SI HAY MÁS DIÁLOGOS EN LA ESCENA ACTUAL
    // ========================================
    if (currentDialogueIndex < currentDialogues.length - 1) {
      // ✅ Hay más diálogos en la escena actual: iniciar transición suave
      setIsTransitioningDialogue(true);

      // Pequeña pausa para permitir efectos visuales suaves
      setTimeout(() => {
        setCurrentDialogueIndex(currentDialogueIndex + 1);
        setIsTransitioningDialogue(false);
      }, 100); // Pausa mínima para evitar parpadeos

      return; // Salir aquí, no hay más que hacer
    }

    // ========================================
    // PASO 2: NO HAY MÁS DIÁLOGOS, VERIFICAR SI HAY MÁS ESCENAS
    // ========================================
    if (currentSceneIndex < currentScenes.length - 1) {
      // ✅ Hay más escenas del mismo tipo: cargar la siguiente escena
      setIsTransitioningDialogue(true);

      const nextSceneIdx = currentSceneIndex + 1;
      setCurrentSceneIndex(nextSceneIdx);
      setCurrentDialogueIndex(0); // Reiniciar índice de diálogos para la nueva escena

      // === CARGAR DIÁLOGOS PARA LA SIGUIENTE ESCENA ===
      try {
        const dialoguesResult = await gameContentService.getDialogues(
          currentScenes[nextSceneIdx].id
        );
        if (dialoguesResult.data && !dialoguesResult.error) {
          const sortedDialogues = dialoguesResult.data.sort(
            (a, b) => a.order_num - b.order_num
          );
          setCurrentDialogues(sortedDialogues);
        } else {
          setCurrentDialogues([]);
        }
      } catch (error) {
        console.error("Error loading dialogues:", error);
        setCurrentDialogues([]);
      }

      setIsTransitioningDialogue(false);
    } else {
      // ========================================
      // PASO 3: TERMINARON TODAS LAS ESCENAS DEL TIPO ACTUAL
      // ========================================
      setShowScene(false); // Ocultar el renderizador de escenas

      if (sceneType === "intro") {
        // 🎬 Terminaron las escenas de intro: mostrar recomendaciones o ir directo al reto

        setFlowState("challenge");
      } else if (sceneType === "closing") {
        // 🏁 Terminaron las escenas de cierre: avanzar al siguiente reto o finalizar
        completeChallenge();
        console.log("[AdventurePlayerPage] completeChallenge called");
      }
    }
  };

  // ========================================
  // FUNCIÓN: CARGAR ESCENAS DE CIERRE
  // ========================================
  // Se ejecuta después de completar un reto para verificar si hay escenas de cierre

  const loadClosingScenes = async () => {
    console.log("🎬 loadClosingScenes called");
    const targetChallenge = challenges[currentChallengeIndex]; // Usar índice directo del array
    console.log("🎬 targetChallenge:", targetChallenge);
    if (!targetChallenge) {
      console.log("🎬 No target challenge, returning early");
      return; // Si no hay reto, no hacer nada
    }

    try {
      // === CARGAR TODAS LAS ESCENAS DEL RETO ===
      console.log("🎬 Loading scenes for challenge:", targetChallenge.id);
      const scenesResult = await gameContentService.getScenes(
        targetChallenge.id
      );
      if (scenesResult.data && !scenesResult.error) {
        const allScenes = scenesResult.data.sort(
          (a, b) => a.order_num - b.order_num
        );
        const closingScenes = allScenes.filter(
          (s) => s.scene_type === "closing"
        ); // Solo escenas de cierre
        console.log("🎬 Found closing scenes:", closingScenes.length);

        if (closingScenes.length > 0) {
          // ✅ Hay escenas de cierre: mostrarlas
          console.log("🎬 Showing closing scenes");
          await loadScenesAndDialogues(closingScenes, "closing");
        } else {
          // ❌ No hay escenas de cierre: avanzar directamente al siguiente reto
          console.log("🎬 No closing scenes, calling completeChallenge");
          completeChallenge();
        }
      } else {
        // ❌ Error cargando escenas: avanzar directamente
        console.log("🎬 Error loading scenes, calling completeChallenge");
        completeChallenge();
      }
    } catch (error) {
      console.error("Error loading closing scenes:", error);
      console.log("🎬 Exception caught, calling completeChallenge");
      completeChallenge(); // En caso de error, continuar el flujo
    }
  };

  // ========================================
  // RENDERIZACIÓN CONDICIONAL 1: PANTALLA DE CARGA INICIAL
  // ========================================
  // Se muestra mientras se cargan los datos iniciales de la aventura

  if (isLoading) {
    const firstChallenge = challenges[0] || null;
    return (
      <div
        className="w-full h-screen flex items-center justify-center relative"
        style={{
          // Usar imagen de carga del primer reto si está disponible, sino gradiente por defecto
          backgroundImage: firstChallenge?.loading_image_url
            ? `url(${getChallengeLoadingImageUrl(
                firstChallenge.loading_image_url
              )})`
            : "linear-gradient(to bottom right, #1e3a8a, #581c87, #3730a3)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {/* Overlay para mejorar legibilidad del texto */}
        <div className="absolute inset-0 bg-black/40" />

        {/* Contenido de loading centrado */}
        <div className="relative z-10 text-white text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4"></div>
          <div className="text-xl">Cargando aventura...</div>
          {adventure && (
            <p className="text-lg mt-2 opacity-80">{adventure.name}</p>
          )}
        </div>
      </div>
    );
  }

  // ========================================
  // RENDERIZACIÓN CONDICIONAL 2: AVENTURA NO ENCONTRADA
  // ========================================
  // Se muestra si no se pudo cargar la aventura

  if (!adventure) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        <div className="text-white text-xl">Aventura no encontrada</div>
      </div>
    );
  }

  // ========================================
  // VARIABLES Y FUNCIONES AUXILIARES
  // ========================================

  const currentChallenge = getCurrentChallenge();

  // === FUNCIÓN: Obtener imagen de fondo según el estado ===
  // Esta función decide qué imagen de fondo mostrar dependiendo del estado actual
  const getCurrentBackgroundImage = (): string => {
    const currentChallenge = getCurrentChallenge();

    if (flowState === "loading") {
      // En estado loading, priorizar loading_image_url si está disponible
      const loadingImageUrl = getChallengeLoadingImageUrl(
        currentChallenge?.loading_image_url || null
      );
      if (loadingImageUrl && currentChallenge?.loading_image_url) {
        return loadingImageUrl;
      }
      // Si no hay loading image, usar la imagen de fondo normal del reto
      return getChallengeBackgroundUrl(currentChallenge?.background_image_url);
    } else {
      // En otros estados, usar background_image_url normal
      return getChallengeBackgroundUrl(currentChallenge?.background_image_url);
    }
  };

  // ========================================
  // RENDERIZACIÓN CONDICIONAL 3: ESCENAS NARRATIVAS
  // ========================================
  // Se muestra cuando hay escenas activas (intro o cierre) y no estamos en estado completado
  // Las escenas tienen prioridad sobre el contenido principal

  // ANCHOR Si hay una escena activa, mostrarla con el fondo del reto
  if (
    showScene &&
    currentScenes[currentSceneIndex] &&
    flowState !== "completed" &&
    !showFinalizationModal
  ) {
    return (
      <div
        className="w-full h-screen relative flex flex-col overflow-hidden transition-all duration-500"
        style={{
          backgroundImage: `url(${getCurrentBackgroundImage()})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundAttachment: "fixed",
        }}
      >
        {/* === HEADER MÍNIMO PARA ESCENAS === */}
        <AdventureHeader
          currentChallenge={currentChallenge?.name || ""}
          adventureSelected={adventureId || ""}
          studentDoubloons={studentDoubloons}
          sessionTotalDoubloons={session?.totalDoubloons || 0}
          currentChallengeIndex={currentChallengeIndex}
          challengesLength={challenges.length}
          studentName={student?.username || ""}
          profileName={profile?.name || ""}
          currentMultimediaResources={[]} // No recursos multimedia en escenas
          onShowMultimediaModal={() => {}} // Función vacía
          onShowExitConfirmation={handleShowExitConfirmation}
          onChangeChallenge={onChangeChallenge}
          loading={flowState === "loading"}
          currentAdventure={adventure}
        />

        {/* === RENDERIZADOR DE ESCENAS === */}
        <SceneRenderer
          scene={currentScenes[currentSceneIndex]}
          dialogues={currentDialogues}
          currentSceneIndex={currentSceneIndex}
          totalScenes={currentScenes.length}
          currentDialogueIndex={currentDialogueIndex}
          totalDialogues={currentDialogues.length}
          onNext={nextScene} // Función para avanzar al siguiente diálogo/escena
          isTransitioning={isTransitioningDialogue} // Nuevo: estado de transición
        />

        {/* === MODAL DE CONFIRMACIÓN DE SALIDA === */}
        <Dialog
          open={showExitConfirmation}
          onOpenChange={setShowExitConfirmation}
        >
          <DialogContent className="sm:max-w-md">
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="rounded-full bg-orange-100 p-3">
                <X className="h-6 w-6 text-orange-600" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-semibold mb-2">
                  ¿Abandonar aventura?
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Se perderá todo el progreso actual. Esta acción no se puede
                  deshacer.
                </p>
              </div>
              <div className="flex gap-3 w-full">
                <Button
                  variant="outline"
                  onClick={() => setShowExitConfirmation(false)}
                  className="flex-1"
                >
                  Continuar jugando
                </Button>
                <Button
                  variant="destructive"
                  onClick={confirmExit}
                  className="flex-1"
                >
                  Abandonar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ========================================
  // RENDERIZACIÓN PRINCIPAL DEL COMPONENTE
  // ========================================
  // Esta es la interfaz principal que se muestra la mayor parte del tiempo
  // Incluye: header, contenido dinámico, modales y videos

  return (
    <div
      className="w-full h-screen relative flex flex-col overflow-hidden transition-all duration-500"
      style={{
        backgroundImage: `url(${getCurrentBackgroundImage()})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      {/* === OVERLAY PARA LEGIBILIDAD === */}
      {/* Capa semitransparente que mejora la legibilidad del texto sobre las imágenes */}
      <div
        className={`absolute inset-0 ${
          flowState === "loading" ? "bg-black/40" : "bg-black/20"
        }`}
      />

      {/* ========================================
          HEADER CON CONTROLES
          ======================================== */}
      {/* Barra superior con información del estudiante, progreso y controles */}
      <AdventureHeader
        currentChallenge={currentChallenge?.name || ""}
        adventureSelected={adventureId || ""}
        studentDoubloons={studentDoubloons} // Total de doblones del estudiante
        sessionTotalDoubloons={session?.totalDoubloons || 0} // Doblones ganados en esta sesión
        currentChallengeIndex={currentChallengeIndex} // Reto actual (para mostrar progreso)
        challengesLength={challenges.length} // Total de retos (para mostrar progreso)
        studentName={student?.username || ""} // Nombre del estudiante
        profileName={profile?.name || ""} // Nombre del perfil
        currentMultimediaResources={currentMultimediaResources} // Recursos disponibles
        onShowMultimediaModal={handleShowMultimediaModal} // Función para abrir recursos
        onShowExitConfirmation={handleShowExitConfirmation} // Función para salir
        onChangeChallenge={onChangeChallenge}
        loading={flowState === "loading"}
        currentAdventure={adventure}
      />

      {/* === ESTADÍSTICAS DE AVENTURA (COMENTADO) === */}
      {/* Componente que mostraría estadísticas en tiempo real - actualmente deshabilitado */}
      {/*       <AdventureStats session={session} getSessionStats={getSessionStats} />
       */}

      {/* ========================================
          CONTENIDO PRINCIPAL DINÁMICO
          ======================================== */}
      <main className="flex-1 relative flex items-center justify-center md:p-8 overflow-y-hidden overflow-x-hidden">
        {/* ========================================
            ESTADO 1: RECOMENDACIONES ANTES DEL RETO
            ======================================== */}
        {/* Se muestra cuando hay consejos basados en otros estudiantes */}
        {flowState === "recommendations" &&
        currentChallenge &&
        showChallengeRecommendations ? (
          <div className="w-full h-full flex items-center justify-center p-4">
            <div className="w-full max-w-4xl bg-white/95 backdrop-blur-sm rounded-lg shadow-lg p-6 h-full overflow-y-auto">
              {/* === TÍTULO DE LA SECCIÓN === */}
              <div className="text-center mb-6">
                <h2 className="text-2xl font-timonela-title font-bold text-gray-900 mb-2">
                  Consejos para el próximo reto
                </h2>
                {/*                 <p className="text-gray-600">
                  Basados en las experiencias de los últimos 10 estudiantes que completaron este reto
                </p> */}
              </div>

              {/* === CONTENIDO DINÁMICO DE RECOMENDACIONES === */}
              {!currentChallengeRecommendations ? (
                // ESTADO DE CARGA - Mientras currentChallengeRecommendations es null
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                  <span className="text-gray-600">
                    Generando consejos basados en otros estudiantes...
                  </span>
                </div>
              ) : recommendationsError ? (
                // ESTADO DE ERROR
                <div className="text-center py-12">
                  <div className="text-red-600 mb-4">
                    Error al cargar consejos: {recommendationsError}
                  </div>
                  <Button onClick={handleContinueAfterRecommendations}>
                    Continuar sin consejos
                  </Button>
                </div>
              ) : (
                // ESTADO NORMAL - MOSTRAR RECOMENDACIONES
                <>
                  {currentChallengeRecommendations.recommendations.length >
                  0 ? (
                    <div className="space-y-6">
                      <ChallengeRecommendationsDisplay
                        recommendations={currentChallengeRecommendations}
                        showTitle={true}
                      />

                      <div className="flex justify-center pt-6">
                        <Button
                          onClick={handleContinueAfterRecommendations}
                          variant="primary"
                        >
                          Continuar al reto
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center">
                      <div className="text-gray-600 mb-4">
                        No hay consejos disponibles para este reto.
                      </div>
                      <Button
                        onClick={handleContinueAfterRecommendations}
                        variant={"primary"}
                      >
                        Continuar al reto
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : flowState === "challenge" && currentChallenge ? (
          <>
            {/* 
            // ========================================
            // RESUMEN IA
            // ========================================
            // Si es el reto 6, mostramos el resumen de la IA previamente 
            // */}
            {currentChallengeIndex === 5 && (
              <ResumenIAanswers
                studentId={user?.id || ""}
                adventureId={adventureId || ""}
                onClose={() => {
                  // IMPORTANTE: Esperar a que el modal de ResumenIAanswers se cierre completamente
                  // El Dialog tarda ~300ms en cerrarse (animación)
                  // Usamos 400ms para asegurar que el modal está completamente cerrado
                  setTimeout(() => {
                    if (currentMultimediaResources.length === 0) {
                      // Reto 6 sin multimedia: abrir modal de respuestas
                      tryAutoOpenAnswers();
                    } else {
                      // Reto 6 con multimedia: abrir multimedia
                      handleShowMultimediaModal();
                    }
                  }, 400);
                }}
              />
            )}
            {/* === CONTENEDOR PRINCIPAL DEL RETO === */}
            <div className="md:w-full w-full h-full flex items-center justify-center ">
              <div className="w-full max-w-4xl h-full flex items-center justify-center rounded-lg shadow-lg  relative">
                {/* === RENDERIZADOR DE MECÁNICA === */}
                {/* Este componente maneja todas las diferentes mecánicas (drag&drop, multiple choice, etc.) */}
                {currentChallenge && (
                  <MechanicRenderer
                    challenge={currentChallenge} // Datos del reto actual
                    questions={currentQuestions} // Preguntas asociadas al reto
                    multimediaResources={currentMultimediaResources} // Recursos adicionales
                    onComplete={handleMechanicComplete} // Función que se llama al completar
                    onOpenMultimediaModal={handleShowMultimediaModal} // Abrir multimedia al pulsar "Comenzar"
                    onProgress={() => {
                      // TODO: Función para actualizar progreso interno del reto
                      // Actualmente no implementada
                    }}
                  />
                )}

                {/* === CONTENIDO DE PRUEBA COMENTADO === */}
                {/* Bloque de texto Lorem Ipsum para pruebas de diseño - deshabilitado */}
                {/* <div className='text-white text-center text-6xl border-2 border-amber-500 rounded-lg bg-white/10 p-6 h-full overflow-y-auto'>
                  It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout...
                </div> */}
              </div>
            </div>

            {/* === BOTÓN FLOTANTE DE CHATBOX === */}
            {/* Botón siempre visible para acceder a ayuda durante los retos */}
            <FloatingChatButton onClick={handleShowChatbox} />
            <FloatingChallengeAnswers onClick={handleShowChallengeAnswers} />
          </>
        ) : flowState === "loading" ? (
          <div className="w-full h-full flex items-center justify-center">
            {/* Contenido de loading minimalista - la imagen de fondo ya está en el contenedor principal */}
            <div className="text-white text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mx-auto mb-4"></div>
              <h2 className="text-xl font-semibold">Cargando reto...</h2>
              {currentChallenge && (
                <p className="text-lg mt-2 opacity-80">
                  {currentChallenge.name}
                </p>
              )}
            </div>
          </div>
        ) : !currentChallenge ? (
          <div className="text-white text-center">
            <h2 className="text-3xl font-bold mb-4">
              No hay retos disponibles
            </h2>
            <p className="text-xl">
              Esta aventura no tiene retos configurados.
            </p>
          </div>
        ) : null}
      </main>

      {/* ========================================
          ESPACIO DE RELLENO INFERIOR
          ======================================== */}
      {/* Espacio invisible para asegurar que el contenido no se corte en la parte inferior */}
      <div className="h-12 flex-shrink-0"></div>

      {/* ========================================
          MODAL 1: CONFIRMACIÓN DE SALIDA
          ======================================== */}
      {/* Modal que aparece cuando el usuario quiere abandonar la aventura */}
      <Dialog
        open={showExitConfirmation}
        onOpenChange={setShowExitConfirmation}
      >
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center gap-4 py-4">
            {/* === ICONO DE ADVERTENCIA === */}
            <div className="rounded-full bg-orange-100 p-3">
              <X className="h-6 w-6 text-orange-600" />
            </div>

            {/* === CONTENIDO DEL MODAL === */}
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2 font-timonela-title">
                ¿Abandonar aventura?
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Se perderá todo el progreso actual. Esta acción no se puede
                deshacer.
              </p>
            </div>

            {/* === BOTONES DE ACCIÓN === */}
            <div className="flex gap-3 w-full">
              <Button
                variant="outline"
                onClick={() => setShowExitConfirmation(false)}
                className="flex-1"
              >
                Continuar jugando
              </Button>
              <Button
                variant="destructive"
                onClick={confirmExit} // Función que limpia la sesión y navega al dashboard
                className="flex-1"
              >
                Abandonar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================
          MODAL 2: AVENTURA COMPLETADA
          ======================================== */}
      {/* Modal que celebra la finalización exitosa de toda la aventura */}
      <Dialog
        open={showFinalizationModal}
        onOpenChange={setShowFinalizationModal}
      >
        <DialogContent className="sm:max-w-lg max-w-[95vw] max-h-[90vh] overflow-y-auto">
          <div className="flex flex-col items-center gap-4 sm:gap-6 py-4 sm:py-6 px-2 sm:px-6">
            {/* === ICONO DE CELEBRACIÓN === */}
            <div className="rounded-full bg-green-100 p-3 sm:p-4">
              <span className="text-3xl sm:text-4xl">🎉</span>
            </div>

            {/* === CONTENIDO DE CELEBRACIÓN === */}
            <div className="text-center px-2">
              <h2 className="text-xl sm:text-2xl font-bold text-green-600 mb-2">
                ¡Aventura Completada!
              </h2>

              {/* === MENSAJE DE RECOMPENSA === */}
              <p className="text-base sm:text-lg mb-3 sm:mb-4">
                Has ganado{" "}
                <span className="font-bold text-yellow-600">
                  {session?.totalDoubloons || 0} doblones
                </span>
              </p>

              {/* === RESUMEN DE ESTADÍSTICAS === */}
              <div className="bg-gray-50 rounded-lg p-3 sm:p-4 mb-3 sm:mb-4 w-full">
                <h3 className="font-semibold text-gray-700 mb-2 sm:mb-3 text-center text-sm sm:text-base">
                  📊 Resumen de tu aventura
                </h3>

                <div className="grid grid-cols-1 gap-2 sm:gap-3 text-xs sm:text-sm">
                  {/* Respuestas totales */}
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-2 sm:p-3 bg-white rounded border gap-1 sm:gap-0">
                    <div className="flex justify-between items-center sm:block">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        Respuestas:
                      </span>
                      <div className="font-semibold text-sm sm:text-base">
                        {getSessionStats()?.totalAnswers || 0}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 sm:max-w-[200px] sm:text-right">
                      Total de preguntas respondidas en toda la aventura
                    </div>
                  </div>

                  {/* Respuestas correctas */}
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-2 sm:p-3 bg-white rounded border gap-1 sm:gap-0">
                    <div className="flex justify-between items-center sm:block">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        Correctas:
                      </span>
                      <div className="font-semibold text-green-600 text-sm sm:text-base">
                        {getSessionStats()?.correctAnswers || 0}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 sm:max-w-[200px] sm:text-right">
                      Número de respuestas que acertaste
                    </div>
                  </div>

                  {/* Score promedio */}
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-2 sm:p-3 bg-white rounded border gap-1 sm:gap-0">
                    <div className="flex justify-between items-center sm:block">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        Score promedio:
                      </span>
                      <div className="font-semibold text-sm sm:text-base">
                        {((getSessionStats()?.averageScore || 0) * 100).toFixed(
                          1
                        )}
                        %
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 sm:max-w-[200px] sm:text-right">
                      Promedio de aciertos en todos los retos completados
                    </div>
                  </div>

                  {/* Doblones ganados en esta aventura */}
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-2 sm:p-3 bg-white rounded border gap-1 sm:gap-0">
                    <div className="flex justify-between items-center sm:block">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        Doblones ganados:
                      </span>
                      <div className="font-semibold text-yellow-600 text-sm sm:text-base">
                        {session?.totalDoubloons || 0}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 sm:max-w-[200px] sm:text-right">
                      Recompensa obtenida por completar esta aventura
                    </div>
                  </div>

                  {/* Total de doblones del estudiante */}
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center p-2 sm:p-3 bg-yellow-50 rounded border border-yellow-200 gap-1 sm:gap-0">
                    <div className="flex justify-between items-center sm:block">
                      <span className="text-muted-foreground text-xs sm:text-sm">
                        💰 Total doblones:
                      </span>
                      <div className="font-semibold text-yellow-600 text-sm sm:text-base">
                        {studentDoubloons}
                      </div>
                    </div>
                    <div className="text-xs text-gray-500 sm:max-w-[200px] sm:text-right">
                      Todos tus doblones acumulados (incluye aventuras
                      anteriores)
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* === BOTÓN DE CONTINUACIÓN === */}
            <div className="space-y-2 w-full px-2 sm:px-0">
              <Button
                onClick={() => {
                  setShowFinalizationModal(false); // Cerrar modal
                  setShowOutroVideo(true); // Mostrar video de cierre
                  setFlowState("outro_video"); // Cambiar estado del flujo
                }}
                className="w-full text-sm sm:text-base py-2 sm:py-3"
              >
                Continuar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================
          MODAL: FEEDBACK CON IA (RETOS FALLIDOS)
          ======================================== */}
      {/* Modal que aparece cuando se falla un reto por primera vez */}
      <FeedbackModal
        show={showFeedbackModal}
        onClose={handleFeedbackModalClose}
        isLoading={feedbackLoading}
        feedback={feedbackText}
      />

      {/* ========================================
          MODAL 3: RETO COMPLETADO
          ======================================== */}
      {/* Modal que aparece después de completar cada reto individual */}
      <ChallengeCompletedModal
        show={showChallengeCompletedModal} // Estado que controla si se muestra
        rewardAmount={currentChallengeReward} // Cantidad de doblones ganados
        onCollect={handleCollectReward} // Función que se ejecuta al hacer click en "Recoger"
        mechanicType={currentChallenge?.mechanic_type?.name} // Tipo de mecánica para mostrar emoji correcto
        title={
          currentChallengeReward > 0
            ? "¡Reto superado!"
            : currentChallengeWasPassed
            ? "¡Reto completado!"
            : "¡Reto fallido!"
        } // Título dinámico
        description={
          currentChallengeReward > 0
            ? "Tu recompensa por la valentía demostrada en este desafío son"
            : currentChallengeWasPassed
            ? "Has completado este reto. ¡Sigue adelante!"
            : "¡Buen intento! Sigue practicando para mejorar tus habilidades."
        }
        repeatChallenge={() => {
          setShowChallengeCompletedModal(false);
          loadCurrentChallengeContentForIndex(currentChallengeIndex);
        }}
      />
      {/* ========================================
          MODAL PARA RELLENAR RESPUESTA TRAS COMPLETAR EL RETO
          ======================================== */}
      <QuestionAfterChallengeModal
        show={showQuestionModal}
        onSend={async (value) => {
          if (user && currentChallenge) {
            await gameContentService.saveChallengeAnswers(
              value,
              user?.id,
              currentChallenge?.id
            );
            setShowQuestionModal(false);
            // Pequeña pausa para que el usuario vea el mensaje, luego verificar escenas de cierre
            console.log("🔄 About to call loadClosingScenes in 500ms");

            loadClosingScenes();
          }
        }}
      />

      {/* ========================================
          MODAL DE RECOMENDACIONES DE AVENTURA - DESHABILITADO
          ======================================== */}
      {/* Sistema de recomendaciones post-aventura - actualmente comentado */}
      {/* {currentAttemptId && (
        <AdventureRecommendationsModal
          isOpen={showRecommendationsModal}
          onClose={() => {
            setShowRecommendationsModal(false)
            setShowOutroVideo(true)
            setFlowState('outro_video')
          }}
          attemptId={currentAttemptId}
          adventureName={adventure?.name}
          // Botón adicional para ir al resumen
          extraButton={
            <Button
              className="w-full mt-4"
              onClick={() => {
                setShowRecommendationsModal(false)
                setShowFinalizationModal(true)
              }}
            >
              Ver resumen de aventura
            </Button>
          }
        />
      )} */}

      {/* ========================================
          MODAL : Modal de respuestas
          ======================================== */}
      <AnswersModal
        isOpen={showChallengeAnswers}
        onClose={() => setShowChallengeAnswers(false)}
        challengeId={currentChallenge?.id || ""}
        userId={user?.id || ""}
      />

      {/* ========================================
          MODAL 4: CHATBOX DE AYUDA
          ======================================== */}
      {/* Modal del chatbox para obtener ayuda durante los retos */}
      <ChatboxModal
        isOpen={showChatbox} // Estado que controla visibilidad del chatbox
        onClose={() => setShowChatbox(false)} // Función para cerrar chatbox
        challengeId={currentChallenge?.id || ""} // ID del reto actual para contexto
        worldId={adventure?.world_id || ""} // ID del mundo para contexto adicional
      />

      {/* ========================================
          MODAL 5: RECURSOS MULTIMEDIA  
          ======================================== */}
      {/* Modal para mostrar recursos multimedia (imágenes, videos, audios, etc.) */}
      <MultimediaResourcesModal
        resources={currentMultimediaResources} // Array de recursos del reto actual
        isOpen={showMultimediaModal} // Estado de visibilidad del modal
        onClose={() => {
          setShowMultimediaModal(false);
          tryAutoOpenAnswers(); // Auto-abrir modal de respuestas al cerrar multimedia
        }}
      />

      {/* ========================================
          REPRODUCTORES DE VIDEO OVERLAY
          ======================================== */}

      {/* VIDEO DE INTRODUCCIÓN A LA AVENTURA */}
      {/* Se reproduce automáticamente al comenzar la aventura */}
      {showIntroVideo && (
        <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
          <video
            className="w-full h-full object-cover"
            autoPlay // Reproducción automática
            muted // Sin sonido para evitar problemas de autoplay
            onPlay={() => propulsorSound.play()} // Sonido de propulsores al iniciar
            onEnded={handleIntroVideoEnd} // Al terminar, continúa con el flujo
            onError={(e) => {
              console.error("Error loading intro video:", e);
              // Si hay error cargando el video, continuar sin él
              handleIntroVideoEnd();
            }}
          >
            <source src="/bg/bgAventuraLoadingIntro.mp4" type="video/mp4" />
            Tu navegador no soporta el elemento video.
          </video>

          {/* Botón para saltar el video de introducción */}
          <button
            onClick={handleIntroVideoEnd}
            className="absolute top-4 right-4 bg-black/50 text-white px-4 py-2 rounded-lg hover:bg-black/70 transition-colors"
          >
            Saltar intro
          </button>
        </div>
      )}

      {/* VIDEO DE DESPEDIDA DE LA AVENTURA */}
      {/* Se reproduce al completar toda la aventura */}
      {showOutroVideo && (
        <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
          <video
            className="w-full h-full object-cover"
            autoPlay // Reproducción automática
            muted // Sin sonido para evitar problemas de autoplay
            onPlay={() => propulsorSound.play()} // Sonido de propulsores al iniciar
            onEnded={handleOutroVideoEnd} // Al terminar, redirige al dashboard
            onError={(e) => {
              console.error("Error loading outro video:", e);
              // Si hay error cargando el video, redirigir directamente
              handleOutroVideoEnd();
            }}
          >
            <source src="/bg/bgAventuraLoadingOutro.mp4" type="video/mp4" />
            Tu navegador no soporta el elemento video.
          </video>

          {/* Botón para saltar el video de despedida */}
          <button
            onClick={handleOutroVideoEnd}
            className="absolute top-4 right-4 bg-black/50 text-white px-4 py-2 rounded-lg hover:bg-black/70 transition-colors"
          >
            Saltar outro
          </button>
        </div>
      )}
    </div>
  );
}

// ========================================
// EXPORTACIÓN DEL COMPONENTE
// ========================================
// Exporta el componente AdventurePlayerPage como default para su uso en el router
