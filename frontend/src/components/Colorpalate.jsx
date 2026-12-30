import { Eraser } from "lucide-react";
import { useState } from "react";

function Colorpalate({
  selectedColor: selectedColorProp,
  onColorChange,
  onEraser,
}) {
  const [internalColor, setInternalColor] = useState("black");

  const selectedColor =
    selectedColorProp !== undefined ? selectedColorProp : internalColor;

  const colors = [
    {
      name: "green",
      className: "bg-green-500",
    },
    {
      name: "yellow",
      className: "bg-yellow-400",
    },
    {
      name: "black",
      className: "bg-black",
    },
    {
      name: "red",
      className: "bg-red-500",
    },
    {
      name: "blue",
      className: "bg-blue-500",
    },
    {
      name: "pink",
      className: "bg-pink-400",
    },
    {
      name: "orange",
      className: "bg-orange-500",
    },
  ];

  const handleColorChange = (color) => {
    setInternalColor(color);

    if (onColorChange) {
      onColorChange(color);
    }
  };

  const handleEraser = () => {
    setInternalColor("white");

    if (onColorChange) {
      onColorChange("white");
    }

    if (onEraser) {
      onEraser();
    }
  };

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2">
        {colors.map((color) => {
          const isSelected = selectedColor === color.name;

          return (
            <button
              key={color.name}
              type="button"
              id={color.name}
              title={`Select ${color.name}`}
              aria-label={`Select ${color.name}`}
              onClick={() => handleColorChange(color.name)}
              className={`
                ${color.className}
                h-7
                w-7
                shrink-0
                rounded-full
                border
                border-white
                shadow-sm
                transition-transform
                duration-150
                hover:scale-105
                active:scale-95
                ${isSelected ? "ring-2 ring-slate-700 ring-offset-1" : ""}
              `}
            />
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleEraser}
        title="Eraser"
        aria-label="Eraser"
        className={`
          ml-0.5
          flex
          h-8
          w-8
          shrink-0
          items-center
          justify-center
          rounded-[9px]
          transition-all
          duration-150
          active:scale-90
          ${
            selectedColor === "white"
              ? "bg-slate-100 text-slate-800 ring-1 ring-slate-300"
              : "text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          }
        `}
      >
        <Eraser size={16} strokeWidth={1.8} />
      </button>
    </div>
  );
}

export default Colorpalate;
