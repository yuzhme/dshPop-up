// Which files may be offered to people in the @ picker's Files tab.
// The catalogue records every successful assistant-side tool write so the UI can attribute an
// output, but this plugin's own source, tests, build scripts and packaged metadata are implementation
// details, not user-facing deliverables. Documentation remains visible. Keep a narrow, explicit filter instead of guessing from
// filename patterns (a user's own "test.js" or "docs" inside another project is not ours).

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathKey } from '../shared/catalog.js';

/** Absolute path of this package when running from the profile and from a local checkout. */
const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = pathKey(path.resolve(moduleDirectory, '..', '..')).replace(/\/+$/u, '');
const IMPLEMENTATION_DIRS = [
  'src', 'lib', 'test', 'tests', 'scripts', 'node_modules',
  'locale', 'fixtures', 'fixtures/acceptance',
];
/** Root implementation files (package/build metadata, lockfiles, diagrams); README stays visible. */
const ROOT_IMPLEMENTATION_FILES = new Set([
  'package.json', 'package-lock.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml',
  'tsconfig.json', '.gitignore', 'cordis.patch.yml',
  'icon.svg',
]);

/**
 * @param {string} file absolute file path (real or lexical)
 * @returns {boolean} true only for this plugin's own internal implementation artefacts.
 */
export function isPluginImplementationFile(file) {
  if (typeof file !== 'string' || file === '') return false;
  const key = pathKey(file);
  const root = PACKAGE_ROOT + '/';
  if (!key.startsWith(root)) return false;
  const rel = key.slice(root.length);
  const dot = rel.lastIndexOf('/');
  const parent = dot < 0 ? '' : rel.slice(0, dot);
  const base = dot < 0 ? rel : rel.slice(dot + 1);
  // Anything nested inside a test fixture or node_modules is internal too (e.g. a bundled .ts file).
  if (IMPLEMENTATION_DIRS.some(dir => rel === dir || rel.startsWith(dir + '/'))) return true;
  if (parent === '' && (ROOT_IMPLEMENTATION_FILES.has(base) || base.endsWith('.tsbuildinfo'))) return true;
  return false;
}

/**
 * Filter implementation evidence from a serialised catalogue result.
 * Applies to both AI-generated output evidence and any accidental user-sent path inside the package;
 * it does NOT filter unrelated user projects, dependencies or arbitrary files.
 */
export function withoutPluginImplementation(files) {
  if (!Array.isArray(files)) return files;
  return files.filter(file => !isPluginImplementationFile(file.path));
}
