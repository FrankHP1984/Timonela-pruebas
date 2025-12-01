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
      className={`cursor-move  hover:scale-105   flex flex-col justify-center items-center gap-2 max-w-full md:max-w-4/5 ${item.alignment}`}
      style={{
        ...style,
        touchAction: "none",
        userSelect: "none",
        position: "absolute",
        left: `${item.position.x}%`,
        top: `${item.position.y}%`,
        opacity: isDragging ? 0 : 1,
      }}
    >
      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt={item.content || "Elemento"}
          className="w-10 md:w-20 h-10 md:h-20 object-cover  transition-all duration-700 animate-[pulse_2.5s_ease-in-out_infinite]"
        />
      )}
      <span
        className="font-bold font-timonela-title text-white text-md md:text-xl md:text-3xl hover:filter hover:drop-shadow-[0_0_6px_#fde68a]"
        style={{ WebkitTextStroke: "1px black" }}
      >
        {item.content || "Elemento"}
      </span>
    </div>
  );
};
