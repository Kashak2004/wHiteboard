const express = require("express");
const app = express();

const path = require("path");
const http = require("http");

app.use(express.static(path.join(__dirname, "public")));

const server = http.createServer(app);
const { Server } = require("socket.io");

const io = new Server(server);

io.on("connection", (socket) => {
  socket.on("join-room", (roomId) => {
    socket.join(roomId);
    socket.room = roomId;
  });

  socket.on("leave-room", () => {
    const room = socket.room;
    if (room) {
      socket.leave(room);
    }
    socket.room = null;
  });

  socket.on("draw-start", (data) => {
    const Room = socket.room;
    socket.to(Room).emit("draw-start", data);
  });

  socket.on("drawing", (data) => {
    const Room = socket.room;
    socket.to(Room).emit("drawing", data);
  });
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
  console.log(`server started on port ${PORT}`);
});
