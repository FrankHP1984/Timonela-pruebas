import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "./dialog";
import { Button } from "./button";
import { XCircle, Loader2 } from "lucide-react";

interface FailedAnswerFeedbackModalProps {
  show: boolean;
  failedCount: number;
  totalQuestions: number;
  onClose: () => void;
  feedback?: string;
  isLoading?: boolean;
}

export default function FailedAnswerFeedbackModal({
  show,
  failedCount,
  totalQuestions,
  onClose,
  feedback,
  isLoading = false,
}: FailedAnswerFeedbackModalProps) {
  const [canClose, setCanClose] = useState(false);

  // Permitir cerrar solo cuando el feedback esté listo (o haya fallado)
  useEffect(() => {
    if (show && !isLoading && feedback) {
      setCanClose(true);
    } else if (show) {
      setCanClose(false);
    }
  }, [show, isLoading, feedback]);

  const handleClose = () => {
    if (canClose) {
      onClose();
    }
  };

  return (
    <Dialog open={show} onOpenChange={canClose ? onClose : undefined}>
      <DialogContent className="max-w-md bg-white/95 backdrop-blur-sm">
        <DialogHeader>
          <DialogTitle className="text-red-600 flex items-center gap-2 font-timonela-title text-2xl">
            <XCircle className="w-6 h-6" />
            Reto no superado
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <p className="text-sm text-gray-600 font-timonela-body">
            Has fallado <span className="font-bold text-red-600">{failedCount}</span> de{" "}
            <span className="font-bold">{totalQuestions}</span> preguntas.
          </p>

          {isLoading ? (
            <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span className="text-sm text-blue-700 font-timonela-body">
                Generando pistas...
              </span>
            </div>
          ) : feedback ? (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-r-lg">
              <p className="text-sm text-gray-700 font-timonela-body leading-relaxed">
                {feedback}
              </p>
            </div>
          ) : (
            <div className="bg-gray-50 border-l-4 border-gray-400 p-4 rounded-r-lg">
              <p className="text-sm text-gray-600 font-timonela-body">
                Revisa las preguntas marcadas. Presta atención a los detalles clave.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            onClick={handleClose}
            disabled={!canClose}
            className="w-full font-timonela-title"
          >
            {canClose ? "Entendido, intentar de nuevo" : "Cargando..."}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
