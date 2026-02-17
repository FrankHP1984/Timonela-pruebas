import React from "react";
import { Dialog, DialogContent } from "./dialog";
import { SoundButton } from "./SoundButton";

interface ReflectionFeedbackModalProps {
  open: boolean;
  title: string;
  feedback: string;
  suggestion?: string;
  warning?: string;
  onContinue: () => void;
}

export default function ReflectionFeedbackModal({
  open,
  title,
  feedback,
  suggestion,
  warning,
  onContinue,
}: ReflectionFeedbackModalProps) {
  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-2xl max-h-[90svh] overflow-y-auto">
        <div className="flex flex-col gap-4 py-2">
          <h3 className="text-2xl font-bold font-timonela-title text-indigo-800">
            {title}
          </h3>
          {warning ? (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-red-700 text-sm">
              {warning}
            </div>
          ) : null}
          <p className="text-gray-700 leading-relaxed">{feedback}</p>
          {suggestion ? (
            <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-blue-800 text-sm">
              {suggestion}
            </div>
          ) : null}
          <div className="flex justify-end pt-2">
            <SoundButton onClick={onContinue} variant="primary" soundType="primary">
              Continuar
            </SoundButton>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
