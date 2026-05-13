require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const env = require("./config/env");
const { connectRedis, disconnectRedis } = require("./config/redis");
const { configureChatSocket } = require("./sockets/chat.socket");
const {
  startExpirationMonitor,
  stopExpirationMonitor
} = require("./services/expiration.service");

async function startServer() {
  await connectRedis();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: env.CORS_ORIGIN,
      methods: ["GET", "POST"]
    }
  });

  configureChatSocket(io);
  startExpirationMonitor(io);

  server.listen(env.PORT, () => {
    console.log(`[server] listening on port ${env.PORT}`);
  });

  const shutdown = async () => {
    console.log("[server] shutting down...");
    stopExpirationMonitor();
    io.close();
    server.close(async () => {
      await disconnectRedis();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error("[server] failed to start:", error);
  process.exit(1);
});
