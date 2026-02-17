import { useState, useEffect, useRef } from "react";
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
import ReflectionFeedbackModal from "../ui/ReflectionFeedbackModal";
import { ReflectionFeedbackService } from "@/services/reflection-feedback.service";
import { analyzeTextModeration, TextModerationResult } from "@/utils/text-moderation";

type PendingAction = "next" | "submit" | null;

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
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackTitle, setFeedbackTitle] = useState("");
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackSuggestion, setFeedbackSuggestion] = useState<string | undefined>(
    undefined
  );
  const [feedbackWarning, setFeedbackWarning] = useState<string | undefined>(
    undefined
  );

  const moderationSnapshotRef = useRef<Record<string, TextModerationResult>>({});

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex] || null;
  const minChars = currentQuestion?.configuration?.min_chars || 0;
  const maxChars = currentQuestion?.configuration?.max_chars || 10000;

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

    if (!hasMinCharsRestriction && !hasMaxCharsRestriction) {
      return answer.trim().length > 0;
    }

    const meetsMinRequirement =
      !hasMinCharsRestriction || answer.length >= minChars;
    const meetsMaxRequirement =
      !hasMaxCharsRestriction || answer.length <= maxChars;

    return meetsMinRequirement && meetsMaxRequirement;
  };

  const getCurrentAnswer = () => {
    return currentQuestion ? answers[currentQuestion.id] || "" : "";
  };

  const goToNextQuestion = () => {
    if (currentQuestionIndex < totalQuestions - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      if (onProgress) {
        const newProgress =
          ((currentQuestionIndex + 1) / totalQuestions) * 75 + 25;
        onProgress(newProgress);
      }
    }
  };

  const finalizeReflection = async (
    moderationData: Record<string, TextModerationResult>
  ) => {
    if (onProgress) onProgress(100);

    const answersArray = questions.map((question) => {
      const answerText = answers[question.id] || "";
      const moderation =
        moderationData[question.id] || analyzeTextModeration(answerText);

      return {
        questionId: question.id,
        answerText,
        text: answerText,
        isCorrect: !moderation.hasProhibitedContent,
        answerData: {
          question_type: "open_text",
          character_count: answerText.length,
          min_chars: question.configuration?.min_chars || 0,
          max_chars: question.configuration?.max_chars || 10000,
          moderation: {
            has_prohibited_content: moderation.hasProhibitedContent,
            categories: moderation.categories,
            matches: moderation.matches,
          },
        },
      };
    });

    const hasProhibitedContent = Object.values(moderationData).some(
      (item) => item.hasProhibitedContent
    );
    const totalReward = challenge.reward_amount || 20;

    const results: MechanicResults = {
      challengeId: challenge.id,
      mechanicType: "reflection",
      answers: answersArray,
      score: hasProhibitedContent ? -1 : 1,
      totalQuestions,
      timeSpent: 0,
      rewardEarned: hasProhibitedContent ? 0 : totalReward,
    };

    setTimeout(() => {
      setIsSubmitting(false);
      onComplete(results);
    }, 500);
  };

  const handleFeedbackContinue = () => {
    setFeedbackModalOpen(false);
    if (pendingAction === "next") {
      setPendingAction(null);
      setIsSubmitting(false);
      goToNextQuestion();
      return;
    }

    if (pendingAction === "submit") {
      setPendingAction(null);
      finalizeReflection(moderationSnapshotRef.current);
      return;
    }

    setIsSubmitting(false);
  };

  const handlePrimaryAction = async () => {
    if (!currentQuestion || isSubmitting || !isCurrentAnswerValid()) return;

    setIsSubmitting(true);
    const answerText = getCurrentAnswer();
    const moderation = analyzeTextModeration(answerText);
    moderationSnapshotRef.current = {
      ...moderationSnapshotRef.current,
      [currentQuestion.id]: moderation,
    };

    const isLastQuestion = currentQuestionIndex >= totalQuestions - 1;
    setPendingAction(isLastQuestion ? "submit" : "next");

    if (moderation.hasProhibitedContent) {
      setFeedbackTitle("Revisa Tu Respuesta");
      setFeedbackText(
        "Hemos detectado lenguaje ofensivo o discriminatorio. Reformula tu respuesta usando lenguaje respetuoso."
      );
      setFeedbackSuggestion(
        "Si mantienes ese contenido, la puntuación de reflexión será negativa. Si no aplica puntuación, quedará en 0."
      );
      setFeedbackWarning(
        `Categorías detectadas: ${moderation.categories.join(", ")}`
      );
      setFeedbackModalOpen(true);
      return;
    }

    try {
      const feedback = await ReflectionFeedbackService.getFeedback({
        challenge_id: challenge.id,
        question_id: currentQuestion.id,
        answer_text: answerText,
      });

      setFeedbackTitle(feedback.data.title || "Feedback IA");
      setFeedbackText(feedback.data.feedback || "Buen trabajo, sigue así.");
      setFeedbackSuggestion(feedback.data.suggestion);
      setFeedbackWarning(undefined);
    } catch (error) {
      console.error("Error getting reflection feedback:", error);
      setFeedbackTitle("Feedback");
      setFeedbackText(
        "Buena reflexión. Intenta concretar una acción práctica que puedas aplicar hoy."
      );
      setFeedbackSuggestion(
        "Estructura tu respuesta en: idea principal, motivo y acción."
      );
      setFeedbackWarning(undefined);
    }

    setFeedbackModalOpen(true);
  };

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
    <>
      <div className=" w-full flex items-center justify-center p-4 h-full  overflow-y-auto">
        <Card className="bg-black/30 backdrop-blur-xs rounded-2xl shadow-2xl max-w-4xl w-full h-full flex flex-col">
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

          <div className="flex-1 overflow-y-auto p-8 py-6 space-y-6">
            <div className="text-center mb-8">
              <h3 className="self-stretch text-center justify-start text-amber-100 text-md md:text-2xl font-bold font-timonela-title">
                {currentQuestion.question}
              </h3>
            </div>

            <div className="space-y-4">
              <Textarea
                placeholder="Escribe tu respuesta"
                className="font-inter min-h-[200px] resize-none focus:ring-blue-500 focus:border-blue-500 border-2 text-base text-amber-100"
                value={getCurrentAnswer()}
                onChange={handleInputChange}
              />
              <div className="flex justify-between items-center text-sm">
                {(() => {
                  const answer = getCurrentAnswer();
                  const hasMinCharsRestriction =
                    currentQuestion?.configuration?.min_chars !== undefined;
                  const hasMaxCharsRestriction =
                    currentQuestion?.configuration?.max_chars !== undefined;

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

          <div className="flex-shrink-0 p-8 pt-4 border-t border-gray-200">
            <div className="flex justify-center">
              <Button
                onClick={handlePrimaryAction}
                disabled={!isCurrentAnswerValid() || isSubmitting}
                variant={"primary"}
              >
                {isSubmitting ? (
                  <>Procesando...</>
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

      <ReflectionFeedbackModal
        open={feedbackModalOpen}
        title={feedbackTitle}
        feedback={feedbackText}
        suggestion={feedbackSuggestion}
        warning={feedbackWarning}
        onContinue={handleFeedbackContinue}
      />
    </>
  );
}
