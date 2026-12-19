# NoteNest

> **AI-Assisted Software Development Lab · Program 08 — “Two Minds, One AI”**  
> A live-syncing Markdown note-taking web app built with Express, React, and Server-Sent Events (SSE).

![Stack](https://img.shields.io/badge/Express-5-4A1C31?style=flat-square) ![Stack](https://img.shields.io/badge/React-19-2F6E75?style=flat-square) ![Stack](https://img.shields.io/badge/Live%20Sync-SSE-D8A23E?style=flat-square) ![Stack](https://img.shields.io/badge/Deploy-Render%20%7C%20Railway%20%7C%20Docker-B84A39?style=flat-square)

---

## Five Steps, One App

| Step | Feature | What was built |
|---|---|---|
| **1** | **Notes API** | Express REST API (`GET /notes`, `GET /notes/:id`, `POST /notes`, `PUT /notes/:id`, `DELETE /notes/:id`, `GET /health`) with strict validation, safe JSON file persistence, and clear `400`/`404` errors |
| **2** | **React Interface** | Responsive CSS masonry card grid, 8 mood colour themes, Pinned section kept on top, interactive tag chips, instant search bar (`/`), and accessible native `<dialog>` add/edit pop-up form |
| **3** | **Live Sync** | Server-Sent Events (`GET /events`) broadcast `create`, `update`, and `delete` events to every open tab in real time, with automatic reconnect and toast notifications |
| **4** | **Markdown Preview** | Safe Markdown rendering (`# Heading`, lists, task checkboxes, bold, inline code, links) with an **Edit / Preview** switch and formatting toolbar — raw HTML & unsafe `javascript:` URLs are blocked |
| **5** | **Export** | One-click **Export .md** (downloads a formatted Markdown file) and **PDF** button (clean vector print layout) |

### Note Shape

Every layer shares this exact schema:

```json
{
  "id": "uuid",
  "title": "Groceries",
  "content": "# Groceries\n- Milk\n- Bread",
  "tags": ["personal", "shopping"],
  "colour": "gold",
  "pinned": true,
  "createdAt": "2026-12-19T09:00:00.000Z",
  "updatedAt": "2026-12-19T09:00:00.000Z"
}
```

---

## Run Locally

Requires **Node.js 20+**.

```bash
# 1. Install dependencies for server & client
npm run install:all

# 2. Start both dev servers (API on :3001, React on :5173)
npm run dev
```

Or build and run as a **single production server**:

```bash
npm run build
npm start
# Open http://localhost:3001
```

### Run Tests (Ravi's Edge-Case Suite)

```bash
npm test
```

Verified automated tests include:
- `GET /health` responds `200 OK`
- `POST /notes` creates a valid note with normalized tags and `createdAt`
- `POST /notes` with missing/blank/invalid title returns clear `400` error
- `PUT /notes/:id` with non-existent ID returns clear `404` error
- `DELETE /notes/:id` twice returns `200` then `404` without crashing
- Malformed JSON body returns `400` instead of crashing
- `GET /notes` returns pinned notes first and supports `?tag=` and `?q=`
- `GET /events` streams live `note:created`, `note:updated`, and `note:deleted` SSE events

---

## Safety Check (Step 4)

- Uses `react-markdown` with `remark-gfm` and **never** uses `dangerouslySetInnerHTML` or `rehype-raw`.
- Raw HTML tags such as `<script>alert(1)</script>` or `<img onerror=...>` render strictly as harmless text.
- Custom `urlTransform` allows only `http:`, `https:`, `mailto:`, `#`, and `/` links — blocking `javascript:`, `data:`, and `vbscript:`.
- Express sets defensive headers including `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy`.

---

## Easy One-Click Deployment

### Option A: Render (Free tier)
1. Push this repo to GitHub (already done if initialized via this project).
2. On [Render](https://render.com), click **New → Blueprint** and select this repository.
3. Render automatically reads `render.yaml`, builds the React client, starts the Express server, and checks `/health`.

### Option B: Railway
1. On [Railway](https://railway.app), click **New Project → Deploy from GitHub repo**.
2. Railway automatically uses `railway.json` to run `npm run install:all && npm run build` and `npm start`.

### Option C: Docker
```bash
docker build -t notenest .
docker run -p 3001:3001 -v notenest_data:/app/server/data notenest
```

### Environment Variables (optional)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3001` | HTTP port (automatically injected by cloud hosts) |
| `DATA_FILE` | `server/data/notes.json` | JSON storage file path (mount a persistent disk here in production) |
| `CORS_ORIGIN` | *(open)* | Comma-separated allowed origins for split hosting |

---

## Project Structure

```text
├── server/
│   ├── index.js          # Express API, SSE hub, security headers, SPA fallback
│   ├── notesStore.js     # Atomic JSON persistence + seed notes + sorting
│   ├── validation.js     # Strict input validation for all endpoints
│   ├── sse.js            # Server-Sent Events broadcaster + keepalive
│   └── notes.test.js     # Automated test suite (Node built-in test runner)
├── client/
│   ├── src/
│   │   ├── components/   # Header, TagFilterBar, NoteCard, NoteModal, SafeMarkdown, etc.
│   │   ├── utils/        # Markdown & PDF export utilities
│   │   ├── api.js        # REST client + EventSource live sync subscriber
│   │   ├── constants.js  # Mood colour palette, date formatting, sorting
│   │   └── index.css     # Editorial theme, masonry layout, native dialog & print CSS
├── scripts/dev.js        # Concurrent local dev runner
├── Dockerfile            # Production multi-stage container
├── render.yaml           # Render Blueprint config
├── railway.json          # Railway config
└── PROMPT_LOG.md         # Program 08 prompt log
```

---

## License

MIT
