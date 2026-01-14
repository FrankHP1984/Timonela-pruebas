import { useDroppable } from "@dnd-kit/core";

export const Droppable = ({ target }) => {
  const { setNodeRef, isOver } = useDroppable({ id: target.id });
  return (
    <div
      className={`flex w-full max-w-sm flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-white/30 bg-white/5 px-4 py-4 text-center shadow-lg backdrop-blur-sm transition-all ${target.alignment} `}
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
            className="h-12 w-12 md:h-20 md:w-20 object-cover transition-all animate-[pulse_2.5s_ease-in-out_infinite]"
          />
        )}
        {target.label && (
          <span
            className="font-bold font-timonela-title text-white text-base md:text-xl md:text-3xl break-words leading-snug hover:filter animate-[glow-pulse_3s_ease-in-out_infinite]"
            style={{ WebkitTextStroke: "1px black" }} // Contorno de texto para mejor visibilidad
          >
            {target.label}
          </span>
        )}
        {!target.label && !target.imageUrl && (
          <span
            className="font-bold font-timonela-title text-white text-base md:text-xl md:text-3xl break-words leading-snug hover:filter animate-[glow-pulse_3s_ease-in-out_infinite]"
            style={{ WebkitTextStroke: "1px black" }} // Contorno de texto para mejor visibilidad
          >
            Zona
          </span>
        )}
      </div>
    </div>
  );
};
