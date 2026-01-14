import { useDroppable } from "@dnd-kit/core";

interface DroppableProps {
  target: {
    id: string;
    label?: string;
    imageUrl?: string;
    alignment?: string;
  };
  compact?: boolean;
}

export const Droppable = ({ target, compact }: DroppableProps) => {
  const { setNodeRef, isOver } = useDroppable({ id: target.id });
  return (
    <div
      className={`flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/30 bg-white/5 text-center shadow-lg backdrop-blur-sm transition-all ${
        compact
          ? "gap-1 md:gap-2 px-3 py-2 md:px-3 md:py-2 max-w-xs"
          : "gap-2 px-4 py-4 max-w-sm"
      } ${compact ? "" : target.alignment} `}
      ref={setNodeRef}
      key={target.id}
      style={{
        background: isOver ? "#9ae5ab20" : "transparent",
        /*border: "2px dashed gray", */
      }}
    >
      <div className="text-center font-medium mb-2 flex flex-col items-center gap-2">
        {target.imageUrl && (
          <img
            src={target.imageUrl}
            alt={target.label || "Zona de destino"}
            className={`object-cover transition-all animate-[pulse_2.5s_ease-in-out_infinite] ${
              compact ? "h-10 w-10 md:h-14 md:w-14" : "h-12 w-12 md:h-20 md:w-20"
            }`}
          />
        )}
        {target.label && (
          <span
            className={`font-bold font-timonela-title text-white break-words hover:filter animate-[glow-pulse_3s_ease-in-out_infinite] ${
              compact
                ? "text-base md:text-xl leading-tight"
                : "text-base md:text-xl md:text-3xl leading-snug"
            }`}
            style={{ WebkitTextStroke: "1px black" }} // Contorno de texto para mejor visibilidad
          >
            {target.label}
          </span>
        )}
        {!target.label && !target.imageUrl && (
          <span
            className={`font-bold font-timonela-title text-white break-words hover:filter animate-[glow-pulse_3s_ease-in-out_infinite] ${
              compact
                ? "text-base md:text-xl leading-tight"
                : "text-base md:text-xl md:text-3xl leading-snug"
            }`}
            style={{ WebkitTextStroke: "1px black" }} // Contorno de texto para mejor visibilidad
          >
            Zona
          </span>
        )}
      </div>
    </div>
  );
};
