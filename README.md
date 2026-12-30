# Canvas.io

A real-time collaborative whiteboard web application built with **React**, **HTML5 Canvas**, **Tailwind CSS**, **Node.js**, **Express**, and **Socket.IO**.

## Features

- Real-time multi-user drawing synced over WebSockets (Socket.IO)
- Instant shareable rooms via URL (`/room/:roomId`)
- Brush colors, adjustable stroke sizes, and eraser tool
- Undo / Redo history and canvas clear
- Export whiteboard drawing as PNG
- Responsive layout with a clean, modern UI
- Split frontend (Vercel) & backend (Render) architecture

## Project Structure

```text
wHiteboard/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── .env.example
└── README.md
```

## Getting Started Locally

### 1. Clone the repository

```bash
git clone https://github.com/Kashak2004/wHiteboard.git
cd wHiteboard
```

### 2. Start the Backend

```bash
cd backend
npm install
npm start
```

Server runs on `http://localhost:8080`.

### 3. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs on `http://localhost:5173`.

## Environment Variables

**Backend (`backend/.env`):**
```env
PORT=8080
CLIENT_URL=http://localhost:5173
```

**Frontend (`frontend/.env`):**
```env
VITE_BACKEND_URL=http://localhost:8080
```

## Deployment

- **Backend (Render):** Root directory `backend`, build `npm install`, start `npm start`, set `CLIENT_URL` to your Vercel frontend URL.
- **Frontend (Vercel):** Root directory `frontend`, framework Vite, set `VITE_BACKEND_URL` to `https://canvas-io-xejr.onrender.com` (or your Render backend URL).

## Live Backend

https://canvas-io-xejr.onrender.com

## Author

**Kashak Nonia**

- GitHub: https://github.com/Kashak2004
- LinkedIn: https://www.linkedin.com/in/kashak-nonia
