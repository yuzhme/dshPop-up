import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { apply } from '../src/host/index.js';

test('catalog route exposes current/workspace parts, legacy full, and invalid-part 400', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-route-'));
  try {
    await fs.mkdir(path.join(dir, 'docs'), { recursive: true });
    await fs.writeFile(path.join(dir, 'docs', 'cur.md'), 'x');
    await fs.writeFile(path.join(dir, 'docs', 'other.md'), 'x');
    const records = ['s1', 's2'].map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    const events = (name) => [
      { seq: 1, time: 1000, type: 'tool/call', data: { turn: 1, step: 1, callId: 'c-' + name, name: 'write', arguments: JSON.stringify({ file_path: 'docs/' + name, content: 'x' }) } },
      { seq: 2, time: 2000, type: 'tool/result', data: { turn: 1, step: 1, message: { role: 'tool', toolCallId: 'c-' + name, isError: false, content: [{ type: 'text', text: 'Created file' }] }, meta: { path: path.join(dir, 'docs', name), operation: 'create' } } },
      { seq: 3, time: 3000, type: 'deliverables/presented', data: { turn: 1, callId: 'deliver-' + name, files: [{ path: 'docs/' + name }] } },
    ];
    const byId = { s1: events('cur.md'), s2: events('other.md') };
    let route;
    const ctx = {
      get(name) {
        if (name === 'connection') return { fetch: { register: r => { route = r; return () => {}; } } };
        if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['s1', 's2'] }], archivedSessionIds: [] };
        if (name === 'sessionQuery') return { listSessions: async () => records, readSession: async id => ({ session: { id, cwd: dir, createdAt: 1 }, events: byId[id] }) };
        return undefined;
      },
      effect(fn) { fn(); },
    };
    apply(ctx, {});
    assert.ok(route);
    const call = async query => { const res = await route.fetch(new Request('http://localhost/api/plugins/dsh-output-reference?action=catalog&' + query)); return { status: res.status, body: await res.json() }; };
    const current = await call('session=s1&part=current');
    const workspace = await call('session=s1&part=workspace');
    const full = await call('session=s1');
    assert.equal(current.status, 200);
    assert.equal(current.body.part, 'current');
    assert.deepEqual(current.body.files.map(f => f.name), ['cur.md']);
    assert.deepEqual(workspace.body.files.map(f => f.name), ['other.md']);
    assert.equal(full.body.part, undefined);
    assert.deepEqual(full.body.files.map(f => f.name).sort(), ['cur.md', 'other.md']);
    assert.equal((await call('session=s1&part=bogus')).status, 400);
    assert.equal((await call('session=missing&part=current')).status, 403);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('sessions route scopes title reads to the current workspace and keeps legacy global listing', async () => {
  const records = ['s1', 's2', 's3', 's4', 's5'].map(id => ({ header: { id, cwd: id === 's5' ? 'C:/other' : 'C:/w', createdAt: 1, origin: id === 's3' ? 'subagent' : id === 's4' ? 'side' : undefined }, live: true, persisted: true }));
  let titleReads = [];
  let route;
  const ctx = {
    get(name) {
      if (name === 'connection') return { fetch: { register: r => { route = r; return () => {}; } } };
      if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: 'C:/w', sessionIds: ['s1', 's2', 's3', 's4'] }, { id: 'w2', path: 'C:/other', sessionIds: ['s5'] }], archivedSessionIds: ['s2'] };
      if (name === 'sessionQuery') return {
        listSessions: async () => records,
        readTitleSnapshots: async (ids) => {
          titleReads = [...ids];
          return ids.map(id => ({ status: 'fulfilled', sessionId: id, value: { title: 'Title ' + id } }));
        },
      };
      return undefined;
    },
    effect(fn) { fn(); },
  };
  apply(ctx, {});
  const call = async query => { const res = await route.fetch(new Request('http://localhost/api/plugins/dsh-output-reference?action=sessions&' + query)); return { status: res.status, body: await res.json() }; };
  const scoped = await call('session=s1');
  assert.equal(scoped.status, 200);
  assert.deepEqual(scoped.body.sessions.map(s => s.id), ['s1', 's2']);
  assert.equal(scoped.body.sessions[1].archived, true);
  assert.equal(scoped.body.sessions[1].title, 'Title s2');
  assert.deepEqual(titleReads, ['s1', 's2'], 'only scoped sessions pay for title snapshots');
  const legacy = await call('');
  assert.equal(legacy.status, 200);
  assert.deepEqual(legacy.body.sessions.map(s => s.id), ['s1', 's2', 's3', 's4', 's5']);
  assert.deepEqual(titleReads, ['s1', 's2', 's3', 's4', 's5'], 'legacy callers retain the global listing');
  assert.equal((await call('session=missing')).status, 403);
});
