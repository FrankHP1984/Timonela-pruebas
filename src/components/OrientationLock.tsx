import { ReactNode, useEffect, useMemo, useState } from "react";

interface OrientationLockProps {
  children: ReactNode;
}

function getIsMobileLike(): boolean {
  if (typeof window === "undefined") return false;

  const hasCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const isSmallScreen = window.matchMedia("(max-width: 1024px)").matches;
  return hasCoarsePointer || isSmallScreen;
}

function getIsPortrait(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(orientation: portrait)").matches;
}

export function OrientationLock({ children }: OrientationLockProps) {
  const [isMobileLike, setIsMobileLike] = useState(getIsMobileLike);
  const [isPortrait, setIsPortrait] = useState(getIsPortrait);

  useEffect(() => {
    const update = () => {
      setIsMobileLike(getIsMobileLike());
      setIsPortrait(getIsPortrait());
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);

    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  const isBlocked = useMemo(() => isMobileLike && isPortrait, [isMobileLike, isPortrait]);

  useEffect(() => {
    if (!isBlocked) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isBlocked]);

  if (!isBlocked) {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 z-[9999] bg-black text-white flex items-center justify-center p-6">
      <div className="max-w-md text-center space-y-4">
        <h2 className="text-2xl font-bold font-timonela-title">Modo horizontal obligatorio</h2>
        <p className="text-white/90">
          Para jugar, gira el dispositivo a horizontal. El modo vertical está deshabilitado.
        </p>
      </div>
    </div>
  );
}

