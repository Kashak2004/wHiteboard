import { useEffect, useState } from "react";
import { Copy, Wifi, WifiOff } from "lucide-react";

function StatusCard({
  socket,
  roomId = null,
  onCopyRoomId,
  roomUsers = [],
}) {
  const [isOnline, setIsOnline] = useState(socket?.connected ?? false);
  const [latencyMs, setLatencyMs] = useState(null);

  useEffect(() => {
    if (!socket) {
      setIsOnline(false);
      setLatencyMs(null);
      return;
    }

    setIsOnline(socket.connected);

    const measurePing = () => {
      if (!socket.connected) return;
      const start = performance.now();
      socket.emit("ping-check", () => {
        setLatencyMs(Math.max(1, Math.round(performance.now() - start)));
      });
    };

    const handleConnect = () => {
      setIsOnline(true);
      measurePing();
    };
    const handleDisconnect = () => {
      setIsOnline(false);
      setLatencyMs(null);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    if (socket.connected) {
      measurePing();
    }

    const pingInterval = window.setInterval(measurePing, 5000);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      window.clearInterval(pingInterval);
    };
  }, [socket]);

  const shortRoom = roomId ? roomId.slice(0, 8) : null;
  const activeDrawers = roomUsers.filter(
    (u) => u.isDrawing && u.id !== socket?.id,
  );

  const latencyColor =
    latencyMs == null
      ? "text-slate-400"
      : latencyMs < 120
        ? "text-emerald-600"
        : latencyMs < 300
          ? "text-amber-600"
          : "text-rose-500";

  return (
    <div className="min-w-[200px] rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-[0_8px_25px_rgba(15,23,42,0.06)] backdrop-blur-xl">
      <div className="flex items-center gap-2.5">
        <span
          className={`relative flex h-2.5 w-2.5 shrink-0 rounded-full ${
            isOnline ? "bg-emerald-400" : "bg-rose-400"
          }`}
        >
          {isOnline && (
            <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-50" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-700">
              {isOnline ? "Online" : "Offline"}
            </span>

            {isOnline ? (
              <Wifi size={13} strokeWidth={1.8} className="text-emerald-500" />
            ) : (
              <WifiOff size={13} strokeWidth={1.8} className="text-rose-400" />
            )}

            {isOnline && latencyMs != null && (
              <span className={`ml-auto text-[10px] font-semibold ${latencyColor}`}>
                {latencyMs}ms
              </span>
            )}
          </div>

          {activeDrawers.length > 0 ? (
            <p className="mt-0.5 truncate text-[11px] font-medium text-pink-600">
              {activeDrawers[0].name} is drawing…
            </p>
          ) : shortRoom ? (
            <button
              type="button"
              onClick={onCopyRoomId}
              title="Copy room invite link"
              className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-indigo-600 transition-colors hover:text-indigo-700"
            >
              Room #{shortRoom}
              <Copy size={10} strokeWidth={2} />
            </button>
          ) : (
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {isOnline ? "Solo mode · ready" : "Connection unavailable"}
            </p>
          )}
        </div>
      </div>

      {/* Tiny collaborator dots when in a room */}
      {roomId && roomUsers.length > 0 && (
        <div className="mt-2.5 flex items-center gap-1 border-t border-slate-100 pt-2">
          {roomUsers.slice(0, 6).map((user) => (
            <span
              key={user.id}
              title={user.id === socket?.id ? `${user.name} (you)` : user.name}
              className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white ring-2 ring-white"
              style={{ backgroundColor: user.color || "#4f46e5" }}
            >
              {user.name.slice(0, 1).toUpperCase()}
            </span>
          ))}
          {roomUsers.length > 6 && (
            <span className="ml-0.5 text-[10px] font-medium text-slate-400">
              +{roomUsers.length - 6}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default StatusCard;
