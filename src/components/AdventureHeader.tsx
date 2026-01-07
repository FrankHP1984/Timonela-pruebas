import React from "react";
import DoblonIndicator from "@/components/DoblonIndicator";
import ProgressBar from "@/components/ui/ProgressBar";
import NameBox from "@/components/nameBox";
import { Button } from "@/components/ui/button";
import { CrossIcon, PlaySquareIcon, TextSelect } from "lucide-react";
import { StepSelector } from "./ui/StepSelector";
import { useState } from "react";
import { useEffect } from "react";
import { gameContentService } from "@/services/game-content.service";
import type { Adventure } from "@/types/centers";

interface AdventureHeaderProps {
  studentDoubloons: number;
  sessionTotalDoubloons: number;
  currentChallengeIndex: number;
  challengesLength: number;
  studentName: string;
  profileName: string;
  currentMultimediaResources: any[];
  onShowMultimediaModal: () => void;
  onShowExitConfirmation: () => void;
  onChangeChallenge: (index: number) => void;
  loading: boolean;
  currentChallenge: string;
  adventureSelected: string;
  currentAdventure: Adventure;
}

const AdventureHeader: React.FC<AdventureHeaderProps> = ({
  studentDoubloons,
  sessionTotalDoubloons,
  currentChallengeIndex,
  challengesLength,
  studentName,
  profileName,
  currentMultimediaResources,
  onShowMultimediaModal,
  onShowExitConfirmation,
  onChangeChallenge,
  loading,
  currentChallenge,
  adventureSelected,
  currentAdventure,
}) => {
  const [showStepSelector, setShowStepSelector] = useState(false);
  const [steps, setSteps] = useState([]);
  useEffect(() => {
    const getInfoSteps = async () => {
      const value = await gameContentService.getInfoAdventure(
        adventureSelected
      );
      setSteps(value.data);
    };
    if (adventureSelected) {
      getInfoSteps();
    }
  }, [adventureSelected]);
  return (
    <div className="flex flex-col p-4">
      <header className="h-28 relative z-10 flex justify-between items-center">
        {/* Logo */}
        <div>
          <img src="/logo/logo.png" alt="Timonela" className="w-full" />
        </div>
        {/* Stats + Botón flotante */}
        <div className="flex items-baseline-last space-x-4">
          <DoblonIndicator amount={studentDoubloons + sessionTotalDoubloons} />
          <div className="flex flex-col-reverse items-start mr-28">
            <ProgressBar
              progress={
                challengesLength > 0
                  ? Math.round((currentChallengeIndex / challengesLength) * 100)
                  : 0
              }
            >
              {currentChallengeIndex}/{challengesLength}
            </ProgressBar>
            <div className="rotate-6">
              <NameBox name={studentName || profileName || "Estudiante"} />
            </div>
          </div>
          {/* Botones de acción */}
          <div className="absolute z-[200] left-4 top-1 sm:right-4 sm:left-auto sm:top-auto flex items-center gap-2">
            {/* Botón de recursos multimedia (solo si hay recursos) */}
            {currentMultimediaResources.length > 0 && (
              <Button
                variant="primary"
                onClick={onShowMultimediaModal}
                className="text-white w-12 h-12 ring-2 ring-yellow-300 ring-offset-2 ring-offset-transparent transition-all duration-700 animate-[pulse_2.5s_ease-in-out_infinite] shadow-lg hover:scale-105"
                title="Ver recursos multimedia"
                style={{
                  boxShadow: "0 0 16px 0 #fde68a",
                }}
              >
                <PlaySquareIcon className="w-6! h-6! text-yellow-400! transition-all duration-1000 group-hover:scale-110" />
              </Button>
            )}
            {/* Botón de salir */}
            <Button
              variant="primary"
              onClick={onShowExitConfirmation}
              className="text-white w-12 h-12"
            >
              <CrossIcon className="w-6! h-6! rotate-45" />
            </Button>

            <Button
              variant="primary"
              onClick={() => setShowStepSelector(!showStepSelector)}
              className="text-white w-12 h-12"
            >
              <TextSelect className="w-6! h-6! " />
            </Button>
          </div>
        </div>
      </header>
      {currentAdventure && currentAdventure.name && (
        <>
          <div className="text-center text-white text-xl font-normal font-['Anton'] tracking-wide [text-shadow:_3px_3px_0px_rgb(0_0_0_/_1.00)]">
            {currentAdventure?.name}
          </div>
          <div className="text-center text-white text-sm font-normal font-['Anton'] tracking-wide [text-shadow:_2px_2px_0px_rgb(0_0_0_/_1.00)]">
            {currentChallenge}
          </div>
        </>
      )}
      {showStepSelector && (
        <StepSelector
          label={currentChallenge}
          onStepChange={onChangeChallenge}
          currentStep={currentChallengeIndex}
          loading={loading}
          challenges={steps}
        />
      )}
    </div>
  );
};

export default AdventureHeader;
