import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { Separator } from "./separator";
import { useState } from "react";
import { Badge } from "./badge";

interface StepSelectorProps {
  currentStep: number;
  onStepChange: (step: number) => void;
  label?: string;
  loading: boolean;
  challenges: string[];
}

export const StepSelector: React.FC<StepSelectorProps> = ({
  currentStep,
  onStepChange,
  label,
  loading,
  challenges,
}) => {
  const [open, setOpen] = useState(true);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Selector de retos</DialogTitle>
          <DialogDescription>
            <p className="text-muted-foreground">
              Reto actual <Badge variant={"outline"}>{label}</Badge>
            </p>
          </DialogDescription>
        </DialogHeader>
        <Separator />
        <div className="flex flex-col gap-2">
          {challenges.map((challenge, index) => {
            return (
              <button
                key={challenge.name}
                onClick={() => {
                  setOpen(false);
                  onStepChange(index);
                }}
                className={`flex justify-center hover:bg-white hover:text-gray-900 text-white cursor-pointer flex-1 px-4 py-2 rounded-2xl rounded-full transition-all duration-300   ${(() => {
                  if (index < currentStep) return "bg-blue-800";
                  if (index === currentStep) return "bg-violet-400";
                  return "bg-slate-600";
                })()}`}
                aria-label={`${index}`}
              >
                {loading ? (
                  <div class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <p className="text-sm">{challenge.name}</p>
                )}
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>

    /*  <div className="w-full relative z-[49]">
      {label && <div className="text-white text-sm mb-1">{label}</div>}

      <div className="flex gap-2">
        {Array.from({ length: totalSteps }, (_, i) => i).map((step) => (
          <button
            key={step}
            onClick={() => onStepChange(step)}
            className={`flex justify-center hover:bg-white hover:text-gray-900 text-white cursor-pointer flex-1 px-4 py-2 rounded-2xl rounded-full transition-all duration-300   ${(() => {
              if (step < currentStep) return "bg-blue-800";
              if (step === currentStep) return "bg-violet-400";
              return "bg-slate-600";
            })()}`}
            aria-label={`Go to step ${step}`}
          >
            {loading ? (
              <div class="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <p className="hidden md:block mr-2">Reto</p>
                <p>{step + 1}</p>
              </>
            )}
          </button>
        ))}
      </div>
    </div> */
  );
};

export default StepSelector;
