import React from "react";
import { Dialog, DialogContent } from "./dialog";
import { SoundButton } from "./SoundButton";

interface FeedbackModalProps {
  show: boolean;
  onClose: () => void;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ show, onClose }) => {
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

          {/* Contenido placeholder */}
          <div className="text-center">
            <p className="text-gray-600 font-timonela-title font-bold text-lg">
              Aquí aparecerán las pistas generadas por IA
            </p>
          </div>

          {/* Botón para continuar */}
          <SoundButton
            onClick={onClose}
            variant="default"
            soundType="primary"
            soundVolume={0.8}
          >
            Entendido
          </SoundButton>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FeedbackModal;
