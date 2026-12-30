import { useState } from "react";
import { ArrowRight, Plus, Users, X } from "lucide-react";

function RoomModal({ isOpen = false, onClose, onCreateRoom, onJoinRoom }) {
  const [roomId, setRoomId] = useState("");
  const [error, setError] = useState("");

  if (!isOpen) {
    return null;
  }

  const handleCreateRoom = () => {
    setError("");
    onCreateRoom?.();
  };

  const handleJoinRoom = () => {
    const trimmedRoomId = roomId.trim();

    if (!trimmedRoomId) {
      setError("Please enter a valid room ID.");
      return;
    }

    setError("");
    onJoinRoom?.(trimmedRoomId);
    setRoomId("");
  };

  const handleClose = () => {
    setRoomId("");
    setError("");
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20">
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-all duration-150 hover:bg-slate-100 hover:text-slate-700 active:scale-95"
          aria-label="Close"
          title="Close"
        >
          <X size={19} strokeWidth={1.8} />
        </button>

        <div className="px-7 pb-5 pt-7">
          <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <Users size={21} strokeWidth={1.8} />
          </div>

          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Join a whiteboard
          </h2>

          <p className="mt-1.5 max-w-sm text-sm leading-5 text-slate-500">
            Create a new room or paste a room ID to collaborate in real time.
          </p>
        </div>

        <div className="px-7">
          <button
            type="button"
            onClick={handleCreateRoom}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-left transition-all duration-150 hover:border-slate-300 hover:bg-slate-100 active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm ring-1 ring-slate-200">
                <Plus size={18} strokeWidth={1.8} />
              </div>

              <div>
                <p className="text-sm font-medium text-slate-800">
                  Create a new room
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Get a shareable URL for live drawing
                </p>
              </div>
            </div>

            <ArrowRight size={17} className="text-slate-400" strokeWidth={1.8} />
          </button>
        </div>

        <div className="flex items-center gap-3 px-7 py-5">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            or
          </span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="px-7">
          <label
            htmlFor="room-id"
            className="mb-2 block text-xs font-medium text-slate-600"
          >
            Room ID
          </label>

          <div className="flex gap-2">
            <input
              id="room-id"
              type="text"
              value={roomId}
              onChange={(e) => {
                setRoomId(e.target.value);
                if (error) setError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleJoinRoom();
                }
              }}
              placeholder="Enter room ID"
              autoComplete="off"
              className={`min-w-0 flex-1 rounded-xl border bg-slate-50 px-3.5 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 transition-all duration-150 focus:bg-white focus:ring-4 ${
                error
                  ? "border-rose-300 focus:border-rose-400 focus:ring-rose-100"
                  : "border-slate-200 focus:border-slate-400 focus:ring-slate-100"
              }`}
            />

            <button
              type="button"
              onClick={handleJoinRoom}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-medium text-white shadow-sm transition-all duration-150 hover:bg-slate-800 hover:shadow-md active:scale-[0.98]"
            >
              Join
              <ArrowRight size={16} strokeWidth={1.8} />
            </button>
          </div>

          {error && (
            <p className="mt-2 text-xs font-medium text-rose-500">{error}</p>
          )}
        </div>

        <div className="mt-7 border-t border-slate-100 bg-slate-50/70 px-7 py-4">
          <p className="text-center text-xs text-slate-400">
            Anyone with the room link can collaborate with you.
          </p>
        </div>
      </div>
    </div>
  );
}

export default RoomModal;
