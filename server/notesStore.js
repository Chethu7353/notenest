'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

function createSeedNotes() {
  const now = Date.now();
  return [
    {
      id: crypto.randomUUID(),
      title: 'Welcome to NoteNest',
      content: `# Two Minds, One AI

**NoteNest** is your live-syncing Markdown notebook built for **Program 08**.

- Open this app in **two browser tabs**
- Create, edit, pin, or delete a note in Tab A
- Watch Tab B update **instantly**

> *AI writes the code. Humans decide if it is good.*`,
      tags: ['welcome', 'lab-08', 'markdown'],
      colour: 'plum',
      pinned: true,
      createdAt: new Date(now - 1000 * 60 * 60 * 6).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 6).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: 'Groceries',
      content: `# Groceries

- Milk (2L)
- Whole wheat bread
- Fresh spinach & tomatoes
- Filter coffee beans
- Honey & oats

**Tip:** Click the **Edit / Preview** switch inside the note pop-up to write Markdown effortlessly.`,
      tags: ['personal', 'shopping'],
      colour: 'gold',
      pinned: true,
      createdAt: new Date(now - 1000 * 60 * 60 * 4).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 4).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: 'Daily Routine',
      content: `### Morning
- [x] 06:30 — Wake up & hydrate
- [x] 07:00 — 30 min walk / stretch
- [ ] 08:30 — Review lab prompt log

### Afternoon
- Pair programming session (Asha + Ravi)
- Run edge-case tests on \`POST /notes\`

### Evening
- Export weekly summary as \`.md\` or PDF`,
      tags: ['routine', 'daily', 'habits'],
      colour: 'teal',
      pinned: false,
      createdAt: new Date(now - 1000 * 60 * 60 * 3).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 3).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: 'Ravi’s Edge-Case Checklist',
      content: `Before approving any code:

1. \`POST /notes\` with **no title** → returns \`400\` with a clear message
2. \`PUT /notes/:id\` with a **missing id** → returns \`404\`, no crash
3. \`DELETE /notes/:id\` **twice** → second request returns \`404\`
4. **Safety check:** raw HTML like \`<script>alert(1)</script>\` never executes`,
      tags: ['testing', 'security', 'api'],
      colour: 'coral',
      pinned: false,
      createdAt: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: 'Asha’s Prompt Log Ideas',
      content: `Keep every prompt **clear, specific, and testable**:

- *"Build an Express API for notes. Add POST, GET, PUT and DELETE."*
- *"Add server live sync so all clients get changes immediately."*
- *"Ensure pinned notes always appear at the top of the card grid."*`,
      tags: ['prompts', 'lab-08'],
      colour: 'sage',
      pinned: false,
      createdAt: new Date(now - 1000 * 60 * 45).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 45).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      title: 'Quick Markdown Cheat Sheet',
      content: `Try these symbols in any note:

- \`# Heading\` for big titles
- \`**bold**\` and \`*italic*\`
- \`- item\` for bullet lists
- \`- [x] done\` for task checkboxes
- \`\\\`code\\\`\` for inline snippets`,
      tags: ['markdown', 'tips'],
      colour: 'sky',
      pinned: false,
      createdAt: new Date(now - 1000 * 60 * 15).toISOString(),
      updatedAt: new Date(now - 1000 * 60 * 15).toISOString(),
    },
  ];
}

function sortNotes(notes) {
  return [...notes].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) {
      return a.pinned ? -1 : 1;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

class NotesStore {
  constructor(filePath) {
    this.filePath = path.resolve(filePath);
    this.notes = [];
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.notes = sortNotes(parsed);
          return;
        }
      }
    } catch (err) {
      console.warn(`[NotesStore] Failed to read ${this.filePath}, starting with seed notes:`, err.message);
    }

    this.notes = sortNotes(createSeedNotes());
    this.persist();
  }

  persist() {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.notes, null, 2), 'utf8');
    fs.renameSync(tmpPath, this.filePath);
  }

  getAll({ tag, q } = {}) {
    let result = sortNotes(this.notes);

    if (typeof tag === 'string' && tag.trim().length > 0) {
      const target = tag.trim().toLowerCase();
      result = result.filter(
        (note) => Array.isArray(note.tags) && note.tags.some((t) => t.toLowerCase() === target)
      );
    }

    if (typeof q === 'string' && q.trim().length > 0) {
      const query = q.trim().toLowerCase();
      result = result.filter((note) => {
        const inTitle = (note.title || '').toLowerCase().includes(query);
        const inContent = (note.content || '').toLowerCase().includes(query);
        const inTags = Array.isArray(note.tags) && note.tags.some((t) => t.toLowerCase().includes(query));
        return inTitle || inContent || inTags;
      });
    }

    return result;
  }

  getById(id) {
    return this.notes.find((note) => note.id === id) || null;
  }

  create(data) {
    const now = new Date().toISOString();
    const note = {
      id: crypto.randomUUID(),
      title: data.title,
      content: data.content,
      tags: data.tags,
      colour: data.colour,
      pinned: data.pinned,
      createdAt: now,
      updatedAt: now,
    };
    this.notes.push(note);
    this.notes = sortNotes(this.notes);
    this.persist();
    return note;
  }

  update(id, patch) {
    const index = this.notes.findIndex((note) => note.id === id);
    if (index === -1) return null;

    const updated = {
      ...this.notes[index],
      ...patch,
      id: this.notes[index].id,
      createdAt: this.notes[index].createdAt,
      updatedAt: new Date().toISOString(),
    };

    this.notes[index] = updated;
    this.notes = sortNotes(this.notes);
    this.persist();
    return updated;
  }

  delete(id) {
    const index = this.notes.findIndex((note) => note.id === id);
    if (index === -1) return null;

    const [removed] = this.notes.splice(index, 1);
    this.persist();
    return removed;
  }
}

module.exports = { NotesStore, createSeedNotes, sortNotes };
