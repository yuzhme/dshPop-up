import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { foldSession } from '../src/host/evidence.js';
import { OutputCatalog } from '../src/host/catalog.js';

const cwd = 'C:\\Work\\Project';
const msg = (role, content, extra = {}) => ({ id: 'm', role, content, source: role === 'tool' ? { kind: 'tool', callId: 'x' } : { kind: 'user' }, ...extra });
const call = (seq, id, name, args) => ({ seq, time: seq * 1000, type: 'assistant/message', data: { turn: 1, step: 1, message: msg('assistant', [{ type: 'tool-call', id, name, arguments: JSON.stringify(args) }]) } });
const rawCall = (seq, id, name, args) => ({ seq, time: seq * 1000, type: 'tool/call', data: { turn: 1, step: 1, callId: id, name, arguments: JSON.stringify(args) } });
const result = (seq, id, text, opts = {}) => ({ seq, time: seq * 1000, type: 'tool/result', data: { turn: 1, step: 1, message: msg('tool', [{ type: 'text', text }], { toolCallId: id, isError: opts.error === true }), ...(opts.meta ? { meta: opts.meta } : {}), ...(opts.error ? { error: { name: 'Err', code: 'E' } } : {}) } });
const header = { id: 's1', cwd, createdAt: 1 };

test('evidence includes only successful mutations, preserves order, ignores reads/failures, captures presented files', async () => {
      const events = [
    rawCall(1, 'c1', 'write', { file_path: 'out/123-new.ts', content: 'x' }), result(2, 'c1', 'Created file', { meta: { path: cwd + '\\out\\123-new.ts', operation: 'create' } }),
    rawCall(3, 'c2', 'read', { file_path: 'README.md' }), result(4, 'c2', 'read content'),
    rawCall(5, 'c3', 'write', { file_path: 'out/failed.md' }), result(6, 'c3', 'EACCES', { error: true, meta: { path: cwd + '\\out\\failed.md' } }),
    rawCall(7, 'c4', 'read', { file_path: 'src/other.ts' }), result(8, 'c4', 'ok'),
    { seq: 9, type: 'deliverables/presented', time: 9000, data: { turn: 1, files: [{ path: 'docs/report.md' }] } },
  ];
  const got = foldSession(header, events);
  assert.deepEqual(got.map(e => [e.kind, e.path]), [
    ['create', cwd + '\\out\\123-new.ts'],
    ['delivery', cwd + '\\docs\\report.md'],
  ]);
});

test('successful PTC nested mutations are folded; failed and read dispatches are not', () => {
  const nested = (seq, name, subCallId, args, extra = {}) => ({
    seq, time: seq * 1000, type: 'tool/ptc-dispatch', data: { rootCallId: 'root', subCallId, name, arguments: args, ...extra },
  });
  const patch = { input: '*** Begin Patch\n*** Add File: docs/nested.txt\n+x\n*** End Patch' };
  const events = [
    rawCall(1, 'root', 'run_code', { code: '...' }),
    { seq: 2, time: 2000, type: 'tool/ptc-dispatch-start', data: { rootCallId: 'root', subCallId: 'root:ptc:1', name: 'write', arguments: { file_path: 'docs/plan.md', content: 'x' } } },
    nested(3, 'write', 'root:ptc:1', { file_path: 'docs/plan.md', content: 'x' }, { isError: false, content: [{ type: 'text', text: 'Created file' }] }),
    nested(4, 'write', 'root:ptc:2', { file_path: 'docs/failed.md', content: ['not a string'] }, { isError: true, error: { code: 'INVALID_ARGS' }, content: [{ type: 'text', text: 'Error: invalid arguments' }] }),
    nested(5, 'read', 'root:ptc:3', { file_path: 'docs/plan.md' }, { isError: false, content: [{ type: 'text', text: 'contents' }] }),
    nested(6, 'apply_patch', 'root:ptc:4', patch, { isError: false, content: [{ type: 'text', text: 'Success. Updated the following files:\nA docs/nested.txt' }] }),
  ];
  const got = foldSession(header, events).filter(e => ['create', 'update'].includes(e.kind));
  assert.deepEqual(got.map(e => [e.kind, e.path, e.callId, e.turn]).sort(), [
    ['create', path.join(cwd, 'docs', 'nested.txt'), 'root:ptc:4', 1],
    ['update', path.join(cwd, 'docs', 'plan.md'), 'root:ptc:1', 1],
  ].sort());
});

test('other-session PTC nested writes enter the current workspace files', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-ptc-'));
  try {
    await fs.mkdir(path.join(dir, 'docs'), { recursive: true });
    await fs.writeFile(path.join(dir, 'docs', 'COLD-LOAD-OPTIMIZATION-PLAN.zh.md'), '# plan');
    const records = ['s1', 's2'].map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    const events = [
      rawCall(1, 'root', 'run_code', { code: '...' }),
      { seq: 2, time: 2000, type: 'tool/ptc-dispatch-start', data: { rootCallId: 'root', subCallId: 'root:ptc:1', name: 'write', arguments: { file_path: 'docs/COLD-LOAD-OPTIMIZATION-PLAN.zh.md', content: '# plan' } } },
      { seq: 3, time: 3000, type: 'tool/ptc-dispatch', data: { rootCallId: 'root', subCallId: 'root:ptc:1', name: 'write', arguments: { file_path: 'docs/COLD-LOAD-OPTIMIZATION-PLAN.zh.md', content: '# plan' }, isError: false, content: [{ type: 'text', text: 'Created file' }] } },
      { seq: 4, time: 4000, type: 'deliverables/presented', data: { turn: 1, callId: 'deliver-ptc', files: [{ path: 'docs/COLD-LOAD-OPTIMIZATION-PLAN.zh.md' }] } },
    ];
    const ctx = {
      get(name) {
        if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['s1', 's2'] }], archivedSessionIds: [] };
        if (name === 'sessionQuery') return {
          listSessions: async () => records,
          readSession: async id => ({ session: { id, cwd: dir, createdAt: 1 }, events: id === 's2' ? events : [] }),
        };
        return undefined;
      },
    };
    const files = (await new OutputCatalog(ctx).listForSession('s1')).files;
    const row = files.find(f => f.name === 'COLD-LOAD-OPTIMIZATION-PLAN.zh.md');
    assert.ok(row, 'the nested PTC write must be visible from another session in the same workspace');
    assert.equal(row.sessionId, 's2');
    assert.equal(row.origin, 'ai');
    assert.equal(row.displayPath, 'docs/COLD-LOAD-OPTIMIZATION-PLAN.zh.md');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('two-part API returns only the requested segment with the same scope and legacy full remains available', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-parts-'));
  try {
    await fs.mkdir(path.join(dir, 'docs'), { recursive: true });
    await fs.writeFile(path.join(dir, 'docs', 'current.md'), 'x');
    await fs.writeFile(path.join(dir, 'docs', 'other.md'), 'x');
    const records = ['s1', 's2'].map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    const events = (file, name) => [
      rawCall(1, 'root-' + file, 'run_code', { code: '...' }),
      { seq: 2, time: 2000, type: 'tool/ptc-dispatch-start', data: { rootCallId: 'root-' + file, subCallId: 'root-' + file + ':ptc:1', name: 'write', arguments: { file_path: 'docs/' + file, content: 'x' } } },
      { seq: 3, time: 3000, type: 'tool/ptc-dispatch', data: { rootCallId: 'root-' + file, subCallId: 'root-' + file + ':ptc:1', name: 'write', arguments: { file_path: 'docs/' + file, content: 'x' }, isError: false, content: [{ type: 'text', text: 'Created file' }] } },
      { seq: 4, time: 4000, type: 'deliverables/presented', data: { turn: 1, callId: 'deliver-' + file, files: [{ path: 'docs/' + file }] } },
    ];
    const byId = { s1: events('current.md'), s2: events('other.md') };
    const ctx = {
      get(name) {
        if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['s1', 's2'] }], archivedSessionIds: [] };
        if (name === 'sessionQuery') return {
          listSessions: async () => records,
          readSession: async id => ({ session: { id, cwd: dir, createdAt: 1 }, events: byId[id] }),
        };
        return undefined;
      },
    };
    const cat = new OutputCatalog(ctx);
    const cur = await cat.listForSession('s1', undefined, undefined, { part: 'current' });
    const work = await cat.listForSession('s1', undefined, undefined, { part: 'workspace' });
    const full = await cat.listForSession('s1');
    assert.deepEqual(cur.files.map(f => f.name), ['current.md']);
    assert.deepEqual(work.files.map(f => f.name), ['other.md']);
    assert.deepEqual(full.files.map(f => f.name).sort(), ['current.md', 'other.md']);
    assert.equal(cur.scope.sessionId, 's1');
    assert.equal(work.scope.sessionId, 's1');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('cross-session workspace files require explicit delivery and later edits keep the delivered flag', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-delivered-'));
  try {
    for (const name of ['scratch.js', 'plan.md', 'delivered.md', 'mine.md']) await fs.writeFile(path.join(dir, name), 'x');
    const records = ['s1', 's2'].map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    const events = [
      rawCall(1, 'w1', 'write', { file_path: 'scratch.js' }), result(2, 'w1', 'Created', { meta: { path: path.join(dir, 'scratch.js'), operation: 'create' } }),
      rawCall(3, 'w2', 'write', { file_path: 'plan.md' }), result(4, 'w2', 'Created', { meta: { path: path.join(dir, 'plan.md'), operation: 'create' } }),
      rawCall(5, 'w3', 'write', { file_path: 'delivered.md' }), result(6, 'w3', 'Created', { meta: { path: path.join(dir, 'delivered.md'), operation: 'create' } }),
      { seq: 7, time: 7000, type: 'deliverables/presented', data: { turn: 1, callId: 'deliver', files: [{ path: 'delivered.md' }] } },
      rawCall(8, 'w4', 'edit', { file_path: 'delivered.md' }), result(9, 'w4', 'Edited', { meta: { path: path.join(dir, 'delivered.md'), operation: 'update' } }),
    ];
    const ctx = {
      get(name) {
        if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['s1', 's2'] }], archivedSessionIds: [] };
        if (name === 'sessionQuery') return {
          listSessions: async () => records,
          readSession: async id => ({ session: { id, cwd: dir, createdAt: 1 }, events: id === 's2' ? events : [] }),
        };
        return undefined;
      },
    };
    const cat = new OutputCatalog(ctx);
    const other = await cat.listForSession('s1', undefined, undefined, { part: 'workspace' });
    assert.deepEqual(other.files.map(f => f.name), ['delivered.md']);
    const full = await cat.listForSession('s1');
    assert.ok(!full.files.some(f => f.name === 'scratch.js' || f.name === 'plan.md'));
    assert.ok(full.files.some(f => f.name === 'delivered.md'));
    const own = await cat.listForSession('s2', undefined, undefined, { part: 'current' });
    assert.deepEqual(own.files.map(f => f.name).sort(), ['delivered.md']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('a file explicitly named in the final assistant reply is delivered without a deliverables event', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-final-reply-'));
  try {
    for (const name of ['report.md', 'scratch.js']) await fs.writeFile(path.join(dir, name), 'x');
    const records = ['s1', 's2'].map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    const report = path.join(dir, 'report.md');
    const events = [
      rawCall(1, 'w1', 'write', { file_path: 'report.md' }), result(2, 'w1', 'Created', { meta: { path: report, operation: 'create' } }),
      rawCall(3, 'w2', 'write', { file_path: 'scratch.js' }), result(4, 'w2', 'Created', { meta: { path: path.join(dir, 'scratch.js'), operation: 'create' } }),
      { seq: 5, time: 5000, type: 'assistant/message', data: { turn: 1, step: 2, message: { role: 'assistant', content: [{ type: 'text', text: `已导出 \`${report}\`。` }] } } },
    ];
    const ctx = {
      get(name) {
        if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['s1', 's2'] }], archivedSessionIds: [] };
        if (name === 'sessionQuery') return {
          listSessions: async () => records,
          readSession: async id => ({ session: { id, cwd: dir, createdAt: 1 }, events: id === 's2' ? events : [] }),
        };
        return undefined;
      },
    };
    const files = (await new OutputCatalog(ctx).listForSession('s1')).files;
    assert.deepEqual(files.map(f => f.name), ['report.md']);
    assert.equal(files[0].delivered, true);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('explicit delivery in a turn suppresses final-reply path fallback for incidental helper scripts', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-explicit-turn-'));
  try {
    for (const name of ['article.md', 'helper.py']) await fs.writeFile(path.join(dir, name), 'x');
    const records = ['s1', 's2'].map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    const article = path.join(dir, 'article.md');
    const helper = path.join(dir, 'helper.py');
    const events = [
      rawCall(1, 'w1', 'write', { file_path: 'article.md' }), result(2, 'w1', 'Created', { meta: { path: article, operation: 'create' } }),
      rawCall(3, 'w2', 'write', { file_path: 'helper.py' }), result(4, 'w2', 'Created', { meta: { path: helper, operation: 'create' } }),
      { seq: 5, time: 5000, type: 'deliverables/presented', data: { turn: 1, callId: 'deliver', files: [{ path: 'article.md' }] } },
      { seq: 6, time: 6000, type: 'assistant/message', data: { turn: 1, step: 2, message: { role: 'assistant', content: [{ type: 'text', text: `已交付 [${article}]；实现脚本在 \`${helper}\`。` }] } } },
    ];
    const ctx = {
      get(name) {
        if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['s1', 's2'] }], archivedSessionIds: [] };
        if (name === 'sessionQuery') return {
          listSessions: async () => records,
          readSession: async id => ({ session: { id, cwd: dir, createdAt: 1 }, events: id === 's2' ? events : [] }),
        };
        return undefined;
      },
    };
    const files = (await new OutputCatalog(ctx).listForSession('s1')).files;
    assert.deepEqual(files.map(f => f.name), ['article.md']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('shared evidence scheduler keeps total and other-session limits and honors queued cancellation', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-limit-'));
  try {
    const ids = ['s1', 's2', 's3', 's4', 's5'];
    const records = ids.map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    let active = 0;
    let peak = 0;
    const ctx = {
      get(name) {
        if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ids }], archivedSessionIds: [] };
        if (name === 'sessionQuery') return {
          listSessions: async () => records,
          readSession: async () => { active += 1; peak = Math.max(peak, active); await new Promise(r => setTimeout(r, 15)); active -= 1; return { session: { id: 's', cwd: dir, createdAt: 1 }, events: [] }; },
        };
        return undefined;
      },
    };
    const cat = new OutputCatalog(ctx);
    await cat.listForSession('s1');
    assert.ok(peak <= 3, `peak evidence concurrency ${peak}`);
    const queued = cat.evidenceLimiter.run(async () => 'late', { other: true, signal: AbortSignal.abort() });
    await assert.rejects(queued);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('request-level file probes are deduplicated for identical lexical paths', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-probe-'));
  try {
    const p = path.join(dir, 'same.md');
    await fs.writeFile(p, 'x');
    const cat = new OutputCatalog({ get() { return undefined; } });
    let stats = 0;
    const original = cat.isFile.bind(cat);
    cat.isFile = async file => { stats += 1; return original(file); };
    const entries = [1, 2, 3].map(i => ({ sessionId: 's' + i, key: 'k' + i, path: p, displayPath: 'same.md', name: 'same.md', type: 'doc', kind: 'update', origin: 'ai', timestamp: i, workspaceId: 'w1', workspacePath: dir }));
    const files = await cat.materialize(entries, [{ id: 's1', workspaceId: 'w1', workspacePath: dir }, { id: 's2', workspaceId: 'w1', workspacePath: dir }, { id: 's3', workspaceId: 'w1', workspacePath: dir }], dir);
    assert.equal(stats, 1, 'one stat for three identical lexical paths in one request');
    assert.equal(files.length, 3, 'dedupe only shares I/O; each source remains its own evidence');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('session metadata can skip titles, reuse a preloaded list, and reuse warm evidence only for other sessions', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-cache-'));
  try {
    let listCalls = 0;
    let titleCalls = 0;
    const reads = [];
    const records = ['s1', 's2'].map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    const ctx = {
      get(name) {
        if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['s1', 's2'] }], archivedSessionIds: [] };
        if (name === 'sessionQuery') return {
          listSessions: async () => { listCalls++; return records; },
          readSession: async (id) => { reads.push(id); return { session: { id, cwd: dir, createdAt: 1 }, events: [] }; },
          readTitleSnapshots: async () => { titleCalls++; return records.map(r => ({ status: 'fulfilled', sessionId: r.header.id, value: { title: null } })); },
        };
        return undefined;
      },
    };
    const cat = new OutputCatalog(ctx);
    const all = await cat.sessions(undefined, { titles: false });
    assert.equal(titleCalls, 0);
    assert.equal(listCalls, 1);
    await cat.listForSession('s1', undefined, all);
    assert.equal(listCalls, 2, 'the preloaded list is reused for reading; a cheap final visibility re-check is still performed');
    assert.deepEqual(reads.sort(), ['s1', 's2']);
    reads.length = 0;
    await cat.listForSession('s1');
    assert.deepEqual(reads, ['s1'], 'the current session always refreshes while the other session stays warm');
    reads.length = 0;
    await cat.listForSession('s2');
    assert.deepEqual(reads, ['s2']);
    await cat.sessions();
    assert.equal(titleCalls, 1, 'the default sessions() path still includes titles');
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('undelivered writes, shell candidates and failed writes never enter the picker', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-host-'));
  try {
    await fs.mkdir(path.join(dir, 'src'), { recursive: true });
    await fs.mkdir(path.join(dir, 'out'), { recursive: true });
    await fs.writeFile(path.join(dir, 'src', 'existing.ts'), 'const x=1');
    await fs.writeFile(path.join(dir, 'out', '123-created.md'), 'x');
    await fs.writeFile(path.join(dir, 'out', '123-edit.md'), 'x');
    await fs.writeFile(path.join(dir, 'out', 'deleted.md'), 'x');
    await fs.writeFile(path.join(dir, 'out', 'failed.ts'), 'x');
    await fs.writeFile(path.join(dir, 'out', '123-shell.json'), '{}');
    await fs.writeFile(path.join(dir, 'out', 'spaced name.ts'), 'x');
    await fs.writeFile(path.join(dir, 'out', 'node_modules.ts'), 'x');
    const now = 50;
    const events = [
      rawCall(1, 'w1', 'write', { file_path: 'out/123-created.md' }), result(2, 'w1', 'Created', { meta: { path: path.join(dir, 'out', '123-created.md'), operation: 'create' } }),
      rawCall(3, 'w2', 'edit', { file_path: 'out/123-edit.md' }), result(4, 'w2', 'Edited', { meta: { path: path.join(dir, 'out', '123-edit.md') } }),
      rawCall(5, 'w3', 'write', { file_path: 'out/failed.ts' }), result(6, 'w3', 'failed', { error: true, meta: { path: path.join(dir, 'out', 'failed.ts') } }),
      rawCall(7, 'r1', 'read', { file_path: 'src/existing.ts' }), result(8, 'r1', 'ok'),
      rawCall(9, 'w4', 'write', { file_path: 'out/deleted.md' }), result(10, 'w4', 'Wrote', { meta: { path: path.join(dir, 'out', 'deleted.md') } }),
      rawCall(11, 'w5', 'write', { file_path: 'out/spaced name.ts' }), result(12, 'w5', 'Wrote', { meta: { path: path.join(dir, 'out', 'spaced name.ts') } }),
      call(12, 'sh1', 'pwsh', { command: 'node make.js' }), rawCall(12, 'sh1', 'pwsh', { command: 'node make.js' }), result(13, 'sh1', 'done'),
      { seq: 14, time: now, type: 'workspace/changes', data: { turn: 1 } },
    ];
    const snap = { id: 's1', cwd: dir, createdAt: 1 };
    const evWithDelete = [...events, rawCall(15, 'p1', 'apply_patch', { input: '*** Begin Patch\n*** Delete File: out/deleted.md\n*** End Patch' }), result(16, 'p1', 'Success. Updated the following files:\nD out/deleted.md')];
    const ctx = {
      get(name) {
        if (name === 'sessionQuery') return {
          listSessions: async () => [{ header: snap, live: true, persisted: true }],
          readSession: async () => ({ session: snap, events: evWithDelete }),
          readTitleSnapshots: async () => [{ status: 'fulfilled', sessionId: 's1', value: { title: null } }],
        };
        if (name === 'workspaceChanges') return { summary: () => ({ turn: 1, cwd: dir, files: [{ path: 'out/123-shell.json', display: 'out/123-shell.json', added: 1, deleted: 0 }] }) };
        if (name === 'attachments') return undefined;
        return undefined;
      },
    };
    const archive = await new OutputCatalog(ctx).listForSession('s1');
    assert.deepEqual(archive.files, []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('user path and attachments are recorded; other sessions user files are not treated as current-session output', async () => {
  const ev = [
    { seq: 1, time: 10, type: 'user/message', data: msg('user', [{ type: 'text', text: '见 [报告](<out/my report.md>)，另见 [site](https://example.com/a.ts)' }, { type: 'file', attachment: { attachmentId: 'sha256:' + 'a'.repeat(64), name: 'sent.md', bytes: 3 } }]) },
  ];
  const folded = foldSession({ id: 's1', cwd, createdAt: 1 }, ev, { resolveAttachment: (id, name) => path.join(cwd, 'attachments', name) });
  assert.deepEqual(folded.map(x => [x.kind, x.path]), [['attachment', path.join(cwd, 'attachments', 'sent.md')], ['user', cwd + '\\out\\my report.md']]);
});

test('sent files appear only in their own session; saved attachments are not listed in either section', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-user-materials-'));
  try {
    await fs.mkdir(path.join(dir, 'out'), { recursive: true });
    await fs.mkdir(path.join(dir, 'attachments'), { recursive: true });
    await fs.writeFile(path.join(dir, 'out', 'my report.md'), 'x');
    await fs.writeFile(path.join(dir, 'attachments', 'sent.md'), 'x');
    const events = [{ seq: 1, time: 10, type: 'user/message', data: msg('user', [
      { type: 'text', text: '见 [报告](<out/my report.md>)' },
      { type: 'file', attachment: { attachmentId: 'sha256:' + 'a'.repeat(64), name: 'sent.md', bytes: 3 } },
    ]) }];
    const records = ['s1', 's2'].map(id => ({ header: { id, cwd: dir, createdAt: 1 }, live: true, persisted: true }));
    const ctx = { get(name) {
      if (name === 'sessionQuery') return { listSessions: async () => records, readSession: async id => ({ session: records.find(r => r.header.id === id).header, events: id === 's1' ? events : [] }) };
      if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['s1', 's2'] }], archivedSessionIds: [] };
      if (name === 'attachments') return { fileHostPath: ({ attachmentId, name }) => attachmentId === 'sha256:' + 'a'.repeat(64) && name === 'sent.md' ? path.join(dir, 'attachments', 'sent.md') : undefined };
    } };
    const cat = new OutputCatalog(ctx);
    const own = await cat.listForSession('s1', undefined, undefined, { part: 'current' });
    const peerCurrent = await cat.listForSession('s2', undefined, undefined, { part: 'current' });
    const peerWorkspace = await cat.listForSession('s2', undefined, undefined, { part: 'workspace' });
    assert.deepEqual(own.files.map(x => [x.name, x.origin]), [['my report.md', 'user']]);
    assert.deepEqual(peerCurrent.files, []);
    assert.deepEqual(peerWorkspace.files, []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('patch stops only list completed operations, and move records the destination', () => {
  const patch = { input: '*** Begin Patch\n*** Add File: a.txt\n+x\n*** Update File: old.txt\n*** Move to: new.txt\n+y\n*** Delete File: gone.txt\n*** End Patch' };
  const events = [
    rawCall(1, 'p', 'apply_patch', patch),
    result(2, 'p', 'Patch stopped after 2 of 3 operations.\nCompleted:\nA a.txt\nM new.txt\nFailed:\n- operation 3', { meta: { stopped: true } }),
  ];
  const got = foldSession(header, events).map(e => [e.kind, path.relative(cwd, e.path)].join(':'));
  assert.deepEqual(got.sort(), ['create:a.txt', 'delete:old.txt', 'update:new.txt'].sort());
});

test('renamed workspace deliverables keep their new path without exposing session-only files', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-rename-'));
  try {
    const otherDir = await fs.mkdtemp(path.join(dir, 'other-workspace-'));
    const renamed = 'dshPop-up npm 发布与更新验收方案.md';
    const rename = (seq, id, from, to) => [
      rawCall(seq, id, 'apply_patch', { input: `*** Begin Patch\n*** Update File: ${from}\n*** Move to: ${to}\n*** End Patch` }),
      result(seq + 1, id, `Success. Updated the following files:\nM ${path.join(dir, to)}`),
    ];
    for (const name of [renamed, 'shared renamed.md', 'private renamed.md']) await fs.writeFile(path.join(dir, name), 'content');
    const events = [
      { seq: 1, time: 1000, type: 'deliverables/presented', data: { turn: 0, files: [{ path: 'shared.md' }] } },
      ...rename(2, 'p1', 'dshPop-up-npm-release-plan.md', renamed),
      ...rename(4, 'p2', 'shared.md', 'shared renamed.md'),
      ...rename(6, 'p3', 'private.md', 'private renamed.md'),
      { seq: 8, time: 8000, type: 'assistant/message', data: { turn: 1, message: msg('assistant', [{ type: 'text', text: `已交付 [方案](<${path.join(dir, renamed).replaceAll('\\', '/')}>)` }]) } },
    ];
    delete events[2].data.turn; // A result can rely on its original tool call for the turn.
    const records = ['source', 'peer', 'outside'].map(id => ({ header: { id, cwd: id === 'outside' ? otherDir : dir, createdAt: 1 }, live: true, persisted: true }));
    const cat = new OutputCatalog({ get(name) {
      if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['source', 'peer'] }, { id: 'w2', path: otherDir, sessionIds: ['outside'] }] };
      if (name === 'sessionQuery') return { listSessions: async () => records, readSession: async id => ({ session: records.find(r => r.header.id === id).header, events: id === 'source' ? events : [] }) };
    } });
    const own = (await cat.listForSession('source', undefined, undefined, { part: 'current' })).files;
    const peer = (await cat.listForSession('peer', undefined, undefined, { part: 'workspace' })).files;
    const outside = (await cat.listForSession('outside')).files;
    assert.deepEqual(own.map(f => f.name).sort(), [renamed, 'shared renamed.md'].sort());
    assert.deepEqual(peer.map(f => f.name).sort(), [renamed, 'shared renamed.md'].sort());
    const canonical = await fs.realpath(path.join(dir, renamed));
    for (const items of [own, peer]) {
      const file = items.find(f => f.name === renamed);
      assert.equal(file.path, canonical);
      assert.equal(file.sessionId, 'source');
    }
    assert.deepEqual(outside, []);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('submitted plan documents are indexed from exit_plan_mode events as user-facing artifacts', () => {
  const plan = '# 修复 dsh-ego-browser 的 “icon must be a relative file path” 包元信息错误\n\n## 结论\n内容';
  const events = [
    rawCall(1, 'call_plan', 'run_code', { code: '...' }),
    { seq: 2, time: 2000, type: 'tool/ptc-dispatch-start', data: { subCallId: 'call_plan:ptc:1', name: 'exit_plan_mode', arguments: { plan } } },
    { seq: 3, time: 3000, type: 'tool/ptc-dispatch', data: { subCallId: 'call_plan:ptc:1', name: 'exit_plan_mode', arguments: { plan } } },
    result(4, 'call_plan', '{"approved":true}'),
  ];
  const got = foldSession(header, events).filter(e => e.kind === 'plan');
  assert.equal(got.length, 1, 'PTC start and final dispatch deduplicate by plan call id');
  assert.equal(got[0].name, '修复 dsh-ego-browser 的 “icon must be a relative file path” 包元信息错误');
  assert.equal(got[0].planCallId, 'call_plan:ptc:1');
  assert.equal(got[0].markdown, plan);
  assert.equal(got[0].kind, 'plan');
  assert.equal(got[0].path, undefined);
});

test('direct exit_plan_mode tool calls are indexed too', () => {
  const plan = '# 直接提交的计划\n\n正文';
  const events = [rawCall(1, 'direct-plan', 'exit_plan_mode', { plan })];
  const got = foldSession(header, events).filter(e => e.kind === 'plan');
  assert.equal(got.length, 1);
  assert.equal(got[0].name, '直接提交的计划');
  assert.equal(got[0].planCallId, 'direct-plan');
});

test('both file sections admit explicit delivery only, regardless of staging location or file names', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-delivery-policy-'));
  try {
    const peerDir = await fs.mkdtemp(path.join(dir, 'other-workspace-'));
    const write = (seq, id, name, cwd = dir) => [
      rawCall(seq, id, 'write', { file_path: name }),
      result(seq + 1, id, 'Created', { meta: { path: path.join(cwd, name), operation: 'create' } }),
    ];
    const presentAt = (turn, names) => ({ seq: 100 + turn, time: 100000 + turn, type: 'deliverables/presented', data: { turn, files: names.map(path => ({ path })) } });
    const delivered = ['deliverables/Report', 'deliverables/source.ts', 'output/photo'];
    const processFiles = [
      'es_py_doc/parts2/part_01_restapi_intro.md', 'es_py_doc/apply_rewrite2.py',
      'deliverables/draft.md', 'output/archive.db', 'notes/helper.ts', 'keep.md',
    ];
    for (const name of [...delivered, ...processFiles])
      await fs.mkdir(path.dirname(path.join(dir, name)), { recursive: true }), await fs.writeFile(path.join(dir, name), 'x');
    await fs.mkdir(path.join(dir, 'output'), { recursive: true });
    await fs.writeFile(path.join(dir, 'output', 'plainfilename'), 'x');
    await fs.writeFile(path.join(dir, 'output', 'after-delivery.ts'), 'x');
    await fs.writeFile(path.join(dir, 'deliverables', 'nested.md'), 'x');
    await fs.writeFile(path.join(peerDir, 'unrelated.md'), 'x');
    // Explicit presentation is authoritative even when the same final reply mentions helper paths.
    const events = [
      ...processFiles.flatMap((name, i) => write(1 + i * 2, 'w' + i, name)),
      ...write(14, 'late-rewrite', processFiles[1]),
      ...delivered.flatMap((name, i) => write(21 + i * 2, 'd' + i, name)),
      presentAt(1, delivered),
      { seq: 40, time: 40000, type: 'assistant/message', data: { turn: 1, step: 2, message: msg('assistant', [{ type: 'text', text: `最终稿见 ${path.join(dir, 'deliverables/Report')}；过程脚本在 ${path.join(dir, 'es_py_doc/apply_rewrite2.py')}。` }]) } },
      // A later edit to a delivered file keeps its delivery status.
      ...write(41, 'later', delivered[2]),
      ...write(45, 'after-explicit', 'output/after-delivery.ts'),
      // Nested tool success must be verified even when delivery is recorded by an event.
      rawCall(69, 'root', 'run_code', { code: '...' }),
      rawCall(150, 'nested-write', 'write', { file_path: 'deliverables/nested.md' }),
      result(151, 'nested-write', 'Created', { meta: { path: path.join(dir, 'deliverables', 'nested.md'), operation: 'create' } }),
      { seq: 70, time: 70000, type: 'tool/ptc-dispatch-start', data: { rootCallId: 'root', subCallId: 'root:ptc:1', name: 'present' } },
      { seq: 71, time: 71000, type: 'tool/ptc-dispatch', data: { rootCallId: 'root', subCallId: 'root:ptc:1', name: 'present', arguments: { files: [{ path: 'deliverables/nested.md' }] }, isError: false, content: [{ type: 'text', text: 'Presented' }] } },
      { seq: 72, time: 72000, type: 'tool/ptc-dispatch-start', data: { rootCallId: 'root', subCallId: 'root:ptc:2', name: 'present' } },
      { seq: 73, time: 73000, type: 'tool/ptc-dispatch', data: { rootCallId: 'root', subCallId: 'root:ptc:2', name: 'present', arguments: { files: [{ path: processFiles[0] }] }, isError: true, error: { code: 'failed' }, content: [{ type: 'text', text: 'failed' }] } },
      // A file with no presentation is not renewed by a later plain write.
      ...processFiles.slice(0, 2).flatMap((name, i) => write(47 + i * 2, 'rewrite-' + i, name)),
      rawCall(51, 'moved', 'apply_patch', { input: `*** Begin Patch\n*** Update File: ${delivered[1]}\n*** Move to: output/plainfilename\n*** End Patch` }),
      result(157, 'moved', 'Success. Updated the following files:\nM output/plainfilename'),
      ...write(90, 'failed', 'deliverables/failed.md'),
      result(91, 'failed', 'failed', { error: true, meta: { path: path.join(dir, 'deliverables/failed.md') } }),
      ...write(92, 'deliver-helpers', processFiles[0]), result(93, 'deliver-helpers', ''),
      // A final reply can explicitly deliver a written file, but never overrides an explicit channel.
      ...write(104, 'final', 'keep.md').map(e => ({ ...e, data: { ...e.data, turn: 5 } })),
      { seq: 110, time: 110000, type: 'assistant/message', data: { turn: 5, step: 2, message: msg('assistant', [{ type: 'text', text: `已交付 [${path.join(dir, 'keep.md')}]` }]) } },
      { seq: 111, time: 110001, type: 'turn/end', data: { turn: 5, reason: { kind: 'completed' } } },
      { seq: 112, time: 112000, type: 'deliverables/presented', data: { turn: 6, files: [] } },
      { seq: 113, time: 113000, type: 'assistant/message', data: { turn: 6, step: 2, message: msg('assistant', [{ type: 'text', text: path.join(dir, 'keep.md') }]) } },
      // An explicit delivery in one turn is not a standing delivery of unrelated paths.
    ];
    const outsideEvents = [...write(80, 'outside', 'unrelated.md', peerDir), presentAt(8, ['unrelated.md'])];
    const named = ['current', 'peer', 'outside'].map(id => ({ header: { id, cwd: id === 'outside' ? peerDir : dir, createdAt: 1 }, live: true, persisted: true }));
    const cat = new OutputCatalog({ get(name) {
      if (name === 'workspaceRegistry') return { list: () => [{ id: 'w1', path: dir, sessionIds: ['current', 'peer'] }, { id: 'w2', path: peerDir, sessionIds: ['outside'] }] };
      if (name === 'sessionQuery') return { listSessions: async () => named, readSession: async id => ({ session: named.find(r => r.header.id === id).header, events: id === 'outside' ? outsideEvents : events }) };
    } });
    const current = await cat.listForSession('current', undefined, undefined, { part: 'current' });
    const peer = await cat.listForSession('peer', undefined, undefined, { part: 'workspace' });
    const shared = await cat.listForSession('current', undefined, undefined, { part: 'workspace' });
    const expected = ['deliverables/Report', 'deliverables/nested.md', 'output/plainfilename', 'output/photo', 'keep.md'];
    for (const result of [current, peer, shared]) {
      assert.deepEqual(result.files.map(x => x.displayPath).sort(), [
        ...expected,
      ].sort());
      assert.ok(result.files.every(f => f.origin === 'ai' && f.delivered === true));
    }
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('the native present call delivers selected files without a separate presentation event', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'output-reference-native-present-'));
  try {
    const files = ['draft/input.md', 'draft/helper.py', 'deliverables/Report', 'deliverables/design.zip', 'keep.md'];
    await fs.mkdir(path.join(dir, 'draft'), { recursive: true });
    await fs.mkdir(path.join(dir, 'deliverables'), { recursive: true });
    for (const name of files) await fs.writeFile(path.join(dir, name), 'x');
    const events = files.flatMap((name, i) => [
      rawCall(1 + i * 3, 'write-' + i, 'write', { file_path: name }),
      result(2 + i * 3, 'write-' + i, 'Created', { meta: { path: path.join(dir, name), operation: 'create' } }),
    ]);
    events.push(
      rawCall(31, 'deliver', 'present', { files: [{ path: 'deliverables/Report' }, { path: 'deliverables/design.zip' }], text: path.join(dir, 'draft/helper.py') }),
      result(32, 'deliver', '{"ok":true}'),
      result(33, 'missing-present', 'invalid', { error: true, meta: { path: path.join(dir, 'keep.md') } }),
    );
    const header = { id: 's1', cwd: dir, createdAt: 1 };
    const eventsWithFailure = [rawCall(34, 'missing-present', 'present', { files: [{ path: 'keep.md' }] }), ...events];
    const got = await new OutputCatalog({ get(name) {
      if (name === 'sessionQuery') return { listSessions: async () => [{ header, live: true, persisted: true }], readSession: async () => ({ session: header, events: eventsWithFailure }) };
    } }).listForSession('s1');
    assert.deepEqual(got.files.map(f => f.displayPath).sort(), ['deliverables/Report', 'deliverables/design.zip']);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});
