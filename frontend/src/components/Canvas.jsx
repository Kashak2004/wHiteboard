import { useEffect, useRef, useState } from "react";
import { detectAndSnapShape } from "../utils/shapeSnap";

const CURSOR_THROTTLE_MS = 45;
const CURSOR_IDLE_HIDE_MS = 6000;

function Canvas({
  socket = null,
  selectedColor = "black",
  brushSize = 5,
  currentRoom = null,
  onHistoryMetaChange,
  captureRef = null,
  magicShapeEnabled = true,
  onShapeSnapped,
}) {
  const canvasRef = useRef(null);

  const selectedColorRef = useRef(selectedColor);
  const brushSizeRef = useRef(brushSize);
  const currentRoomRef = useRef(currentRoom);
  const onHistoryMetaChangeRef = useRef(onHistoryMetaChange);
  const magicShapeRef = useRef(magicShapeEnabled);
  const onShapeSnappedRef = useRef(onShapeSnapped);
  const activeRemoteStrokeRef = useRef(null);

  // Local undo/redo stacks for solo mode
  const localStrokesRef = useRef([]);
  const localUndoneRef = useRef([]);
  const activeLocalStrokeRef = useRef(null);

  // Remote collaborator cursors (socketId -> { socketId, name, color, x, y, isDrawing, updatedAt })
  const [remoteCursors, setRemoteCursors] = useState({});
  const lastCursorEmitRef = useRef(0);

  useEffect(() => {
    selectedColorRef.current = selectedColor;
  }, [selectedColor]);

  useEffect(() => {
    brushSizeRef.current = brushSize;
  }, [brushSize]);

  useEffect(() => {
    currentRoomRef.current = currentRoom;
    if (!currentRoom) {
      setRemoteCursors({});
      onHistoryMetaChangeRef.current?.({
        canUndo: localStrokesRef.current.length > 0,
        canRedo: localUndoneRef.current.length > 0,
      });
    }
  }, [currentRoom]);

  useEffect(() => {
    onHistoryMetaChangeRef.current = onHistoryMetaChange;
  }, [onHistoryMetaChange]);

  useEffect(() => {
    magicShapeRef.current = magicShapeEnabled;
  }, [magicShapeEnabled]);

  useEffect(() => {
    onShapeSnappedRef.current = onShapeSnapped;
  }, [onShapeSnapped]);

  // Periodically prune idle remote cursors
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      setRemoteCursors((prev) => {
        let changed = false;
        const next = {};
        for (const [id, cursor] of Object.entries(prev)) {
          if (now - cursor.updatedAt < CURSOR_IDLE_HIDE_MS) {
            next[id] = cursor;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 2000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const container = canvas.parentElement;
    if (!container) return;

    function renderStroke(stroke) {
      if (!stroke || !stroke.start) return;
      const { start, points = [] } = stroke;
      if (typeof start.x !== "number" || typeof start.y !== "number") return;

      ctx.beginPath();
      ctx.moveTo(start.x, start.y);

      points.forEach((point) => {
        if (typeof point.x !== "number" || typeof point.y !== "number") return;

        if (point.color === "white") {
          ctx.globalCompositeOperation = "destination-out";
        } else {
          ctx.globalCompositeOperation = "source-over";
          ctx.strokeStyle = point.color || "black";
        }

        ctx.lineWidth = typeof point.size === "number" ? point.size : 5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        ctx.lineTo(point.x, point.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(point.x, point.y);
      });
    }

    function redrawAll(strokes) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
      if (Array.isArray(strokes)) {
        strokes.forEach((stroke) => renderStroke(stroke));
      }
      ctx.globalCompositeOperation = "source-over";
    }

    const resizeCanvas = () => {
      const width = container.offsetWidth;
      const height = container.offsetHeight;
      if (width <= 0 || height <= 0) return;
      if (canvas.width === width && canvas.height === height) return;

      const oldWidth = canvas.width;
      const oldHeight = canvas.height;
      const imageData =
        oldWidth > 0 && oldHeight > 0 ? canvas.toDataURL() : null;

      canvas.width = width;
      canvas.height = height;
      ctx.globalCompositeOperation = "source-over";

      if (!imageData) return;

      const image = new Image();
      image.onload = () => {
        ctx.drawImage(image, 0, 0, oldWidth, oldHeight, 0, 0, width, height);
      };
      image.src = imageData;
    };

    resizeCanvas();

    let painting = false;

    function getPointerPos(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    function emitCursor(pos, isDrawing) {
      if (!currentRoomRef.current || !socket) return;
      const now = Date.now();
      if (now - lastCursorEmitRef.current < CURSOR_THROTTLE_MS && !isDrawing) {
        return;
      }
      if (isDrawing && now - lastCursorEmitRef.current < CURSOR_THROTTLE_MS) {
        return;
      }
      lastCursorEmitRef.current = now;
      socket.emit("cursor-move", { x: pos.x, y: pos.y, isDrawing });
    }

    const handleCanvasHistory = (history) => {
      if (!Array.isArray(history)) return;
      redrawAll(history);
    };

    const handleCanvasCleared = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
      localStrokesRef.current = [];
      localUndoneRef.current = [];
    };

    const handleDrawStart = (data) => {
      if (typeof data?.x !== "number" || typeof data?.y !== "number") return;
      ctx.beginPath();
      ctx.moveTo(data.x, data.y);
    };

    const handleDrawing = (data) => {
      if (!data || typeof data.x !== "number" || typeof data.y !== "number") {
        return;
      }

      if (data.color === "white") {
        ctx.globalCompositeOperation = "destination-out";
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = data.color || "black";
      }

      ctx.lineWidth = typeof data.size === "number" ? data.size : 5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.lineTo(data.x, data.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(data.x, data.y);
    };

    const handleRemoteCursorMove = (data) => {
      if (!data?.socketId) return;
      setRemoteCursors((prev) => ({
        ...prev,
        [data.socketId]: {
          ...data,
          updatedAt: Date.now(),
        },
      }));
    };

    const handleRemoteCursorLeave = ({ socketId } = {}) => {
      if (!socketId) return;
      setRemoteCursors((prev) => {
        if (!prev[socketId]) return prev;
        const next = { ...prev };
        delete next[socketId];
        return next;
      });
    };

    function startDrawing(e) {
      e.preventDefault();
      painting = true;
      canvas.setPointerCapture(e.pointerId);

      const pos = getPointerPos(e);

      if (currentRoomRef.current && socket) {
        activeRemoteStrokeRef.current = { start: pos, points: [] };
        socket.emit("draw-start", pos);
        emitCursor(pos, true);
      } else {
        const stroke = { start: pos, points: [] };
        localStrokesRef.current.push(stroke);
        localUndoneRef.current = [];
        activeLocalStrokeRef.current = stroke;
        onHistoryMetaChangeRef.current?.({
          canUndo: localStrokesRef.current.length > 0,
          canRedo: false,
        });
      }

      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      draw(e);
    }

    function draw(e) {
      const pos = getPointerPos(e);

      if (!painting) {
        emitCursor(pos, false);
        return;
      }

      e.preventDefault();

      const color = selectedColorRef.current;
      const size = brushSizeRef.current;

      if (color === "white") {
        ctx.globalCompositeOperation = "destination-out";
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = color;
      }

      ctx.lineWidth = size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (currentRoomRef.current && socket) {
        if (activeRemoteStrokeRef.current) {
          activeRemoteStrokeRef.current.points.push({ x: pos.x, y: pos.y, color, size });
        }
        socket.emit("drawing", { x: pos.x, y: pos.y, color, size });
        emitCursor(pos, true);
      } else if (activeLocalStrokeRef.current) {
        activeLocalStrokeRef.current.points.push({
          x: pos.x,
          y: pos.y,
          color,
          size,
        });
      }

      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    }

    function finishDrawing(e) {
      if (!painting) return;
      painting = false;

      const completedLocal = activeLocalStrokeRef.current;
      const completedRemote = activeRemoteStrokeRef.current;
      activeLocalStrokeRef.current = null;
      activeRemoteStrokeRef.current = null;

      ctx.beginPath();
      ctx.globalCompositeOperation = "source-over";

      if (currentRoomRef.current && socket) {
        socket.emit("stroke-end");
        if (magicShapeRef.current && completedRemote) {
          const snapped = detectAndSnapShape(completedRemote);
          if (snapped) {
            socket.emit("replace-last-stroke", snapped.stroke);
            onShapeSnappedRef.current?.(snapped.shape);
          }
        }
      } else if (magicShapeRef.current && completedLocal) {
        const snapped = detectAndSnapShape(completedLocal);
        if (snapped) {
          const idx = localStrokesRef.current.lastIndexOf(completedLocal);
          if (idx !== -1) {
            localStrokesRef.current[idx] = snapped.stroke;
            redrawAll(localStrokesRef.current);
            onShapeSnappedRef.current?.(snapped.shape);
          }
        }
      }

      if (e.pointerId !== undefined && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    }

    const handleClear = () => {
      if (currentRoomRef.current && socket) {
        socket.emit("clear-canvas");
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "source-over";
        localStrokesRef.current = [];
        localUndoneRef.current = [];
        onHistoryMetaChangeRef.current?.({ canUndo: false, canRedo: false });
      }
    };

    const handleUndo = () => {
      if (currentRoomRef.current && socket) {
        socket.emit("undo-stroke");
      } else if (localStrokesRef.current.length > 0) {
        const popped = localStrokesRef.current.pop();
        localUndoneRef.current.push(popped);
        redrawAll(localStrokesRef.current);
        onHistoryMetaChangeRef.current?.({
          canUndo: localStrokesRef.current.length > 0,
          canRedo: localUndoneRef.current.length > 0,
        });
      }
    };

    const handleRedo = () => {
      if (currentRoomRef.current && socket) {
        socket.emit("redo-stroke");
      } else if (localUndoneRef.current.length > 0) {
        const restored = localUndoneRef.current.pop();
        localStrokesRef.current.push(restored);
        redrawAll(localStrokesRef.current);
        onHistoryMetaChangeRef.current?.({
          canUndo: localStrokesRef.current.length > 0,
          canRedo: localUndoneRef.current.length > 0,
        });
      }
    };

    // Provide a clean white-background PNG data URL for AI grading
    if (captureRef) {
      captureRef.current = () => {
        const exportCanvas = document.createElement("canvas");
        exportCanvas.width = canvas.width;
        exportCanvas.height = canvas.height;
        const exportCtx = exportCanvas.getContext("2d");
        exportCtx.fillStyle = "#ffffff";
        exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        exportCtx.drawImage(canvas, 0, 0);
        return exportCanvas.toDataURL("image/png");
      };
    }

    // Export on a crisp white background as a true .png file
    const handleDownload = () => {
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const exportCtx = exportCanvas.getContext("2d");
      exportCtx.fillStyle = "#ffffff";
      exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      exportCtx.drawImage(canvas, 0, 0);

      const link = document.createElement("a");
      link.href = exportCanvas.toDataURL("image/png");
      link.download = `collab-canvas-${new Date().toISOString().slice(0, 10)}.png`;
      link.click();
    };

    canvas.addEventListener("pointerdown", startDrawing);
    canvas.addEventListener("pointermove", draw);
    canvas.addEventListener("pointerup", finishDrawing);
    canvas.addEventListener("pointercancel", finishDrawing);

    window.addEventListener("clear-canvas", handleClear);
    window.addEventListener("undo-canvas", handleUndo);
    window.addEventListener("redo-canvas", handleRedo);
    window.addEventListener("download-canvas", handleDownload);

    if (socket) {
      socket.on("canvas-history", handleCanvasHistory);
      socket.on("canvas-cleared", handleCanvasCleared);
      socket.on("draw-start", handleDrawStart);
      socket.on("drawing", handleDrawing);
      socket.on("cursor-move", handleRemoteCursorMove);
      socket.on("cursor-leave", handleRemoteCursorLeave);
    }

    const resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(container);

    return () => {
      canvas.removeEventListener("pointerdown", startDrawing);
      canvas.removeEventListener("pointermove", draw);
      canvas.removeEventListener("pointerup", finishDrawing);
      canvas.removeEventListener("pointercancel", finishDrawing);

      window.removeEventListener("clear-canvas", handleClear);
      window.removeEventListener("undo-canvas", handleUndo);
      window.removeEventListener("redo-canvas", handleRedo);
      window.removeEventListener("download-canvas", handleDownload);

      if (socket) {
        socket.off("canvas-history", handleCanvasHistory);
        socket.off("canvas-cleared", handleCanvasCleared);
        socket.off("draw-start", handleDrawStart);
        socket.off("drawing", handleDrawing);
        socket.off("cursor-move", handleRemoteCursorMove);
        socket.off("cursor-leave", handleRemoteCursorLeave);
      }

      resizeObserver.disconnect();
    };
  }, [socket, captureRef]);

  const cursorsList = Object.values(remoteCursors);

  return (
    <div className="canvas-surface">
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-crosshair touch-none"
      />

      {/* Live Remote Collaborator Cursors */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {cursorsList.map((cursor) => (
          <div
            key={cursor.socketId}
            className="absolute left-0 top-0 transition-transform duration-75 ease-linear"
            style={{
              transform: `translate(${cursor.x}px, ${cursor.y}px)`,
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              className="-ml-0.5 -mt-0.5 drop-shadow-sm"
            >
              <path
                d="M1.5 1.5L6.5 14L8.6 8.6L14 6.5L1.5 1.5Z"
                fill={cursor.color || "#4f46e5"}
                stroke="#ffffff"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
            <div
              className="ml-3 -mt-1 flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm"
              style={{ backgroundColor: cursor.color || "#4f46e5" }}
            >
              {cursor.isDrawing && (
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              )}
              {cursor.name}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Canvas;
