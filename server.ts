import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import {
  handleChat,
  handleCourseCurriculum,
  handleSearch,
  handleTranscribe,
} from "./api/_lib/courseApi.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Shared API endpoints (mirrored 1:1 as Vercel Serverless Functions in /api/*.ts)
app.post("/api/search", async (req, res) => {
  const result = await handleSearch(req.body || {});
  res.status(result.status).json(result.json);
});

app.post("/api/course-curriculum", async (req, res) => {
  const result = await handleCourseCurriculum(req.body || {});
  res.status(result.status).json(result.json);
});

app.post("/api/chat", async (req, res) => {
  const result = await handleChat(req.body || {});
  res.status(result.status).json(result.json);
});

app.post("/api/transcribe", async (req, res) => {
  const result = await handleTranscribe(req.body || {});
  res.status(result.status).json(result.json);
});

// Mount Vite in dev or static dist in production
if (process.env.NODE_ENV !== "production") {
  const { createServer: createViteServer } = await import("vite");
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.join(__dirname, "dist")));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(__dirname, "dist", "index.html"));
  });
}

app.listen(port, "0.0.0.0", () => {
  console.log(`SearchCourse full-stack server running on http://0.0.0.0:${port}`);
});
