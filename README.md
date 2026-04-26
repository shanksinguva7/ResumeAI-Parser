# ResumeAI Parser

An AI-powered recruiter screening tool that processes bulk resumes, extracts structured candidate data, and ranks applicants by suitability for a target role — all running locally.

## Features

- **Bulk Upload** — Drag-and-drop multiple PDF or DOCX files at once
![alt text](<Screenshot 2026-04-26 174121.png>)

![alt text](<Screenshot 2026-04-26 175238.png>)

- **Suitability Scoring** — Each candidate receives a 0–100 score with an AI-generated explanation relative to your target role
- **Ranked Dashboard** — Candidates sorted by score for at-a-glance comparison
![alt text](<Screenshot 2026-04-26 175422.png>)

- **AI Extraction** — Gemini 2.0 Flash parses names, skills, education, experience, and projects from raw resume text
- **Detailed Profiles** — Timeline view of each candidate's experience, education, and projects
![alt text](<Screenshot 2026-04-26 175436-1.png>)

- **Persistent History** — All parsed resumes stored in a local SQLite database for future reference
![alt text](<Screenshot 2026-04-26 174145.png>)

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS 4, Framer Motion |
| Backend | Node.js, Express 4, tsx |
| Database | SQLite (better-sqlite3) |
| Build | Vite 6 |
| AI | Google Gemini 2.0 Flash (`@google/genai`) |
| File Parsing | PDF.js (PDFs), Mammoth (DOCX) |

## Prerequisites

- Node.js 18+
- A [Google Gemini API key](https://aistudio.google.com/app/apikey)

## Getting Started

1. **Clone the repository**

   ```bash
   git clone <repo-url>
   cd ResumeAi
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create a `.env` file in the project root:

   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   APP_URL=http://localhost:3000
   ```

4. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the full-stack dev server with HMR |
| `npm run build` | Bundle the frontend for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Type-check with TypeScript (no emit) |
| `npm run clean` | Remove the `dist/` build directory |

## Project Structure

```
ResumeAi/
├── src/
│   ├── App.tsx              # Main SPA (upload, results, history views)
│   ├── main.tsx             # React entry point
│   ├── types.ts             # TypeScript interfaces (ResumeData, ParsedResume)
│   ├── index.css            # Tailwind imports + global styles
│   └── services/
│       └── parser.ts        # Text extraction (PDF/DOCX) + Gemini AI parsing
├── server.ts                # Express server + SQLite setup + REST API
├── vite.config.ts           # Vite config with React and Tailwind plugins
├── tsconfig.json            # TypeScript compiler config
├── index.html               # HTML entry point
└── resumes.db               # SQLite database (auto-created on first run)
```

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/resumes` | List all stored resumes |
| `POST` | `/api/resumes` | Save a newly parsed resume |
| `GET` | `/api/resumes/:id` | Fetch a single resume by ID |

## How It Works

1. The user uploads one or more resume files and enters a target job title.
2. PDF.js or Mammoth extracts raw text from each file on the client side.
3. The raw text is sent to the Gemini API with a structured prompt that enforces a strict JSON output schema.
4. The parsed result — including suitability score and AI reasoning — is saved to the local SQLite database via the Express API.
5. Candidates are displayed ranked by score with full profile detail views available.

## Database Schema

```sql
CREATE TABLE resumes (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  name              TEXT,
  email             TEXT,
  phone             TEXT,
  skills            TEXT,
  education         TEXT,
  experience        TEXT,
  projects          TEXT,
  target_job        TEXT,
  suitability_score INTEGER,
  suitability_reason TEXT,
  raw_text          TEXT,
  created_at        DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## License

MIT
