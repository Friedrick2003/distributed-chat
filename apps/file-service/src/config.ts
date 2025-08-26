import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: parseInt(process.env.FILE_PORT || "5000", 10),
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  publicUrl: process.env.PUBLIC_URL || "http://localhost:5000",
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE_MB || "50", 10) * 1024 * 1024
};