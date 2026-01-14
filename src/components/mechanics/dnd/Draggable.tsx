import { useDraggable } from "@dnd-kit/core";

export const Draggable = ({ item, isDragging }) => {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: item.id,
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`cursor-move hover:scale-[1.02] flex flex-col justify-center items-center gap-2 w-full max-w-sm rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-center shadow-lg backdrop-blur-sm transition-transform ${item.alignment}`}
      style={{
        ...style,
        touchAction: "none",
        userSelect: "none",
        opacity: isDragging ? 0 : 1,
      }}
    >
      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt={item.content || "Elemento"}
          className="h-12 w-12 md:h-20 md:w-20 object-cover transition-all duration-700 animate-[pulse_2.5s_ease-in-out_infinite]"
        />
      )}
      <span
        className="font-bold font-timonela-title text-white text-base md:text-xl md:text-3xl break-words leading-snug hover:filter hover:drop-shadow-[0_0_6px_#fde68a]"
        style={{ WebkitTextStroke: "1px black" }}
      >
        {item.content || "Elemento"}
      </span>
    </div>
  );
};
