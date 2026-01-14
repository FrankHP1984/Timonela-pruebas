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
      className={`cursor-move hover:scale-[1.02] flex flex-col justify-center items-center w-full rounded-xl border border-white/20 bg-white/10 text-center shadow-lg backdrop-blur-sm transition-transform ${
        compact
          ? "gap-1 md:gap-2 px-3 py-2 md:px-3 md:py-2 max-w-xs"
          : "gap-2 px-4 py-3 max-w-sm"
      } ${compact ? "" : item.alignment}`}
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
            compact ? "h-10 w-10 md:h-14 md:w-14" : "h-12 w-12 md:h-20 md:w-20"
          }`}
        />
      )}
      <span
        className={`font-bold font-timonela-title text-white break-words hover:filter hover:drop-shadow-[0_0_6px_#fde68a] ${
          compact
            ? "text-base md:text-xl leading-tight"
            : "text-base md:text-xl md:text-3xl leading-snug"
        }`}
        style={{ WebkitTextStroke: "1px black" }}
      >
        {item.content || "Elemento"}
      </span>
    </div>
  );
};
