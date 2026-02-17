import { useState, useEffect } from "react";
import {
  Challenge,
  ChallengeQuestion,
  MultimediaResource,
} from "../../types/game-content";
import { MechanicResults } from "./MechanicRenderer";
import { Dialog, DialogContent } from "../ui/dialog";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { useSoundEffect } from "../../hooks/useSound";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import { Draggable } from "./dnd/Draggable";
import { Droppable } from "./dnd/Droppable";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";

interface PointAndDragMechanicProps {
  challenge: Challenge;
  questions: ChallengeQuestion[];
  multimediaResources?: MultimediaResource[];
  onComplete: (results: MechanicResults) => void;
  onProgress?: (progress: number) => void;
  onMultimediaModalOpen?: () => void;
}

interface DragItem {
  id: string;
  questionId?: string;
  content?: string;
  imageUrl?: string;
  correctTargetId?: string;
  currentTargetId?: string;
  position?: { x: number; y: number }; // Para posiciones aleatorias
  alignment?: string; // Para alineación aleatoria persistente
}

interface DropTarget {
  id: string;
  label?: string;
  imageUrl?: string;
  position?: { x: number; y: number };
  alignment?: string; // Para alineación aleatoria persistente
}

export default function PointAndDragMechanic({
  challenge,
  questions,
  onComplete,
  onProgress,
}: PointAndDragMechanicProps) {
  const [gameStarted, setGameStarted] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  const [dragItems, setDragItems] = useState<DragItem[]>([]);
  const [allDragItems, setAllDragItems] = useState<DragItem[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [dropTargets, setDropTargets] = useState<DropTarget[]>([]);
  const [allDropTargets, setAllDropTargets] = useState<DropTarget[]>([]);
  const [answers, setAnswers] = useState<{ [key: string]: any[] }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  const [isLoadingResources, setIsLoadingResources] = useState(true);
  const [_loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  const [activeId, setActiveId] = useState(null);

  // Hook para efectos de sonido
  const { playSoundEffect } = useSoundEffect();

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex] || null;
  const maxColumnItems = Math.max(dragItems.length, dropTargets.length);
  const isCompactLayout = maxColumnItems >= 3;
  const isDenseLayout = maxColumnItems >= 6;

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

    // Recopilar todas las URLs de imágenes
    dragItems.forEach((item) => {
      if (item.imageUrl) allImageUrls.push(item.imageUrl);
    });
    dropTargets.forEach((target) => {
      if (target.imageUrl) allImageUrls.push(target.imageUrl);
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
  };
  // Generar posiciones verticales ordenadas (sin random)
  const generateVerticalPositions = (
    count: number,
    x: number,
    startY = 20,
    endY = 80
  ) => {
    if (count <= 0) return [];
    if (count === 1) {
      return [{ x, y: (startY + endY) / 2 }];
    }
    const step = (endY - startY) / (count - 1);
    return Array.from({ length: count }, (_, index) => ({
      x,
      y: startY + index * step,
    }));
  };

  // Generar posiciones para arrastrables (columna izquierda)
  const generateDragPositions = (items: DragItem[]) => {
    return generateVerticalPositions(items.length, 15, 20, 80);
  };

  // Generar posiciones para zonas de destino (columna derecha)
  const generateDropPositions = (count: number) => {
    return generateVerticalPositions(count, 75, 20, 80);
  };

  // Configurar los elementos arrastrables y las zonas objetivo al cargar o cambiar de pregunta
  useEffect(() => {
    if (currentQuestion?.configuration) {
      setIsLoadingResources(true); // Iniciar loading
      setLoadedImages(new Set()); // Limpiar imágenes cargadas

      // Si la pregunta tiene opciones definidas, configurar los items arrastrables
      const itemsConfig = currentQuestion.configuration.drag_items || [];
      const targetsConfig = currentQuestion.configuration.drop_targets || [];
      // Generar posiciones para arrastrables y zonas
      const dragPositions = generateDragPositions(itemsConfig);
      const dropPositions = generateDropPositions(targetsConfig.length);
      const alignments = ["self-start", "self-center", "self-end"];
      // Configurar elementos arrastrables con alineación aleatoria persistente
      const items: DragItem[] = itemsConfig.map((item: any, idx: number) => ({
        id: item.id || `item-${Math.random().toString(36).substr(2, 9)}`,
        questionId: currentQuestion.id,
        content: item.content || "",
        imageUrl: item.image_url,
        correctTargetId: item.correct_target_id,
        currentTargetId: undefined,
        position: dragPositions[idx],
        alignment: alignments[Math.floor(Math.random() * alignments.length)],
      }));
      // Configurar zonas de destino con alineación aleatoria persistente
      const targets: DropTarget[] = targetsConfig.map(
        (target: any, idx: number) => ({
          id: target.id || `target-${Math.random().toString(36).substr(2, 9)}`,
          label: target.label || "",
          imageUrl: target.image_url,
          position: dropPositions[idx],
          alignment: alignments[Math.floor(Math.random() * alignments.length)],
        })
      );
      setDragItems(items);
      setDropTargets(targets);

      // Precargar todas las imágenes después de configurar los elementos
      setTimeout(async () => {
        await checkAllImagesLoaded();
      }, 100); // Pequeño delay para asegurar que los estados se actualicen
    }
  }, [currentQuestion]);

  useEffect(() => {
    setAllDragItems((prev) => [
      ...prev,
      ...dragItems.filter((item) => !prev.some((i) => i.id === item.id)),
    ]);
    setAllDropTargets((prev) => [
      ...prev,
      ...dropTargets.filter((target) => !prev.some((t) => t.id === target.id)),
    ]);
  }, [dragItems, dropTargets]);

  // Actualizar progreso
  useEffect(() => {
    if (onProgress && totalQuestions > 0) {
      const progress = (currentQuestionIndex / totalQuestions) * 100;
      onProgress(progress);
    }
  }, [currentQuestionIndex, totalQuestions, onProgress]);

  const handleNext = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      // Actualizar progreso
      if (onProgress) {
        const newProgress =
          ((currentQuestionIndex + 1) / totalQuestions) * 75 + 25;
        onProgress(newProgress);
      }
    }
  };

  // Manejar inicio de arrastre
  const handleDragStart = (item: any) => {
    setDraggedItem(item.active.id);
  };

  // Manejar evento de soltar
  const handleDrop = (targetId: string) => {
    if (!draggedItem) return;

    // Reproducir sonido de soltar elemento
    playSoundEffect("click-2", 0.6);

    // Actualizar el estado de los elementos arrastrables

    setDragItems((prevDragItems) => {
      return prevDragItems.map((item) => {
        if (item.id === draggedItem) {
          return {
            ...item,
            currentTargetId: targetId,
          };
        }
        return item;
      });
    });

    setAllDragItems((prevAllDragItems) => {
      return prevAllDragItems.map((globalItem) => {
        if (globalItem.id === draggedItem) {
          return {
            ...globalItem,
            currentTargetId: targetId,
          };
        }
        return globalItem;
      });
    });

    // Limpiar el estado de arrastre actual
    setDraggedItem(null);

    // Guardar respuesta
    if (currentQuestion) {
      const updatedAnswers = [...(answers[currentQuestion.id] || [])];
      const existingAnswerIndex = updatedAnswers.findIndex(
        (a) => a.itemId === draggedItem
      );

      const answerData = {
        itemId: draggedItem,
        targetId: targetId,
      };

      if (existingAnswerIndex >= 0) {
        updatedAnswers[existingAnswerIndex] = answerData;
      } else {
        updatedAnswers.push(answerData);
      }
      console.log(
        "Updated answers for question:",
        currentQuestion.id,
        updatedAnswers
      );
      setAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: updatedAnswers,
      }));
    }
  };

  // Verificar si todas las respuestas actuales son válidas
  const areAllItemsPlaced = () => {
    return dragItems.every((item) => item.currentTargetId !== undefined);
  };

  // Envío automático cuando todos los elementos están colocados
  useEffect(() => {
    if (
      gameStarted &&
      areAllItemsPlaced() &&
      dragItems.length > 0 &&
      !isSubmitting
    ) {
      // Pequeño delay para que el usuario vea el resultado visual
      setTimeout(() => {
        if (currentQuestionIndex < totalQuestions - 1) {
          handleNext();
        } else {
          handleSubmit();
        }
      }, 500);
    }
  }, [dragItems, gameStarted, isSubmitting]);

  const startGame = () => {
    setGameStarted(true);
    setStartTime(Date.now());
    if (onProgress) onProgress(10);
  };

  const handleSubmit = async () => {
    console.log("=== SUBMITTING POINT & DRAG ANSWERS ===");
    console.log("Current answers:", answers);
    if (isSubmitting) return;
    setIsSubmitting(true);

    // Calcular tiempo de resolución
    const timeSpent =
      startTime > 0 ? Math.round((Date.now() - startTime) / 1000) : 0;

    // Actualizar progreso al 100%
    if (onProgress) {
      onProgress(100);
    }

    // Evaluación por pregunta para Drag & Drop:
    // cada pregunta suma o resta según esté totalmente correcta.
    let correctAnswers = 0;
    let totalAnswers = 0;
    let correctQuestions = 0;
    let incorrectQuestions = 0;
    const answersArray: any[] = [];

    Object.entries(answers).forEach(([questionId, questionAnswers]) => {
      const question = questions.find((q) => q.id === questionId);
      if (!question) return;
      console.log(
        "Processing question:",
        questionId,
        "with answers:",
        questionAnswers
      );
      questionAnswers.forEach((answer) => {
        const item = allDragItems.find((i) => i.id === answer.itemId);
        console.log(
          "Processing answer for item:",
          item,
          "targetId:",
          answer.targetId
        );
        const target = allDropTargets.find((t) => t.id === answer.targetId);
        if (!item) return;

        const isCorrect = item.correctTargetId === answer.targetId;
        totalAnswers++;
        if (isCorrect) {
          correctAnswers++;
        }

        // Construir respuesta individual compatible con el sistema
        answersArray.push({
          questionId: questionId,
          answerId: answer.targetId, // Para selected_option_id
          answerText: `${item.content || `Item ${item.id}`} → ${
            target?.label || `Target ${answer.targetId}`
          }`,
          isCorrect: isCorrect,
          answerData: {
            item_id: item.id,
            item_content: item.content,
            target_id: answer.targetId,
            target_label: target?.label,
            correct_target_id: item.correctTargetId,
            drag_timestamp: Date.now(),
          },
        });
      });
    });

    // Evaluar cada pregunta de manera independiente:
    // una pregunta es correcta solo si todas sus asignaciones son correctas.
    questions.forEach((question) => {
      const itemsForQuestion = allDragItems.filter(
        (item) => item.questionId === question.id
      );
      if (itemsForQuestion.length === 0) return;

      const answersForQuestion = answers[question.id] || [];
      const answersMap = new Map(
        answersForQuestion.map((answer) => [answer.itemId, answer.targetId])
      );

      const isQuestionCorrect =
        answersForQuestion.length === itemsForQuestion.length &&
        itemsForQuestion.every(
          (item) => answersMap.get(item.id) === item.correctTargetId
        );

      if (isQuestionCorrect) {
        correctQuestions++;
      } else {
        incorrectQuestions++;
      }
    });

    // Score normalizado por pregunta (rango [-1, 1]).
    const score =
      totalQuestions > 0
        ? (correctQuestions - incorrectQuestions) / totalQuestions
        : 0;

    // Recompensa/pérdida por pregunta:
    // +reward_amount por pregunta correcta y -reward_amount por incorrecta.
    const questionValue = challenge.reward_amount || 10;
    const rewardEarned = (correctQuestions - incorrectQuestions) * questionValue;

    // Construir resultados
    const results: MechanicResults = {
      challengeId: challenge.id,
      mechanicType: "point_and_drag",
      answers: answersArray, // Array plano de respuestas individuales
      score,
      totalQuestions,
      timeSpent,
      rewardEarned,
    };

    console.log("=== POINT & DRAG SCORE DEBUG ===");
    console.log("Total elements:", totalAnswers);
    console.log("Correct placements:", correctAnswers);
    console.log("Question results:", {
      correctQuestions,
      incorrectQuestions,
      totalQuestions,
    });
    console.log("Score calculation (-1..1):", score.toFixed(3));
    console.log("Reward earned:", rewardEarned);
    console.log("Time spent:", timeSpent, "seconds");
    console.log("=====================================");

    // Completar directamente sin mostrar modal interno
    setIsSubmitting(false);
    onComplete(results);
  };
  // Si no hay preguntas, mostrar mensaje
  if (totalQuestions === 0 || !currentQuestion) {
    return (
      <Dialog open={true}>
        <DialogContent className="sm:max-w-2xl">
          <div className="flex flex-col items-center p-8 text-center">
            <div className="text-xl font-bold text-red-500 mb-4">
              Error de configuración
            </div>
            <p>No hay preguntas disponibles para esta actividad.</p>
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

  // Modal de instrucciones (antes de comenzar el juego)
  if (!gameStarted) {
    return (
      <Dialog open={true}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto n p-0">
          {/* Header fijo */}
          <div className="flex-shrink-0 p-8 pb-4">
            <div className="text-left flex gap-2">
              <div className="text-sm text-purple-500 font-medium">
                {totalQuestions} Pregunta(s) | {dragItems.length} elemento(s)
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
                    Consejo: Arrastra cada elemento desde el lado izquierdo
                    hacia la zona correcta en el lado derecho. Cada pregunta
                    correcta suma doblones y cada pregunta incorrecta los resta.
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

  console.log("valores", dragItems);
  // ÁREA DE JUEGO PRINCIPAL
  return (
    <div
      className={`w-full h-full overflow-y-auto px-4 py-3 ${
        isCompactLayout ? "md:px-6 md:py-4" : "md:px-8 md:py-6"
      }`}
    >
      <div className="w-full max-w-6xl mx-auto flex flex-col min-h-full">
        {/* Header de la pregunta - SIEMPRE VISIBLE */}

        <div className="flex-shrink-0 py-2 md:pb-4">
          <div className="text-left flex flex-col gap-1 md:gap-2 sm:flex-row sm:items-start sm:gap-2">
            <div className="flex gap-2">
              <div className="text-sm text-purple-300 font-medium">
                Pregunta {currentQuestionIndex + 1}/{totalQuestions}
              </div>
              <Badge
                variant="secondary"
                className="bg-yellow-100 text-yellow-700 border-yellow-300 flex items-center gap-1 h-fit"
              >
                <span className="text-xs">🪙</span>
                {challenge.reward_amount || 10}
              </Badge>
            </div>
            <h3
              className="text-white self-stretch text-center justify-start text-sm md:text-xl md:text-2xl w-full font-bold font-timonela-title my-1 md:mb-6 md:mt-4 sm:mt-0 sm:w-3/4"
              style={{ WebkitTextStroke: "1px black" }}
            >
              {currentQuestion?.question || ""}
            </h3>
          </div>
        </div>
        <DndContext
          onDragStart={(target) => {
            setActiveId(target.active.id);
            handleDragStart(target);
          }}
          onDragEnd={(target) => {
            setActiveId(null);
            handleDrop(target.over.id);
          }}
          onDragCancel={() => setActiveId(null)}
        >
          <DragOverlay
            style={{ height: "0" }}
            modifiers={[restrictToWindowEdges]}
          >
            {activeId ? (
              <Draggable
                item={dragItems.find((item) => item.id === activeId)}
                isDragging={false}
              />
            ) : null}
          </DragOverlay>
          {/* Área de juego */}
          <div className="w-full flex-1">
            <div
              className={`relative grid w-full grid-cols-2 gap-6 ${
                isCompactLayout ? "md:gap-4" : "md:gap-8"
              }`}
              style={{ marginTop: isCompactLayout ? "1%" : "8%" }}
            >
              <div
                className={`flex flex-col items-center gap-4 ${
                  isCompactLayout ? "md:gap-3" : "md:gap-6"
                } ${
                  isDenseLayout
                    ? "md:grid md:grid-cols-2 md:items-start md:justify-items-center"
                    : ""
                }`}
              >
                {/* Elementos arrastrables disponibles flotando (lado izquierdo) */}
                {dragItems
                  .filter((item) => !item.currentTargetId)
                  .map((item) => (
                    <Draggable
                      isDragging={activeId === item.id}
                      key={item.id}
                      item={item}
                      compact={isCompactLayout}
                    />
                  ))}
              </div>

              <div
                className={`flex flex-col items-center gap-4 ${
                  isCompactLayout ? "md:gap-3" : "md:gap-6"
                } ${
                  isDenseLayout
                    ? "md:grid md:grid-cols-2 md:items-start md:justify-items-center"
                    : ""
                }`}
              >
                {/* Zonas de destino flotando (distribución vertical espacial) */}
                {dropTargets.map((target) => {
                  return (
                    <Droppable
                      key={target.id}
                      target={target}
                      compact={isCompactLayout}
                    />
                  );
                })}
              </div>

              {/* Mensaje cuando todos los elementos están colocados */}
              {dragItems.filter((item) => !item.currentTargetId).length ===
                0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20 z-20 pointer-events-none">
                  <p className="text-gray-700 text-center bg-white/95 rounded-lg px-6 py-3 shadow-lg border border-gray-200">
                    ✅ ¡Completado! Procesando resultados...
                  </p>
                </div>
              )}
            </div>
          </div>
        </DndContext>
      </div>
    </div>
  );
}
