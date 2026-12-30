import test from 'node:test';
import assert from 'node:assert/strict';
import { PickerController } from '../src/client/controller.js';
import { splitFileSections } from '../src/shared/catalog.js';

function transport(files, sessions = []) {
  return {
    fetchCatalog: async () => ({ scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', sessionPath: 'C:/w' }, files, errors: [] }),
    fetchSessions: async () => ({ sessions }),
    fetchPlugins: async () => ({ plugins: [{ id: 'p.a', name: 'Alpha', description: 'First plugin' }, { id: 'p.b', name: 'Beta', description: 'Other' }] }),
  };
}
const file = (name, origin, extra = {}) => ({ key: 'c:/w/' + name, path: 'C:\\w\\' + name, displayPath: name, name, sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', origin, timestamp: 1, ...extra });
const tick = () => new Promise(resolve => setImmediate(resolve));

test('open on @, change to @123, only matching rows are selectable; pick sends atomic span+reference', async () => {
  const picks = [];
  const c = new PickerController({ transport: transport([file('notes123.md', 'ai'), file('app.ts', 'user'), file('x12.md', 'ai')]), insertReference: (...args) => { picks.push(args); return true; } });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 });
  await tick();
  assert.deepEqual(c.rowsFor().map(r => r.name), ['app.ts', 'notes123.md', 'x12.md']);
  c.track({ sessionId: 's1', draft: 'prefix @123 suffix', caret: 11, rev: 2 });
  assert.equal(c.state.query, '123');
  assert.deepEqual(c.rowsFor().map(r => r.name), ['notes123.md']);
  assert.equal(await c.pickGui('s1', 'file', 0), true);
  assert.equal(picks.length, 1);
  const [sid, insert, span] = picks[0];
  assert.equal(sid, 's1');
  assert.equal(insert.ref, '@C:/w/notes123.md');
  assert.equal(insert.label, 'notes123.md');
  assert.equal(insert.appearance, 'file');
  assert.deepEqual(span, { start: 7, end: 11, draftRev: 2 });
  assert.equal(c.state.open, false);
});

test('files render from the catalogue before session titles and plugins finish loading', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const t = transport([file('report.md', 'ai')]);
  t.fetchSessions = async () => { await gate; return { sessions: [] }; };
  const c = new PickerController({ transport: t, insertReference: () => true });
  c.track({ sessionId: 's1', draft: '@', caret: 1 });
  await tick(); await tick();
  assert.equal(c.data.loading, true);
  assert.deepEqual(c.rowsFor().map(r => r.name), ['report.md']);
  release();
  await tick(); await tick();
  assert.equal(c.data.loading, false);
});

test('opening @ prefetches conversations immediately; tab and query changes do not refetch', async () => {
  let calls = 0;
  let requestedSession;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const sessions = [{ id: 's1', title: 'Mine', workspaceId: 'w1', live: true, updatedAt: 1 }];
  const t = transport([file('mine.md', 'ai')], sessions);
  t.fetchSessions = async (signal, sessionId) => { calls += 1; requestedSession = sessionId; await gate; return { sessions }; };
  const c = new PickerController({ transport: t, insertReference: () => true });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 });
  assert.equal(calls, 1, 'sessions request starts on open, not on tab selection');
  assert.equal(requestedSession, 's1');
  assert.equal(c.data.sessionsStatus, 'loading');
  c.setTab('s1', 'session');
  c.setTab('s1', 'plugin');
  c.setTab('s1', 'session');
  c.track({ sessionId: 's1', draft: '@mi', caret: 3, rev: 2 });
  assert.equal(calls, 1, 'tab and query changes reuse the in-flight prefetch');
  release();
  await tick(); await tick();
  assert.equal(c.data.sessionsStatus, 'ready');
  assert.deepEqual(c.rowsFor().map(r => r.id), ['s1']);
});

test('rapid close/reopen reuses one in-flight conversations request', async () => {
  let calls = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const sessions = [{ id: 's1', title: 'Mine', workspaceId: 'w1', live: true, updatedAt: 1 }];
  const t = transport([file('mine.md', 'ai')], sessions);
  t.fetchSessions = async () => { calls += 1; await gate; return { sessions }; };
  const c = new PickerController({ transport: t, insertReference: () => true });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 });
  assert.equal(calls, 1);
  c.track({ sessionId: 's1', draft: '', caret: 0, rev: 2 });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 3 });
  assert.equal(calls, 1, 'reopen joins the existing request');
  release();
  await tick(); await tick();
  c.setTab('s1', 'session');
  assert.deepEqual(c.rowsFor().map(r => r.id), ['s1']);
});

test('late conversations from a previous session cannot overwrite the new session list', async () => {
  let calls = 0;
  let releaseOld;
  let releaseNew;
  const oldGate = new Promise(resolve => { releaseOld = resolve; });
  const newGate = new Promise(resolve => { releaseNew = resolve; });
  const t = transport([]);
  t.fetchCatalog = async (sid, signal, part) => ({ part, scope: { sessionId: sid, workspaceId: 'w1', workspacePath: 'C:/w', sessionPath: 'C:/w' }, files: [], errors: [] });
  t.fetchSessions = async (signal, sid) => { calls += 1; return sid === 's1' ? oldGate : newGate; };
  const c = new PickerController({ transport: t, insertReference: () => true });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 });
  c.track({ sessionId: 's2', draft: '@', caret: 1, rev: 2 });
  assert.equal(calls, 2);
  releaseNew({ sessions: [{ id: 's2', title: 'New', workspaceId: 'w1', updatedAt: 2 }] });
  await tick(); await tick();
  releaseOld({ sessions: [{ id: 's1', title: 'Old', workspaceId: 'w1', updatedAt: 1 }] });
  await tick(); await tick();
  c.setTab('s2', 'session');
  assert.deepEqual(c.rowsFor().map(r => r.id), ['s2']);
  assert.equal(c.rowsFor()[0].title, 'New');
});

test('conversation load failure leaves files visible and surfaces sessions failure', async () => {
  const t = transport([file('mine.md', 'ai')]);
  t.fetchSessions = async () => { throw new Error('load-failed'); };
  const c = new PickerController({ transport: t, insertReference: () => true });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 });
  await tick(); await tick();
  assert.equal(c.data.currentStatus, 'ready');
  assert.deepEqual(c.rowsFor().map(r => r.name), ['mine.md']);
  assert.equal(c.data.sessionsStatus, 'failed');
  assert.equal(c.data.errors.sessions, 'load-failed');
  assert.equal(c.data.error, 'load-failed');
});

test('current files are published and keyboard-insertable before workspace, titles, and plugins finish', async () => {
  let releaseWorkspace;
  const workspaceGate = new Promise(resolve => { releaseWorkspace = resolve; });
  let releaseTitles;
  const titleGate = new Promise(resolve => { releaseTitles = resolve; });
  const current = [file('mine.md', 'ai')];
  const workspace = [{ ...file('other.md', 'ai', { sessionId: 's2', key: 'c:/w/other.md', path: 'C:\\w\\other.md' }), workspaceId: 'w1' }];
  const t = {
    fetchCatalog: async (sid, signal, part) => {
      if (part === 'current') return { part: 'current', scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', sessionPath: 'C:/w' }, files: current, errors: [] };
      if (part === 'workspace') { await workspaceGate; return { part: 'workspace', scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', sessionPath: 'C:/w' }, files: workspace, errors: [] }; }
      throw new Error('unexpected legacy fetch');
    },
    fetchSessions: async () => { await titleGate; return { sessions: [] }; },
    fetchPlugins: async () => ({ plugins: [] }),
  };
  const picks = [];
  const c = new PickerController({ transport: t, insertReference: (...args) => { picks.push(args); return true; } });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 });
  await tick(); await tick();
  assert.deepEqual(c.rowsFor().map(r => r.name), ['mine.md']);
  assert.equal(c.data.currentStatus, 'ready');
  assert.equal(c.data.workspaceStatus, 'loading');
  assert.equal(c.data.loading, true);
  assert.equal(c.key('s1', fakeKey('Tab')), true);
  await tick(); await tick();
  assert.equal(picks.length, 1, 'current row inserts before workspace and titles resolve');
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 2 });
  await tick(); await tick();
  assert.deepEqual(c.rowsFor().map(r => r.name), ['mine.md']);
  releaseWorkspace();
  await tick(); await tick();
  assert.deepEqual(c.rowsFor().map(r => r.name), ['mine.md', 'other.md']);
  assert.equal(c.data.workspaceStatus, 'ready');
  releaseTitles();
  await tick(); await tick();
});

test('legacy full catalog response is accepted without a second workspace request', async () => {
  let calls = 0;
  const t = transport([file('legacy.md', 'ai')]);
  t.fetchCatalog = async () => { calls += 1; return { scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', sessionPath: 'C:/w' }, files: [file('legacy.md', 'ai')], errors: [] }; };
  const c = new PickerController({ transport: t, insertReference: () => true });
  c.track({ sessionId: 's1', draft: '@', caret: 1 });
  await tick(); await tick();
  assert.equal(calls, 1);
  assert.equal(c.data.workspaceStatus, 'ready');
  assert.deepEqual(c.rowsFor().map(r => r.name), ['legacy.md']);
});

test('stale responses after close or a new generation cannot update data', async () => {
  let releaseCurrent;
  const gate = new Promise(resolve => { releaseCurrent = resolve; });
  const t = transport([]);
  t.fetchCatalog = async () => { await gate; return { part: 'current', scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', sessionPath: 'C:/w' }, files: [file('stale.md', 'ai')], errors: [] }; };
  const c = new PickerController({ transport: t, insertReference: () => true });
  c.track({ sessionId: 's1', draft: '@', caret: 1 });
  c.track({ sessionId: 's1', draft: '', caret: 0, rev: 2 });
  releaseCurrent();
  await tick(); await tick();
  assert.equal(c.rowsFor().length, 0);
  assert.equal(c.data.currentStatus, 'loading');
});

test('workspace failure never backfills stale workspace rows', async () => {
  let failWorkspace;
  const t = {
    fetchCatalog: async (sid, signal, part) => {
      if (part === 'current') return { part: 'current', scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', sessionPath: 'C:/w' }, files: [file('mine.md', 'ai')], errors: [] };
      if (part === 'workspace') { await new Promise(resolve => { failWorkspace = resolve; }); throw new Error('load-failed'); }
      throw new Error('unexpected');
    },
    fetchSessions: async () => ({ sessions: [] }),
    fetchPlugins: async () => ({ plugins: [] }),
  };
  const c = new PickerController({ transport: t, insertReference: () => true });
  c.track({ sessionId: 's1', draft: '@', caret: 1 });
  await tick(); await tick();
  assert.deepEqual(c.rowsFor().map(r => r.name), ['mine.md']);
  failWorkspace();
  await tick(); await tick();
  assert.deepEqual(c.rowsFor().map(r => r.name), ['mine.md']);
  assert.equal(c.data.workspaceStatus, 'failed');
  assert.equal(c.data.currentStatus, 'ready');
});

test('no selection of stale data while loading a different session; drafts stay isolated', async () => {
  let finish;
  const gate = new Promise(resolve => { finish = resolve; });
  const t = transport([file('old.ts', 'ai')]);
  t.fetchCatalog = async (sid) => { if (sid === 's2') await gate; return { scope: { sessionId: sid, workspaceId: 'w1', workspacePath: 'C:/w', sessionPath: 'C:/w' }, files: [file('new123.ts', 'ai', { sessionId: sid })] }; };
  let picks = 0;
  const c = new PickerController({ transport: t, insertReference: () => { picks++; return true; } });
  c.track({ sessionId: 's1', draft: '@', caret: 1 });
  await tick();
  c.track({ sessionId: 's2', draft: 'draft @123', caret: 10, rev: 4 });
  assert.deepEqual(c.rowsFor(), []);
  assert.equal(await c.pickGui('s2', 'file', 0), false);
  finish();
  await tick(); await tick();
  assert.deepEqual(c.rowsFor().map(r => r.name), ['new123.ts']);
  assert.equal(picks, 0);
});

test('content filter is immediate and invalidated by query change; IME never opens', async () => {
  let picks = 0;
  const c = new PickerController({ transport: transport([file('notes123.md', 'ai'), file('abc.md', 'user')]), insertReference: () => { picks++; return true; } });
  c.track({ sessionId: 's1', draft: '@', caret: 1, composing: true });
  await tick();
  assert.equal(c.state.open, false);
  c.track({ sessionId: 's1', draft: '@', caret: 1, composing: false });
  await tick();
  c.track({ sessionId: 's1', draft: '@abc', caret: 4, rev: 2 });
  assert.deepEqual(c.rowsFor().map(r => r.name), ['abc.md']);
  assert.equal(await c.pickGui('s1', 'file', 1), false);
  c.track({ sessionId: 's1', draft: '@a', caret: 2, rev: 3 });
  assert.deepEqual(c.rowsFor().map(r => r.name), ['abc.md']);
  c.track({ sessionId: 's1', draft: '@abc', caret: 4, rev: 4 });
  const ok = c.pickGui('s1', 'file', 0);
  c.track({ sessionId: 's1', draft: 'changed @abc', caret: 11, rev: 5 });
  assert.equal(await ok, true);
  assert.equal(picks, 1);
});

test('validation gates insert; after it resolves true the atomic pick is sent', async () => {
  let picks = 0;
  let waitValidation;
  let inserted = [];
  const c = new PickerController({ transport: transport([file('report.md', 'ai')]), validate: () => new Promise(resolve => { waitValidation = () => resolve(true); }), insertReference: (...args) => { inserted = args; picks++; return true; } });
  c.track({ sessionId: 's1', draft: '@rep', caret: 4, rev: 3 });
  await tick();
  const p = c.commitPick('s1', c.data.files[0], c.activeAt);
  waitValidation();
  assert.equal(await p, true);
  assert.equal(picks, 1);
  assert.equal(inserted[1].label, 'report.md');
});

test('a listed file that disappears before selection is marked missing and never inserted', async () => {
  let inserted = 0;
  const c = new PickerController({
    transport: transport([file('report.md', 'ai')]),
    validate: async () => false,
    insertReference: () => { inserted++; return true; },
  });
  c.track({ sessionId: 's1', draft: '@rep', caret: 4, rev: 3 });
  await tick();
  const row = c.rowsFor()[0];
  assert.equal(await c.commitPick('s1', row, c.activeAt), false);
  assert.equal(c.rowsFor()[0].missing, true);
  assert.equal(c.getSnapshot().notice, 'missing');
  assert.equal(c.pickGui('s1', 'file', 0), false);
  assert.equal(inserted, 0);
});

test('a transient validation failure or timeout still inserts the reference and never marks the row missing', async () => {
  for (const probe of [
    async () => { throw new DOMException('The operation was aborted due to timeout', 'TimeoutError'); },
    async () => { throw new Error('transient RPC failure'); },
  ]) {
    let inserted = 0;
    const c = new PickerController({
      transport: transport([file('report.md', 'ai')]),
      validate: probe,
      insertReference: () => { inserted++; return true; },
    });
    c.track({ sessionId: 's1', draft: '@rep', caret: 4, rev: 1 });
    await tick();
    const row = c.rowsFor()[0];
    assert.equal(await c.commitPick('s1', row, c.activeAt), true);
    assert.equal(inserted, 1);
    assert.equal(c.rowsFor()[0].missing, false);
    assert.equal(c.getSnapshot().notice, undefined);
  }
});

test('tabs: conversations exclude subagents and archived rows but include other workspaces; plugin query only name/description; ctrl keys select', async () => {
  const sessions = [
    { id: 's1', title: 'Alpha workspace chat', workspaceId: 'w1', live: true, updatedAt: 3 },
    { id: 's2', title: 'Archived Alpha', workspaceId: 'w1', archived: true, updatedAt: 2 },
    { id: 's3', title: 'Child', workspaceId: 'w1', origin: 'subagent', updatedAt: 9 },
    { id: 's4', title: 'Side chat', workspaceId: 'w1', origin: 'side', updatedAt: 9 },
    { id: 's5', title: 'Other workspace', workspaceId: 'w2', updatedAt: 9 },
  ];
  let picked;
  const run = async () => {
  const c = new PickerController({ transport: transport([], sessions), insertReference: (sid, ref, span) => { picked = [sid, ref, span]; return true; } });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 });
  await tick();
  c.setTab('s1', 'session');
  assert.deepEqual(c.rowsFor().map(r => r.id), ['s1', 's5']);
  assert.equal(c.rowsFor().some(r => r.archived), false);
  c.track({ sessionId: 's1', draft: '@other', caret: 6, rev: 2 });
  assert.deepEqual(c.rowsFor().map(r => r.id), ['s5']);
  assert.equal(c.key('s1', fakeKey('Enter')), true);
  await tick(); await tick();
  assert.ok(picked, 'conversation selection inserted');
  assert.equal(picked[1].label, 'Other workspace');
  assert.equal(picked[1].appearance, 'session');
  assert.match(picked[1].ref, /^@\[Other workspace\]\(dsh-session:[A-Za-z0-9_-]+\)$/u);
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 3 });
  c.setTab('s1', 'plugin');
  assert.deepEqual(c.rowsFor().map(r => r.id), ['p.a', 'p.b']);
  c.track({ sessionId: 's1', draft: '@First', caret: 6, rev: 4 });
  assert.deepEqual(c.rowsFor().map(r => r.id), ['p.a']);
  assert.equal(c.key('s1', fakeKey('Escape')), true);
  assert.equal(c.state.open, false);
  c.track({ sessionId: 's1', draft: '@First', caret: 6, rev: 4 });
  assert.equal(c.state.open, false); // same dismissed token stays dismissed
  c.track({ sessionId: 's1', draft: '@Archived', caret: 9, rev: 5 });
  c.track({ sessionId: 's1', draft: '@ArchivedX', caret: 10, rev: 6 });
  assert.equal(c.state.open, true);
  c.track({ sessionId: 's1', draft: '@Alpha', caret: 6, rev: 7 });
  c.track({ sessionId: 's1', draft: '@AlphaX', caret: 7, rev: 8 });
  assert.equal(c.state.open, true);
  c.track({ sessionId: 's1', draft: '@First', caret: 6, rev: 9 });
  assert.equal(c.state.open, true);
  assert.equal(c.state.query, 'First');
  c.setTab('s1', 'plugin');
  assert.deepEqual(c.rowsFor().map(r => r.id), ['p.a']);
  c.track({ sessionId: 's1', draft: '@FirstX', caret: 7, rev: 10 });
  c.track({ sessionId: 's1', draft: '@Alpha', caret: 6, rev: 11 });
  assert.equal(c.state.open, true);
  assert.equal(c.state.query, 'Alpha');
  assert.deepEqual(c.rowsFor().map(r => r.id), ['p.a']);
  await tick(); await tick(); // reopened menu refresh settles while previous rows remain visible
  assert.equal(c.key('s1', fakeKey('Tab')), true);
  await tick(); await tick();
  assert.equal(picked[1].source, 'output-plugin');
  assert.equal(picked[1].label, 'Alpha');
  // Other conversations' files and user-sent files are not current-session outputs.
  const wsFiles = [
    { key: 'a', path: 'C:\\w\\app.ts', displayPath: 'app.ts', name: 'app.ts', sessionId: 's2', workspaceId: 'w1', workspacePath: 'C:/w', origin: 'ai', timestamp: 1 },
    { key: 'b', path: 'C:\\w\\mine.md', displayPath: 'mine.md', name: 'mine.md', sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', origin: 'user', timestamp: 2 },
  ];
  const d = new PickerController({ transport: transport(wsFiles), insertReference: () => true });
  d.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 }); await tick();
  const sections = splitFileSections(d.data.files, d.data.scope);
  assert.deepEqual(sections.session.map(x => x.name), ['mine.md']);
  assert.deepEqual(sections.workspace.map(x => x.name), ['app.ts']);
  // The file page has no type sub-filter: every @-matching output stays choosable, and an obsolete
  // filter value in controller state cannot hide or leave a stale row selectable.
  d.state.fileType = 'config';
  assert.deepEqual(d.rowsFor().map(x => x.name), ['mine.md', 'app.ts']);
  d.track({ sessionId: 's1', draft: '@app', caret: 4, rev: 2 });
  assert.deepEqual(d.rowsFor().map(x => x.name), ['app.ts']);
  assert.equal(await d.pickGui('s1', 'file', 0), true, 'file matching @query is still selectable');
  d.state.fileType = 'config';
  d.track({ sessionId: 's1', draft: '@unmatched', caret: 10, rev: 3 });
  assert.equal(d.rowsFor().length, 0, 'unmatched query remains unselectable');
  // A submitted plan is a virtual user-facing document, not a file path: it must be searchable and insertable.
  const planRow = { key: 'plan:s1:call_plan:ptc:1', path: undefined, displayPath: '修复 dsh-ego-browser 的 “icon must be a relative file path” 包元信息错误', name: '修复 dsh-ego-browser 的 “icon must be a relative file path” 包元信息错误', type: 'doc', kind: 'plan', planCallId: 'call_plan:ptc:1', sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', origin: 'ai', timestamp: 3 };
  const p = new PickerController({ transport: transport([planRow]), insertReference: (...args) => { d.inserted = args; return true; } });
  const planDraft = '请参考 @修复';
  p.track({ sessionId: 's1', draft: planDraft, caret: planDraft.length, rev: 1 }); await tick();
  assert.equal(p.rowsFor().length, 1);
  assert.equal(p.rowsFor()[0].kind, 'plan');
  assert.equal(await p.pickGui('s1', 'file', 0), true);
  assert.equal(d.inserted[1].source, 'output-plan');
  assert.match(d.inserted[1].ref, /call_plan/);
  assert.equal(d.inserted[1].label, planRow.name);
  assert.ok(!c.data.plugins.some(p => p.id === '@yzen07/dsh-pop-up'));
  assert.equal(c.cache.sessions.sessions.some(s => s.origin === 'subagent'), true, 'filtered at render, not global destructive cache');
  assert.equal(c.cache.sessions.sessions.some(s => s.archived === true), true, 'archived metadata stays available for file source titles');
  };
  await run();
});

test('grouped conversations keep current first, traverse and insert other workspaces, and filter by workspace label', async () => {
  const sessions = [
    { id: 's1', title: 'Current live', workspaceId: 'w1', live: true, updatedAt: 1 },
    { id: 's2', title: 'Current archived', workspaceId: 'w1', archived: true, updatedAt: 2 },
    { id: 's3', title: 'Child', workspaceId: 'w1', origin: 'subagent', updatedAt: 99 },
    { id: 's4', title: 'Side chat', workspaceId: 'w1', origin: 'side', updatedAt: 99 },
    { id: 's5', title: 'Deploy notes', workspaceId: 'w2', updatedAt: 5 },
    { id: 's6', title: 'Review checklist', workspaceId: 'w3', updatedAt: 4 },
    { id: 's7', title: 'Archived elsewhere', workspaceId: 'w3', archived: true, updatedAt: 99 },
    { id: 'orphan', title: 'Orphan with current cwd', cwd: 'C:/DSHWorkspace/Create', updatedAt: 100 },
    { id: 'session-e68f590d-47ee-43c3-8036-e252189b40ca', title: 'session-e68f590d-47ee-43c3-8036-e252189b40ca', workspaceId: 'w3', updatedAt: 101 },
  ];
  const workspaces = [
    { id: 'w3', title: 'siyuannote', path: 'C:/repos/siyuannote' },
    { id: 'w1', title: 'Create', path: 'C:/DSHWorkspace/Create' },
    { id: 'w2', title: 'Alpha', path: 'C:/repos/alpha' },
  ];
  const picks = [];
  const t = transport([file('mine.md', 'ai')], sessions);
  t.fetchSessions = async () => ({ sessions, workspaces });
  const c = new PickerController({ transport: t, insertReference: (...args) => { picks.push(args); return true; } });
  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 1 });
  await tick();
  assert.deepEqual(c.data.workspaces.map(w => w.title), ['siyuannote', 'Create', 'Alpha']);
  assert.deepEqual(c.rowsFor().map(r => r.name), ['mine.md'], 'the file tab still only renders catalogue files');
  c.setTab('s1', 'session');
  assert.deepEqual(c.rowsFor().map(r => r.id), ['s1', 's6', 's5'], 'current group first, then registry order; archived and subagent/side omitted');
  assert.equal(c.rowsFor().some(r => /^session-[0-9a-f-]{36}$/iu.test(r.title)), false, 'untitled UUID placeholders are omitted');

  assert.equal(c.key('s1', fakeKey('ArrowUp')), true);
  assert.equal(c.state.active, 2, 'keyboard wraps from the first current row to the last other-workspace row');
  assert.equal(c.key('s1', fakeKey('Enter')), true);
  await tick(); await tick();
  assert.equal(picks.length, 1);
  assert.equal(picks[0][0], 's1');
  assert.equal(picks[0][1].label, 'Deploy notes');
  assert.equal(picks[0][1].source, 'reference');
  assert.equal(picks[0][1].appearance, 'session');
  assert.match(picks[0][1].ref, /^@\[Deploy notes\]\(dsh-session:[A-Za-z0-9_-]+\)$/u);
  assert.deepEqual(picks[0][2], { start: 0, end: 1, draftRev: 1 }, 'the original @ token span and draft revision are preserved');

  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 2 });
  await tick();
  c.setTab('s1', 'session');
  const workspaceQuery = '@siyuannote';
  c.track({ sessionId: 's1', draft: workspaceQuery, caret: workspaceQuery.length, rev: 3 });
  assert.deepEqual(c.rowsFor().map(r => r.id), ['s6'], 'a workspace label matches all conversations in that group');
  assert.equal(c.key('s1', fakeKey('Tab')), true);
  await tick(); await tick();
  assert.equal(picks.length, 2);
  assert.equal(picks[1][1].label, 'Review checklist');
  assert.deepEqual(picks[1][2], { start: 0, end: workspaceQuery.length, draftRev: 3 });

  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 4 });
  await tick();
  c.setTab('s1', 'session');
  assert.equal(await c.pickKey('s1', 'session', 's6'), true, 'logical row keys select across groups');
  assert.equal(picks.length, 3);
  assert.equal(picks[2][1].label, 'Review checklist');

  c.track({ sessionId: 's1', draft: '@', caret: 1, rev: 5 });
  await tick();
  c.setTab('s1', 'session');
  c.track({ sessionId: 's1', draft: '@does-not-exist', caret: 15, rev: 6 });
  assert.deepEqual(c.rowsFor(), []);
  assert.equal(c.key('s1', fakeKey('Enter')), true, 'an empty result still owns Enter without inserting or submitting');
  assert.equal(picks.length, 3);

  c.track({ sessionId: 's1', draft: '@session-e68f', caret: 13, rev: 7 });
  assert.deepEqual(c.rowsFor(), [], 'a raw placeholder UUID is not a selectable conversation filter');
});

function fakeKey(key) { return { key, preventDefault() {}, stopPropagation() {} }; }
