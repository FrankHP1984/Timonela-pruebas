import React from "react";
import { Dialog, DialogContent } from "./dialog";
import { SoundButton } from "./SoundButton";
import { Textarea } from "./textarea";

interface QuestionAfterChallengeModal {
  show: boolean;
  onSend: (text: string) => void;
}

const QuestionAfterChallengeModal: React.FC<QuestionAfterChallengeModal> = ({
  show,
  onSend,
}) => {
  const [answer, setAnswer] = React.useState("");
  const minChars = 25;
  const isTooShort = answer.trim().length < minChars;
  return (
    <Dialog open={show} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md overflow-y-auto">
        <div className="flex flex-col items-center gap-6 py-6">
          {/* Título */}
          <div className="text-center">
            <h2
              style={{ WebkitTextStroke: "1px #000" }}
              className="text-2xl font-bold text-white font-timonela-title [text-shadow:_4px_4px_0px_rgb(0_0_0_/_1.00)]"
            >
              Contesta a las siguientes preguntas
            </h2>
          </div>{" "}
          {/* Ícono de doblones */}
          {/* Descripción */}
          <div className="flex flex-col w-full text-justify">
            <p className="text-gray-600 mb-2 font-timonela-title font-bold text-md">
              ¿Cuál es tu experiencia con el tema tratado en este reto?{" "}
            </p>
            <p className="text-gray-600 mb-2 font-timonela-title font-bold text-md">
              ¿Qué opinión te merece la situación o problema que se ha
              planteado?
            </p>
            <p className="text-gray-600 mb-2 font-timonela-title font-bold text-md">
              ¿Qué consejo darías a un compañero que vaya a enfrentarse a este
              reto?
            </p>
          </div>
          <Textarea
            className="border rounded resize-y max-h-64"
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            minLength={minChars}
          />
          {isTooShort && (
            <p className="text-sm text-gray-500">
              Escribe al menos {minChars} caracteres.
            </p>
          )}
          {/* Botón Recoger */}
          <SoundButton
            onClick={() => {
              onSend(answer);
              setAnswer("");
            }}
            disabled={isTooShort}
            variant={"primary"}
            soundType="primary"
            soundVolume={0.8}
          >
            Enviar respuesta
          </SoundButton>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QuestionAfterChallengeModal;
