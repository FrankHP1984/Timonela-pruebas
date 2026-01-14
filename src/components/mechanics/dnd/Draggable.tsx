import { useDraggable } from "@dnd-kit/core";

interface DraggableProps {
  item: {
    id: string;
    content?: string;
    imageUrl?: string;
    alignment?: string;
  };
  isDragging: boolean;
  compact?: boolean;
}

export const Draggable = ({ item, isDragging, compact }: DraggableProps) => {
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
      className={`cursor-move hover:scale-[1.02] flex flex-col justify-center items-center gap-2 w-full max-w-sm rounded-xl border border-white/20 bg-white/10 text-center shadow-lg backdrop-blur-sm transition-transform ${
        compact ? "px-3 py-2 md:px-4 md:py-2" : "px-4 py-3"
      } ${item.alignment}`}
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
          className={`object-cover transition-all duration-700 animate-[pulse_2.5s_ease-in-out_infinite] ${
            compact ? "h-10 w-10 md:h-16 md:w-16" : "h-12 w-12 md:h-20 md:w-20"
          }`}
        />
      )}
      <span
        className={`font-bold font-timonela-title text-white break-words leading-snug hover:filter hover:drop-shadow-[0_0_6px_#fde68a] ${
          compact ? "text-base md:text-2xl" : "text-base md:text-xl md:text-3xl"
        }`}
        style={{ WebkitTextStroke: "1px black" }}
      >
        {item.content || "Elemento"}
      </span>
    </div>
  );
};
