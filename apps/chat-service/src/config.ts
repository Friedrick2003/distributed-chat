import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: parseInt(process.env.CHAT_PORT || "4000", 10),
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173"
};