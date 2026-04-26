import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("resumes.db");
console.log("Database initialized at resumes.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS resumes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    phone TEXT,
    skills TEXT,
    education TEXT,
    experience TEXT,
    projects TEXT,
    target_job TEXT,
    suitability_score INTEGER,
    suitability_reason TEXT,
    raw_text TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Migration: Add columns if they don't exist (for existing databases)
try {
  db.exec("ALTER TABLE resumes ADD COLUMN suitability_score INTEGER");
} catch (e) {}
try {
  db.exec("ALTER TABLE resumes ADD COLUMN suitability_reason TEXT");
} catch (e) {}
try {
  db.exec("ALTER TABLE resumes ADD COLUMN projects TEXT");
} catch (e) {}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // API Routes
  app.get("/api/resumes", (req, res) => {
    try {
      const resumes = db.prepare("SELECT * FROM resumes ORDER BY created_at DESC").all();
      res.json(resumes);
    } catch (error) {
      console.error("Error fetching resumes:", error);
      res.status(500).json({ error: "Failed to fetch resumes" });
    }
  });

  app.post("/api/resumes", (req, res) => {
    const { name, email, phone, skills, education, experience, projects, target_job, suitability_score, suitability_reason, raw_text } = req.body;
    try {
      const stmt = db.prepare(`
        INSERT INTO resumes (name, email, phone, skills, education, experience, projects, target_job, suitability_score, suitability_reason, raw_text)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const result = stmt.run(name, email, phone, skills, education, experience, projects, target_job, suitability_score, suitability_reason, raw_text);
      res.json({ id: result.lastInsertRowid });
    } catch (error) {
      console.error("Error saving resume:", error);
      res.status(500).json({ error: "Failed to save resume" });
    }
  });

  app.get("/api/resumes/:id", (req, res) => {
    try {
      const resume = db.prepare("SELECT * FROM resumes WHERE id = ?").get(req.params.id);
      if (resume) {
        res.json(resume);
      } else {
        res.status(404).json({ error: "Resume not found" });
      }
    } catch (error) {
      console.error("Error fetching resume by ID:", error);
      res.status(500).json({ error: "Failed to fetch resume" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    // Explicitly handle index.html for SPA
    app.get("*", async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = fs.readFileSync(path.resolve(__dirname, "index.html"), "utf-8");
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    console.log("Starting in production mode...");
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
