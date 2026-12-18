import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSessionGroups, windowSessionGroups } from '../src/shared/session-groups.js';

test('conversation groups put the current workspace first, follow registry order, and omit empty groups', () => {
  const workspaces = [
    { id: 'w3', title: 'siyuannote', path: 'C:/repos/siyuannote' },
    { id: 'w1', title: 'Create', path: 'C:/DSHWorkspace/Create' },
    { id: 'w2', title: 'Alpha', path: 'C:/repos/alpha' },
    { id: 'w4', title: 'Empty', path: 'C:/repos/empty' },
  ];
  const sessions = [
    { id: 's3', title: 'Other first in registry', workspaceId: 'w3', workspacePath: 'C:/repos/siyuannote', updatedAt: 5 },
    { id: 's1', title: 'Current live', workspaceId: 'w1', workspacePath: 'C:/DSHWorkspace/Create', live: true, updatedAt: 1 },
    { id: 's2', title: 'Current archived', workspaceId: 'w1', workspacePath: 'C:/DSHWorkspace/Create', archived: true, updatedAt: 100 },
    { id: 's4', title: 'Alpha chat', workspaceId: 'w2', workspacePath: 'C:/repos/alpha', updatedAt: 4 },
    { id: 's5', title: 'Other archived', workspaceId: 'w3', workspacePath: 'C:/repos/siyuannote', archived: true, updatedAt: 101 },
    { id: 'child', title: 'Child', workspaceId: 'w1', origin: 'subagent', updatedAt: 99 },
    { id: 'side', title: 'Side', workspaceId: 'w1', origin: 'side', updatedAt: 99 },
  ];
  const view = buildSessionGroups(sessions, {
    scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/DSHWorkspace/Create', sessionPath: 'C:/DSHWorkspace/Create' },
    workspaces,
  });

  assert.deepEqual(view.groups.map(group => group.title), ['当前工作区', 'siyuannote', 'Alpha']);
  assert.deepEqual(view.groups.map(group => group.isCurrent), [true, false, false]);
  assert.deepEqual(view.groups.map(group => group.count), [1, 1, 1]);
  assert.deepEqual(view.groups.map(group => group.startIndex), [0, 1, 2]);
  assert.deepEqual(view.groups[0].rows.map(row => row.id), ['s1']);
  assert.deepEqual(view.rows.map(row => row.id), ['s1', 's3', 's4']);
  assert.equal(view.rows.some(row => row.archived === true), false, 'archived conversations never enter the picker');
  assert.equal(view.rows.some(row => row.id === 'child' || row.id === 'side'), false);
});

test('sessions without registry workspace membership are omitted even when cwd matches the current workspace', () => {
  const workspaces = [
    { id: 'w1', title: 'Create', path: 'D:/work/MyProj' },
    { id: 'w2', title: 'Other', path: 'D:/other/Other' },
  ];
  const sessions = [
    { id: 'c', title: 'Current', workspaceId: 'w1', cwd: 'D:/work/MyProj', updatedAt: 1 },
    { id: 'p1', title: 'One', workspaceId: 'w2', cwd: 'D:/other/Other', updatedAt: 2 },
    { id: 'p2', title: 'Two', workspaceId: 'w2', cwd: 'D:\\other\\Other', updatedAt: 3 },
    { id: 'orphan-current-cwd', title: 'Orphan with current cwd', cwd: 'D:/work/MyProj', updatedAt: 99 },
    { id: 'unassigned', title: 'No workspace', updatedAt: 100 },
    { id: 'archived-other', title: 'Archived other', workspaceId: 'w2', archived: true, updatedAt: 200 },
  ];
  const view = buildSessionGroups(sessions, {
    scope: { sessionId: 'c', workspaceId: 'w1', workspacePath: 'D:/work/MyProj', sessionPath: 'D:/work/MyProj' },
    workspaces,
    english: true,
  });

  assert.deepEqual(view.groups.map(group => group.title), ['Current workspace', 'Other']);
  assert.deepEqual(view.groups[0].rows.map(row => row.id), ['c']);
  assert.deepEqual(view.groups[1].rows.map(row => row.id), ['p2', 'p1'], 'rows group by workspace id and sort by recency');
  assert.equal(view.rows.some(row => row.id === 'orphan-current-cwd'), false, 'cwd alone never proves workspace membership');
  assert.equal(view.rows.some(row => row.id === 'unassigned'), false);
  assert.equal(view.rows.some(row => row.id === 'archived-other'), false);
});

test('untitled blank sessions whose title falls back to a raw session UUID are omitted', () => {
  const rawId = 'session-e68f590d-47ee-43c3-8036-e252189b40ca';
  const workspaces = [
    { id: 'w1', title: 'Create', path: 'C:/w/create' },
    { id: 'w2', title: 'sss', path: 'C:/w/sss' },
  ];
  const sessions = [
    { id: 's1', title: 'Current titled conversation', workspaceId: 'w1', updatedAt: 1 },
    { id: rawId, title: rawId, workspaceId: 'w2', updatedAt: 99 },
    { id: 's3', title: 'Normal titled conversation', workspaceId: 'w2', updatedAt: 2 },
    { id: 's4', title: '  session-e68f590d-47ee-43c3-8036-e252189b40ca  ', workspaceId: 'w2', updatedAt: 3 },
  ];
  const view = buildSessionGroups(sessions, {
    scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w/create' },
    workspaces,
  });
  assert.deepEqual(view.groups.map(group => group.title), ['当前工作区', 'sss']);
  assert.deepEqual(view.rows.map(row => row.id), ['s1', 's3']);
  assert.equal(view.rows.some(row => /^session-[0-9a-f-]{36}$/iu.test(row.title)), false);

  const byRawId = buildSessionGroups(sessions, {
    scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w/create' },
    workspaces,
    query: rawId,
  });
  assert.deepEqual(byRawId.rows, [], 'a raw placeholder id cannot be matched by @ filtering');
});

test('literal filtering runs across every workspace, matches workspace labels, and drops empty groups', () => {
  const workspaces = [
    { id: 'w1', title: 'Create', path: 'C:/w/create' },
    { id: 'w2', title: 'Alpha Lab', path: 'C:/w/alpha' },
    { id: 'w3', title: 'siyuannote', path: 'C:/w/siyuannote' },
  ];
  const sessions = [
    { id: 's1', title: 'Alpha current', workspaceId: 'w1', workspacePath: 'C:/w/create', updatedAt: 1 },
    { id: 's2', title: 'Release plan', workspaceId: 'w3', workspacePath: 'C:/w/siyuannote', updatedAt: 2 },
    { id: 's3', title: 'Deploy notes', workspaceId: 'w2', workspacePath: 'C:/w/alpha', updatedAt: 3 },
    { id: 's4', title: 'Alpha archived current', workspaceId: 'w1', workspacePath: 'C:/w/create', archived: true, updatedAt: 4 },
    { id: 's5', title: 'siyuannote archived', workspaceId: 'w3', workspacePath: 'C:/w/siyuannote', archived: true, updatedAt: 5 },
  ];
  const scope = { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w/create' };
  const build = query => buildSessionGroups(sessions, { scope, workspaces, query });

  const byWorkspace = build('siyuannote');
  assert.deepEqual(byWorkspace.groups.map(group => group.title), ['siyuannote']);
  assert.deepEqual(byWorkspace.rows.map(row => row.id), ['s2']);

  const byTitleOrWorkspace = build('ALPHA');
  assert.deepEqual(byTitleOrWorkspace.groups.map(group => group.title), ['当前工作区', 'Alpha Lab']);
  assert.deepEqual(byTitleOrWorkspace.rows.map(row => row.id), ['s1', 's3']);

  assert.deepEqual(build('zzz').groups, []);
  assert.deepEqual(build('zzz').rows, []);
});

test('duplicate workspace titles are disambiguated without changing workspace identity', () => {
  const workspaces = [
    { id: 'w1', title: 'Create', path: 'C:/w/create' },
    { id: 'w2', title: 'notes', path: 'C:/a/notes' },
    { id: 'w3', title: 'notes', path: 'D:/b/notes' },
  ];
  const sessions = [
    { id: 's1', title: 'Current', workspaceId: 'w1', workspacePath: 'C:/w/create' },
    { id: 's2', title: 'First notes', workspaceId: 'w2', workspacePath: 'C:/a/notes' },
    { id: 's3', title: 'Second notes', workspaceId: 'w3', workspacePath: 'D:/b/notes' },
  ];
  const view = buildSessionGroups(sessions, {
    scope: { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w/create' },
    workspaces,
  });
  assert.deepEqual(view.groups.map(group => group.key), ['w:w1', 'w:w2', 'w:w3']);
  assert.deepEqual(view.groups.map(group => group.title), ['当前工作区', 'notes — a/notes', 'notes — b/notes']);
});

test('incremental grouping keeps full counts and start indexes while never emitting an empty group', () => {
  const workspaces = [
    { id: 'w1', title: 'Create', path: 'C:/w/create' },
    { id: 'w2', title: 'siyuannote', path: 'C:/w/siyuannote' },
    { id: 'w3', title: 'Alpha', path: 'C:/w/alpha' },
  ];
  const sessions = [
    { id: 's1', title: 'Current', workspaceId: 'w1', updatedAt: 3 },
    { id: 's2', title: 'Current old', workspaceId: 'w1', updatedAt: 2 },
    { id: 's3', title: 'Other 1', workspaceId: 'w2', updatedAt: 5 },
    { id: 's4', title: 'Other 2', workspaceId: 'w2', updatedAt: 4 },
    { id: 's5', title: 'Other 3', workspaceId: 'w2', updatedAt: 3 },
    { id: 's6', title: 'Alpha', workspaceId: 'w3', updatedAt: 1 },
  ];
  const view = buildSessionGroups(sessions, {
    scope: { sessionId: 's1', workspaceId: 'w1' },
    workspaces,
  });

  assert.deepEqual(windowSessionGroups(view.groups, 0), []);
  const one = windowSessionGroups(view.groups, 1);
  assert.equal(one.length, 1);
  assert.deepEqual(one[0].rows.map(row => row.id), ['s1']);
  assert.equal(one[0].count, 2, 'the heading retains the complete group count');

  const two = windowSessionGroups(view.groups, 2);
  assert.deepEqual(two.map(group => group.key), ['w:w1']);
  assert.equal(two[0].rows.length, 2);

  const three = windowSessionGroups(view.groups, 3);
  assert.deepEqual(three.map(group => group.key), ['w:w1', 'w:w2']);
  assert.deepEqual(three[1].rows.map(row => row.id), ['s3']);
  assert.equal(three[1].startIndex, 2);
  assert.equal(three[1].count, 3);

  const all = windowSessionGroups(view.groups, 999);
  assert.deepEqual(all.flatMap(group => group.rows.map(row => row.id)), ['s1', 's2', 's3', 's4', 's5', 's6']);
});

test('a large workspace list pages across group boundaries without losing headers or rows', () => {
  const workspaces = [
    { id: 'w1', title: 'Create', path: 'C:/w/create' },
    { id: 'w2', title: 'siyuannote', path: 'C:/w/siyuannote' },
    { id: 'w3', title: 'Alpha', path: 'C:/w/alpha' },
  ];
  const sessions = [
    { id: 'current-1', title: 'Current one', workspaceId: 'w1', updatedAt: 999 },
    { id: 'current-2', title: 'Current two', workspaceId: 'w1', updatedAt: 998 },
    ...Array.from({ length: 130 }, (_, i) => ({ id: `note-${i}`, title: `Note ${i}`, workspaceId: 'w2', updatedAt: 500 - i })),
    { id: 'alpha-1', title: 'Alpha one', workspaceId: 'w3', updatedAt: 1 },
  ];
  const view = buildSessionGroups(sessions, {
    scope: { sessionId: 'current-1', workspaceId: 'w1' },
    workspaces,
  });
  const firstPage = windowSessionGroups(view.groups, 120);
  assert.deepEqual(firstPage.map(group => group.key), ['w:w1', 'w:w2']);
  assert.equal(firstPage.reduce((count, group) => count + group.rows.length, 0), 120);
  assert.equal(firstPage[1].rows.length, 118);
  assert.equal(firstPage[1].count, 130, 'a partially mounted group still reports all its filtered rows');
  assert.equal(firstPage.some(group => group.key === 'w:w3'), false, 'an unloaded group does not render as an empty heading');

  const secondPage = windowSessionGroups(view.groups, 240);
  assert.deepEqual(secondPage.map(group => group.key), ['w:w1', 'w:w2', 'w:w3']);
  assert.equal(secondPage.reduce((count, group) => count + group.rows.length, 0), 133);
  assert.deepEqual(secondPage.at(-1).rows.map(row => row.id), ['alpha-1']);
});
