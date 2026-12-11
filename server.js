const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "0.0.0.0";

app.use(express.static(path.join(__dirname, "public")));
app.use("/node_modules", express.static(path.join(__dirname, "node_modules")));
app.get("/health", (_req, res) => res.json({ ok: true, game: "CricketToon 3D" }));

const rooms = new Map();

function roomSnapshot(room) {
  return {
    code: room.code,
    players: [...room.players.values()].map(p => ({
      id: p.id, nickname: p.nickname, color: p.color, ready: p.ready
    })),
    hostId: room.hostId,
    score: room.score,
    wickets: room.wickets,
    overs: room.overs
  };
}
function emitRoom(room) {
  io.to(room.code).emit("room:update", roomSnapshot(room));
}
function makeCode() {
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

io.on("connection", socket => {
  socket.on("room:create", ({ nickname, color } = {}, reply = () => {}) => {
    const code = makeCode();
    const player = {
      id: socket.id,
      nickname: String(nickname || "Jogador").slice(0, 14),
      color: color || "#ffd84d",
      ready: true
    };
    const room = {
      code, hostId: socket.id, players: new Map([[socket.id, player]]),
      score: 0, wickets: 0, overs: "0.0", lastAction: 0
    };
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    reply({ ok: true, room: roomSnapshot(room) });
    emitRoom(room);
  });

  socket.on("room:join", ({ code, nickname, color } = {}, reply = () => {}) => {
    code = String(code || "").trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) return reply({ ok: false, message: "Sala não encontrada." });
    if (room.players.size >= 4) return reply({ ok: false, message: "A sala já está cheia." });
    if ([...room.players.values()].some(p => p.nickname.toLowerCase() === String(nickname || "Jogador").toLowerCase()))
      return reply({ ok: false, message: "Esse apelido já está sendo usado na sala." });
    room.players.set(socket.id, {
      id: socket.id, nickname: String(nickname || "Jogador").slice(0, 14),
      color: color || "#74bd55", ready: true
    });
    socket.join(code);
    socket.data.roomCode = code;
    reply({ ok: true, room: roomSnapshot(room) });
    emitRoom(room);
  });

  socket.on("game:hit", () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || Date.now() - room.lastAction < 500) return;
    room.lastAction = Date.now();
    // O servidor decide o resultado; o cliente apenas solicita a rebatida.
    const roll = Math.random();
    const validRuns = roll > 0.88 ? 6 : roll > 0.68 ? 4 : roll > 0.43 ? 2 : roll > 0.22 ? 1 : 0;
    room.score += validRuns;
    room.overs = nextOver(room.overs);
    if (validRuns === 0 && Math.random() < 0.18) room.wickets += 1;
    const timing = validRuns >= 4 ? "Rebatida excelente!" : validRuns > 0 ? "Boa rebatida!" : "Defendida!";
    io.to(room.code).emit("game:result", {
      runs: validRuns, timing, snapshot: roomSnapshot(room)
    });
    emitRoom(room);
  });

  socket.on("player:move", data => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    socket.to(room.code).volatile.emit("player:moved", {
      id: socket.id,
      x: clamp(Number(data?.x) || 0, -8, 8),
      z: clamp(Number(data?.z) || 0, -8, 8),
      rotation: Number(data?.rotation) || 0
    });
  });

  socket.on("room:leave", () => leaveRoom(socket));
  socket.on("disconnect", () => leaveRoom(socket));
});

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
function nextOver(value) {
  let [over, ball] = value.split(".").map(Number);
  ball++;
  if (ball === 6) { over++; ball = 0; }
  return `${over}.${ball}`;
}
function leaveRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.data.roomCode = null;
  if (!room) return;
  room.players.delete(socket.id);
  socket.leave(code);
  if (room.players.size === 0) rooms.delete(code);
  else {
    if (room.hostId === socket.id) room.hostId = room.players.keys().next().value;
    emitRoom(room);
  }
}

server.listen(PORT, HOST, () => {
  console.log(`CricketToon 3D ativo na porta ${PORT}.`);
  console.log(`Acesso sugerido: http://crickettoon.local:${PORT}`);
  console.log(`Rede local: descubra o IP deste computador e use a porta ${PORT}.`);
});