import { useState, useEffect } from "react";
import {
  Challenge,
  ChallengeQuestion,
  MultimediaResource,
} from "../../types/game-content";
import { MechanicResults } from "./MechanicRenderer";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Textarea } from "../ui/textarea";
import { Badge } from "../ui/badge";

interface ReflectionMechanicProps {
  challenge: Challenge;
  questions: ChallengeQuestion[];
  multimediaResources?: MultimediaResource[];
  onComplete: (results: MechanicResults) => void;
  onProgress?: (progress: number) => void;
  onMultimediaModalOpen?: () => void;
}

export default function ReflectionMechanic({
  challenge,
  questions,
  onComplete,
  onProgress,
}: ReflectionMechanicProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex] || null;
  // Configuración por defecto y personalizada para la pregunta actual
  const minChars = currentQuestion?.configuration?.min_chars || 0; // Sin restricción mínima si no está configurado
  const maxChars = currentQuestion?.configuration?.max_chars || 10000; // Límite muy alto si no está configurado

  // Progreso inicial
  useEffect(() => {
    if (onProgress) onProgress(25);
  }, [onProgress]);
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!currentQuestion) return;

    const text = e.target.value;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: text,
    }));
  };
  const isCurrentAnswerValid = () => {
    if (!currentQuestion) return false;

    const answer = answers[currentQuestion.id] || "";
    const hasMinCharsRestriction =
      currentQuestion?.configuration?.min_chars !== undefined;
    const hasMaxCharsRestriction =
      currentQuestion?.configuration?.max_chars !== undefined;

    // Si no hay restricciones configuradas, cualquier texto no vacío es válido
    if (!hasMinCharsRestriction && !hasMaxCharsRestriction) {
      return answer.trim().length > 0;
    }

    // Aplicar restricciones solo si están configuradas
    const meetsMinRequirement =
      !hasMinCharsRestriction || answer.length >= minChars;
    const meetsMaxRequirement =
      !hasMaxCharsRestriction || answer.length <= maxChars;

    return meetsMinRequirement && meetsMaxRequirement;
  };
  const getCurrentAnswer = () => {
    return currentQuestion ? answers[currentQuestion.id] || "" : "";
  };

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

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    // Actualizar progreso al 100%
    if (onProgress) {
      onProgress(100);
    }

    // Construir resultados
    const answersArray = questions.map((question) => ({
      questionId: question.id,
      answerText: answers[question.id] || "", // Usar answerText para compatibilidad
      text: answers[question.id] || "", // Mantener text también por compatibilidad
      isCorrect: true, // Las reflexiones siempre son "correctas" si se completan
      answerData: {
        question_type: "open_text",
        character_count: (answers[question.id] || "").length,
        min_chars: question.configuration?.min_chars || 0,
        max_chars: question.configuration?.max_chars || 10000,
      },
    }));

    const totalReward = challenge.reward_amount || 20;

    // En reflexiones, no hay respuestas correctas/incorrectas
    // pero podemos asignar puntos por completarlas
    const results: MechanicResults = {
      challengeId: challenge.id,
      mechanicType: "reflection",
      answers: answersArray,
      score: 1, // Siempre 1.0 (100%) si completa todas las reflexiones
      totalQuestions,
      timeSpent: 0, // No estamos midiendo tiempo por ahora
      rewardEarned: totalReward,
    };

    // Evitar que el estado quede colgado
    setTimeout(() => {
      setIsSubmitting(false);
      onComplete(results);
    }, 800);
  };
  // Si no hay preguntas, mostrar mensaje de error simple
  if (totalQuestions === 0 || !currentQuestion) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4">
        <Card className="bg-white/95 backdrop-blur-sm p-8 rounded-2xl shadow-2xl max-w-2xl w-full">
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="text-xl font-bold text-red-500">
              Error de configuración
            </div>
            <p>No hay preguntas disponibles para esta reflexión.</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className=" w-full flex items-center justify-center p-4 h-full  overflow-y-auto">
      {/* Modal estilo ReflectionMechanic con layout fijo */}
      <Card className="bg-black/30 backdrop-blur-xs rounded-2xl shadow-2xl max-w-4xl w-full h-full flex flex-col">
        {/* Header fijo */}
        <div className="flex-shrink-0 p-8 pb-4">
          <div className="text-left flex gap-2">
            <div className="text-sm text-purple-300 font-medium">
              Pregunta {currentQuestionIndex + 1}/{totalQuestions}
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
        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto p-8 py-6 space-y-6">
          {/* Pregunta actual */}
          <div className="text-center mb-8">
            <h3 className="self-stretch text-center justify-start text-amber-100 text-md md:text-2xl font-bold font-timonela-title">
              {currentQuestion.question}
            </h3>
          </div>

          {/* Campo de respuesta */}
          <div className="space-y-4">
            <Textarea
              placeholder="Escribe tu respuesta"
              className="font-inter min-h-[200px] resize-none focus:ring-blue-500 focus:border-blue-500 border-2 text-base text-amber-100"
              value={getCurrentAnswer()}
              onChange={handleInputChange}
            />
            {/* Contador de caracteres y validación */}
            <div className="flex justify-between items-center text-sm">
              {(() => {
                const answer = getCurrentAnswer();
                const hasMinCharsRestriction =
                  currentQuestion?.configuration?.min_chars !== undefined;
                const hasMaxCharsRestriction =
                  currentQuestion?.configuration?.max_chars !== undefined;

                // Sin restricciones: solo validar que no esté vacío
                if (!hasMinCharsRestriction && !hasMaxCharsRestriction) {
                  return (
                    <>
                      <div
                        className={
                          answer.trim().length > 0
                            ? "text-green-600"
                            : "text-gray-500"
                        }
                      >
                        {answer.trim().length > 0 ? (
                          <span>✅ Respuesta válida</span>
                        ) : (
                          <span>✍️ Escribe tu respuesta</span>
                        )}
                      </div>
                      <div className="font-mono text-amber-100">
                        {answer.length} caracteres
                      </div>
                    </>
                  );
                }

                // Con restricciones
                const needsMoreChars =
                  hasMinCharsRestriction && answer.length < minChars;
                const tooManyChars =
                  hasMaxCharsRestriction && answer.length > maxChars;

                return (
                  <>
                    <div
                      className={`${
                        needsMoreChars ? "text-red-500" : "text-green-600"
                      }`}
                    >
                      {needsMoreChars ? (
                        <span>
                          ✍️ Escribe al menos {minChars - answer.length}{" "}
                          caracteres más
                        </span>
                      ) : (
                        <span>✅ Respuesta válida</span>
                      )}
                    </div>

                    <div
                      className={`font-mono ${
                        needsMoreChars
                          ? "text-red-500"
                          : tooManyChars
                          ? "text-orange-500"
                          : "text-gray-500"
                      }`}
                    >
                      {hasMaxCharsRestriction ? (
                        <span>
                          {answer.length}/{maxChars}
                        </span>
                      ) : (
                        <span>{answer.length} caracteres</span>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
        {/* Botón fijo en la parte inferior */}
        <div className="flex-shrink-0 p-8 pt-4 border-t border-gray-200">
          <div className="flex justify-center">
            <Button
              onClick={
                currentQuestionIndex < totalQuestions - 1
                  ? handleNext
                  : handleSubmit
              }
              disabled={!isCurrentAnswerValid() || isSubmitting}
              variant={"primary"}
            >
              {isSubmitting ? (
                <>Enviando...</>
              ) : (
                <>
                  {currentQuestionIndex < totalQuestions - 1
                    ? "Siguiente"
                    : "Enviar"}
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
