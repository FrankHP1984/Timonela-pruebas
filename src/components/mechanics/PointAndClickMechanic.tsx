import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Challenge,
  ChallengeQuestion,
  MultimediaResource,
} from "../../types/game-content";
import { MechanicResults } from "./MechanicResults";
import { Dialog, DialogContent } from "../ui/dialog";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Timer, Target } from "lucide-react";
import { useSoundEffect } from "../../hooks/useSound";
import FailedAnswerFeedbackModal from "../ui/FailedAnswerFeedbackModal";

interface ClickableObject {
  id: string;
  x: number; // Coordenada X (porcentaje 0-100)
  y: number; // Coordenada Y (porcentaje 0-100)
  width: number; // Ancho del área clicable (porcentaje)
  height: number; // Alto del área clicable (porcentaje)
  type: "target" | "avoid"; // target = debe ser eliminado, avoid = no tocar
  label: string;
  image_url?: string; // Opcional: imagen del objeto
  eliminated?: boolean; // Estado del objeto
}

interface PointAndClickConfig {
  objects: ClickableObject[];
  time_limit?: number; // Tiempo límite en segundos
  instructions: string;
  success_threshold: number; // Número máximo de clics permitidos
}

interface PointAndClickMechanicProps {
  challenge: Challenge;
  questions: ChallengeQuestion[];
  multimediaResources?: MultimediaResource[];
  onComplete: (results: MechanicResults) => void;
  onProgress?: (progress: number) => void;
  onMultimediaModalOpen?: () => void;
  onGameStarted?: () => void;
}

interface ParticleEffect {
  id: string;
  x: number;
  y: number;
  type: "success" | "error";
  timestamp: number;
}

export default function PointAndClickMechanic({
  challenge,
  questions,
  onComplete,
  onProgress,
  onGameStarted,
}: PointAndClickMechanicProps) {
  const [gameStarted, setGameStarted] = useState(false);
  const [gameEnded, setGameEnded] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  
  // Estados para el modal de feedback de respuestas fallidas
  const [showFailedFeedbackModal, setShowFailedFeedbackModal] = useState(false);
  const [failedFeedback, setFailedFeedback] = useState<string>("");
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(false);
  const [pendingResults, setPendingResults] = useState<MechanicResults | null>(null);
  const [totalClicks, setTotalClicks] = useState(0);
  const [clickedObjects, setClickedObjects] = useState<Set<string>>(new Set());
  const [allClickedObjects, setAllClickedObjects] = useState<Set<string>>(
    new Set()
  );
  const [objectToQuestionMap, setObjectToQuestionMap] = useState<
    Map<string, string>
  >(new Map());
  const [particles, setParticles] = useState<ParticleEffect[]>([]);
  const [config, setConfig] = useState<PointAndClickConfig | null>(null);
  const [startTime, setStartTime] = useState<number>(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isLoadingResources, setIsLoadingResources] = useState(true);
  const [_loadedImages, setLoadedImages] = useState<Set<string>>(new Set());

  // Hook para efectos de sonido
  const { playSoundEffect } = useSoundEffect();

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex] || null;
  const [allObjects, setAllObjects] = useState<ClickableObject[]>([]);

  const gameAreaRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const particleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const currentQuestionIndexRef = useRef(currentQuestionIndex);
  const totalQuestionsRef = useRef(totalQuestions);
  const questionsRef = useRef(questions);
  const onProgressRef = useRef(onProgress);
  const allClickedObjectsRef = useRef(allClickedObjects);
  const totalClicksRef = useRef(totalClicks);
  const onCompleteCalledRef = useRef(false);

  // Actualizar refs cuando cambien los valores
  useEffect(() => {
    currentQuestionIndexRef.current = currentQuestionIndex;
    totalQuestionsRef.current = totalQuestions;
    questionsRef.current = questions;
    onProgressRef.current = onProgress;
    allClickedObjectsRef.current = allClickedObjects;
    totalClicksRef.current = totalClicks;
  }, [
    currentQuestionIndex,
    totalQuestions,
    questions,
    onProgress,
    allClickedObjects,
    totalClicks,
  ]);

  // Función para precargar imágenes
  const preloadImage = (url: string): Promise<void> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        setLoadedImages((prev) => new Set(prev).add(url));
        resolve();
      };
      img.onerror = () => {
        console.warn(`Failed to load image: ${url}`);
        setLoadedImages((prev) => new Set(prev).add(url)); // Marcar como "cargada" aunque haya fallado
        resolve(); // No rechazar para no bloquear el flujo
      };
      img.src = url;
    });
  };

  // Función para verificar si todas las imágenes están cargadas
  const checkAllImagesLoaded = async () => {
    const allImageUrls: string[] = [];

    // Recopilar todas las URLs de imágenes de los objetos
    questions.forEach((q) => {
      if (q.configuration) {
        const cfg = q.configuration as PointAndClickConfig;
        cfg.objects.forEach((obj) => {
          if (obj.image_url) allImageUrls.push(obj.image_url);
        });
      }
    });

    // Si no hay imágenes, marcar como listo inmediatamente
    if (allImageUrls.length === 0) {
      setIsLoadingResources(false);
      return;
    }

    // Precargar todas las imágenes
    try {
      await Promise.all(allImageUrls.map((url) => preloadImage(url)));
      setIsLoadingResources(false);
    } catch (error) {
      console.warn("Error preloading images:", error);
      setIsLoadingResources(false); // Continuar aunque haya errores
    }
  }; // Cargar configuración desde la primera pregunta
  useEffect(() => {
    if (questions.length > 0 && questions[0].configuration) {
      setIsLoadingResources(true); // Iniciar loading
      setLoadedImages(new Set()); // Limpiar imágenes cargadas

      const questionConfig = questions[0].configuration as PointAndClickConfig;
      setConfig(questionConfig);
      setTimeLeft(questionConfig.time_limit || 60);

      // Calcular cantidad de objetivos para información
      const targetCount = questionConfig.objects.filter(
        (obj) => obj.type === "target"
      ).length;

      // DEBUG: Verificar datos del challenge
      console.log("=== CHALLENGE DEBUG ===");
      console.log("Challenge:", challenge);
      console.log("Challenge reward_amount:", challenge.reward_amount);
      console.log("Config loaded:", questionConfig);
      console.log("Target count:", targetCount);
      console.log("==================");

      // Precargar todas las imágenes después de configurar
      setTimeout(async () => {
        await checkAllImagesLoaded();
      }, 100); // Pequeño delay para asegurar que los estados se actualicen
    }
  }, [questions, challenge]);

  // Resetear estado relevante al cambiar de pregunta
  useEffect(() => {
    console.log(
      "[RESET] Resetting state for question index:",
      currentQuestionIndex
    );
    // setGameStarted(false) // Evitar reiniciar el estado de inicio por cada pregunta

    // IMPORTANTE: Solo resetear gameEnded si realmente hay más preguntas
    // Si estamos en la última pregunta y ya terminó, no resetear gameEnded
    if (currentQuestionIndex < totalQuestions - 1) {
      console.log(
        "[RESET] Not the last question, resetting gameEnded to false"
      );
      setGameEnded(false);
    } else {
      console.log("[RESET] This is the last question, keeping gameEnded state");
    }

    setTotalClicks(0);
    setClickedObjects(new Set());
    setParticles([]);
    // Actualizar el estado global de objetos con todos los objetos de todas las preguntas
    const mergedObjects: ClickableObject[] = [];
    const questionMap = new Map<string, string>();
    questions.forEach((q) => {
      if (q.configuration) {
        const cfg = q.configuration as PointAndClickConfig;
        cfg.objects.forEach((obj) => {
          // Si el objeto ya existe, reemplazarlo (por si se actualizó)
          const idx = mergedObjects.findIndex((o) => o.id === obj.id);
          if (idx !== -1) {
            mergedObjects[idx] = obj;
          } else {
            mergedObjects.push(obj);
          }
          // Mapear objeto ID a question ID
          questionMap.set(obj.id, q.id);
        });
      }
    });
    setAllObjects(mergedObjects);
    setObjectToQuestionMap(questionMap);
    // No reiniciar allClickedObjects aquí, para que sea global a todo el reto
    if (questions[currentQuestionIndex]?.configuration) {
      const questionConfig = questions[currentQuestionIndex]
        .configuration as PointAndClickConfig;
      setConfig(questionConfig);
      //ANCHOR setTimeLeft(questionConfig.time_limit || 60)
    }
  }, [currentQuestionIndex, questions]);

  // Timer del juego
  useEffect(() => {
    console.log("[TIMER] useEffect triggered:", {
      gameStarted,
      gameEnded,
      timeLeft,
      currentQuestionIndex,
    });

    if (gameStarted && !gameEnded && timeLeft > 0) {
      console.log("[TIMER] Setting timeout for 1s. timeLeft:", timeLeft);
      timerRef.current = setTimeout(() => {
        console.log(
          "[TIMER] Timeout fired. Decrementing timeLeft:",
          timeLeft,
          "->",
          timeLeft - 1
        );
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft <= 0 && gameStarted && !gameEnded) {
      console.log(
        "[TIMER] Time up! Deciding next action. currentQuestionIndex:",
        currentQuestionIndexRef.current,
        "totalQuestions:",
        totalQuestionsRef.current
      );
      if (currentQuestionIndexRef.current < totalQuestionsRef.current - 1) {
        console.log("[TIMER] Time up! Moving to next question...");
        console.log(
          "[TIMER] Current progress before advancing:",
          Array.from(allClickedObjectsRef.current)
        );
        // Avanzar a la siguiente pregunta
        const newIndex = currentQuestionIndexRef.current + 1;
        setCurrentQuestionIndex(newIndex);

        // Configurar tiempo de la siguiente pregunta
        const nextConfig = questionsRef.current[newIndex]
          ?.configuration as PointAndClickConfig;
        const newTime = nextConfig?.time_limit || 60;
        setTimeLeft(newTime);

        // Actualizar progreso
        if (onProgressRef.current) {
          console.log("[TIMER] Advancing to next question:", newIndex);
          const newProgress = (newIndex / totalQuestionsRef.current) * 75 + 25;
          onProgressRef.current(newProgress);
        }
      } else {
        console.log(
          "[TIMER] Time up! This is the last question, setting gameEnded to true..."
        );
        console.log(
          "[TIMER] Final clicked objects:",
          Array.from(allClickedObjectsRef.current)
        );
        console.log("[TIMER] Final total clicks:", totalClicksRef.current);
        // Terminar el juego - solo establecer gameEnded, el useEffect se encargará de llamar endGame
        setGameEnded(true);
      }
    }

    return () => {
      if (timerRef.current) {
        console.log("[TIMER] Cleaning up timeout");
        clearTimeout(timerRef.current);
      }
    };
  }, [gameStarted, gameEnded, timeLeft]); // Simplificar dependencias

  // Limpiar efectos de partículas
  useEffect(() => {
    if (particles.length > 0) {
      particleTimeoutRef.current = setTimeout(() => {
        setParticles((prev) =>
          prev.filter((p) => Date.now() - p.timestamp < 2000)
        );
      }, 100);
    }

    return () => {
      if (particleTimeoutRef.current) clearTimeout(particleTimeoutRef.current);
    };
  }, [particles]);

  const startGame = () => {
    console.log("[GAME] startGame called");
    onCompleteCalledRef.current = false; // Reset para permitir nuevo modal al final
    setGameStarted(true);
    setStartTime(Date.now());
    if (onGameStarted) onGameStarted();
    // Reiniciar tiempo aquí
    if (config?.time_limit) {
      setTimeLeft(config.time_limit);
    }
    if (onProgress) onProgress(10);
  };

  // Función para generar feedback de respuestas fallidas usando IA
  const generateFailedFeedback = async (): Promise<string> => {
    try {
      if (!pendingResults) {
        throw new Error('No pending results');
      }

      // Construir contexto de fallos
      const failedQuestions = [
        {
          question_text: 'Objetivos del reto Point & Click',
          user_answer: `Clickeaste ${totalClicks} veces, eliminaste ${allClickedObjects.size} objetivos`,
          correct_answer: `Debías eliminar todos los objetivos (${config?.objects.filter(o => o.type === 'target').length || 0}) sin exceder ${config?.success_threshold || 0} clics y sin clickear elementos prohibidos`
        }
      ];

      // Llamar al servicio de IA (import dinámico para evitar dependencias circulares)
      const { FailedAnswerFeedbackService } = await import("../../services/failed-answer-feedback.service");
      const feedback = await FailedAnswerFeedbackService.generateFeedback(
        challenge.id,
        'point_and_click',
        failedQuestions,
        1
      );

      return feedback;
    } catch (error) {
      console.error('Error generating feedback:', error);
      // Fallback si todo falla
      const fallbackMessages = [
        "Revisa los objetivos que debías eliminar. Presta atención a los detalles visuales.",
        "Algunos objetivos no fueron eliminados o clickeaste elementos incorrectos. Observa con cuidado.",
      ];
      return fallbackMessages[Math.floor(Math.random() * fallbackMessages.length)];
    }
  };
  
  // Handler para cerrar el modal de feedback y continuar con el flujo
  const handleCloseFeedbackModal = () => {
    setShowFailedFeedbackModal(false);
    
    if (pendingResults) {
      console.log("Feedback modal closed. Calling onComplete...");
      onComplete(pendingResults);
      setPendingResults(null);
    }
  };

  const endGame = useCallback(
    (finalClickedObjects?: Set<string>, finalTotalClicks?: number) => {
      console.log("[ENDGAME] endGame called. gameEnded:", gameEnded);
      console.log(
        "[ENDGAME] finalClickedObjects:",
        finalClickedObjects ? Array.from(finalClickedObjects) : "undefined"
      );
      console.log("[ENDGAME] finalTotalClicks:", finalTotalClicks);
      console.log(
        "[ENDGAME] onCompleteCalledRef.current:",
        onCompleteCalledRef.current
      );

      // Evitar llamadas duplicadas usando la referencia
      if (onCompleteCalledRef.current) {
        console.log(
          "[ENDGAME] onComplete already called, preventing duplicate execution"
        );
        return;
      }

      console.log("[ENDGAME] Setting gameEnded to true");
      setGameEnded(true);
      const timeSpent = Math.round((Date.now() - startTime) / 1000);
      // Usar el estado global de todos los objetos clickeados, pero actualizar con los finales si se pasan
      let currentClickedObjects = allClickedObjects;
      if (finalClickedObjects) {
        // Fusionar los objetos finales con los ya clickeados globalmente
        currentClickedObjects = new Set([
          ...allClickedObjects,
          ...Array.from(finalClickedObjects),
        ]);
      }
      console.log(
        "[ENDGAME] Ending game with clicked objects:",
        Array.from(currentClickedObjects)
      );
      const currentTotalClicks =
        finalTotalClicks !== undefined ? finalTotalClicks : totalClicks;
      // Buscar los detalles de los objetos clickeados en allObjects
      const targetObjects = allObjects.filter((obj) => obj.type === "target");
      const avoidObjects = allObjects.filter((obj) => obj.type === "avoid");
      const clickedTargets = targetObjects.filter((obj) =>
        currentClickedObjects.has(obj.id)
      );
      const clickedAvoidObjects = avoidObjects.filter((obj) =>
        currentClickedObjects.has(obj.id)
      );
      // LOGS DETALLADOS PARA DEPURAR
      console.log("--- DEPURACIÓN DE ELIMINACIÓN DE OBJETIVOS ---");
      console.log(
        "IDs de targetObjects:",
        targetObjects.map((obj) => obj.id)
      );
      console.log(
        "IDs de clickedTargets:",
        clickedTargets.map((obj) => obj.id)
      );
      console.log(
        "IDs de currentClickedObjects:",
        Array.from(currentClickedObjects)
      );
      console.log("Cantidad de targets:", targetObjects.length);
      console.log("Cantidad de clickedTargets:", clickedTargets.length);
      const allTargetsEliminated =
        clickedTargets.length === targetObjects.length;
      console.log("¿Todos los targets eliminados?:", allTargetsEliminated);
      if (!allTargetsEliminated) {
        const idsFaltantes = targetObjects
          .map((obj) => obj.id)
          .filter((id) => !currentClickedObjects.has(id));
        console.log("IDs de objetivos que faltan por clickear:", idsFaltantes);
      }
      const withinClickLimit =
        currentTotalClicks <= (config?.success_threshold || 5);
      const noAvoidObjectsClicked = clickedAvoidObjects.length === 0;

      // LOGS ESPECÍFICOS PARA LÓGICA DE PÉRDIDA
      console.log("=== LOSS CONDITIONS DEBUG ===");
      console.log("1. All targets eliminated?", allTargetsEliminated);
      console.log(
        "2. Within click limit?",
        withinClickLimit,
        `(${currentTotalClicks} <= ${config?.success_threshold || 5})`
      );
      console.log(
        "3. No avoid objects clicked?",
        noAvoidObjectsClicked,
        `(clicked avoid: ${clickedAvoidObjects.length})`
      );
      console.log("=== LOSS REASONS ===");
      if (!allTargetsEliminated)
        console.log("❌ LOSS REASON: Not all targets eliminated");
      if (!withinClickLimit)
        console.log("❌ LOSS REASON: Exceeded click limit");
      if (!noAvoidObjectsClicked)
        console.log("❌ LOSS REASON: Clicked avoid objects");
      console.log("=============================");

      // CÁLCULO DE SCORE SIMPLIFICADO
      // Score = elementos correctos clickeados / total elementos correctos (escala 0-1)

      const correctClicks = clickedTargets.length; // Elementos correctos clickeados
      const totalCorrectElements = targetObjects.length; // Total de elementos que debían clickearse

      // Calcular score como proporción (0-1)
      const finalScore =
        totalCorrectElements > 0 ? correctClicks / totalCorrectElements : 0;

      // Condición para ganar doblones (sistema todo o nada para recompensas)
      console.log("Calculating final score...");
      console.log("Target objects eliminados:", allTargetsEliminated);
      console.log("Within click limit:", withinClickLimit);
      console.log("No avoid objects clicked:", noAvoidObjectsClicked);
      const passed =
        allTargetsEliminated && withinClickLimit && noAvoidObjectsClicked;

      console.log("=== POINT & CLICK SCORE DEBUG ===");
      console.log("Target objects:", targetObjects.length);
      console.log(
        "Target objects list:",
        targetObjects.map((obj) => ({
          id: obj.id,
          type: obj.type,
          label: obj.label,
        }))
      );
      console.log("Avoid objects:", avoidObjects.length);
      console.log(
        "Avoid objects list:",
        avoidObjects.map((obj) => ({
          id: obj.id,
          type: obj.type,
          label: obj.label,
        }))
      );
      console.log(
        "Current clicked objects:",
        Array.from(currentClickedObjects)
      );
      console.log("Clicked targets (correct):", clickedTargets.length);
      console.log(
        "Clicked avoid objects (incorrect):",
        clickedAvoidObjects.length
      );
      console.log("Current total clicks:", currentTotalClicks);
      console.log("Click limit:", config?.success_threshold || 5);
      console.log("--- SCORE CALCULATION ---");
      console.log("Correct clicks:", correctClicks, "/", totalCorrectElements);
      console.log("Final score (0-1):", finalScore.toFixed(3));
      console.log("--- REWARD CALCULATION ---");
      console.log("All targets eliminated:", allTargetsEliminated);
      console.log("Within click limit:", withinClickLimit);
      console.log("No avoid objects clicked:", noAvoidObjectsClicked);
      console.log("Passed (for reward):", passed);
      console.log("Challenge reward amount:", challenge.reward_amount);
      console.log(
        "Will earn reward:",
        passed ? challenge.reward_amount || 0 : 0
      );
      console.log("=====================================");

      if (onProgress) onProgress(100); // Crear resultados
      const results: MechanicResults = {
        challengeId: challenge.id,
        mechanicType: "point_and_click",
        answers: Array.from(currentClickedObjects).map((objId) => {
          const clickedObject = allObjects.find((obj) => obj.id === objId);
          const questionId = objectToQuestionMap.get(objId);
          console.log(
            "passed:",
            passed,
            "challnge reward:",
            challenge.reward_amount
          );
          return {
            objectId: objId,
            questionId: questionId || "",
            clicked: true,
            timestamp: Date.now(),
            isCorrect: clickedObject?.type === "target",
            // Campos para compatibilidad con el sistema de sesión
            answerId: objId, // Para selected_option_id en UserAnswer
            answerText: clickedObject?.label || `Objeto ${objId}`,
            answerData: {
              object_id: objId,
              object_type: clickedObject?.type,
              object_label: clickedObject?.label,
              coordinates: { x: clickedObject?.x, y: clickedObject?.y },
              click_timestamp: Date.now(),
            },
          };
        }),
        score: finalScore, // 100 si gana, 0 si pierde (como QuizMechanic)
        totalQuestions: questions.length,
        timeSpent, // LÓGICA CORREGIDA: Todo o nada por reto
        // Si se eliminaron TODOS los objetivos dentro del límite de clics, se otorgan TODOS los doblones del reto
        // Si hay algún objetivo sin eliminar o se excedió el límite, se otorgan 0 doblones
        rewardEarned: passed ? challenge.reward_amount || 0 : 0,
      };

      console.log("[ENDGAME] Point & Click completion results:", results);
      console.log(
        "[ENDGAME] All targets eliminated:",
        allTargetsEliminated,
        "Within click limit:",
        withinClickLimit,
        "Passed:",
        passed
      );
      console.log("[ENDGAME] About to call onComplete...");

      // Llamar onComplete inmediatamente sin delay para evitar modales duplicados
      if (onCompleteCalledRef.current) {
        console.log(
          "[ENDGAME] onComplete already called, skipping to prevent duplicate modal"
        );
        return;
      }

      onCompleteCalledRef.current = true;
      console.log("[ENDGAME] Marking onComplete as called and proceeding...");

      // Si el jugador falló, mostrar modal de feedback ANTES de onComplete
      if (!passed) {
        console.log("[ENDGAME] Player failed. Showing feedback modal...");
        
        setPendingResults(results);
        setShowFailedFeedbackModal(true);
        setIsFeedbackLoading(true);
        
        generateFailedFeedback().then((feedback) => {
          setFailedFeedback(feedback);
          setIsFeedbackLoading(false);
        });
        
        return;
      }

      try {
        onComplete(results);
        console.log(
          "[ENDGAME] onComplete called successfully - MODAL SHOULD SHOW NOW"
        );
      } catch (error) {
        console.error("[ENDGAME] Error calling onComplete:", error);
        onCompleteCalledRef.current = false; // Reset si hay error
      }
    },
    [
      challenge.id,
      challenge.reward_amount,
      config,
      gameEnded,
      onComplete,
      onProgress,
      startTime,
      allClickedObjects,
      allObjects,
      objectToQuestionMap,
      totalClicks,
    ]
  );

  // Efecto separado para manejar el fin del juego cuando gameEnded cambia a true
  useEffect(() => {
    console.log(
      "[GAMEEND] useEffect triggered - gameEnded:",
      gameEnded,
      "startTime:",
      startTime
    );
    console.log(
      "[GAMEEND] onCompleteCalledRef.current:",
      onCompleteCalledRef.current
    );

    if (gameEnded && startTime > 0 && !onCompleteCalledRef.current) {
      console.log(
        "[GAMEEND] Game ended detected, calling endGame with current state..."
      );
      console.log(
        "[GAMEEND] Current clicked objects (from ref):",
        Array.from(allClickedObjectsRef.current)
      );
      console.log(
        "[GAMEEND] Current total clicks (from ref):",
        totalClicksRef.current
      );
      // Llamar endGame con el estado actual desde las refs
      endGame(allClickedObjectsRef.current, totalClicksRef.current);
    } else if (gameEnded && startTime === 0) {
      console.log(
        "[GAMEEND] Game ended but startTime is 0, skipping endGame call"
      );
    } else if (gameEnded && onCompleteCalledRef.current) {
      console.log(
        "[GAMEEND] Game ended but onComplete already called, skipping"
      );
    }
  }, [gameEnded, startTime, endGame]);

  const handleNext = () => {
    console.log(
      "[GAME] handleNext called. currentQuestionIndex:",
      currentQuestionIndex,
      "totalQuestions:",
      totalQuestions
    );
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      // ✅ Reiniciar tiempo aquí
      const nextConfig = questions[currentQuestionIndex + 1]
        ?.configuration as PointAndClickConfig;
      const newTime = nextConfig?.time_limit || 60;
      setTimeLeft(newTime);
      // Actualizar progreso
      if (onProgress) {
        console.log(
          "[GAME] Advancing to next question:",
          currentQuestionIndex + 1
        );
        const newProgress =
          ((currentQuestionIndex + 1) / totalQuestions) * 75 + 25;
        onProgress(newProgress);
      }
    } else {
      console.log("[GAME] handleNext called but already at last question.");
    }
  };

  const handleObjectClick = (
    object: ClickableObject,
    event: React.MouseEvent
  ) => {
    console.log("[CLICK] handleObjectClick called:", {
      object,
      totalClicks,
      gameStarted,
      gameEnded,
      clickedObjects: Array.from(clickedObjects),
    });
    if (!gameStarted || gameEnded || clickedObjects.has(object.id)) {
      console.log(
        "[CLICK] Ignored click. gameStarted:",
        gameStarted,
        "gameEnded:",
        gameEnded,
        "already clicked:",
        clickedObjects.has(object.id)
      );
      return;
    }
    // Verificar límite de clics antes de procesar el clic
    if (totalClicks >= (config?.success_threshold || 5)) {
      console.log(
        "[CLICK] CLICK LIMIT REACHED! This should cause loss or progression."
      );
      console.log(
        "[CLICK] Click limit reached. totalClicks:",
        totalClicks,
        "success_threshold:",
        config?.success_threshold
      );
      // Si ya se alcanzó el límite de clics, terminar el juego
      setTimeout(() => {
        if (currentQuestionIndex < totalQuestions - 1) {
          console.log("[CLICK] Click limit: moving to next question");
          handleNext();
        } else {
          console.log("[CLICK] Click limit: ending game");
          endGame(clickedObjects, totalClicks);
        }
      }, 500);
      return;
    }

    event.stopPropagation();

    const rect = gameAreaRef.current?.getBoundingClientRect();
    if (!rect) {
      console.log("[CLICK] No bounding rect for game area");
      return;
    }

    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;

    // Reproducir sonido según el tipo de objeto
    if (object.type === "target") {
      playSoundEffect("bien-hecho", 0.7);
    } else {
      playSoundEffect("por-poco", 0.5);
    }

    // Incrementar contador de clics totales
    const newTotalClicks = totalClicks + 1;
    setTotalClicks(newTotalClicks);

    // Crear efecto de partículas
    const particleEffect: ParticleEffect = {
      id: Date.now().toString(),
      x: clickX,
      y: clickY,
      type: object.type === "target" ? "success" : "error",
      timestamp: Date.now(),
    };

    setParticles((prev) => [...prev, particleEffect]);

    // Actualizar clicked objects y obtener el nuevo estado
    const newClickedObjects = new Set([...clickedObjects, object.id]);
    setClickedObjects(newClickedObjects);
    setAllClickedObjects((prev) => new Set([...prev, object.id])); // SISTEMA TODO O NADA: No dar puntos parciales durante el juego
    // Los puntos se calculan solo al final basado en éxito completo    // Actualizar progreso
    if (onProgress) {
      const targetObjects =
        config?.objects.filter((obj) => obj.type === "target") || [];
      const clickedTargets = targetObjects.filter((obj) =>
        newClickedObjects.has(obj.id)
      );
      const progress = Math.min(
        90,
        10 + (clickedTargets.length / targetObjects.length) * 80
      );
      onProgress(progress);
    } // Verificar si el juego debe terminar
    if (config) {
      const targetObjects = config.objects.filter(
        (obj) => obj.type === "target"
      );
      const clickedTargets = targetObjects.filter((obj) =>
        newClickedObjects.has(obj.id)
      );

      // LÓGICA CORREGIDA: Terminar inmediatamente si se toca un objeto 'avoid'
      if (object.type === "avoid") {
        console.log(
          "[CLICK] AVOID object clicked! This should cause immediate loss."
        );
        // Terminar inmediatamente si se tocó un objeto que se debe evitar
        setTimeout(() => {
          if (currentQuestionIndex < totalQuestions - 1) {
            console.log("[CLICK] Avoid clicked: moving to next question");
            handleNext();
          } else {
            console.log("[CLICK] Avoid clicked: ending game with loss");
            endGame(newClickedObjects, newTotalClicks);
          }
        }, 500); // Delay corto para mostrar la animación de error
        return; // Salir de la función para no hacer más verificaciones
      }

      // Terminar si se eliminaron todos los objetivos O si se alcanzó el límite de clics
      if (
        clickedTargets.length === targetObjects.length ||
        newTotalClicks >= config.success_threshold
      ) {
        setTimeout(() => {
          if (currentQuestionIndex < totalQuestions - 1) {
            console.log(
              "All targets eliminated or click limit reached, moving to next question..."
            );
            handleNext();
          } else {
            endGame(newClickedObjects, newTotalClicks);
          }
        }, 1000); // Delay para mostrar la última animación
      }
    }
  };

  if (!config) {
    return (
      <Dialog open={true}>
        <DialogContent className="sm:max-w-md">
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p>Cargando mecánica Point & Click...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  // Pantalla de carga para recursos
  if (isLoadingResources) {
    return (
      <div className="w-full h-full flex items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
          <div className="text-white text-lg font-medium bg-black/40 px-4 py-2 rounded-lg">
            Cargando recursos...
          </div>
        </div>
      </div>
    );
  }

  const targetObjects = config.objects.filter((obj) => obj.type === "target");
  const clickedTargets = targetObjects.filter((obj) =>
    clickedObjects.has(obj.id)
  );

  if (!gameStarted) {
    return (
      <Dialog open={true}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto n p-0">
          {/* Header fijo */}
          <div className="flex-shrink-0 p-8 pb-4">
            <div className="text-left flex gap-2">
              <div className="text-sm text-purple-500 font-medium">
                {totalQuestions} Pregunta(s)
              </div>
              <Badge
                variant="secondary"
                className="bg-yellow-100 text-yellow-700 border-yellow-300 flex items-center gap-1"
              >
                <span className="text-xs">🪙</span>
                {challenge.reward_amount || 10}
              </Badge>
            </div>
          </div>

          {/* Contenido */}
          <div className="h-full space-y-6">
            <div className="h-full overflow-y-auto p-8 py-6 space-y-6">
              {/* Pregunta actual */}
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-indigo-900 text-center leading-relaxed font-timonela-title">
                  {challenge.name}
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto ">
                <h3 className="text-purple-800 self-stretch text-center justify-start text-xl font-bold font-timonela-title mb-6">
                  {challenge.instructions || ""}
                </h3>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mt-4">
                  <p className="text-sm text-yellow-800 font-timonela-title tracking-wider">
                    Consejo: Debes eliminar todos los objetivos dentro del
                    límite de tiempo y clics para ganar. ¡Piensa antes de hacer
                    clic!
                  </p>
                </div>
              </div>
              <div className="text-center">
                <Button onClick={startGame} variant={"primary"}>
                  ¡Comenzar Actividad! 🚀
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <div className="w-full h-full flex flex-col">
      {/* Header fijo */}
      <div className="flex-shrink-0 p-8 pb-4">
        <div className="text-left flex  gap-2 sm:flex-row sm:items-center justify-center sm:gap-2">
          <Badge
            variant="secondary"
            className="bg-white/20 text-white border-white/30 flex items-center gap-1"
          >
            <Target className="h-3 w-3" />
            {clickedTargets.length}/{targetObjects.length}
          </Badge>
          <Badge
            variant="secondary"
            className="bg-yellow-500/20 text-yellow-200 border-yellow-300/30 flex items-center gap-1"
          >
            <span className="text-xs">🎯</span>
            {clickedTargets.length}/{targetObjects.length}
          </Badge>
          <Badge
            variant="secondary"
            className="bg-blue-500/20 text-blue-200 border-blue-300/30 flex items-center gap-1"
          >
            <span className="text-xs">👆</span>
            {totalClicks}/{config?.success_threshold || 5} clics
          </Badge>
          <Badge
            variant="secondary"
            className="bg-red-500/20 text-red-200 border-red-300/30 flex items-center gap-1"
          >
            <Timer className="h-3 w-3" />
            {Math.floor(timeLeft / 60)}:
            {(timeLeft % 60).toString().padStart(2, "0")}
          </Badge>
        </div>
        <h3
          className="text-white self-stretch text-center justify-center text-xl md:text-2xl w-full font-bold font-timonela-title mb-6 mt-4 sm:mt-0"
          style={{ WebkitTextStroke: "1px black" }}
        >
          {currentQuestion?.question || ""}
        </h3>
      </div>
      {/* Área de juego */}
      <div
        ref={gameAreaRef}
        className="flex-1 relative bg-transparent aspect-square sm:aspect-video max-w-full max-h-[80vh] mx-auto rounded-lg overflow-hidden"
      >
        {/* Objetos clicables */}
        {!gameEnded &&
          config.objects.map((object) => (
            <div
              key={object.id}
              className={`absolute cursor-pointer transition-all duration-200 ${
                clickedObjects.has(object.id) ||
                allClickedObjects.has(object.id)
                  ? "opacity-0 pointer-events-none"
                  : "hover:scale-110 hover:brightness-110"
              }`} // Eliminadas todas las indicaciones de color para no dar pistas al estudiante
              style={{
                left: `${object.x}%`,
                top: `${object.y}%`,
                width: `${object.width}%`,
                height: `${object.height}%`,
                transform: "translate(-50%, -50%)",
              }}
              onClick={(e) => handleObjectClick(object, e)}
              title={object.label}
            >
              {object.image_url ? (
                <img
                  src={object.image_url}
                  alt={object.label}
                  className="w-full h-full pointer-events-none"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center pointer-events-none">
                  <span
                    className="font-bold font-timonela-title text-white text-lg md:text-xl text-center px-2 hover:filter hover:drop-shadow-[0_0_6px_#fde68a] transition-all duration-700 animate-[pulse_2.5s_ease-in-out_infinite]"
                    style={{ WebkitTextStroke: "1px black" }}
                  >
                    {object.label}
                  </span>
                </div>
              )}

              {/* Indicador visual del área clicable (solo en desarrollo) */}
              {/*             {process.env.NODE_ENV === 'development' && (
              <div className={`absolute inset-0 border-2 ${
                object.type === 'target' ? 'border-green-400' : 'border-red-400'
              } opacity-30`} />
            )} */}
            </div>
          ))}

        {/* Efectos de partículas */}
        {particles.map((particle) => (
          <div
            key={particle.id}
            className={`absolute pointer-events-none animate-ping ${
              particle.type === "success" ? "text-green-400" : "text-red-400"
            }`}
            style={{
              left: particle.x,
              top: particle.y,
              transform: "translate(-50%, -50%)",
            }}
          >
            <div className="text-2xl">
              {particle.type === "success" ? "💥✨" : "❌"}
            </div>
          </div>
        ))}
      </div>
      
      {/* Modal de feedback para respuestas fallidas */}
      <FailedAnswerFeedbackModal
        show={showFailedFeedbackModal}
        failedCount={1}
        totalQuestions={1}
        feedback={failedFeedback}
        isLoading={isFeedbackLoading}
        onClose={handleCloseFeedbackModal}
      />
    </div>
  );
}
