import { useDroppable } from "@dnd-kit/core";

export const Droppable = ({ target }) => {
  const { setNodeRef, isOver } = useDroppable({ id: target.id });
  return (
    <div
      className={`flex flex-col items-center justify-center transition-all max-w-full md:max-w-4/5 ${target.alignment} `}
      ref={setNodeRef}
      key={target.id}
      style={{
        background: isOver ? "#9ae5ab20" : "transparent",
        /*border: "2px dashed gray", */
        position: "absolute",
        padding: "3px",
        borderRadius: "3px",
        left: `${target.position.x}%`,
        bottom: `${target.position.y}%`,
      }}
    >
      <div className="text-center font-medium mb-2 flex flex-col items-center gap-2">
        {target.imageUrl && (
          <img
            src={target.imageUrl}
            alt={target.label || "Zona de destino"}
            className="w-10 md:w-20 h-10 md:h-20 object-cover  transition-all  animate-[pulse_2.5s_ease-in-out_infinite]"
          />
        )}
        {target.label && (
          <span
            className="font-bold font-timonela-title text-white text-md md:text-xl md:text-3xl   hover:filter animate-[glow-pulse_3s_ease-in-out_infinite]"
            style={{ WebkitTextStroke: "1px black" }} // Contorno de texto para mejor visibilidad
          >
            {target.label}
          </span>
        )}
        {!target.label && !target.imageUrl && (
          <span
            className="font-bold font-timonela-title text-white text-md md:text-xl md:text-3xl  hover:filter animate-[glow-pulse_3s_ease-in-out_infinite]"
            style={{ WebkitTextStroke: "1px black" }} // Contorno de texto para mejor visibilidad
          >
            Zona
          </span>
        )}
      </div>
    </div>
  );
};
