import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { AnswersRecommendationsService } from "@/services/answers-recommendations.service";
import { Separator } from "./ui/separator";

interface Props {
  adventureId: string;
  studentId: string;
  onClose?: () => void;
}

export const ResumenIAanswers = ({ adventureId, studentId, onClose }: Props) => {
  const [open, setOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<unknown>();
  useEffect(() => {
    const getAnswers = async () => {
      const answer =
        await AnswersRecommendationsService.getAnswersRecommendations(
          adventureId,
          studentId
        );
      setLoading(false);
      setAnswers(answer);
    };

    getAnswers();
  }, [adventureId, studentId]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen && onClose) {
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Resumen de respuestas</DialogTitle>
          <DialogDescription>
            A continuación, te mostramos un resumen de las respuestas
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <div className="text-sm text-muted-foreground max-h-[70vh] flex overflow-y-auto">
          {loading ? (
            <LoadingIndicator
              isLoading
              loadingText="Cargando resumen"
              color="border-blue-600"
            />
          ) : (
            <div>{answers?.aiRecommendations}</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface LoadingIndicatorProps {
  isLoading: boolean;
  loadingText: string;
  color?: string;
}

function LoadingIndicator({
  isLoading,
  loadingText,
  color = "border-blue-600",
}: LoadingIndicatorProps) {
  if (!isLoading) return null;

  return (
    <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
      <div
        className={`animate-spin rounded-full h-5 w-5 border-b-2 ${color}`}
      ></div>
      <span className="text-sm text-muted-foreground">{loadingText}</span>
    </div>
  );
}
