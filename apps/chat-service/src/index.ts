import express from "express";
import http from "http";
import cors from "cors";
import { Server } from "socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { Redis } from "ioredis";
import { config } from "./config.js";
import type { ChatMessage, FileMeta } from "@dc/shared";

const app = express();
app.use(cors({ origin: config.corsOrigin }));
app.get("/health", (_req, res) => res.json({ status: "ok" }));

const server = http.createServer(app);

async function bootstrap() {
  const io = new Server(server, {
    cors: { origin: config.corsOrigin },
    transports: ["websocket", "polling"]
  });

  // Redis adapter for horizontal scaling
  const pubClient = new Redis(config.redisUrl);
  const subClient = pubClient.duplicate();
  io.adapter(createAdapter(pubClient, subClient));

  io.use((socket, next) => {
    const q = socket.handshake.query as Record<string, string>;
    const auth = socket.handshake.auth as Record<string, string>;
    const username = (auth?.username || q?.username || `user-${Math.floor(Math.random() * 10000)}`).toString();
    socket.data.username = username;
    next();
  });

  io.on("connection", (socket) => {
    const username = socket.data.username as string;
    console.log(`Connected: ${username} (${socket.id})`);

    socket.on("join", (roomId: string, ack?: (ok: boolean) => void) => {
      if (!roomId) return ack?.(false);
      socket.join(roomId);
      ack?.(true);
      socket.to(roomId).emit("system", `${username} joined ${roomId}`);
    });

    socket.on("leave", (roomId: string, ack?: (ok: boolean) => void) => {
      socket.leave(roomId);
      ack?.(true);
      socket.to(roomId).emit("system", `${username} left ${roomId}`);
    });

    socket.on("typing", (roomId: string, isTyping: boolean) => {
      socket.to(roomId).emit("typing", { user: username, isTyping });
    });

    socket.on("message", (payload: Partial<ChatMessage>, ack?: (m: ChatMessage) => void) => {
      try {
        if (!payload?.roomId) return;
        const msg: ChatMessage = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          roomId: payload.roomId,
          sender: username,
          type: payload.type === "file" ? "file" : "text",
          content: payload.content || "",
          file: payload.file as FileMeta | undefined,
          timestamp: Date.now()
        };
        io.to(msg.roomId).emit("message", msg);
        ack?.(msg);
      } catch (e) {
        console.error(e);
      }
    });

    socket.on("disconnect", () => {
      console.log(`Disconnected: ${username} (${socket.id})`);
    });
  });

  server.listen(config.port, () => {
    console.log(`chat-service listening on http://localhost:${config.port}`);
  });
}

bootstrap().catch((e) => {
  console.error(e);
  process.exit(1);
});