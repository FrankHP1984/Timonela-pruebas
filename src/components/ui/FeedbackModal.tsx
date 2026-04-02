import React from "react";
import { Dialog, DialogContent } from "./dialog";
import { SoundButton } from "./SoundButton";

interface FeedbackModalProps {
  show: boolean;
  onClose: () => void;
  isLoading: boolean;
  feedback: string | null;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ show, onClose, isLoading, feedback }) => {
  return (
    <Dialog open={show} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <div className="flex flex-col items-center gap-6 py-6">
          {/* Título */}
          <div className="text-center">
            <h2
              style={{ WebkitTextStroke: "1px #000" }}
              className="text-3xl font-bold text-white font-timonela-title [text-shadow:_4px_4px_0px_rgb(0_0_0_/_1.00)]"
            >
              💡 Pistas para mejorar
            </h2>
          </div>

          {/* Contenido */}
          <div className="text-center min-h-[60px] flex items-center justify-center">
            {isLoading ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin" />
                <p className="text-white font-timonela-title font-bold text-base">
                  Generando pistas...
                </p>
              </div>
            ) : (
              <p className="text-white font-timonela-title font-bold text-lg leading-snug">
                {feedback ?? "¡Buen intento! Sigue practicando para mejorar. ¡Tú puedes!"}
              </p>
            )}
          </div>

          {/* Botón para continuar */}
          {!isLoading && (
            <SoundButton
              onClick={onClose}
              variant="default"
              soundType="primary"
              soundVolume={0.8}
            >
              Entendido
            </SoundButton>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FeedbackModal;
