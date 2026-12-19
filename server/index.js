'use strict';

const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const { NotesStore } = require('./notesStore');
const { SSEHub } = require('./sse');
const { validateCreateNote, validateUpdateNote } = require('./validation');

function createApp(options = {}) {
  const app = express();
  const dataFile = options.dataFile || process.env.DATA_FILE || path.join(__dirname, 'data', 'notes.json');
  const clientDistDir = options.clientDistDir || path.join(__dirname, '..', 'client', 'dist');

  const store = new NotesStore(dataFile);
  const sseHub = new SSEHub();

  app.disable('x-powered-by');

  // Security headers (defense in depth alongside safe React Markdown rendering)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
    );
    next();
  });

  // CORS for local dev or split hosting
  const corsOriginEnv = process.env.CORS_ORIGIN;
  if (corsOriginEnv) {
    const allowedOrigins = corsOriginEnv.split(',').map((o) => o.trim()).filter(Boolean);
    app.use(cors({ origin: allowedOrigins }));
  } else {
    app.use(cors());
  }

  app.use(express.json({ limit: '256kb' }));

  // Handle malformed JSON cleanly instead of crashing or returning HTML stack trace
  app.use((err, req, res, next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON in request body.' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Request payload is too large (max 256kb).' });
    }
    return next(err);
  });

  // Health check for hosting platforms (Render, Railway, Fly.io, Docker)
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      app: 'NoteNest',
      notesCount: store.getAll().length,
      liveClients: sseHub.count,
      timestamp: new Date().toISOString(),
    });
  });

  // Server-Sent Events endpoint for live sync across all browser tabs
  app.get('/events', (req, res) => {
    sseHub.addClient(req, res);
  });

  // GET /notes — Read all notes (pinned first, optional ?tag=... & ?q=...)
  app.get('/notes', (req, res) => {
    const { tag, q } = req.query;
    const notes = store.getAll({
      tag: typeof tag === 'string' ? tag : undefined,
      q: typeof q === 'string' ? q : undefined,
    });
    res.json(notes);
  });

  // GET /notes/:id — Read a single note
  app.get('/notes/:id', (req, res) => {
    const note = store.getById(req.params.id);
    if (!note) {
      return res.status(404).json({ error: `Note with id "${req.params.id}" was not found.` });
    }
    return res.json(note);
  });

  // POST /notes — Create a note
  app.post('/notes', (req, res) => {
    const result = validateCreateNote(req.body);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const note = store.create(result.data);
    const clientId = req.get('X-Client-Id') || null;
    sseHub.broadcast('note:created', { note, clientId });

    return res.status(201).json(note);
  });

  // PUT /notes/:id — Update a note
  app.put('/notes/:id', (req, res) => {
    const existing = store.getById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: `Note with id "${req.params.id}" was not found.` });
    }

    const result = validateUpdateNote(req.body);
    if (result.error) {
      return res.status(400).json({ error: result.error });
    }

    const updated = store.update(req.params.id, result.data);
    const clientId = req.get('X-Client-Id') || null;
    sseHub.broadcast('note:updated', { note: updated, clientId });

    return res.json(updated);
  });

  // DELETE /notes/:id — Delete a note
  app.delete('/notes/:id', (req, res) => {
    const removed = store.delete(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: `Note with id "${req.params.id}" was not found.` });
    }

    const clientId = req.get('X-Client-Id') || null;
    sseHub.broadcast('note:deleted', { id: removed.id, title: removed.title, clientId });

    return res.json({ message: 'Note deleted successfully.', id: removed.id });
  });

  // Serve built React app in production (single-server easy deploy!)
  const hasClientDist = fs.existsSync(path.join(clientDistDir, 'index.html'));
  if (hasClientDist) {
    app.use(express.static(clientDistDir));

    // Express 5 wildcard syntax for SPA fallback (never hijacks /notes API routes)
    app.get('/{*splat}', (req, res, next) => {
      if (req.path === '/notes' || req.path.startsWith('/notes/') || req.path === '/events' || req.path === '/health') {
        return next();
      }
      return res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  } else {
    app.get('/', (req, res) => {
      res.json({
        app: 'NoteNest API',
        status: 'running',
        endpoints: [
          'GET /notes',
          'GET /notes/:id',
          'POST /notes',
          'PUT /notes/:id',
          'DELETE /notes/:id',
          'GET /events (SSE live sync)',
          'GET /health',
        ],
        tip: 'Run `npm run build` in the project root to serve the React UI from this server.',
      });
    });
  }

  // Final error handler
  app.use((err, req, res, _next) => {
    console.error('[NoteNest Server Error]', err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return { app, store, sseHub };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3001;
  const { app, sseHub } = createApp();

  const server = app.listen(PORT, () => {
    console.log(`NoteNest server running at http://localhost:${PORT}`);
    console.log(`  REST API : http://localhost:${PORT}/notes`);
    console.log(`  Live Sync: http://localhost:${PORT}/events`);
    console.log(`  Health   : http://localhost:${PORT}/health`);
  });

  function gracefulShutdown() {
    sseHub.closeAll();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  }

  process.on('SIGINT', gracefulShutdown);
  process.on('SIGTERM', gracefulShutdown);
}

module.exports = { createApp };
