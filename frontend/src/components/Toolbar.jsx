import { Copy, Download, LogOut, Redo2, Shapes, Sparkles, Trash2, Undo2, Users } from "lucide-react";
import { Link } from "react-router-dom";

import Colorpalate from "./Colorpalate";

function Toolbar({
  brushSize = 5,
  onBrushSizeChange,
  selectedColor = "black",
  onColorChange,
  onEraser,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onClear,
  onDownload,
  onOpenRoom,
  onCopyLink,
  onLeaveRoom,
  isInRoom = false,
  roomCount = 0,
  onToggleAI,
  isAIOpen = false,
  magicShapeEnabled = true,
  onToggleMagicShape,
}) {
  return (
    <div className="flex max-w-[calc(100vw-32px)] items-center gap-1.5 overflow-x-auto rounded-[20px] border border-white/80 bg-white/95 px-2.5 py-2 shadow-[0_12px_40px_rgba(99,102,241,0.12)] ring-1 ring-slate-200/50 backdrop-blur-xl scrollbar-none">
      <Link
        to="/"
        title="Back to home"
        className="flex shrink-0 items-center gap-2 rounded-xl px-1.5 py-0.5 transition-colors hover:bg-slate-100/80"
      >
        <div className="brand-mark flex h-8 w-8 items-center justify-center rounded-[10px] text-xs font-bold text-white">
          C
        </div>

        <span className="hidden whitespace-nowrap text-sm font-semibold tracking-tight text-slate-700 md:inline">
          Canvas.io
        </span>
      </Link>

      <div className="mx-0.5 h-7 w-px shrink-0 bg-slate-200/80" />

      <div className="shrink-0">
        <Colorpalate
          selectedColor={selectedColor}
          onColorChange={onColorChange}
          onEraser={onEraser}
        />
      </div>

      <div className="mx-0.5 h-7 w-px shrink-0 bg-slate-200/80" />

      <div className="flex shrink-0 items-center gap-1.5 px-1">
        <input
          type="range"
          min="1"
          max="50"
          value={brushSize}
          onChange={(e) => onBrushSizeChange?.(Number(e.target.value))}
          aria-label="Brush size"
          title="Brush size"
          className="h-1.5 w-16 cursor-pointer appearance-none rounded-full bg-slate-200 accent-indigo-600 sm:w-20"
        />

        <span className="w-5 text-center text-[11px] font-medium text-slate-400">
          {brushSize}
        </span>
      </div>

      <div className="mx-0.5 h-7 w-px shrink-0 bg-slate-200/80" />

      <button
        type="button"
        onClick={onUndo}
        disabled={!canUndo}
        title="Undo (Ctrl+Z)"
        aria-label="Undo"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] transition-all duration-150 active:scale-90 ${
          canUndo
            ? "text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
            : "cursor-not-allowed text-slate-200"
        }`}
      >
        <Undo2 size={16} strokeWidth={1.9} />
      </button>

      <button
        type="button"
        onClick={onRedo}
        disabled={!canRedo}
        title="Redo (Ctrl+Y)"
        aria-label="Redo"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] transition-all duration-150 active:scale-90 ${
          canRedo
            ? "text-slate-500 hover:bg-indigo-50 hover:text-indigo-600"
            : "cursor-not-allowed text-slate-200"
        }`}
      >
        <Redo2 size={16} strokeWidth={1.9} />
      </button>

      <button
        type="button"
        onClick={onClear}
        title="Clear canvas"
        aria-label="Clear canvas"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-slate-400 transition-all duration-150 hover:bg-rose-50 hover:text-rose-500 active:scale-90"
      >
        <Trash2 size={16} strokeWidth={1.8} />
      </button>

      <button
        type="button"
        onClick={onDownload}
        title="Download PNG"
        aria-label="Download PNG"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] text-slate-400 transition-all duration-150 hover:bg-slate-100 hover:text-slate-700 active:scale-90"
      >
        <Download size={16} strokeWidth={1.8} />
      </button>

      <div className="mx-0.5 h-7 w-px shrink-0 bg-slate-200/80" />

      <button
        type="button"
        onClick={onToggleMagicShape}
        title={
          magicShapeEnabled
            ? "Magic Shape Auto-Snap: ON (lines, circles, boxes, triangles)"
            : "Magic Shape Auto-Snap: OFF"
        }
        aria-label="Toggle Magic Shape Auto-Snap"
        className={`flex h-8 shrink-0 items-center gap-1 rounded-[9px] px-2 text-xs font-semibold transition-all duration-150 active:scale-95 ${
          magicShapeEnabled
            ? "bg-violet-100 text-violet-700 ring-1 ring-violet-200/80 hover:bg-violet-200/70"
            : "text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        }`}
      >
        <Shapes size={15} strokeWidth={1.9} />
        <span className="hidden lg:inline">Snap</span>
      </button>

      <button
        type="button"
        onClick={onToggleAI}
        title="Open AI Drawing Coach"
        className={`flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 text-xs font-semibold transition-all duration-150 active:scale-95 ${
          isAIOpen
            ? "bg-gradient-to-r from-fuchsia-500 to-indigo-600 text-white shadow-sm"
            : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
        }`}
      >
        <Sparkles size={14} strokeWidth={2} />
        <span className="hidden sm:inline">AI Coach</span>
      </button>

      <div className="mx-0.5 h-7 w-px shrink-0 bg-slate-200/80" />

      {isInRoom ? (
        <div className="flex shrink-0 items-center gap-1.5">
          {roomCount > 0 && (
            <span
              title={`${roomCount} ${roomCount === 1 ? "person" : "people"} in room`}
              className="hidden items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 sm:inline-flex"
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {roomCount} live
            </span>
          )}

          <button
            type="button"
            onClick={onCopyLink}
            title="Copy room invite link"
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] bg-emerald-600 px-2.5 text-xs font-medium text-white shadow-sm transition-all duration-150 hover:bg-emerald-700 hover:shadow-md active:scale-95 sm:px-3"
          >
            <Copy size={14} strokeWidth={2} />
            <span>Invite</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpenRoom}
          title="Create or join a room"
          className="btn-gradient-primary flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 text-xs font-semibold text-white sm:px-3"
        >
          <Users size={15} strokeWidth={1.8} />
          <span>Room</span>
        </button>
      )}

      <button
        type="button"
        onClick={onLeaveRoom}
        disabled={!isInRoom}
        title={isInRoom ? "Leave room" : "You are not in a room"}
        aria-label="Leave room"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] transition-all duration-150 active:scale-90 ${
          isInRoom
            ? "text-slate-400 hover:bg-rose-50 hover:text-rose-500"
            : "cursor-not-allowed text-slate-200"
        }`}
      >
        <LogOut size={16} strokeWidth={1.8} />
      </button>
    </div>
  );
}

export default Toolbar;
