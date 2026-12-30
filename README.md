<div align="center">

  <img src="./docs/banner.png" alt="Canvas.io — Sketch together. Think clearer." width="100%" />

  <br />
  <br />

  <h3>Sketch together. Think clearer.</h3>

  <p>
    A real-time multiplayer collaborative whiteboard built with React, HTML5 Canvas, and Socket.IO—complete with live cursors, server-synced undo/redo, local Magic Shape auto-snap, and a Gemini Vision AI drawing coach.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-20232A?style=flat-square&logo=vite&logoColor=646CFF" alt="Vite 8" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-20232A?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Node.js-24-20232A?style=flat-square&logo=nodedotjs&logoColor=5FA04E" alt="Node.js 24" />
    <img src="https://img.shields.io/badge/Express-4-20232A?style=flat-square&logo=express&logoColor=FFFFFF" alt="Express 4" />
    <img src="https://img.shields.io/badge/Socket.IO-4.7-20232A?style=flat-square&logo=socketdotio&logoColor=FFFFFF" alt="Socket.IO" />
    <img src="https://img.shields.io/badge/Gemini_Vision-3.5_Flash_Lite-20232A?style=flat-square&logo=googlegemini&logoColor=8E75B2" alt="Gemini Vision" />
  </p>

  <p>
    <a href="#what-you-can-do">Features</a> ·
    <a href="#getting-started">Getting Started</a> ·
    <a href="#environment-variables">Environment Variables</a> ·
    <a href="#project-structure">Project Structure</a> ·
    <a href="#deployment">Deployment</a>
  </p>

</div>

---

## About Canvas.io

**Canvas.io** started as a simple HTML5 drawing board and evolved into a decoupled, production-deployed studio built to showcase real-time WebSocket engineering and practical AI integrations.

Instead of dropping users onto a bare canvas, it opens with a clean landing page, handles free-tier cold starts with a live `/health` wake-up loader, syncs rooms directly in the URL (`/room/:roomId`), and pairs multiplayer collaboration with an AI coach that guides learners step by step and grades finished sketches.

> Live site: **[w-hiteboard-omega.vercel.app](https://w-hiteboard-omega.vercel.app/)** · Backend API: **[canvas-io-xejr.onrender.com](https://canvas-io-xejr.onrender.com)**

## What you can do

| Feature | What it includes | Availability |
| :--- | :--- | :--- |
| **Free Draw Studio** | Responsive HTML5 canvas with vibrant colors, adjustable brush sizes, eraser, and clean white-background PNG export | Available |
| **URL-Synced Rooms** | Instant shareable `/room/:roomId` links that auto-join and re-join on reconnect with full drawing history | Available |
| **Live Cursors & Presence** | Throttled `cursor-move` broadcasts (~22Hz) with colored name badges, active user count, and *"X is drawing…"* indicators | Available |
| **Latency Ping Badge** | Real WebSocket round-trip latency readout (`ms`) measured every 5 seconds via `ping-check` | Available |
| **Synced Undo / Redo / Clear** | Per-stroke IDs stored on the server so Undo (`Ctrl/Cmd+Z`), Redo (`Ctrl/Cmd+Y`), and Clear stay identical for every collaborator | Available |
| **Magic Shape Auto-Snap** | Zero-API local geometry recognizer that snaps rough freehand strokes into crisp lines, circles, ellipses, squares, rectangles, and triangles—synced across the room | Available |
| **AI Drawing Guide** | Gemini-powered 4–5 step drawing coach with difficulty modes (`easy` / `medium` / `hard`), color tips, and a checkable progress list | Available |
| **AI Art Grading** | Captures the canvas as PNG and sends it to Gemini Vision for a score (`/100`), grade badge, strengths, 2 improvement tips, and room-wide score toast | Available |
| **Wake-Up Loading Screen** | Pings `/health` on load with a progress animation and a *Continue in Solo Mode* escape hatch during Render cold starts | Available |

## WebSocket Events

| Event | Direction | Purpose |
| :--- | :--- | :--- |
| `join-room` | Client → Server | Joins a room, assigns cursor color, returns full stroke history and presence |
| `cursor-move` | Bidirectional | Throttled live cursor position and drawing state |
| `draw-start` / `drawing` / `stroke-end` | Bidirectional | Streams strokes in real time while recording them in per-room history |
| `replace-last-stroke` | Client → Server | Replaces a rough stroke with its snapped Magic Shape geometry for all peers |
| `undo-stroke` / `redo-stroke` / `clear-canvas` | Client → Server | Mutates room history and broadcasts updated state to everyone in the room |
| `ping-check` | Client ↔ Server | Acknowledgement callback used to calculate live round-trip latency |
| `ai-grade-shared` | Server → Room | Broadcasts a celebratory toast when a collaborator finishes an AI-graded sketch |

## Getting Started

Clone the repository and run the backend and frontend in separate terminals:

```bash
git clone [https://github.com/Kashak2004/wHiteboard.git](https://github.com/Kashak2004/wHiteboard.git)
cd wHiteboard
