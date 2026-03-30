import { useState, useEffect } from "react";
import {
  Challenge,
  ChallengeQuestion,
  AnswerOption,
  MultimediaResource,
} from "../../types/game-content";
import { MechanicResults } from "./MechanicResults";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { Badge } from "../ui/badge";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";
import { Checkbox } from "../ui/checkbox";
import { Label } from "../ui/label";
import { GameContentService } from "../../services/game-content.service";
import { toast } from "sonner";
import MotivationalMessage from "../ui/MotivationalMessage";
import FailedAnswerFeedbackModal from "../ui/FailedAnswerFeedbackModal";

interface QuizMechanicProps {
  challenge: Challenge;
  questions: ChallengeQuestion[];
  multimediaResources?: MultimediaResource[];
  onComplete: (results: MechanicResults) => void;
  onProgress?: (progress: number) => void;
  onOpenMultimediaModal?: () => void;
}

interface QuestionWithOptions extends ChallengeQuestion {
  answer_options?: AnswerOption[];
}

export default function QuizMechanic({
  challenge,
  questions,
  onComplete,
  onProgress,
}: QuizMechanicProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [questionsWithOptions, setQuestionsWithOptions] = useState<
    QuestionWithOptions[]
  >([]);
  const [userAnswers, setUserAnswers] = useState<
    Record<string, string | string[]>
  >({});
  const [selectedAnswer, setSelectedAnswer] = useState<string>("");
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [startTime] = useState(Date.now());
  const [showMotivation, setShowMotivation] = useState(false);
  const [answerChecked, setAnswerChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [motivationText, setMotivationText] = useState("");
  const [isQuizCompleted, setIsQuizCompleted] = useState(false);
  
  // Estados para el modal de feedback de respuestas fallidas
  const [showFailedFeedbackModal, setShowFailedFeedbackModal] = useState(false);
  const [failedFeedback, setFailedFeedback] = useState<string>("");
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(false);
  const [pendingResults, setPendingResults] = useState<MechanicResults | null>(null);

  const gameContentService = new GameContentService();

  useEffect(() => {
    loadQuestionsWithOptions();
  }, [questions]);

  useEffect(() => {
    if (onProgress) {
      const progress = (currentQuestionIndex / questions.length) * 100;
      onProgress(progress);
    }
  }, [currentQuestionIndex, questions.length, onProgress]);

  const loadQuestionsWithOptions = async () => {
    try {
      setIsLoading(true);
      const questionsWithOptionsData: QuestionWithOptions[] = [];

      for (const question of questions) {
        if (question.question_type === "multiple_choice") {
          const optionsResult = await gameContentService.getAnswerOptions(
            question.id
          );
          if (optionsResult.data && !optionsResult.error) {
            questionsWithOptionsData.push({
              ...question,
              answer_options: optionsResult.data.sort(
                (a, b) => (a.order_num || 0) - (b.order_num || 0)
              ),
            });
          } else {
            questionsWithOptionsData.push(question);
          }
        } else {
          questionsWithOptionsData.push(question);
        }
      }

      setQuestionsWithOptions(questionsWithOptionsData);
    } catch (error) {
      console.error("Error loading questions with options:", error);
      toast.error("Error al cargar las preguntas");
    } finally {
      setIsLoading(false);
    }
  };
  const getCurrentQuestion = (): QuestionWithOptions | null => {
    return questionsWithOptions[currentQuestionIndex] || null;
  };

  const handleContinue = () => {
    const currentQuestion = getCurrentQuestion();
    if (!currentQuestion || isQuizCompleted) return;

    const correctOptions =
      currentQuestion.answer_options?.filter((opt) => opt.is_correct) || [];
    const isMultipleCorrect = correctOptions.length > 1;
    const hasSelection = isMultipleCorrect
      ? selectedAnswers.length > 0
      : !!selectedAnswer;
    if (!hasSelection) return;

    if (!answerChecked) {
      let correct = false;
      if (currentQuestion.answer_options) {
        if (isMultipleCorrect) {
          // Validar que el usuario haya seleccionado exactamente todas las correctas y ninguna incorrecta
          const selectedSet = new Set(selectedAnswers);
          const correctSet = new Set(correctOptions.map((opt) => opt.id));
          const incorrectSelected = selectedAnswers.filter(
            (id) => !correctSet.has(id)
          );
          correct =
            incorrectSelected.length === 0 &&
            selectedSet.size === correctSet.size &&
            [...correctSet].every((id) => selectedSet.has(id));
        } else {
          const selectedOption = currentQuestion.answer_options.find(
            (opt) => opt.id === selectedAnswer
          );
          correct = !!selectedOption?.is_correct;
        }
      }
      setIsCorrect(correct);
      setAnswerChecked(true);
      const msg = correct
        ? getRandomMessage(correctMessages)
        : getRandomMessage(incorrectMessages);
      setMotivationText(msg);
      setShowMotivation(true);
      return;
    }

    // Si ya se comprobó, pasar a la siguiente pregunta o finalizar
    setAnswerChecked(false);
    setIsCorrect(null);
    setShowMotivation(false);
    setUserAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: isMultipleCorrect
        ? selectedAnswers
        : selectedAnswer,
    }));
    if (currentQuestionIndex < questionsWithOptions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer("");
      setSelectedAnswers([]);
    } else {
      completeQuiz();
    }
  };
  const completeQuiz = () => {
    setIsQuizCompleted(true);
    console.log("Quiz marked as completed, starting completion process...");

    const timeSpent = Date.now() - startTime;
    const allAnswers = { ...userAnswers };
    const currentQuestion = getCurrentQuestion();
    // Guardar la última respuesta si existe
    if (currentQuestion) {
      const correctOptions =
        currentQuestion.answer_options?.filter((opt) => opt.is_correct) || [];
      const isMultipleCorrect = correctOptions.length > 1;
      if (isMultipleCorrect && selectedAnswers.length > 0) {
        allAnswers[currentQuestion.id] = selectedAnswers;
      } else if (!isMultipleCorrect && selectedAnswer) {
        allAnswers[currentQuestion.id] = selectedAnswer;
      }
    }

    // Calcular score
    let correctAnswers = 0;
    questionsWithOptions.forEach((question) => {
      if (question.answer_options) {
        const correctOptions = question.answer_options.filter(
          (opt) => opt.is_correct
        );
        const isMultipleCorrect = correctOptions.length > 1;
        const userSelected = allAnswers[question.id];
        if (isMultipleCorrect && Array.isArray(userSelected)) {
          const selectedSet = new Set(userSelected);
          const correctSet = new Set(correctOptions.map((opt) => opt.id));
          const incorrectSelected = userSelected.filter(
            (id) => !correctSet.has(id)
          );
          if (
            incorrectSelected.length === 0 &&
            selectedSet.size === correctSet.size &&
            [...correctSet].every((id) => selectedSet.has(id))
          ) {
            correctAnswers++;
          }
        } else if (!isMultipleCorrect && typeof userSelected === "string") {
          const selectedOption = question.answer_options.find(
            (opt) => opt.id === userSelected
          );
          if (selectedOption?.is_correct) {
            correctAnswers++;
          }
        }
      }
    });

    const score = correctAnswers / questionsWithOptions.length;
    const allCorrect = correctAnswers === questionsWithOptions.length;
    const rewardEarned = allCorrect ? challenge.reward_amount || 0 : 0;

    const results: MechanicResults = {
      challengeId: challenge.id,
      mechanicType: "quiz",
      answers: Object.entries(allAnswers).map(([questionId, answerValue]) => {
        const question = questionsWithOptions.find((q) => q.id === questionId);
        const correctOptions =
          question?.answer_options?.filter((opt) => opt.is_correct) || [];
        const isMultipleCorrect = correctOptions.length > 1;
        let selectedTexts: string[] = [];
        if (isMultipleCorrect && Array.isArray(answerValue)) {
          selectedTexts = answerValue.map((id) => {
            const opt = question?.answer_options?.find((o) => o.id === id);
            return opt?.option_text || "";
          });
          const selectedSet = new Set(answerValue);
          const correctSet = new Set(correctOptions.map((opt) => opt.id));
          const incorrectSelected = answerValue.filter(
            (id) => !correctSet.has(id)
          );
          return {
            questionId,
            answerId: answerValue,
            answerText: selectedTexts.join(", "),
            isCorrect:
              incorrectSelected.length === 0 &&
              selectedSet.size === correctSet.size &&
              [...correctSet].every((id) => selectedSet.has(id)),
          };
        } else if (!isMultipleCorrect && typeof answerValue === "string") {
          const selectedOption = question?.answer_options?.find(
            (opt) => opt.id === answerValue
          );
          if (selectedOption) {
            selectedTexts = [selectedOption.option_text ?? ""];
          }
          return {
            questionId,
            answerId: answerValue,
            answerText: selectedTexts.join(", "),
            isCorrect: !!selectedOption?.is_correct,
          };
        }
        return {
          questionId,
          answerId: answerValue,
          answerText: "",
          isCorrect: false,
        };
      }),
      score,
      totalQuestions: questionsWithOptions.length,
      timeSpent: Math.round(timeSpent / 1000),
      rewardEarned,
    };

    console.log("Quiz completion results:", results);
    
    // Si hay respuestas fallidas, mostrar modal de feedback ANTES de onComplete
    if (!allCorrect) {
      const failedCount = questionsWithOptions.length - correctAnswers;
      console.log(`Quiz failed: ${failedCount} incorrect answers. Showing feedback modal...`);
      
      // Guardar resultados para enviar después de cerrar el modal
      setPendingResults(results);
      
      // Mostrar modal inmediatamente
      setShowFailedFeedbackModal(true);
      setIsFeedbackLoading(true);
      
      // Generar feedback con IA
      generateFailedFeedback(results).then((feedback) => {
        setFailedFeedback(feedback);
        setIsFeedbackLoading(false);
      });
      
      // NO llamar a onComplete aquí - se llamará cuando el usuario cierre el modal
      return;
    }
    
    // Si todo correcto, continuar flujo normal
    console.log("Calling onComplete...");
    onComplete(results);
  };
  
  // Función para generar feedback de respuestas fallidas usando IA
  const generateFailedFeedback = async (results: MechanicResults): Promise<string> => {
    try {
      // Extraer preguntas fallidas con contexto
      const failedQuestions = results.answers
        .filter(answer => !answer.isCorrect)
        .map(answer => {
          const question = questionsWithOptions.find(q => q.id === answer.questionId);
          const correctOptions = question?.answer_options?.filter(opt => opt.is_correct) || [];
          const correctAnswer = correctOptions.map(opt => opt.option_text).join(', ');
          
          return {
            question_text: question?.question || 'Pregunta',
            user_answer: answer.answerText || 'Sin respuesta',
            correct_answer: correctAnswer || 'Respuesta correcta'
          };
        });

      // Llamar al servicio de IA (import dinámico para evitar dependencias circulares)
      const { FailedAnswerFeedbackService } = await import("../../services/failed-answer-feedback.service");
      const feedback = await FailedAnswerFeedbackService.generateFeedback(
        challenge.id,
        'quiz',
        failedQuestions,
        questionsWithOptions.length
      );

      return feedback;
    } catch (error) {
      console.error('Error generating feedback:', error);
      // Fallback si todo falla
      const fallbackMessages = [
        "Revisa las preguntas marcadas. Presta atención a los detalles clave.",
        "Algunas respuestas no son correctas. Lee con cuidado cada opción antes de responder.",
      ];
      return fallbackMessages[Math.floor(Math.random() * fallbackMessages.length)];
    }
  };
  
  // Handler para cerrar el modal de feedback y continuar con el flujo
  const handleCloseFeedbackModal = () => {
    setShowFailedFeedbackModal(false);
    
    // Ahora sí llamar a onComplete con los resultados guardados
    if (pendingResults) {
      console.log("Feedback modal closed. Calling onComplete...");
      onComplete(pendingResults);
      setPendingResults(null);
    }
  };
  if (isLoading) {
    return <div className="text-white text-xl">Cargando preguntas...</div>;
  }

  const currentQuestion = getCurrentQuestion();

  if (!currentQuestion) {
    return (
      /*       <MechanicLayout
              challenge={challenge}
              progress={0}
              progressText="Sin preguntas"
              onClose={handleClose}
              onChatOpen={handleChatOpen}
            > */
      <div className="text-center">
        <h3 className="text-xl font-semibold mb-4 text-white">
          No hay preguntas disponibles
        </h3>
        <p className="text-white/80">
          Este reto no tiene preguntas configuradas.
        </p>
      </div>
      /*       </MechanicLayout> */
    );
  }

  // Mensajes motivacionales
  const correctMessages = [
    "¡Sigue así!",
    "¡Excelente!",
    "¡Muy bien!",
    "¡Lo lograste!",
    "¡Genial!",
    "¡Buen trabajo!",
    "¡Vas por buen camino!",
    "¡Eso es!",
  ];
  const incorrectMessages = [
    "¡Por poco!",
    "¡No te rindas!",
    "¡Casi lo tienes!",
    "¡Ánimo!",
    "¡Tú puedes!",
    "¡No pasa nada, sigue adelante!",
  ];

  function getRandomMessage(arr: string[]) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  return (
    <>
      <MotivationalMessage
        text={motivationText}
        show={showMotivation}
        isCorrect={isCorrect ?? false}
      />

      <div className=" w-full flex items-center justify-center p-4 h-full  overflow-y-auto">
        {/* Modal estilo ReflectionMechanic con layout fijo */}
        <Card className="bg-black/30 backdrop-blur-xs rounded-2xl shadow-2xl max-w-4xl w-full h-full flex flex-col">
          {/* Header fijo */}
          <div className="flex-shrink-0 p-8 pb-4">
            <div className="text-left flex gap-2">
              <div className="text-sm text-purple-300 font-medium">
                Pregunta {currentQuestionIndex + 1}/
                {questionsWithOptions.length}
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
          <div className="flex-1 overflow-y-auto p-4 md:p-8 py-2 md:py-6 space-y-6">
            {/* Pregunta actual */}
            <div className="text-center mb-8">
              <h3 className="self-stretch text-center justify-start text-amber-100 text-md md:text-2xl font-bold font-timonela-title">
                {currentQuestion.question}
              </h3>
            </div>

            {/* Opciones de respuesta */}
            {currentQuestion.question_type === "multiple_choice" &&
            currentQuestion.answer_options ? (
              (() => {
                const correctOptions = currentQuestion.answer_options.filter(
                  (opt) => opt.is_correct
                );
                const isMultipleCorrect = correctOptions.length > 1;
                if (isMultipleCorrect) {
                  // Mostrar checkboxes
                  return (
                    <div className="space-y-3 mb-8">
                      {currentQuestion.answer_options.map((option) => (
                        <div key={option.id}>
                          <div
                            className={`flex items-center space-x-3 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                              selectedAnswers.includes(option.id)
                                ? "border-purple-400 bg-purple-50"
                                : "border-gray-200 hover:border-purple-300 hover:bg-purple-50/50"
                            }`}
                            onClick={(e) => {
                              // Evitar duplicación - detener propagación del evento
                              e.preventDefault();
                              if (answerChecked || isQuizCompleted) return;
                              setAnswerChecked(false);
                              setIsCorrect(null);
                              const isChecked = selectedAnswers.includes(
                                option.id
                              );
                              setSelectedAnswers((prev) =>
                                isChecked
                                  ? prev.filter((id) => id !== option.id)
                                  : [...prev, option.id]
                              );
                            }}
                          >
                            <Checkbox
                              checked={selectedAnswers.includes(option.id)}
                              onCheckedChange={() => {
                                // No hacer nada aquí - el onClick del contenedor maneja todo
                              }}
                              id={option.id}
                              disabled={answerChecked || isQuizCompleted}
                            />
                            <Label
                              htmlFor={option.id}
                              className={`flex-1 text-base cursor-pointer leading-relaxed  ${
                                selectedAnswers.includes(option.id)
                                  ? "text-gray-700"
                                  : "text-amber-100"
                              }`}
                            >
                              {option.option_text}
                            </Label>
                            {answerChecked &&
                              selectedAnswers.includes(option.id) && (
                                <span
                                  className={`ml-2 font-bold ${
                                    option.is_correct
                                      ? "text-green-600"
                                      : "text-red-600"
                                  }`}
                                >
                                  {option.is_correct ? "✔" : "✗"}
                                </span>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                } else {
                  // Mostrar radio buttons
                  return (
                    <div className="space-y-3 mb-8">
                      <RadioGroup
                        value={selectedAnswer}
                        onValueChange={(answer) => {
                          if (!isQuizCompleted) {
                            setSelectedAnswer(answer);
                            setAnswerChecked(false);
                            setIsCorrect(null);
                          }
                        }}
                      >
                        {currentQuestion.answer_options.map((option) => (
                          <div key={option.id}>
                            <div
                              className={`flex items-center space-x-3 p-4 rounded-xl border-2 transition-all cursor-pointer ${
                                selectedAnswer === option.id
                                  ? "border-purple-400 bg-purple-50"
                                  : "border-gray-200 hover:border-purple-300 hover:bg-purple-50/50"
                              }`}
                              onClick={() => {
                                if (!answerChecked && !isQuizCompleted) {
                                  setSelectedAnswer(option.id);
                                  setAnswerChecked(false);
                                  setIsCorrect(null);
                                }
                              }}
                            >
                              <RadioGroupItem
                                value={option.id}
                                id={option.id}
                                className="text-purple-600"
                                disabled={answerChecked || isQuizCompleted}
                              />
                              <Label
                                htmlFor={option.id}
                                className={`flex-1 text-base cursor-pointer leading-relaxed  ${
                                  selectedAnswer === option.id
                                    ? "text-gray-700"
                                    : "text-amber-100"
                                }`}
                              >
                                {option.option_text}
                              </Label>
                              {answerChecked &&
                                selectedAnswer === option.id && (
                                  <span
                                    className={`ml-2 font-bold ${
                                      isCorrect
                                        ? "text-green-600"
                                        : "text-red-600"
                                    }`}
                                  >
                                    {isCorrect ? "✔" : "✗"}
                                  </span>
                                )}
                            </div>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>
                  );
                }
              })()
            ) : (
              <div className="text-center py-8 text-gray-500 mb-8">
                <p>
                  Tipo de pregunta no soportado: {currentQuestion.question_type}
                </p>
              </div>
            )}

            {/* Botón continuar */}
            <div className="flex-shrink-0 p-8 pt-4 border-t border-gray-200">
              <div className="flex justify-center">
                <Button
                  onClick={handleContinue}
                  disabled={(() => {
                    const correctOptions =
                      currentQuestion.answer_options?.filter(
                        (opt) => opt.is_correct
                      ) || [];
                    const isMultipleCorrect = correctOptions.length > 1;
                    return (
                      isQuizCompleted ||
                      (isMultipleCorrect
                        ? selectedAnswers.length === 0
                        : !selectedAnswer)
                    );
                  })()}
                  variant={"primary"}
                >
                  {isQuizCompleted
                    ? "Finalizando..."
                    : answerChecked
                    ? currentQuestionIndex < questionsWithOptions.length - 1
                      ? "Siguiente pregunta"
                      : "Finalizar"
                    : "Comprobar"}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
      
      {/* Modal de feedback para respuestas fallidas */}
      <FailedAnswerFeedbackModal
        show={showFailedFeedbackModal}
        failedCount={questionsWithOptions.length - (pendingResults?.answers.filter(a => a.isCorrect).length || 0)}
        totalQuestions={questionsWithOptions.length}
        feedback={failedFeedback}
        isLoading={isFeedbackLoading}
        onClose={handleCloseFeedbackModal}
      />
    </>
  );
}
