import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { io } from "socket.io-client";

import Toolbar from "../components/Toolbar";
import Canvas from "../components/Canvas";
import RoomModal from "../components/RoomModal";
import StatusCard from "../components/StatusCard";
import SocialFooter from "../components/SocialFooter";
import AICoachPanel from "../components/AICoachPanel";
import { useToast } from "../components/ToastProvider";

function getDisplayName() {
  try {
    const saved = window.localStorage.getItem("collab-canvas-name");
    if (saved) return saved;
    const generated = `Artist-${Math.floor(10 + Math.random() * 89)}`;
    window.localStorage.setItem("collab-canvas-name", generated);
    return generated;
  } catch {
    return "Artist";
  }
}

function WorkspacePage() {
  const { roomId: urlRoomId } = useParams();
  const [searchParams] = useSearchParams();
  const canvasCaptureRef = useRef(null);
  const navigate = useNavigate();
  const toast = useToast();

  const [selectedColor, setSelectedColor] = useState("black");
  const [brushSize, setBrushSize] = useState(5);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showAICoach, setShowAICoach] = useState(searchParams.get("ai") === "1");
  const [magicShapeEnabled, setMagicShapeEnabled] = useState(true);
  const [socket, setSocket] = useState(null);

  const [roomUsers, setRoomUsers] = useState([]);
  const [roomCount, setRoomCount] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const currentRoom = urlRoomId || null;

  useEffect(() => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL || undefined;
    const newSocket = io(backendUrl, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Join / re-join the room whenever URL roomId or socket connection changes
  useEffect(() => {
    if (!socket || !currentRoom) {
      setRoomUsers([]);
      setRoomCount(0);
      return;
    }

    const joinRoom = () => {
      socket.emit("join-room", {
        roomId: currentRoom,
        name: getDisplayName(),
      });
    };

    const handlePresence = (payload) => {
      setRoomCount(payload?.count ?? 0);
      setRoomUsers(Array.isArray(payload?.users) ? payload.users : []);
    };

    const handleHistoryMeta = (meta) => {
      if (!meta) return;
      setCanUndo(Boolean(meta.canUndo));
      setCanRedo(Boolean(meta.canRedo));
    };

    if (socket.connected) {
      joinRoom();
    }

    socket.on("connect", joinRoom);
    socket.on("room-presence", handlePresence);
    const handleSharedGrade = ({ artistName, score, grade, topic } = {}) => {
      if (artistName !== getDisplayName()) {
        toast.info(`${artistName} scored ${score}/100 (${grade}) on "${topic}"!`);
      }
    };

    socket.on("history-meta", handleHistoryMeta);
    socket.on("ai-grade-shared", handleSharedGrade);

    return () => {
      socket.off("connect", joinRoom);
      socket.off("room-presence", handlePresence);
      socket.off("history-meta", handleHistoryMeta);
      socket.off("ai-grade-shared", handleSharedGrade);
    };
  }, [socket, currentRoom]);

  const handleUndo = useCallback(() => {
    window.dispatchEvent(new Event("undo-canvas"));
  }, []);

  const handleRedo = useCallback(() => {
    window.dispatchEvent(new Event("redo-canvas"));
  }, []);

  // Keyboard shortcuts: Ctrl/Cmd+Z (undo), Ctrl/Cmd+Shift+Z or Ctrl+Y (redo)
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((key === "z" && e.shiftKey) || key === "y") {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const handleCopyInviteLink = useCallback(async () => {
    if (!currentRoom) return;
    const inviteUrl = `${window.location.origin}/room/${currentRoom}`;

    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success("Invite link copied to clipboard!");
    } catch {
      toast.info(`Share this room ID: ${currentRoom}`);
    }
  }, [currentRoom, toast]);

  const handleColorChange = (color) => {
    setSelectedColor(color);
  };

  const handleEraser = () => {
    setSelectedColor("white");
  };

  const handleClear = () => {
    window.dispatchEvent(new Event("clear-canvas"));
    toast.info(currentRoom ? "Cleared for everyone in room." : "Canvas cleared.");
  };

  const handleDownload = () => {
    window.dispatchEvent(new Event("download-canvas"));
    toast.success("Saved as PNG!");
  };

  const handleCreateRoom = () => {
    const newRoomId = crypto.randomUUID();
    setShowRoomModal(false);
    toast.success("Room created! Click Invite to share the link.");
    navigate(`/room/${newRoomId}`);
  };

  const handleJoinRoom = (roomId) => {
    setShowRoomModal(false);
    toast.info(`Joining room #${roomId.slice(0, 8)}…`);
    navigate(`/room/${roomId}`);
  };

  const handleLeaveRoom = () => {
    if (!currentRoom) return;

    if (socket) {
      socket.emit("leave-room");
    }

    setRoomUsers([]);
    setRoomCount(0);
    toast.info("You left the room.");
    navigate("/draw");
  };

  return (
    <div className="workspace relative flex h-screen w-screen overflow-hidden">
      <main className="relative h-full w-full p-5 pt-24">
        <Canvas
          socket={socket}
          selectedColor={selectedColor}
          brushSize={brushSize}
          currentRoom={currentRoom}
          captureRef={canvasCaptureRef}
          magicShapeEnabled={magicShapeEnabled}
          onShapeSnapped={(shapeName) => {
            toast.info(`Snapped to ${shapeName}!`, 1800);
          }}
          onHistoryMetaChange={({ canUndo: u, canRedo: r }) => {
            setCanUndo(Boolean(u));
            setCanRedo(Boolean(r));
          }}
        />

        <div className="absolute bottom-6 left-7">
          <StatusCard
            socket={socket}
            roomId={currentRoom}
            onCopyRoomId={handleCopyInviteLink}
            roomUsers={roomUsers}
          />
        </div>

        <div className="absolute bottom-6 right-7">
          <SocialFooter />
        </div>
      </main>

      <div className="pointer-events-none absolute left-1/2 top-5 z-20 -translate-x-1/2">
        <div className="pointer-events-auto">
          <Toolbar
            brushSize={brushSize}
            onBrushSizeChange={setBrushSize}
            selectedColor={selectedColor}
            onColorChange={handleColorChange}
            onEraser={handleEraser}
            onUndo={handleUndo}
            onRedo={handleRedo}
            canUndo={canUndo}
            canRedo={canRedo}
            onClear={handleClear}
            onDownload={handleDownload}
            onOpenRoom={() => setShowRoomModal(true)}
            onCopyLink={handleCopyInviteLink}
            onLeaveRoom={handleLeaveRoom}
            isInRoom={currentRoom !== null}
            roomCount={roomCount}
            onToggleAI={() => setShowAICoach((prev) => !prev)}
            isAIOpen={showAICoach}
            magicShapeEnabled={magicShapeEnabled}
            onToggleMagicShape={() => {
              setMagicShapeEnabled((prev) => {
                const next = !prev;
                toast.info(next ? "Magic Shape ON" : "Magic Shape OFF", 1600);
                return next;
              });
            }}
          />
        </div>
      </div>

      <AICoachPanel
        isOpen={showAICoach}
        onClose={() => setShowAICoach(false)}
        onCaptureCanvas={() => canvasCaptureRef.current?.()}
        currentRoom={currentRoom}
        artistName={getDisplayName()}
      />

      <RoomModal
        isOpen={showRoomModal}
        onClose={() => setShowRoomModal(false)}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
      />
    </div>
  );
}

export default WorkspacePage;
