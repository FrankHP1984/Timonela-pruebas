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
      className={`flex w-full max-w-sm flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/30 bg-white/5 text-center shadow-lg backdrop-blur-sm transition-all ${
        compact ? "px-3 py-2 md:px-4 md:py-3" : "px-4 py-4"
      } ${target.alignment} `}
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
              compact ? "h-10 w-10 md:h-16 md:w-16" : "h-12 w-12 md:h-20 md:w-20"
            }`}
          />
        )}
        {target.label && (
          <span
            className={`font-bold font-timonela-title text-white break-words leading-snug hover:filter animate-[glow-pulse_3s_ease-in-out_infinite] ${
              compact ? "text-base md:text-2xl" : "text-base md:text-xl md:text-3xl"
            }`}
            style={{ WebkitTextStroke: "1px black" }} // Contorno de texto para mejor visibilidad
          >
            {target.label}
          </span>
        )}
        {!target.label && !target.imageUrl && (
          <span
            className={`font-bold font-timonela-title text-white break-words leading-snug hover:filter animate-[glow-pulse_3s_ease-in-out_infinite] ${
              compact ? "text-base md:text-2xl" : "text-base md:text-xl md:text-3xl"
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
