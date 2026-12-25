// Pure catalogue rules. No Node or DOM dependencies: the Host and the browser share them.
/** @typedef {'code'|'doc'|'config'|'other'} OutputType */
/** @typedef {'ai'|'user'|'attachment'} OutputOrigin */

/** Extensions are lowercase, without the dot. One extension belongs to one primary category. */
const EXTENSIONS = {
  code: [
    'c', 'h', 'cc', 'cpp', 'cxx', 'hpp', 'm', 'mm', 'cs', 'java', 'kt', 'kts', 'scala', 'go', 'rs', 'zig',
    'py', 'pyi', 'pyw', 'rb', 'php', 'pl', 'pm', 'lua', 'r', 'dart', 'swift', 'elm', 'ex', 'exs', 'erl', 'hs',
    'clj', 'fs', 'fsx', 'groovy', 'jl', 'nim', 'v', 'sv', 'vhd', 'sql', 'graphql', 'gql', 'proto',
    'js', 'mjs', 'cjs', 'jsx', 'ts', 'mts', 'cts', 'tsx', 'vue', 'svelte', 'astro', 'html', 'htm', 'xhtml',
    'css', 'scss', 'sass', 'less', 'styl', 'sh', 'bash', 'zsh', 'fish', 'ps1', 'psm1', 'bat', 'cmd', 'awk',
    'exe', 'dll', 'so', 'dylib', 'class', 'jar', 'wasm', 'ipynb', 'sol', 'asm', 's', 'ino',
  ],
  doc: [
    'md', 'markdown', 'mdx', 'txt', 'text', 'rst', 'adoc', 'asciidoc', 'tex', 'org', 'rtf', 'pdf', 'epub',
    'doc', 'docx', 'odt', 'pages', 'xls', 'xlsx', 'xlsm', 'csv', 'tsv', 'ods', 'ppt', 'pptx', 'odp', 'key',
    'wps', 'html', 'htm', 'xhtml', 'xml', 'epub', 'mobi', 'log', 'changelog',
  ],
  config: [
    'json', 'jsonc', 'json5', 'jsonl', 'yaml', 'yml', 'toml', 'ini', 'cfg', 'conf', 'config', 'properties',
    'env', 'editorconfig', 'gitignore', 'gitattributes', 'dockerignore', 'npmrc', 'nvmrc', 'yarnrc', 'pnpmfile',
    'babelrc', 'eslintrc', 'prettierrc', 'stylelintrc', 'lock', 'cmake', 'mk', 'makefile', 'dockerfile',
    'tf', 'tfvars', 'hcl', 'nix', 'babel', 'gradle', 'plist', 'reg', 'manifest', 'pro', 'xml',
  ],
};
// Some extensions legitimately appear in two groups; the first listed primary wins for typing.
// Explicit overrides make the choice stable and reviewable.
const EXTENSION_OVERRIDES = {
  html: 'code', htm: 'code', xhtml: 'code', xml: 'config', log: 'doc', epub: 'doc',
};
const TYPES_BY_EXT = new Map();
for (const type of ['code', 'doc', 'config']) {
  for (const ext of EXTENSIONS[type]) if (!TYPES_BY_EXT.has(ext)) TYPES_BY_EXT.set(ext, type);
}
for (const [ext, type] of Object.entries(EXTENSION_OVERRIDES)) TYPES_BY_EXT.set(ext, type);

/** Exact base names without a dot extension. */
const CONFIG_NAMES = new Set([
  'dockerfile', 'containerfile', 'makefile', 'gnumakefile', 'cmakelists', 'procfile', 'jenkinsfile', 'vagrantfile',
  'gemfile', 'rakefile', 'podfile', 'brewfile', 'justfile', 'tsconfig', 'jsconfig', 'pipfile',
  '.gitignore', '.gitattributes', '.gitmodules', '.dockerignore', '.npmignore', '.env', '.editorconfig', '.npmrc',
  '.nvmrc', '.yarnrc', '.babelrc', '.eslintrc', '.prettierrc', '.stylelintrc', '.prettierignore', '.eslintignore',
]);
// Well-known files whose extension-like suffix is part of the name; they classify as config.
const DOTTED_CONFIG = /^(dockerfile|containerfile|tsconfig|jsconfig|babelrc|eslintrc|prettierrc|\.env|\.gitignore|\.gitattributes|\.dockerignore)(\.[a-z0-9_-]+)+$/i;

/** @param {string} name */
export function baseName(name) {
  const normalized = String(name).replace(/\\/gu, '/');
  const i = normalized.lastIndexOf('/');
  return i < 0 ? normalized : normalized.slice(i + 1);
}

/** Last extension after the first dot of a dot-file's actual suffix (excluding a leading dot). @param {string} name */
export function extensionOf(name) {
  const base = baseName(name);
  if (CONFIG_NAMES.has(base.toLowerCase())) return '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0 || dot === base.length - 1) return '';
  return base.slice(dot + 1).toLowerCase();
}

/** @param {string} name @returns {OutputType} */
export function classifyFile(name) {
  const base = baseName(name);
  const lower = base.toLowerCase();
  if (CONFIG_NAMES.has(lower) || DOTTED_CONFIG.test(lower)) return 'config';
  const ext = extensionOf(base);
  if (ext === '') return 'other';
  return TYPES_BY_EXT.get(ext) ?? 'other';
}

/** Literal substring over a normalized file base name. A trailing dot in the typed query is not a wildcard. */
export function normalizeKeyword(text) { return String(text ?? '').normalize('NFKC').toLocaleLowerCase(); }
/** @param {string} name @param {string} query */
export function fileNameMatches(name, query) {
  const q = normalizeKeyword(query);
  if (q === '') return true;
  const n = normalizeKeyword(baseName(name));
  return n.includes(q) || (q.length > 2 && ((q.startsWith('@') && n.includes(q.slice(1))) || (q.startsWith('"') && n.includes(q.slice(1)))));
}
export function textMatches(text, query) {
  const q = normalizeKeyword(query);
  return q === '' || normalizeKeyword(text).includes(q);
}

/** Normalize a Windows/POSIX path for lexical identity. Realpath identity is applied by the Host. @param {string} p */
export function pathKey(p) {
  const s = String(p).replace(/\\/gu, '/').replace(/\/+/gu, '/');
  const trimmed = s.length > 1 ? s.replace(/\/$/u, '') : s;
  return /^[a-z]:\//i.test(trimmed) ? trimmed.toLowerCase() : trimmed;
}

/**
 * Build the File-page rows for one session. The sections are independent of filtering:
 * session rows first, then other sessions in the current workspace. Duplicate canonical
 * paths collapse to one row with accumulated origins and highest timestamp.
 * @typedef {{ key:string, path:string, displayPath:string, name:string, type:OutputType, sessionId:string, workspaceId?:string, workspacePath?:string, origin:OutputOrigin, timestamp:number, attachment?:boolean, missing?:boolean }} FileEntry
 * @param {{ sessionId:string, workspaceId?:string, sessionPath?:string }} scope
 * @param {FileEntry[]} entries
 */
export function splitFileSections(entries, scope) {
  const current = new Map();
  const workspace = new Map();
  for (const raw of entries) {
    const e = { ...raw, name: raw.name ?? baseName(raw.displayPath || raw.path) };
    e.type = raw.kind === 'plan' ? 'doc' : (raw.type ?? classifyFile(e.name));
    const sourceSession = e.sessionId;
    if (sourceSession === scope.sessionId) {
      mergeRow(current, e, 'session');
    } else if (isInScopeWorkspace(e, scope)) {
      mergeRow(workspace, e, 'workspace');
    }
  }
  for (const e of current.values()) workspace.delete(e.key);
  const cmp = (a, b) => b.timestamp - a.timestamp || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) || a.key.localeCompare(b.key);
  return { session: [...current.values()].sort(cmp), workspace: [...workspace.values()].sort(cmp) };
}
function isInScopeWorkspace(e, scope) {
  if (scope.workspaceId && e.workspaceId) return scope.workspaceId === e.workspaceId;
  return Boolean(scope.workspacePath) && pathKey(e.workspacePath ?? '') === pathKey(scope.workspacePath);
}
function mergeRow(map, e, section) {
  const prev = map.get(e.key);
  if (!prev) { map.set(e.key, { ...e, section, origins: [e.origin], timestamp: e.timestamp, missing: e.missing === true }); return; }
  if (!prev.origins.includes(e.origin)) prev.origins.push(e.origin);
  prev.timestamp = Math.max(prev.timestamp, e.timestamp);
  // A live file wins over an attachment copy claim; keep explicit missing only when nothing else says present.
  prev.missing = prev.missing && e.missing === true;
  // A current-session row remains a current-session row even if a workspace row had the same key.
  if (e.origin === 'user' && section === 'session') { prev.origin = 'user'; prev.displayPath = e.displayPath; prev.path = e.path; prev.name = e.name; }
}

/** Filter rows for the File page. Type "all" never hides unknown/binary files. */
/** @param {FileEntry[]} rows @param {string} query @param {OutputType|'all'} type */
export function filterRows(rows, query, type = 'all') {
  return rows.filter(r => (type === 'all' || r.type === type) && fileNameMatches(r.name, query));
}
export function filterNamed(rows, query, fields) {
  return rows.filter(r => textMatches(fields.map(f => r[f] ?? '').join(' '), query));
}

/** Build an id → title lookup for source-conversation labels. Blank and id-only titles are omitted. */
export function sessionTitleMap(sessions) {
  const out = new Map();
  for (const s of Array.isArray(sessions) ? sessions : []) {
    const id = s?.id;
    const title = typeof s?.title === 'string' ? s.title.trim() : '';
    if (id && title && title !== id) out.set(id, title);
  }
  return out;
}

export const TYPE_LABELS = { all: '全部', code: '代码', doc: '文档', config: '配置' };

/** Build a fresh picker state. Every open of the @ menu starts on Files/All with no query. */
export function initialPickerState() { return { open: false, tab: 'file', fileType: 'all', query: '', active: 0 }; }
const TABS = ['file', 'session', 'plugin'];
const TYPECHIPS = ['all', 'code', 'doc', 'config'];

/**
 * Pure keyboard/pointer reducer for the custom picker. `count` is the visible row count
 * for the current tab (tab switching is done by the caller after computing new rows).
 * @param {ReturnType<typeof initialPickerState>} state
 * @param {{type:'open'|'close'|'query'|'tab'|'type'|'down'|'up'|'hover'|'left'|'right', value?:string, index?:number, count?:number}} ev
 */
export function pickerReduce(state, ev) {
  switch (ev.type) {
    case 'open': return { ...state, open: true, tab: 'file', fileType: 'all', query: '', active: 0 };
    case 'close': return state.open ? { ...state, open: false, active: 0 } : state;
    case 'query': return { ...state, query: ev.value ?? '', active: 0 };
    case 'tab': {
      if (!TABS.includes(ev.value ?? '')) return state;
      return { ...state, tab: ev.value, active: 0 };
    }
    case 'type': {
      if (!TYPECHIPS.includes(ev.value ?? '')) return state;
      return { ...state, fileType: ev.value, active: 0 };
    }
    case 'left': case 'right': {
      const i = TABS.indexOf(state.tab);
      return { ...state, tab: TABS[(i + (ev.type === 'left' ? TABS.length - 1 : 1)) % TABS.length], active: 0 };
    }
    case 'down': case 'up': {
      const count = ev.count ?? 0;
      if (!state.open || count <= 0) return { ...state, active: 0 };
      const cur = Math.min(Math.max(0, state.active), count - 1);
      const next = ev.type === 'down' ? (cur + 1) % count : (cur - 1 + count) % count;
      return next === state.active ? state : { ...state, active: next };
    }
    case 'hover': {
      const count = ev.count ?? 0;
      const index = ev.index ?? -1;
      if (index < 0 || index >= count || index === state.active) return state;
      return { ...state, active: index };
    }
    default: return state;
  }
}

/**
 * Locate an active @ completion token at the caret. File queries are filename substrings and may contain
 * punctuation, but not whitespace. The first character after @ may be non-Latin (including Chinese).
 * A @ with no characters after it is a bare invocation. Covers only the line at the caret, like other editors.
 */
export function activeAt(draft, caret = draft.length, allowPunct = false) {
  const before = draft.slice(0, caret);
  const clean = before.replace(/\r\n?/gu, '\n');
  const lineStart = clean.lastIndexOf('\n') + 1;
  const line = clean.slice(lineStart);
  // Word boundary: start-of-line, whitespace, or typical opening punctuation. Avoid email addresses like a@b.
  const lineMatch = /(?:^|[\s([{<,，。;；:「『“‘])@([^\s@]*)$/u.exec(line);
  if (!lineMatch) return null;
  const offset = before.length > clean.length ? before.length - clean.length : 0; // only line-ending normalization changes length by 1
  const end = caret - offset;
  return { start: end - lineMatch[1].length - 1, end: caret, query: lineMatch[1] };
}

/** Format a file token as an ordinary path mention (relative when inside cwd, otherwise absolute). */
export function fileMention(path) {
  const p = String(path).replace(/\\/gu, '/');
  if (/[\u0000-\u001f\u007f-\u009f"]/u.test(p)) return undefined;
  return /\s/u.test(p) ? `@"${p}"` : `@${p}`;
}

/** Canonical dsh-session mention. Base64url JSON of the session id mirrors the native grammar. */
export function sessionMention(sessionId, label) {
  const payload = BufferLikeBase64Url(JSON.stringify(sessionId));
  const safe = String(label ?? sessionId).replace(/[\\\]]/gu, m => `\\${m}`);
  return `@[${safe}](dsh-session:${payload})`;
}
function BufferLikeBase64Url(text) {
  // Browser-safe UTF-8 base64url.
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  const b64 = typeof btoa === 'function' ? btoa(binary) : globalThis.__dshBtoa(binary);
  return b64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
}

/** Native DSH plugin mention: @[label](dsh-plugin:<package>). */
export function pluginMention(moduleName, title) {
  const packageName = String(moduleName ?? '');
  const label = String(title ?? '').replace(/\s+/gu, ' ').trim() || packageName;
  const safe = label.replace(/[\\\]]/gu, m => `\\${m}`);
  return `@[${safe}](dsh-plugin:${packageName})`;
}
export function parsePluginMention(ref) {
  const native = /^@\[((?:\\.|[^\\\]])*)\]\(dsh-plugin:([^\s)]+)\)$/u.exec(ref);
  if (native) return { moduleName: native[2], title: native[1].replace(/\\(.)/gu, '$1') };
  const legacy = /^@plugin:([^\s]+)(?: (.*))?$/u.exec(ref);
  if (!legacy) return undefined;
  try { return { moduleName: decodeURIComponent(legacy[1]), title: legacy[2] || '' }; } catch { return undefined; }
}

/** Restrict rendered rows: never mount thousands of options at once; filtering still examines every row. */
export const PAGE_SIZE = 120;
/** @param {any[]} rows @param {number} active */
export function visibleWindow(rows, active) {
  if (rows.length <= PAGE_SIZE) return { rows, offset: 0 };
  const page = Math.max(0, Math.floor(Math.max(0, active) / PAGE_SIZE));
  return { rows: rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), offset: page * PAGE_SIZE };
}
