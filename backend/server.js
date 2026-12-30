const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();

// Parse comma-separated allowed origins from CLIENT_URL and strip any trailing slashes
const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, "");

const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(",").map(normalizeOrigin).filter(Boolean)
  : true;

const isOriginAllowed = (origin) => {
  if (!origin) return false;
  if (allowedOrigins === true) return true;
  return allowedOrigins.includes(normalizeOrigin(origin));
};

// CORS headers for HTTP endpoints (health check, future REST routes)
app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (isOriginAllowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }

  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Credentials", "true");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  next();
});

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "canvas-io-backend" });
});

app.get("/health", (req, res) => {
  res.status(200).json({ status: "healthy" });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const CURSOR_COLORS = [
  "#4f46e5",
  "#ec4899",
  "#10b981",
  "#f59e0b",
  "#0ea5e9",
  "#8b5cf6",
  "#ef4444",
  "#14b8a6",
];

const MAX_STROKES_PER_ROOM = 1000;
const MAX_UNDONE_PER_ROOM = 100;

// roomId -> { strokes: [], undone: [], users: Map<socketId, userInfo> }
const rooms = new Map();

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      strokes: [],
      undone: [],
      users: new Map(),
    });
  }
  return rooms.get(roomId);
}

function getHistoryMeta(room) {
  return {
    canUndo: room.strokes.length > 0,
    canRedo: room.undone.length > 0,
  };
}

function broadcastPresence(roomId) {
  const room = rooms.get(roomId);
  if (!room) return;
  const users = Array.from(room.users.values());
  io.to(roomId).emit("room-presence", {
    count: users.length,
    users,
  });
}

function leaveCurrentRoom(socket) {
  const roomId = socket.room;
  if (!roomId) return;

  socket.leave(roomId);
  socket.room = null;
  socket.currentStroke = null;

  const room = rooms.get(roomId);
  if (room) {
    room.users.delete(socket.id);
    socket.to(roomId).emit("cursor-leave", { socketId: socket.id });
    broadcastPresence(roomId);
  }
}

io.on("connection", (socket) => {
  // Round-trip latency check for the StatusCard badge
  socket.on("ping-check", (callback) => {
    if (typeof callback === "function") {
      callback();
    }
  });

  socket.on("join-room", (payload) => {
    const roomId = typeof payload === "string" ? payload : payload?.roomId;
    const rawName = typeof payload === "object" ? payload?.name : "";
    if (!roomId || typeof roomId !== "string") {
      return;
    }

    // Leave any previous room cleanly before joining the new one
    if (socket.room && socket.room !== roomId) {
      leaveCurrentRoom(socket);
    }

    socket.join(roomId);
    socket.room = roomId;

    const room = getOrCreateRoom(roomId);
    const assignedColor =
      CURSOR_COLORS[room.users.size % CURSOR_COLORS.length];
    const cleanName =
      typeof rawName === "string" && rawName.trim()
        ? rawName.trim().slice(0, 24)
        : `Guest-${socket.id.slice(0, 4)}`;

    socket.userMeta = {
      id: socket.id,
      name: cleanName,
      color: assignedColor,
      isDrawing: false,
    };

    room.users.set(socket.id, socket.userMeta);

    socket.emit("canvas-history", room.strokes);
    socket.emit("history-meta", getHistoryMeta(room));
    broadcastPresence(roomId);
  });

  socket.on("leave-room", () => {
    leaveCurrentRoom(socket);
  });

  socket.on("cursor-move", (data) => {
    const roomId = socket.room;
    if (!roomId || !socket.userMeta) return;
    if (typeof data?.x !== "number" || typeof data?.y !== "number") return;

    const isDrawing = Boolean(data.isDrawing);
    if (socket.userMeta.isDrawing !== isDrawing) {
      socket.userMeta.isDrawing = isDrawing;
      broadcastPresence(roomId);
    }

    socket.to(roomId).emit("cursor-move", {
      socketId: socket.id,
      name: socket.userMeta.name,
      color: socket.userMeta.color,
      x: data.x,
      y: data.y,
      isDrawing,
    });
  });

  socket.on("draw-start", (data) => {
    const roomId = socket.room;
    if (!roomId) return;
    if (typeof data?.x !== "number" || typeof data?.y !== "number") return;

    const room = getOrCreateRoom(roomId);
    const stroke = {
      id: `${socket.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      authorId: socket.id,
      start: { x: data.x, y: data.y },
      points: [],
    };

    room.strokes.push(stroke);
    if (room.strokes.length > MAX_STROKES_PER_ROOM) {
      room.strokes.shift();
    }
    // New drawing action clears redo stack
    room.undone = [];

    socket.currentStroke = stroke;

    if (socket.userMeta && !socket.userMeta.isDrawing) {
      socket.userMeta.isDrawing = true;
      broadcastPresence(roomId);
    }

    socket.to(roomId).emit("draw-start", data);
    io.to(roomId).emit("history-meta", getHistoryMeta(room));
  });

  socket.on("drawing", (data) => {
    const roomId = socket.room;
    if (!roomId) return;
    if (typeof data?.x !== "number" || typeof data?.y !== "number") return;

    const room = getOrCreateRoom(roomId);

    if (!socket.currentStroke) {
      const fallbackStroke = {
        id: `${socket.id}-${Date.now()}`,
        authorId: socket.id,
        start: { x: data.x, y: data.y },
        points: [],
      };
      room.strokes.push(fallbackStroke);
      if (room.strokes.length > MAX_STROKES_PER_ROOM) {
        room.strokes.shift();
      }
      room.undone = [];
      socket.currentStroke = fallbackStroke;
    }

    socket.currentStroke.points.push({
      x: data.x,
      y: data.y,
      color: data.color || "black",
      size: typeof data.size === "number" ? data.size : 5,
    });

    socket.to(roomId).emit("drawing", data);
  });

  socket.on("stroke-end", () => {
    const roomId = socket.room;
    socket.currentStroke = null;
    if (roomId && socket.userMeta && socket.userMeta.isDrawing) {
      socket.userMeta.isDrawing = false;
      broadcastPresence(roomId);
    }
  });

  socket.on("undo-stroke", () => {
    const roomId = socket.room;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room || room.strokes.length === 0) return;

    const popped = room.strokes.pop();
    room.undone.push(popped);
    if (room.undone.length > MAX_UNDONE_PER_ROOM) {
      room.undone.shift();
    }

    io.to(roomId).emit("canvas-history", room.strokes);
    io.to(roomId).emit("history-meta", getHistoryMeta(room));
  });

  socket.on("redo-stroke", () => {
    const roomId = socket.room;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room || room.undone.length === 0) return;

    const restored = room.undone.pop();
    room.strokes.push(restored);

    io.to(roomId).emit("canvas-history", room.strokes);
    io.to(roomId).emit("history-meta", getHistoryMeta(room));
  });

  socket.on("clear-canvas", () => {
    const roomId = socket.room;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;

    room.strokes = [];
    room.undone = [];

    io.to(roomId).emit("canvas-cleared");
    io.to(roomId).emit("history-meta", getHistoryMeta(room));
  });

  socket.on("disconnect", () => {
    leaveCurrentRoom(socket);
  });
});

const PORT = process.env.PORT || 8080;

server.listen(PORT, () => {
  console.log(`server started on port ${PORT}`);
});
