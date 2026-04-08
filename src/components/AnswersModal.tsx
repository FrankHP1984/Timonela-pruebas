import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { toast } from "sonner";

import { gameContentService } from "@/services/game-content.service";
import { Separator } from "@radix-ui/react-select";

const CREW_PSEUDONYMS = [
  "Capitán",
  "Contramaestre",
  "Timonel",
  "Vigía",
  "Cartógrafo",
  "Maquinista",
  "Guardiamarina",
  "Grumete"
];

interface AnswersModalProps {
  isOpen: boolean;
  onClose: () => void;
  challengeId: string;
  userId: string;
}

const AnswersModal: React.FC<AnswersModalProps> = ({
  isOpen,
  onClose,
  challengeId,
  userId,
}) => {
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<
    { answer: string; challengeName: string; isOwnAnswer: boolean }[]
  >([]);
  const [shuffledPseudonyms, setShuffledPseudonyms] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadAnswers();
      // Aleatorizar pseudónimos solo cuando se abre el modal por primera vez
      if (shuffledPseudonyms.length === 0) {
        const shuffled = [...CREW_PSEUDONYMS].sort(() => Math.random() - 0.5);
        setShuffledPseudonyms(shuffled);
      }
    }
  }, [isOpen, challengeId, userId]);

  const loadAnswers = async () => {
    setLoading(true);
    try {
      const content = await gameContentService.getAnswersChallenge(
        challengeId,
        userId
      );

      setAnswers(content.data || []);
    } catch (error) {
      console.error("Error loading chatbox content:", error);
      toast.error("Error al cargar el contenido de ayuda");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;
  const challengeName = answers.length > 0 ? answers[0].challengeName : "Reto";
  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/70" onClick={onClose} />
      <div className="fixed bottom-4 mx-0 md:mx-2 w-full max-w-3xl rigth-0 md:right-4 z-60">
        <div className="px-4 py-2 bg-white rounded-lg shadow-2xl border border-gray-200  max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex-1">
            <h3 className="flex justify-between font-semibold text-md text-muted-foreground ">
              Respuestas al reto
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="text-black hover:bg-white/20 py-1 h-auto cursor-pointer"
              >
                <X className="h-4 w-4" />
              </Button>
            </h3>
            <p className="text-sm">{challengeName}</p>
          </div>
          <Separator className="my-2 border border-neutrarl-600" />
          {answers.length === 0 && (
            <h3 className=" justify-center flex justify-between font-semibold text-md text-muted-foreground ">
              Aún no hay respuestas
            </h3>
          )}
          <ul className=" overflow-y-auto">
            {answers.map((value, index) => {
              const pseudonym = value.isOwnAnswer 
                ? "Tú" 
                : (shuffledPseudonyms.length > 0 
                    ? shuffledPseudonyms[index % shuffledPseudonyms.length]
                    : CREW_PSEUDONYMS[index % CREW_PSEUDONYMS.length]);
              
              return (
                <li
                  className={`${
                    value.isOwnAnswer 
                      ? "bg-blue-50 border-l-4 border-blue-500 dark:bg-blue-900/20 dark:border-blue-400" 
                      : "odd:bg-white even:bg-gray-50 dark:odd:bg-gray-900/50 dark:even:bg-gray-950"
                  } p-2`}
                  key={`${value.answer}-${index}`}
                >
                  <p className={`text-sm font-medium ${
                    value.isOwnAnswer 
                      ? "text-blue-700 dark:text-blue-300" 
                      : "text-gray-900 dark:text-white"
                  }`}>
                    {pseudonym} {value.isOwnAnswer ? "(Tu respuesta)" : `(Respuesta ${index + 1})`}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {value.answer}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {/* <div className="fixed inset-0 z-40 bg-black/10" onClick={onClose} />


      <div className="fixed bottom-4 right-4 z-50">
        <div className="bg-white rounded-lg shadow-2xl border border-gray-200 w-80 max-h-[70vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300">

          <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-t-lg">
            <img
              src="/characters/timonelaProfile.png"
              alt="Timonela"
              className="w-10 h-10 rounded-full border-2 border-white object-cover"
              onError={(e) => {
                // Fallback si no encuentra la imagen
                e.currentTarget.src = "/logo/logo.png";
              }}
            />
            <div className="flex-1">
              <h3 className="font-semibold text-sm">Timonela</h3>
              <p className="text-xs opacity-90">● Online</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="text-white hover:bg-white/20 p-1 h-auto"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            {answers.map((value) => {
              return <div>{value.answer}</div>;
            })}
          </div>
        </div>
      </div> */}
    </>
  );
};

export default AnswersModal;
