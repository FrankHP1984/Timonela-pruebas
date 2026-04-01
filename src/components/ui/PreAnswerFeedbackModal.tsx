import React from "react";
import { Dialog, DialogContent } from "./dialog";
import { SoundButton } from "./SoundButton";

interface PreAnswerFeedbackModalProps {
  show: boolean;
  feedbackText: string | null; // null = cargando
  onClose: () => void;
}

const PreAnswerFeedbackModal: React.FC<PreAnswerFeedbackModalProps> = ({
  show,
  feedbackText,
  onClose,
}) => {
  return (
    <Dialog open={show} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-lg">
        <div className="flex flex-col items-center gap-6 py-6">
          <div className="text-center">
            <h2
              style={{ WebkitTextStroke: "1px #000" }}
              className="text-3xl font-bold text-white font-timonela-title [text-shadow:_4px_4px_0px_rgb(0_0_0_/_1.00)]"
            >
              Reto fallido
            </h2>
          </div>

          <div className="w-full text-center min-h-[120px] flex items-center justify-center">
            {feedbackText === null ? (
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-white/30 border-t-white rounded-full animate-spin" />
                <p className="text-gray-400 font-timonela-title text-sm">
                  Analizando respuestas...
                </p>
              </div>
            ) : (
              <p className="text-gray-600 font-timonela-title text-md leading-relaxed text-left">
                {feedbackText}
              </p>
            )}
          </div>

          <SoundButton
            onClick={onClose}
            disabled={feedbackText === null}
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
