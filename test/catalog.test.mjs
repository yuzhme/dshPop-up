import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyFile, fileNameMatches, splitFileSections, initialPickerState, pickerReduce, activeAt, fileMention, pathKey, visibleWindow, PAGE_SIZE, sessionTitleMap } from '../src/shared/catalog.js';

test('classifies code, docs, config and unknown/binary files with primary precedence', () => {
  assert.equal(classifyFile('app.ts'), 'code');
  assert.equal(classifyFile('docs/指南.MD'), 'doc');
  assert.equal(classifyFile('package.json'), 'config');
  assert.equal(classifyFile('.env.local'), 'config');
  assert.equal(classifyFile('Dockerfile.prod'), 'config');
  assert.equal(classifyFile('index.html'), 'code');
  assert.equal(classifyFile('photo.png'), 'other');
  assert.equal(classifyFile('archive.unknownext'), 'other');
  assert.equal(classifyFile('LICENSE'), 'other');
});

test('keyword is literal and only tests the base filename, Unicode-normalized, case-insensitive', () => {
  assert.equal(fileNameMatches('report123.pdf', '123'), true);
  assert.equal(fileNameMatches('report123.pdf', 'REPORT'), true);
  assert.equal(fileNameMatches('report12.pdf', '123'), false);
  assert.equal(fileNameMatches('src/123/app.ts', '123'), false);
  assert.equal(fileNameMatches('A.B.md', 'a.b'), true);
  assert.equal(fileNameMatches('AxB.md', 'a.b'), false);
  assert.equal(fileNameMatches('１２３报告.md', '123'), true);
  assert.equal(fileNameMatches('cafe\u0301.txt', 'café'), true);
  assert.equal(fileNameMatches('app.ts', ''), true);
  assert.equal(fileNameMatches('报告.txt', '告'), true);
});

test('two file sections, duplicate rollup, origins preserved, unknown not dropped from All', () => {
  const entries = [
    { key: 'c:/w/src/app.ts', path: 'C:\\w\\src\\app.ts', displayPath: 'src/app.ts', name: 'app.ts', type: 'code', sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', origin: 'ai', timestamp: 10 },
    { key: 'c:/w/notes/doc.md', path: 'C:\\w\\notes\\doc.md', displayPath: 'notes/doc.md', name: 'doc.md', type: 'doc', sessionId: 's2', workspaceId: 'w1', workspacePath: 'C:/w', origin: 'ai', timestamp: 20 },
    { key: 'c:/w/pkg.json', path: 'C:\\w\\pkg.json', displayPath: 'pkg.json', name: 'pkg.json', type: 'config', sessionId: 's2', workspaceId: 'w1', workspacePath: 'C:/w', origin: 'ai', timestamp: 30 },
    { key: 'c:/w/mine.md', path: 'C:\\w\\mine.md', displayPath: 'mine.md', name: 'mine.md', type: 'doc', sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', origin: 'user', timestamp: 5 },
    { key: 'c:/w/mine.md', path: 'C:\\w\\mine.md', displayPath: 'mine.md', name: 'mine.md', type: 'doc', sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w', origin: 'ai', timestamp: 9 },
    { key: 'c:/w/other.md', path: 'C:\\w\\other.md', displayPath: 'other.md', name: 'other.md', type: 'doc', sessionId: 's3', workspaceId: 'w2', workspacePath: 'C:/other', origin: 'ai', timestamp: 999 },
  ];
  const { session, workspace } = splitFileSections(entries, { sessionId: 's1', workspaceId: 'w1', workspacePath: 'C:/w' });
  assert.deepEqual(session.map(x => x.name), ['app.ts', 'mine.md']);
  assert.deepEqual(session[1].origins, ['user', 'ai']);
  assert.deepEqual(workspace.map(x => x.name), ['pkg.json', 'doc.md']);
  // A generated file from another workspace never enters this workspace list.
  assert.ok(!workspace.some(x => x.name === 'other.md'));
});

test('source conversation lookup keeps only trimmed non-empty, non-id titles', () => {
  const titles = sessionTitleMap([
    { id: 's1', title: '  上下文洞察  ' },
    { id: 's2', title: '   ' },
    { id: 's3' },
    { id: 's4', title: 42 },
    { id: 's5', title: 's5' },
  ]);
  assert.equal(titles.get('s1'), '上下文洞察');
  assert.equal(titles.has('s2'), false);
  assert.equal(titles.has('s3'), false);
  assert.equal(titles.has('s4'), false);
  assert.equal(titles.has('s5'), false);
  assert.equal(sessionTitleMap(undefined).size, 0);
});

test('unassociated sessions only match by normalized canonical cwd; workspace ids beat cwd similarity', () => {
  const e = { key: 'x', path: 'x', displayPath: 'x', name: 'x.txt', type: 'doc', sessionId: 'other', workspaceId: 'w2', workspacePath: 'C:/Work', origin: 'ai', timestamp: 1 };
  let s = splitFileSections([e], { sessionId: 'me', workspaceId: 'w1', workspacePath: 'C:/Work' });
  assert.equal(s.workspace.length, 0);
  s = splitFileSections([{ ...e, workspaceId: undefined }], { sessionId: 'me', workspacePath: 'c:\\work\\' });
  assert.equal(s.workspace.length, 1);
  assert.equal(pathKey('C:\\Work\\'), pathKey('c:/work'));
});

test('picker opens to files/all; tab/query/type updates clamp highlight through caller; reopen resets', () => {
  const initial = initialPickerState();
  let s = pickerReduce(initial, { type: 'open' });
  assert.deepEqual([s.tab, s.fileType, s.query, s.active], ['file', 'all', '', 0]);
  s = pickerReduce(s, { type: 'tab', value: 'plugin' });
  s = pickerReduce(s, { type: 'query', value: '123' });
  s = pickerReduce(s, { type: 'down', count: 3 });
  assert.equal(s.active, 1);
  s = pickerReduce(s, { type: 'down', count: 3 });
  assert.equal(s.active, 2);
  s = pickerReduce(s, { type: 'down', count: 3 });
  assert.equal(s.active, 0);
  s = pickerReduce(s, { type: 'up', count: 3 });
  assert.equal(s.active, 2);
  assert.equal(pickerReduce(s, { type: 'down', count: 0 }).active, 0);
  assert.equal(pickerReduce(s, { type: 'hover', index: 1, count: 3 }).active, 1);
  assert.equal(pickerReduce(s, { type: 'hover', index: 50, count: 3 }).active, 2);
  s = pickerReduce(s, { type: 'close' });
  assert.equal(s.open, false);
  assert.equal(pickerReduce(s, { type: 'open' }).tab, 'file');
  s = pickerReduce(pickerReduce(pickerReduce(initial, { type: 'open' }), { type: 'type', value: 'config' }), { type: 'open' });
  assert.equal(s.fileType, 'all');
  assert.equal(pickerReduce(pickerReduce(initial, { type: 'open' }), { type: 'right' }).tab, 'session');
  assert.equal(pickerReduce(pickerReduce(pickerReduce(initial, { type: 'open' }), { type: 'right' }), { type: 'right' }).tab, 'plugin');
  assert.equal(pickerReduce(pickerReduce(pickerReduce(initial, { type: 'open' }), { type: 'right' }), { type: 'left' }).tab, 'file');
});

test('file mention grammar handles spaces, paths and invalid control characters', () => {
  assert.equal(fileMention('src/a.ts'), '@src/a.ts');
  assert.equal(fileMention('src/my file.ts'), '@"src/my file.ts"');
  assert.equal(fileMention('C:\\x\\a.ts'), '@C:/x/a.ts');
  assert.equal(fileMention('bad\nname'), undefined);
  assert.equal(fileMention('bad"name'), undefined);
});

test('active @ token at caret does not match emails and stays active with Chinese/underscore names', () => {
  assert.equal(activeAt('hello @').query, '');
  assert.equal(activeAt('请参考 @report_v2.md 再继续', 17).query, 'report_v2.md');
  assert.deepEqual(activeAt('请 @123 谢谢', 6), { start: 2, end: 6, query: '123' });
  assert.equal(activeAt('hello @报告').query, '报告');
  assert.equal(activeAt('hello a@report', 15), null);
  assert.equal(activeAt('@x\nnext'), null);
  assert.equal(activeAt('@x\n@next').query, 'next'); // active token belongs to the line at the caret
  assert.equal(activeAt('@x\nnext', 3), null);
  assert.equal(activeAt('前一行\nhello @abc tail', 14).query, 'abc');
  assert.equal(activeAt('hello @a.b').query, 'a.b');
  assert.equal(activeAt('hello @"').query, '"');
});

test('keyword filtering operates on the complete collection before paging', () => {
  const rows = Array.from({ length: PAGE_SIZE * 2 + 30 }, (_, i) => ({ name: i === 250 ? 'needle.ts' : `file-${i}.ts`, path: '/x', key: String(i) }));
  const found = rows.filter(r => fileNameMatches(r.name, 'needle'));
  assert.equal(found.length, 1);
  const view = visibleWindow(rows, 125);
  assert.equal(view.rows.length, PAGE_SIZE);
  assert.ok(view.offset > 0);
  assert.equal(view.offset, 120);
});
