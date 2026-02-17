import React from "react";
import { Dialog, DialogContent } from "./dialog";
import { SoundButton } from "./SoundButton";

interface ChallengeCompletedModalProps {
  show: boolean;
  rewardAmount: number;
  onCollect: () => void;
  repeatChallenge: () => void;
  title?: string;
  description?: string;
}

const ChallengeCompletedModal: React.FC<ChallengeCompletedModalProps> = ({
  show,
  rewardAmount,
  onCollect,
  repeatChallenge,
  title = "¡Reto superado!",
  description = "Tu recompensa por la valentía demostrada en este desafío son",
}) => {
  return (
    <Dialog open={show} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md">
        <div className="flex flex-col items-center gap-6 py-6">
          {/* Título */}
          <div className="text-center">
            <h2
              style={{ WebkitTextStroke: "1px #000" }}
              className="text-4xl font-bold text-white font-timonela-title [text-shadow:_4px_4px_0px_rgb(0_0_0_/_1.00)]"
            >
              {title}
            </h2>
          </div>{" "}
          {/* Ícono de doblones */}
          <div className="flex items-center justify-center">
            <div className="relative">
              {rewardAmount > 0 ? (
                <div className="flex items-center justify-center">
                  <div className="relative flex items-center justify-center w-24 h-24">
                    <img
                      src="/games/doblonBig.png"
                      alt="Doblones"
                      className="w-20 h-20 z-10 relative rounded-full"
                      style={{
                        boxShadow: "5px 5px 10px 1px rgba(67, 104, 221, 0.35)",
                      }}
                    />
                    <span
                      style={{
                        WebkitTextStroke: "2px #4368DD",
                      }}
                      className="font-timonela-normal text-white font-normal leading-[96px] text-6xl absolute left-14 top-5 z-20 pointer-events-none"
                    >
                      {rewardAmount}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center">
                  <span className="text-4xl">💪</span>
                </div>
              )}
            </div>
          </div>
          {/* Descripción */}
          <div className="text-center">
            <p className="text-gray-600 mb-2 font-timonela-title font-bold text-lg">
              {description}
            </p>
            {rewardAmount > 0 ? (
              <p className="text-xl font-bold text-yellow-600 font-timonela-title">
                {rewardAmount} doblones
              </p>
            ) : rewardAmount < 0 ? (
              <p className="text-xl font-bold text-red-600 font-timonela-title">
                {rewardAmount} doblones
              </p>
            ) : (
              <p className="text-lg font-bold text-gray-600 font-timonela-title">
                0 doblones
              </p>
            )}
          </div>{" "}
          {/* Botón Recoger */}
          <SoundButton
            onClick={onCollect}
            variant={"default"}
            soundType="primary"
            soundVolume={0.8}
          >
            {rewardAmount !== 0 ? "Recoger" : "Continuar"}
          </SoundButton>
          <SoundButton
            onClick={repeatChallenge}
            variant={"primary"}
            soundType="primary"
            soundVolume={0.8}
          >
            Repetir Reto
          </SoundButton>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ChallengeCompletedModal;
