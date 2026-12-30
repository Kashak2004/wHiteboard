const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();

// Accept base64 canvas PNG snapshots for AI grading
app.use(express.json({ limit: "6mb" }));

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

// CORS headers for HTTP endpoints (health check, AI routes)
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

// Simple in-memory per-IP rate limiter for AI routes (8 requests / minute)
const AI_RATE_LIMIT = 8;
const AI_WINDOW_MS = 60 * 1000;
const aiHits = new Map();

function aiRateLimiter(req, res, next) {
  const ip =
    (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    req.socket.remoteAddress ||
    "unknown";
  const now = Date.now();
  const timestamps = (aiHits.get(ip) || []).filter((t) => now - t < AI_WINDOW_MS);

  if (timestamps.length >= AI_RATE_LIMIT) {
    return res.status(429).json({
      error: "Too many AI requests. Please wait a minute and try again.",
    });
  }

  timestamps.push(now);
  aiHits.set(ip, timestamps);
  next();
}

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

async function callGemini({ parts, systemText }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error(
      "AI features are not configured yet. Add GEMINI_API_KEY in Render environment variables.",
    );
    err.status = 503;
    throw err;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body = {
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: 0.4,
      responseMimeType: "application/json",
    },
  };

  if (systemText) {
    body.systemInstruction = {
      parts: [{ text: systemText }],
    };
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const msg =
      payload?.error?.message || `Gemini API returned status ${response.status}`;
    const err = new Error(msg);
    err.status = response.status === 429 ? 429 : 502;
    throw err;
  }

  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    const err = new Error("Gemini returned an empty response.");
    err.status = 502;
    throw err;
  }

  // Safely parse JSON even if wrapped in code fences
  const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  return JSON.parse(cleaned);
}

app.get("/", (req, res) => {
  res.json({
    status: "ok",
    service: "canvas-io-backend",
    aiEnabled: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    aiEnabled: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Phase 3: Step-by-step AI Drawing Guide
app.post("/api/ai/guide", aiRateLimiter, async (req, res) => {
  try {
    const rawTopic = typeof req.body?.topic === "string" ? req.body.topic.trim() : "";
    const difficulty = ["easy", "medium", "hard"].includes(req.body?.difficulty)
      ? req.body.difficulty
      : "easy";

    if (!rawTopic) {
      return res.status(400).json({ error: "Please enter a drawing topic." });
    }

    const topic = rawTopic.slice(0, 80);
    const result = await callGemini({
      systemText:
        "You are a warm, encouraging art teacher for kids and beginners using a simple HTML5 whiteboard with colors (black, red, blue, green, orange, yellow, pink) and a brush size slider. Return strict JSON only.",
      parts: [
        {
          text: `Create a ${difficulty} step-by-step drawing guide for "${topic}" with 4 to 5 concise, actionable steps that anyone can draw on a blank canvas.
Return JSON with this exact schema:
{
  "topic": "${topic}",
  "difficulty": "${difficulty}",
  "encouragement": "one short friendly sentence",
  "steps": [
    { "step": 1, "title": "short 3-5 word title", "hint": "one clear sentence describing shapes/placement", "colorTip": "#4f46e5" }
  ]
}`,
        },
      ],
    });

    return res.json(result);
  } catch (err) {
    console.error("AI guide error:", err.message);
    return res.status(err.status || 500).json({
      error: err.message || "Could not generate a drawing guide right now.",
    });
  }
});

// Phase 3: Gemini Vision Drawing Grader & Feedback
app.post("/api/ai/grade", aiRateLimiter, async (req, res) => {
  try {
    const imageBase64 =
      typeof req.body?.imageBase64 === "string" ? req.body.imageBase64 : "";
    const topic =
      typeof req.body?.topic === "string" && req.body.topic.trim()
        ? req.body.topic.trim().slice(0, 80)
        : "free drawing";
    const roomId = typeof req.body?.roomId === "string" ? req.body.roomId : null;
    const artistName =
      typeof req.body?.artistName === "string" && req.body.artistName.trim()
        ? req.body.artistName.trim().slice(0, 24)
        : "Someone";

    if (!imageBase64.startsWith("data:image/")) {
      return res.status(400).json({ error: "Invalid canvas image data." });
    }

    const commaIndex = imageBase64.indexOf(",");
    if (commaIndex === -1) {
      return res.status(400).json({ error: "Malformed base64 image." });
    }

    const mimeType = imageBase64.slice(5, imageBase64.indexOf(";")) || "image/png";
    const rawBase64 = imageBase64.slice(commaIndex + 1);

    const result = await callGemini({
      systemText:
        "You are a kind, constructive art coach grading sketches made on a simple collaborative whiteboard. Be encouraging for kids and beginners while still giving honest, specific tips. Return strict JSON only.",
      parts: [
        {
          text: `Look at this whiteboard drawing. The user's goal/prompt was: "${topic}".
Grade it fairly (0 to 100; if the canvas is nearly blank, give a low score and gently invite them to draw something first).
Return JSON with this exact schema:
{
  "score": 82,
  "grade": "B+",
  "verdict": "short cheerful headline (max 8 words)",
  "strengths": ["specific compliment 1", "specific compliment 2"],
  "tips": ["specific actionable tip 1", "specific actionable tip 2"],
  "nextChallenge": "a fun next drawing prompt"
}`,
        },
        {
          inlineData: {
            mimeType,
            data: rawBase64,
          },
        },
      ],
    });

    // Normalize score/grade safely
    const safeScore = Math.min(100, Math.max(0, Number(result?.score) || 0));
    const responseData = {
      score: Math.round(safeScore),
      grade: typeof result?.grade === "string" ? result.grade : "B",
      verdict:
        typeof result?.verdict === "string" ? result.verdict : "Nice drawing!",
      strengths: Array.isArray(result?.strengths) ? result.strengths.slice(0, 3) : [],
      tips: Array.isArray(result?.tips) ? result.tips.slice(0, 3) : [],
      nextChallenge:
        typeof result?.nextChallenge === "string" ? result.nextChallenge : "",
      topic,
    };

    if (roomId && rooms.has(roomId)) {
      io.to(roomId).emit("ai-grade-shared", {
        artistName,
        score: responseData.score,
        grade: responseData.grade,
        topic,
      });
    }

    return res.json(responseData);
  } catch (err) {
    console.error("AI grade error:", err.message);
    return res.status(err.status || 500).json({
      error: err.message || "Could not grade the drawing right now.",
    });
  }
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

  // Magic Shape auto-snap: replace the most recent stroke by this socket with clean geometry
  socket.on("replace-last-stroke", (snappedStroke) => {
    const roomId = socket.room;
    if (!roomId || !snappedStroke?.start || !Array.isArray(snappedStroke?.points)) {
      return;
    }
    const room = rooms.get(roomId);
    if (!room || room.strokes.length === 0) return;

    // Find the last stroke authored by this socket
    for (let i = room.strokes.length - 1; i >= 0; i -= 1) {
      if (room.strokes[i].authorId === socket.id) {
        room.strokes[i] = {
          id: room.strokes[i].id,
          authorId: socket.id,
          start: {
            x: Number(snappedStroke.start.x),
            y: Number(snappedStroke.start.y),
          },
          points: snappedStroke.points
            .filter((p) => typeof p?.x === "number" && typeof p?.y === "number")
            .slice(0, 200)
            .map((p) => ({
              x: p.x,
              y: p.y,
              color: p.color || "black",
              size: typeof p.size === "number" ? p.size : 5,
            })),
        };
        io.to(roomId).emit("canvas-history", room.strokes);
        break;
      }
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
