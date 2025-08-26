import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import cors from "cors";
import { config } from "./config.js";

const app = express();
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

// Ensure uploads dir
const uploadDir = path.join(process.cwd(), "apps", "file-service", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Multer storage
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${unique}${ext}`);
  }
});
const upload = multer({ storage, limits: { fileSize: config.maxFileSize } });

// Static serving
app.use("/files", express.static(uploadDir));

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const file = req.file;
  const url = `${config.publicUrl}/files/${file.filename}`;
  res.json({
    url,
    name: file.originalname,
    size: file.size,
    contentType: file.mimetype
  });
});

app.listen(config.port, () => {
  console.log(`file-service listening on ${config.publicUrl}`);
});