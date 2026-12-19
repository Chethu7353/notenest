# Program 08 — Prompt Log

> **Lab:** AI-Assisted Software Development Lab · Program 08 (“Two Minds, One AI”)  
> **Team:** Asha (The Prompter) · Ravi (The Reviewer) · AI (Writes the code)  
> **Goal:** Build **NoteNest**, a live-syncing Markdown note-taking app.

| Step | Lead | Prompt Summary | Reviewer Check | Status |
|---|---|---|---|---|
| 1 · Notes API | Asha | Build an Express API for notes with `POST`, `GET`, `PUT`, and `DELETE`. Shape: `title`, `content`, `tags`, `colour`, `pinned`, `createdAt`. | POST with no title returns `400`; PUT missing ID returns `404`; double DELETE returns `200` then `404`; malformed JSON returns `400`. | ✅ Passed |
| 2 · React Interface | Ravi | Build a React card grid with mood colours, pin-to-top section, clickable tag chips, live search bar, and a pop-up add/edit form. | Pinned notes always appear at the top; cards fit tightly in a masonry grid across desktop and mobile. | ✅ Passed |
| 3 · Live Sync | Asha | Add server live sync (`GET /events` via SSE) so all open tabs receive `create`, `update`, and `delete` events immediately. | Open two tabs side by side; adding, editing, pinning, or deleting in Tab A updates Tab B immediately without reload. | ✅ Passed |
| 4 · Markdown Preview | Ravi | Add safe Markdown rendering (`# Heading`, `- item`, checkboxes, bold, code) with an Edit / Preview switch in the modal. | Safety check: raw HTML (`<script>`, `<img onerror>`) and `javascript:` links never execute. | ✅ Passed |
| 5 · Export | Team | Add a PDF button and a download button for saving all notes as a `.md` file. | Both buttons export clean, readable output reflecting the current note list and pinned order. | ✅ Passed |
