const express = require("express");
const http = require("http");
const socketIo = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

app.use(express.static(__dirname)); // serve index.html

const box = 20;
const gridSize = 30;
let foods = [];
let snakes = {};

setInterval(() => {
  foods.push({
    x: Math.floor(Math.random() * gridSize) * box,
    y: Math.floor(Math.random() * gridSize) * box
  });
}, 1000);

setInterval(() => {
  for (let id in snakes) {
    let snake = snakes[id];
    if (!snake) continue;

    let head = { x: snake.body[0].x, y: snake.body[0].y };
    if (snake.dir === "LEFT") head.x -= box;
    if (snake.dir === "RIGHT") head.x += box;
    if (snake.dir === "UP") head.y -= box;
    if (snake.dir === "DOWN") head.y += box;

    let ate = false;
    foods = foods.filter(f => {
      if (head.x === f.x && head.y === f.y) {
        snake.score++;
        ate = true;
        return false;
      }
      return true;
    });
    if (!ate) snake.body.pop();

    snake.body.unshift(head);

    if (head.x < 0 || head.y < 0 || head.x >= gridSize * box || head.y >= gridSize * box) {
      snake.dead = true;
    }
  }

  io.emit("state", { snakes, foods });
}, 150);

io.on("connection", socket => {
  console.log("Player connected:", socket.id);

  snakes[socket.id] = {
    body: [{ x: Math.floor(Math.random() * gridSize) * box, y: Math.floor(Math.random() * gridSize) * box }],
    dir: "RIGHT",
    score: 0,
    color: `hsl(${Math.random() * 360}, 70%, 50%)`,
    dead: false
  };

  socket.on("dir", d => {
    snakes[socket.id].dir = d;
  });

  socket.on("disconnect", () => {
    console.log("Player disconnected:", socket.id);
    delete snakes[socket.id];
  });
});

server.listen(process.env.PORT || 3000, () => console.log("Server running"));
