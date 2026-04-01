import React from "react";
import { Dialog, DialogContent } from "./dialog";
import { SoundButton } from "./SoundButton";

interface PreAnswerFeedbackModalProps {
  show: boolean;
  isCorrect: boolean;
  onClose: () => void;
}

const PreAnswerFeedbackModal: React.FC<PreAnswerFeedbackModalProps> = ({
  show,
  isCorrect,
  onClose,
}) => {
  return (
    <Dialog open={show} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <div className="flex flex-col items-center gap-6 py-6">
          <div className="text-center">
            <h2
              style={{ WebkitTextStroke: "1px #000" }}
              className="text-3xl font-bold text-white font-timonela-title [text-shadow:_4px_4px_0px_rgb(0_0_0_/_1.00)]"
            >
              {isCorrect ? "¡Buen trabajo!" : "Reto fallido"}
            </h2>
          </div>

          <div className="text-center">
            <p className="text-gray-600 font-timonela-title font-bold text-lg">
              esto es tu feedback
            </p>
          </div>

          <SoundButton
            onClick={onClose}
            variant="default"
            soundType="primary"
            soundVolume={0.8}
          >
            Continuar
          </SoundButton>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PreAnswerFeedbackModal;
