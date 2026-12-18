import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPluginImplementationFile, withoutPluginImplementation } from '../src/host/user-files.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const p = (...parts) => path.join(root, ...parts);

test('implementation files of this plugin are not offered as user-facing outputs', () => {
  for (const file of [
    p('src', 'client', 'Picker.css'), p('src', 'client', 'Picker.jsx'), p('lib', 'client.js'),
    p('test', 'catalog.test.mjs'), p('scripts', 'build.mjs'), p('package.json'),
    p('package-lock.json'), p('fixtures', '123.settings.json'),
    p('fixtures', '验收样本-123.md'), p('locale', 'zh.json'), p('icon.svg'), p('cordis.patch.yml'),
    p('node_modules', 'esbuild', 'package.json'),
  ]) assert.equal(isPluginImplementationFile(file), true, file);
});

test('user-facing README and documentation remain available', () => {
  for (const file of [
    p('README.md'), p('README.en.md'), p('docs', 'DETAIL.zh.md'), p('docs', 'DETAIL.en.md'),
    p('docs', 'user-guide.md'),
  ]) assert.equal(isPluginImplementationFile(file), false, file);
});

test('unrelated user files and arbitrary file kinds are preserved; matching is path-based', () => {
  for (const file of [
    p('output', 'report.md'), p('output', 'picker.css'), p('output', 'Picker.jsx'),
    p('deliverables', 'app.ts'), p('test-output', 'report.md'), p('src-output', 'demo.py'),
    p('notes', '123.settings.json'), p('data', 'report.pdf'), p('invoice', 'summary.xlsx'),
    'D:\\AnotherWorkspace\\dsh-output-reference\\src\\file.js', 'C:\\Work\\README.md',
    '/home/user/projects/dsh-output-reference/src/x.ts', '',
  ]) assert.equal(isPluginImplementationFile(file), false, file);
});

test('catalogue keeps private records internally but filters implementation from serialised output', () => {
  const source = [
    { key: 'impl-css', path: p('src', 'client', 'Picker.css'), name: 'Picker.css', type: 'code' },
    { key: 'impl-jsx', path: p('src', 'client', 'Picker.jsx'), name: 'Picker.jsx', type: 'code' },
    { key: 'real-doc', path: p('output', 'report.md'), name: 'report.md', type: 'doc' },
    { key: 'real-code', path: p('output', 'app.ts'), name: 'app.ts', type: 'code' },
    { key: 'real-config', path: p('output', 'settings.json'), name: 'settings.json', type: 'config' },
    { key: 'unrelated', path: p('notes', 'writeup.md'), name: 'writeup.md', type: 'doc' },
  ];
  const out = withoutPluginImplementation(source);
  assert.deepEqual(out.map(x => x.name), ['report.md', 'app.ts', 'settings.json', 'writeup.md']);
  assert.equal(source.length, 6, 'input ledger is never mutated');
  assert.deepEqual(source[0].type, 'code');
});
