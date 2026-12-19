'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { createApp } = require('./index');

function createTestServer() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'notenest-test-'));
  const dataFile = path.join(tmpDir, 'notes.json');
  const { app, sseHub } = createApp({
    dataFile,
    clientDistDir: path.join(tmpDir, 'no-dist'),
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      const baseUrl = `http://127.0.0.1:${port}`;
      resolve({
        baseUrl,
        dataFile,
        cleanup: () =>
          new Promise((done) => {
            sseHub.closeAll();
            server.close(() => {
              fs.rmSync(tmpDir, { recursive: true, force: true });
              done();
            });
          }),
      });
    });
  });
}

test('GET /health returns ok status', async () => {
  const { baseUrl, cleanup } = await createTestServer();
  try {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.equal(body.app, 'NoteNest');
    assert.ok(body.notesCount > 0);
  } finally {
    await cleanup();
  }
});

test('POST /notes creates a note with expected shape', async () => {
  const { baseUrl, cleanup } = await createTestServer();
  try {
    const res = await fetch(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Buy milk',
        content: '# Groceries\n- milk\n- eggs',
        tags: ['Shopping', ' daily ', 'shopping'],
        colour: 'gold',
        pinned: true,
      }),
    });
    assert.equal(res.status, 201);
    const note = await res.json();
    assert.ok(typeof note.id === 'string' && note.id.length > 0);
    assert.equal(note.title, 'Buy milk');
    assert.equal(note.content, '# Groceries\n- milk\n- eggs');
    assert.deepEqual(note.tags, ['shopping', 'daily']);
    assert.equal(note.colour, 'gold');
    assert.equal(note.pinned, true);
    assert.ok(!Number.isNaN(Date.parse(note.createdAt)));
  } finally {
    await cleanup();
  }
});

test('Ravi edge case 1: POST /notes with no title returns clear 400 error', async () => {
  const { baseUrl, cleanup } = await createTestServer();
  try {
    for (const payload of [{ content: 'missing title' }, { title: '' }, { title: '   ' }, { title: 123 }]) {
      const res = await fetch(`${baseUrl}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.ok(body.error && /title/i.test(body.error));
    }
  } finally {
    await cleanup();
  }
});

test('Ravi edge case 2: PUT /notes/:id with non-existent id returns 404', async () => {
  const { baseUrl, cleanup } = await createTestServer();
  try {
    const res = await fetch(`${baseUrl}/notes/does-not-exist-123`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Updated' }),
    });
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.ok(body.error && /not found/i.test(body.error));
  } finally {
    await cleanup();
  }
});

test('Ravi edge case 3: DELETE the same note twice returns 200 then 404', async () => {
  const { baseUrl, cleanup } = await createTestServer();
  try {
    const createdRes = await fetch(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Delete me twice' }),
    });
    const created = await createdRes.json();

    const firstDelete = await fetch(`${baseUrl}/notes/${created.id}`, { method: 'DELETE' });
    assert.equal(firstDelete.status, 200);

    const secondDelete = await fetch(`${baseUrl}/notes/${created.id}`, { method: 'DELETE' });
    assert.equal(secondDelete.status, 404);
    const body = await secondDelete.json();
    assert.ok(body.error && /not found/i.test(body.error));
  } finally {
    await cleanup();
  }
});

test('GET /notes keeps pinned notes first and supports tag + search filters', async () => {
  const { baseUrl, cleanup } = await createTestServer();
  try {
    await fetch(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Pinned Zeta',
        content: 'important search-needle-alpha',
        tags: ['uniquefiltertag'],
        pinned: true,
      }),
    });
    await fetch(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Regular Alpha',
        content: 'normal note',
        tags: ['uniquefiltertag'],
        pinned: false,
      }),
    });

    const allRes = await fetch(`${baseUrl}/notes`);
    const allNotes = await allRes.json();
    const firstUnpinned = allNotes.findIndex((n) => !n.pinned);
    if (firstUnpinned !== -1) {
      for (let i = firstUnpinned; i < allNotes.length; i += 1) {
        assert.equal(allNotes[i].pinned, false);
      }
    }

    const tagRes = await fetch(`${baseUrl}/notes?tag=uniquefiltertag`);
    const tagged = await tagRes.json();
    assert.equal(tagged.length, 2);
    assert.equal(tagged[0].title, 'Pinned Zeta');

    const qRes = await fetch(`${baseUrl}/notes?q=search-needle-alpha`);
    const searched = await qRes.json();
    assert.equal(searched.length, 1);
    assert.equal(searched[0].title, 'Pinned Zeta');
  } finally {
    await cleanup();
  }
});

test('Malformed JSON returns 400 instead of 500', async () => {
  const { baseUrl, cleanup } = await createTestServer();
  try {
    const res = await fetch(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid json',
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.ok(/json/i.test(body.error));
  } finally {
    await cleanup();
  }
});

test('Step 3: SSE /events broadcasts live create, update, and delete events', async () => {
  const { baseUrl, cleanup } = await createTestServer();
  const received = [];

  try {
    let req;
    const connected = new Promise((resolve, reject) => {
      req = http.get(`${baseUrl}/events`, (res) => {
        res.setEncoding('utf8');
        let buffer = '';
        res.on('data', (chunk) => {
          buffer += chunk;
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop();
          for (const block of blocks) {
            const eventLine = block.split('\n').find((l) => l.startsWith('event:'));
            const dataLine = block.split('\n').find((l) => l.startsWith('data:'));
            if (eventLine && dataLine) {
              const event = eventLine.replace('event:', '').trim();
              const data = JSON.parse(dataLine.replace('data:', '').trim());
              received.push({ event, data });
              if (event === 'connected') resolve();
            }
          }
        });
      });
      req.on('error', reject);
    });

    await connected;

    const createRes = await fetch(`${baseUrl}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': 'tab-a' },
      body: JSON.stringify({ title: 'Live Sync Milk', content: '- Buy milk' }),
    });
    const created = await createRes.json();

    await fetch(`${baseUrl}/notes/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Client-Id': 'tab-a' },
      body: JSON.stringify({ pinned: true }),
    });

    await fetch(`${baseUrl}/notes/${created.id}`, {
      method: 'DELETE',
      headers: { 'X-Client-Id': 'tab-a' },
    });

    await new Promise((resolve) => setTimeout(resolve, 150));
    req.destroy();

    const eventNames = received.map((e) => e.event);
    assert.ok(eventNames.includes('connected'));
    assert.ok(eventNames.includes('note:created'));
    assert.ok(eventNames.includes('note:updated'));
    assert.ok(eventNames.includes('note:deleted'));
  } finally {
    await cleanup();
  }
});
