window.__ModuleLoader__.load({
  id: '@yzen07/dsh-pop-up',
  factory(require) {
    const module = { exports: {} };
    (function(module, exports) {
const __hostRequire = name => require(name);
var __OutputReferenceBundle = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // host-module:react
  var require_react = __commonJS({
    "host-module:react"(exports, module) {
      module.exports = __hostRequire("react");
    }
  });

  // host-module:react-dom
  var require_react_dom = __commonJS({
    "host-module:react-dom"(exports, module) {
      module.exports = __hostRequire("react-dom");
    }
  });

  // host-module:@deepseek-ai/dsh-client-ui-primitives/client
  var require_client = __commonJS({
    "host-module:@deepseek-ai/dsh-client-ui-primitives/client"(exports, module) {
      module.exports = __hostRequire("@deepseek-ai/dsh-client-ui-primitives/client");
    }
  });

  // lib/client.entry.jsx
  var client_entry_exports = {};
  __export(client_entry_exports, {
    NS: () => NS,
    apply: () => apply,
    inject: () => inject
  });
  var import_react2 = __toESM(require_react(), 1);

  // src/client/Picker.jsx
  var import_react = __toESM(require_react(), 1);
  var import_react_dom = __toESM(require_react_dom(), 1);
  var import_client = __toESM(require_client(), 1);

  // src/shared/catalog.js
  var EXTENSIONS = {
    code: [
      "c",
      "h",
      "cc",
      "cpp",
      "cxx",
      "hpp",
      "m",
      "mm",
      "cs",
      "java",
      "kt",
      "kts",
      "scala",
      "go",
      "rs",
      "zig",
      "py",
      "pyi",
      "pyw",
      "rb",
      "php",
      "pl",
      "pm",
      "lua",
      "r",
      "dart",
      "swift",
      "elm",
      "ex",
      "exs",
      "erl",
      "hs",
      "clj",
      "fs",
      "fsx",
      "groovy",
      "jl",
      "nim",
      "v",
      "sv",
      "vhd",
      "sql",
      "graphql",
      "gql",
      "proto",
      "js",
      "mjs",
      "cjs",
      "jsx",
      "ts",
      "mts",
      "cts",
      "tsx",
      "vue",
      "svelte",
      "astro",
      "html",
      "htm",
      "xhtml",
      "css",
      "scss",
      "sass",
      "less",
      "styl",
      "sh",
      "bash",
      "zsh",
      "fish",
      "ps1",
      "psm1",
      "bat",
      "cmd",
      "awk",
      "exe",
      "dll",
      "so",
      "dylib",
      "class",
      "jar",
      "wasm",
      "ipynb",
      "sol",
      "asm",
      "s",
      "ino"
    ],
    doc: [
      "md",
      "markdown",
      "mdx",
      "txt",
      "text",
      "rst",
      "adoc",
      "asciidoc",
      "tex",
      "org",
      "rtf",
      "pdf",
      "epub",
      "doc",
      "docx",
      "odt",
      "pages",
      "xls",
      "xlsx",
      "xlsm",
      "csv",
      "tsv",
      "ods",
      "ppt",
      "pptx",
      "odp",
      "key",
      "wps",
      "html",
      "htm",
      "xhtml",
      "xml",
      "epub",
      "mobi",
      "log",
      "changelog"
    ],
    config: [
      "json",
      "jsonc",
      "json5",
      "jsonl",
      "yaml",
      "yml",
      "toml",
      "ini",
      "cfg",
      "conf",
      "config",
      "properties",
      "env",
      "editorconfig",
      "gitignore",
      "gitattributes",
      "dockerignore",
      "npmrc",
      "nvmrc",
      "yarnrc",
      "pnpmfile",
      "babelrc",
      "eslintrc",
      "prettierrc",
      "stylelintrc",
      "lock",
      "cmake",
      "mk",
      "makefile",
      "dockerfile",
      "tf",
      "tfvars",
      "hcl",
      "nix",
      "babel",
      "gradle",
      "plist",
      "reg",
      "manifest",
      "pro",
      "xml"
    ]
  };
  var EXTENSION_OVERRIDES = {
    html: "code",
    htm: "code",
    xhtml: "code",
    xml: "config",
    log: "doc",
    epub: "doc"
  };
  var TYPES_BY_EXT = /* @__PURE__ */ new Map();
  for (const type of ["code", "doc", "config"]) {
    for (const ext of EXTENSIONS[type]) if (!TYPES_BY_EXT.has(ext)) TYPES_BY_EXT.set(ext, type);
  }
  for (const [ext, type] of Object.entries(EXTENSION_OVERRIDES)) TYPES_BY_EXT.set(ext, type);
  var CONFIG_NAMES = /* @__PURE__ */ new Set([
    "dockerfile",
    "containerfile",
    "makefile",
    "gnumakefile",
    "cmakelists",
    "procfile",
    "jenkinsfile",
    "vagrantfile",
    "gemfile",
    "rakefile",
    "podfile",
    "brewfile",
    "justfile",
    "tsconfig",
    "jsconfig",
    "pipfile",
    ".gitignore",
    ".gitattributes",
    ".gitmodules",
    ".dockerignore",
    ".npmignore",
    ".env",
    ".editorconfig",
    ".npmrc",
    ".nvmrc",
    ".yarnrc",
    ".babelrc",
    ".eslintrc",
    ".prettierrc",
    ".stylelintrc",
    ".prettierignore",
    ".eslintignore"
  ]);
  var DOTTED_CONFIG = /^(dockerfile|containerfile|tsconfig|jsconfig|babelrc|eslintrc|prettierrc|\.env|\.gitignore|\.gitattributes|\.dockerignore)(\.[a-z0-9_-]+)+$/i;
  function baseName(name) {
    const normalized = String(name).replace(/\\/gu, "/");
    const i = normalized.lastIndexOf("/");
    return i < 0 ? normalized : normalized.slice(i + 1);
  }
  function extensionOf(name) {
    const base = baseName(name);
    if (CONFIG_NAMES.has(base.toLowerCase())) return "";
    const dot = base.lastIndexOf(".");
    if (dot <= 0 || dot === base.length - 1) return "";
    return base.slice(dot + 1).toLowerCase();
  }
  function classifyFile(name) {
    const base = baseName(name);
    const lower = base.toLowerCase();
    if (CONFIG_NAMES.has(lower) || DOTTED_CONFIG.test(lower)) return "config";
    const ext = extensionOf(base);
    if (ext === "") return "other";
    return TYPES_BY_EXT.get(ext) ?? "other";
  }
  function normalizeKeyword(text2) {
    return String(text2 ?? "").normalize("NFKC").toLocaleLowerCase();
  }
  function fileNameMatches(name, query) {
    const q = normalizeKeyword(query);
    if (q === "") return true;
    const n = normalizeKeyword(baseName(name));
    return n.includes(q) || q.length > 2 && (q.startsWith("@") && n.includes(q.slice(1)) || q.startsWith('"') && n.includes(q.slice(1)));
  }
  function textMatches(text2, query) {
    const q = normalizeKeyword(query);
    return q === "" || normalizeKeyword(text2).includes(q);
  }
  function pathKey(p) {
    const s = String(p).replace(/\\/gu, "/").replace(/\/+/gu, "/");
    const trimmed = s.length > 1 ? s.replace(/\/$/u, "") : s;
    return /^[a-z]:\//i.test(trimmed) ? trimmed.toLowerCase() : trimmed;
  }
  function splitFileSections(entries, scope) {
    const current = /* @__PURE__ */ new Map();
    const workspace = /* @__PURE__ */ new Map();
    for (const raw of entries) {
      const e = { ...raw, name: raw.name ?? baseName(raw.displayPath || raw.path) };
      e.type = raw.kind === "plan" ? "doc" : raw.type ?? classifyFile(e.name);
      const sourceSession = e.sessionId;
      if (sourceSession === scope.sessionId) {
        mergeRow(current, e, "session");
      } else if (isInScopeWorkspace(e, scope)) {
        mergeRow(workspace, e, "workspace");
      }
    }
    for (const e of current.values()) workspace.delete(e.key);
    const cmp = (a, b) => b.timestamp - a.timestamp || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) || a.key.localeCompare(b.key);
    return { session: [...current.values()].sort(cmp), workspace: [...workspace.values()].sort(cmp) };
  }
  function isInScopeWorkspace(e, scope) {
    if (scope.workspaceId && e.workspaceId) return scope.workspaceId === e.workspaceId;
    return Boolean(scope.workspacePath) && pathKey(e.workspacePath ?? "") === pathKey(scope.workspacePath);
  }
  function mergeRow(map, e, section) {
    const prev = map.get(e.key);
    if (!prev) {
      map.set(e.key, { ...e, section, origins: [e.origin], timestamp: e.timestamp, missing: e.missing === true });
      return;
    }
    if (!prev.origins.includes(e.origin)) prev.origins.push(e.origin);
    prev.timestamp = Math.max(prev.timestamp, e.timestamp);
    prev.missing = prev.missing && e.missing === true;
    if (e.origin === "user" && section === "session") {
      prev.origin = "user";
      prev.displayPath = e.displayPath;
      prev.path = e.path;
      prev.name = e.name;
    }
  }
  function filterRows(rows, query, type = "all") {
    return rows.filter((r) => (type === "all" || r.type === type) && fileNameMatches(r.name, query));
  }
  function filterNamed(rows, query, fields) {
    return rows.filter((r) => textMatches(fields.map((f) => r[f] ?? "").join(" "), query));
  }
  function sessionTitleMap(sessions) {
    const out = /* @__PURE__ */ new Map();
    for (const s of Array.isArray(sessions) ? sessions : []) {
      const id = s?.id;
      const title = typeof s?.title === "string" ? s.title.trim() : "";
      if (id && title && title !== id) out.set(id, title);
    }
    return out;
  }
  function initialPickerState() {
    return { open: false, tab: "file", fileType: "all", query: "", active: 0 };
  }
  var TABS = ["file", "session", "plugin"];
  var TYPECHIPS = ["all", "code", "doc", "config"];
  function pickerReduce(state, ev) {
    switch (ev.type) {
      case "open":
        return { ...state, open: true, tab: "file", fileType: "all", query: "", active: 0 };
      case "close":
        return state.open ? { ...state, open: false, active: 0 } : state;
      case "query":
        return { ...state, query: ev.value ?? "", active: 0 };
      case "tab": {
        if (!TABS.includes(ev.value ?? "")) return state;
        return { ...state, tab: ev.value, active: 0 };
      }
      case "type": {
        if (!TYPECHIPS.includes(ev.value ?? "")) return state;
        return { ...state, fileType: ev.value, active: 0 };
      }
      case "left":
      case "right": {
        const i = TABS.indexOf(state.tab);
        return { ...state, tab: TABS[(i + (ev.type === "left" ? TABS.length - 1 : 1)) % TABS.length], active: 0 };
      }
      case "down":
      case "up": {
        const count = ev.count ?? 0;
        if (!state.open || count <= 0) return { ...state, active: 0 };
        const cur = Math.min(Math.max(0, state.active), count - 1);
        const next = ev.type === "down" ? (cur + 1) % count : (cur - 1 + count) % count;
        return next === state.active ? state : { ...state, active: next };
      }
      case "hover": {
        const count = ev.count ?? 0;
        const index = ev.index ?? -1;
        if (index < 0 || index >= count || index === state.active) return state;
        return { ...state, active: index };
      }
      default:
        return state;
    }
  }
  function activeAt(draft, caret = draft.length, allowPunct = false) {
    const before = draft.slice(0, caret);
    const clean = before.replace(/\r\n?/gu, "\n");
    const lineStart = clean.lastIndexOf("\n") + 1;
    const line = clean.slice(lineStart);
    const lineMatch = /(?:^|[\s([{<,，。;；:「『“‘])@([^\s@]*)$/u.exec(line);
    if (!lineMatch) return null;
    const offset = before.length > clean.length ? before.length - clean.length : 0;
    const end = caret - offset;
    return { start: end - lineMatch[1].length - 1, end: caret, query: lineMatch[1] };
  }
  function pluginMention(moduleName, title) {
    const packageName = String(moduleName ?? "");
    const label = String(title ?? "").replace(/\s+/gu, " ").trim() || packageName;
    const safe = label.replace(/[\\\]]/gu, (m) => `\\${m}`);
    return `@[${safe}](dsh-plugin:${packageName})`;
  }
  var PAGE_SIZE = 120;
  function visibleWindow(rows, active) {
    if (rows.length <= PAGE_SIZE) return { rows, offset: 0 };
    const page = Math.max(0, Math.floor(Math.max(0, active) / PAGE_SIZE));
    return { rows: rows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE), offset: page * PAGE_SIZE };
  }

  // src/shared/session-groups.js
  var CURRENT_LABEL = { zh: "\u5F53\u524D\u5DE5\u4F5C\u533A", en: "Current workspace" };
  var UNNAMED_LABEL = { zh: "\u672A\u547D\u540D\u5DE5\u4F5C\u533A", en: "Unnamed workspace" };
  var RAW_SESSION_TITLE = /^session-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
  function text(value) {
    return typeof value === "string" ? value.trim() : "";
  }
  function displayPath(value) {
    return typeof value === "string" ? value.trim().replace(/\\/gu, "/").replace(/\/+$/u, "") : "";
  }
  function pathLabel(value) {
    const p = displayPath(value);
    if (!p) return "";
    const parts = p.split("/").filter(Boolean);
    return parts.at(-1) ?? p;
  }
  function shortPathLabel(value) {
    const p = displayPath(value);
    if (!p) return "";
    const parts = p.split("/").filter(Boolean);
    return parts.length > 2 ? parts.slice(-2).join("/") : parts.join("/") || p;
  }
  function workspaceTitle(info, english) {
    if (info.registry?.title) return info.registry.title;
    const fromPath = pathLabel(info.path);
    if (fromPath) return fromPath;
    return english ? UNNAMED_LABEL.en : UNNAMED_LABEL.zh;
  }
  function rowTime(row) {
    return row.updatedAt ?? row.createdAt ?? 0;
  }
  function compareRows(a, b) {
    return (b.live === true ? 1 : 0) - (a.live === true ? 1 : 0) || rowTime(b) - rowTime(a) || String(a.id).localeCompare(String(b.id));
  }
  function isUntitledPlaceholder(row) {
    const title = typeof row.title === "string" ? row.title.trim() : "";
    return title === "" || RAW_SESSION_TITLE.test(title);
  }
  function disambiguate(groups) {
    const count = (keyOf) => {
      const out = /* @__PURE__ */ new Map();
      for (const group of groups) {
        const key = keyOf(group);
        out.set(key, (out.get(key) ?? 0) + 1);
      }
      return out;
    };
    const baseCount = count((group) => group.baseTitle.toLocaleLowerCase());
    for (const group of groups) {
      if (group.isCurrent || baseCount.get(group.baseTitle.toLocaleLowerCase()) <= 1) continue;
      group.title = `${group.baseTitle} \u2014 ${shortPathLabel(group.path) || group.key}`;
    }
    const titleCount = count((group) => group.title.toLocaleLowerCase());
    for (const group of groups) {
      if (group.isCurrent || titleCount.get(group.title.toLocaleLowerCase()) <= 1) continue;
      group.title = `${group.baseTitle} \u2014 ${displayPath(group.path) || group.key}`;
    }
  }
  function buildSessionGroups(sessions, options = {}) {
    const { scope, workspaces = [], query = "", english = false } = options;
    const registry = [];
    const byId = /* @__PURE__ */ new Map();
    for (const workspace of Array.isArray(workspaces) ? workspaces : []) {
      const id = workspace?.id == null ? "" : String(workspace.id);
      if (!id || byId.has(id)) continue;
      const entry = {
        id,
        title: text(workspace.title),
        path: text(workspace.path),
        order: registry.length
      };
      registry.push(entry);
      byId.set(id, entry);
    }
    const scopeId = scope?.workspaceId == null ? "" : String(scope.workspaceId);
    const identify = (row) => {
      const rawId = row.workspaceId == null ? "" : String(row.workspaceId);
      if (!rawId) return void 0;
      const workspace = byId.get(rawId);
      return {
        key: `w:${rawId}`,
        registry: workspace,
        workspaceId: rawId,
        path: text(row.workspacePath) || workspace?.path || ""
      };
    };
    const groups = /* @__PURE__ */ new Map();
    for (const row of Array.isArray(sessions) ? sessions : []) {
      if (!row || !row.id || row.archived === true || row.origin === "subagent" || row.origin === "side" || isUntitledPlaceholder(row)) continue;
      const info = identify(row);
      if (!info) continue;
      const current = Boolean(scopeId && info.workspaceId === scopeId);
      let group = groups.get(info.key);
      if (!group) {
        group = {
          key: info.key,
          title: "",
          baseTitle: current ? english ? CURRENT_LABEL.en : CURRENT_LABEL.zh : workspaceTitle(info, english),
          isCurrent: current,
          path: info.path || info.registry?.path || "",
          order: info.registry?.order,
          rows: []
        };
        groups.set(info.key, group);
      } else if (current && !group.isCurrent) {
        group.isCurrent = true;
        group.baseTitle = english ? CURRENT_LABEL.en : CURRENT_LABEL.zh;
      }
      group.rows.push(row);
    }
    const visible = [];
    for (const group of groups.values()) {
      group.rows = group.rows.filter((row) => textMatches([text(row.title), group.baseTitle, group.path].join(" "), query)).sort(compareRows);
      if (group.rows.length === 0) continue;
      group.title = group.baseTitle;
      visible.push(group);
    }
    const rank = (group) => {
      if (group.isCurrent) return -1;
      if (Number.isInteger(group.order)) return group.order;
      return Number.MAX_SAFE_INTEGER;
    };
    visible.sort((a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title, "zh-CN") || a.key.localeCompare(b.key));
    disambiguate(visible);
    let startIndex = 0;
    for (const group of visible) {
      group.startIndex = startIndex;
      group.count = group.rows.length;
      startIndex += group.count;
    }
    return { groups: visible, rows: visible.flatMap((group) => group.rows) };
  }
  function windowSessionGroups(groups, limit) {
    let remaining = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : Infinity;
    const out = [];
    for (const group of Array.isArray(groups) ? groups : []) {
      if (remaining <= 0) break;
      const rows = group.rows.slice(0, remaining);
      if (rows.length === 0) continue;
      out.push({ ...group, rows });
      remaining -= rows.length;
    }
    return out;
  }

  // src/client/picker-geometry.js
  var PREVIOUS_PICKER_HEIGHT = 190;
  var PICKER_HEIGHT_MULTIPLIER = 2;
  var PICKER_TARGET_HEIGHT = PREVIOUS_PICKER_HEIGHT * PICKER_HEIGHT_MULTIPLIER;
  var PICKER_ANCHOR_GAP = 6;
  function pickerAnchorFrame(cardRect, viewportHeight, gap = PICKER_ANCHOR_GAP) {
    const viewport = Number.isFinite(viewportHeight) ? viewportHeight : 0;
    return {
      left: Math.max(0, Math.round(cardRect?.left ?? 0)),
      width: Math.max(0, Math.round(cardRect?.width ?? 0)),
      bottom: Math.max(0, Math.round(viewport - (cardRect?.top ?? 0) + gap))
    };
  }

  // src/client/Picker.jsx
  var h = import_react.default.createElement;
  var TABS2 = [["file", "\u6587\u4EF6", "Files"], ["session", "\u5BF9\u8BDD", "Conversations"], ["plugin", "\u63D2\u4EF6", "Plugins"]];
  function relativeTime(ts, now, en) {
    if (!Number.isFinite(ts)) return "";
    const s = Math.max(0, Math.round((now - ts) / 1e3));
    if (s < 45) return en ? "just now" : "\u521A\u521A";
    if (s < 3600) return en ? `${Math.round(s / 60)}m ago` : `${Math.round(s / 60)} \u5206\u949F\u524D`;
    if (s < 86400) return en ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 3600)} \u5C0F\u65F6\u524D`;
    if (s < 86400 * 30) return en ? `${Math.round(s / 86400)}d ago` : `${Math.round(s / 86400)} \u5929\u524D`;
    return new Date(ts).toLocaleDateString(en ? "en-US" : "zh-CN");
  }
  function FileGlyph({ kind }) {
    const color = kind === "code" ? "var(--dsw-alias-state-info-primary, var(--dsw-alias-brand-primary))" : kind === "doc" ? "var(--dsw-alias-state-success-primary, var(--dsw-alias-label-secondary))" : kind === "config" ? "var(--dsw-alias-state-warn-primary, var(--dsw-alias-label-secondary))" : "var(--dsw-alias-label-tertiary)";
    return h(
      "svg",
      { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true },
      h("path", { d: "M4 1.8h5l3 3v9.4H4z", stroke: color, strokeWidth: 1.25, strokeLinejoin: "round" }),
      h("path", { d: "M9 1.8v3h3", stroke: color, strokeWidth: 1.25, strokeLinejoin: "round" }),
      kind === "doc" ? h("path", { d: "M5.7 8h4.6M5.7 10h4.6M5.7 12h3", stroke: color, strokeWidth: 1.1, strokeLinecap: "round" }) : null,
      kind === "config" ? h("path", { d: "M6 8h4M6 10h4M8 7v5", stroke: color, strokeWidth: 1.1, strokeLinecap: "round" }) : null,
      kind === "code" ? h("path", { d: "M6.2 8 4.8 9.5 6.2 11M9.8 8 11.2 9.5 9.8 11", stroke: color, strokeWidth: 1.1, strokeLinecap: "round" }) : null
    );
  }
  function ChatGlyph() {
    return h(
      "svg",
      { width: 15, height: 15, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true },
      h("path", { d: "M2.5 3.2h11v7.6H7.2L4 13.3v-2.5H2.5z", stroke: "var(--dsw-alias-menu-icon)", strokeWidth: 1.2, strokeLinejoin: "round" })
    );
  }
  function PluginGlyph({ icon }) {
    if (icon) return h("img", { src: icon, width: 18, height: 18, alt: "", style: { display: "block", borderRadius: 4 } });
    return h(
      "svg",
      { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", "aria-hidden": true },
      h("rect", { x: 2.3, y: 2.3, width: 5, height: 5, rx: 1.1, stroke: "var(--dsw-alias-menu-icon)", strokeWidth: 1.2 }),
      h("rect", { x: 8.7, y: 8.7, width: 5, height: 5, rx: 1.1, stroke: "var(--dsw-alias-menu-icon)", strokeWidth: 1.2 }),
      h("path", { d: "M8.7 4.2h2a2 2 0 0 1 2 2v2.5M4.8 8.7v2a2 2 0 0 0 2 2h1.9", stroke: "var(--dsw-alias-menu-icon)", strokeWidth: 1.1, strokeLinecap: "round" })
    );
  }
  function Picker(props) {
    const { sessionId, t, controller, setOpen } = props;
    const en = controller.english === true;
    const state = (0, import_react.useSyncExternalStore)(controller.subscribe, controller.getSnapshot);
    const open = Boolean(state?.open && state?.sessionId === sessionId);
    const [anchor, setAnchor] = (0, import_react.useState)(null);
    const [sessionLimit, setSessionLimit] = (0, import_react.useState)(PAGE_SIZE);
    const rootRef = (0, import_react.useRef)(null);
    const anchorRef = (0, import_react.useRef)(null);
    const listRef = (0, import_react.useRef)(null);
    const activeRef = (0, import_react.useRef)(null);
    const activeScrollKey = (0, import_react.useRef)(null);
    const label = en ? "Output reference picker" : "\u4EA7\u51FA\u5F15\u7528\u9009\u62E9\u5668";
    const anchorKey = anchor ? `${anchor.left}:${anchor.width}:${anchor.bottom}` : null;
    const maxHeight = (0, import_client.useAnchoredMaxHeight)(rootRef, PICKER_TARGET_HEIGHT, anchorKey);
    const height = Math.min(PICKER_TARGET_HEIGHT, maxHeight);
    const keep = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    const focusComposer = () => {
      setTimeout(() => controller.focusComposer?.(sessionId), 0);
    };
    (0, import_react.useLayoutEffect)(() => {
      if (!open) {
        setAnchor(null);
        return void 0;
      }
      const measure = () => {
        const card2 = anchorRef.current?.closest("[data-composer-card]");
        if (!card2) return;
        const next = pickerAnchorFrame(card2.getBoundingClientRect(), window.innerHeight);
        setAnchor((prev) => prev && prev.left === next.left && prev.width === next.width && prev.bottom === next.bottom ? prev : next);
      };
      measure();
      window.addEventListener("resize", measure);
      window.addEventListener("scroll", measure, true);
      let observer;
      const card = anchorRef.current?.closest("[data-composer-card]");
      if (card && typeof ResizeObserver === "function") {
        observer = new ResizeObserver(measure);
        observer.observe(card);
      }
      return () => {
        window.removeEventListener("resize", measure);
        window.removeEventListener("scroll", measure, true);
        observer?.disconnect();
      };
    }, [open, sessionId]);
    (0, import_react.useEffect)(() => {
      if (!open) return void 0;
      const onDown = (ev) => {
        if (!rootRef.current?.contains(ev.target) && !ev.target?.closest?.("[data-dsh-output-picker]")) controller.dismissGui?.();
      };
      document.addEventListener("pointerdown", onDown, true);
      return () => document.removeEventListener("pointerdown", onDown, true);
    }, [open]);
    (0, import_react.useEffect)(() => {
      setSessionLimit(PAGE_SIZE);
    }, [open, sessionId, state?.tab, state?.query]);
    (0, import_react.useEffect)(() => {
      if (!open || state?.tab !== "session") return;
      setSessionLimit((limit) => Math.max(limit, Math.ceil((Math.max(0, state.active) + 1) / PAGE_SIZE) * PAGE_SIZE));
    }, [open, state?.tab, state?.active, state?.query]);
    (0, import_react.useEffect)(() => {
      const key = `${sessionId}:${state?.tab}:${state?.active}:${state?.query}:${state?.fileType}`;
      if (activeScrollKey.current === key || !activeRef.current) return;
      activeScrollKey.current = key;
      activeRef.current.scrollIntoView({ block: "nearest" });
    }, [sessionId, state?.active, state?.tab, state?.fileType, state?.query, sessionLimit]);
    if (!open || !state) return null;
    const { tab, query } = state;
    const data = controller.dataFor(sessionId);
    const sessionTitles = sessionTitleMap(data.sessions);
    const sections = data.files ? splitFileSections(data.files, data.scope) : { session: [], workspace: [] };
    const currentStatus = data.currentStatus ?? (Array.isArray(data.files) ? "ready" : "idle");
    const workspaceStatus = data.workspaceStatus ?? (Array.isArray(data.files) ? "ready" : "idle");
    const sessionsStatus = data.sessionsStatus ?? (Array.isArray(data.sessions) ? "ready" : "idle");
    const pluginsStatus = data.pluginsStatus ?? (Array.isArray(data.plugins) ? "ready" : "idle");
    const fileLoading = currentStatus === "loading" || currentStatus === "idle" || workspaceStatus === "loading" || workspaceStatus === "idle";
    const sessionRows = filterRows(sections.session, query, "all");
    const workspaceRows = filterRows(sections.workspace, query, "all");
    const sessionView = buildSessionGroups(data.sessions ?? [], {
      scope: data.scope,
      workspaces: data.workspaces ?? [],
      query,
      english: en
    });
    const conversations = sessionView.rows;
    const plugins = filterNamed(data.plugins, query, ["name", "description"]);
    const counts = { file: sessionRows.length + workspaceRows.length, session: conversations.length, plugin: plugins.length };
    const currentRows = tab === "file" ? [...sessionRows, ...workspaceRows] : tab === "session" ? conversations : plugins;
    const active = counts[tab] > 0 ? Math.min(state.active, counts[tab] - 1) : -1;
    const pageStart = Math.floor(Math.max(0, active) / PAGE_SIZE) * PAGE_SIZE;
    const view = tab === "session" ? { rows: [], offset: 0 } : visibleWindow(currentRows, Math.max(0, active));
    const visibleSessionGroups = tab === "session" ? windowSessionGroups(sessionView.groups, sessionLimit) : [];
    const activeRendered = tab === "session" ? visibleSessionGroups.some((group) => active >= group.startIndex && active < group.startIndex + group.rows.length) : active >= pageStart;
    const rowId = (i) => `dsh-output-ref-opt-${String(sessionId).replace(/[^\w-]/g, "")}-${i}`;
    const hover = (i) => controller.hoverGui(sessionId, i);
    const rowKey = (r) => tab === "file" ? r.key : r.id;
    const pick = (r, index) => {
      if (counts[tab] > 0) controller.pickKey?.(sessionId, tab, rowKey(r)) ?? controller.pickGui(sessionId, tab, index);
    };
    let content;
    const tabLoading = tab === "file" ? fileLoading : tab === "session" ? sessionsStatus === "loading" || sessionsStatus === "idle" : pluginsStatus === "loading" || pluginsStatus === "idle";
    if (counts[tab] === 0 && tabLoading) {
      content = h("div", { className: "or-empty", role: "status" }, h("span", { className: "or-spinner", "aria-hidden": true }), en ? "Loading\u2026" : "\u6B63\u5728\u8BFB\u53D6\u2026");
    } else if (counts[tab] === 0) {
      const hasFilters = query !== "";
      const filterHint = tab === "file" ? en ? "Try another filename, or clear the filter." : "\u8BD5\u8BD5\u66F4\u77ED\u7684\u6587\u4EF6\u540D\u5173\u952E\u8BCD\uFF0C\u6216\u6E05\u7A7A\u7B5B\u9009\u3002" : tab === "session" ? en ? "Try another conversation title or workspace keyword." : "\u8BD5\u8BD5\u5176\u4ED6\u5BF9\u8BDD\u6807\u9898\u6216\u5DE5\u4F5C\u533A\u5173\u952E\u8BCD\u3002" : en ? "Try another plugin name or description." : "\u8BD5\u8BD5\u5176\u4ED6\u63D2\u4EF6\u540D\u79F0\u6216\u7B80\u4ECB\u5173\u952E\u8BCD\u3002";
      content = h(
        "div",
        { className: "or-empty", role: "status" },
        h("div", { className: "or-empty-title" }, hasFilters ? en ? `No ${tab === "file" ? "files" : tab === "session" ? "conversations" : "plugins"} match \u201C${query}\u201D` : tab === "file" ? `\u6CA1\u6709\u6587\u4EF6\u540D\u5305\u542B\u201C${query}\u201D\u7684\u6587\u4EF6` : tab === "session" ? `\u6CA1\u6709\u5339\u914D\u201C${query}\u201D\u7684\u5BF9\u8BDD` : `\u6CA1\u6709\u5339\u914D\u201C${query}\u201D\u7684\u63D2\u4EF6` : tab === "file" ? en ? "No attributed outputs yet" : "\u8FD8\u6CA1\u6709\u53EF\u5F15\u7528\u7684\u4EA7\u51FA\u6587\u4EF6" : tab === "session" ? en ? "No conversations available to reference yet" : "\u8FD8\u6CA1\u6709\u53EF\u5F15\u7528\u7684\u5BF9\u8BDD" : en ? "No plugins with display metadata" : "\u5F53\u524D\u6CA1\u6709\u53EF\u5F15\u7528\u7684\u5DF2\u542F\u7528\u63D2\u4EF6"),
        h("div", { className: "or-empty-hint" }, hasFilters ? filterHint : tab === "file" ? en ? "Delivered files and files you send in this conversation appear here." : "\u672C\u4F1A\u8BDD\u4E2D\u660E\u786E\u4EA4\u4ED8\u7684\u6587\u4EF6\u548C\u4F60\u53D1\u9001\u7684\u6587\u4EF6\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" : tab === "session" ? en ? "Conversations from every workspace will appear here." : "\u5176\u4ED6\u5DE5\u4F5C\u533A\u7684\u5BF9\u8BDD\u4E5F\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\u3002" : "")
      );
    } else if (tab === "file") {
      const makeRow = (r, i) => {
        const selected = i === active;
        const sourceTitle = sessionTitles.get(r.sessionId) ?? "";
        const sourceLabel = sourceTitle ? en ? `Source conversation: ${sourceTitle}` : `\u6765\u6E90\u4F1A\u8BDD\uFF1A${sourceTitle}` : "";
        return h(
          "button",
          { ref: selected ? activeRef : void 0, key: `${r.key}-${i}`, id: rowId(i), type: "button", role: "option", "aria-selected": selected, "aria-disabled": r.missing === true || void 0, className: `or-item${selected ? " or-active" : ""}${r.missing ? " or-missing" : ""}`, onMouseDown: keep, onClick: () => {
            pick(r, i);
            focusComposer();
          }, onMouseMove: selected ? void 0 : () => hover(i), onMouseEnter: selected ? void 0 : () => hover(i), "data-file-key": r.key },
          h("span", { className: "or-glyph" }, h(FileGlyph, { kind: r.type })),
          h(
            "span",
            { className: "or-main" },
            h(
              "span",
              { className: "or-file-line" },
              h("span", { className: "or-name", title: r.missing ? en ? "This file is unavailable" : "\u8BE5\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728" : void 0 }, r.name),
              sourceTitle ? h("span", { className: "or-source", title: sourceLabel, "aria-label": sourceLabel, "data-source-session": r.sessionId }, h(ChatGlyph), h("span", { className: "or-source-name" }, sourceTitle)) : null
            )
          ),
          r.missing ? h("span", { className: "or-side" }, h("span", { className: "or-missing-label" }, en ? "Unavailable" : "\u4E0D\u53EF\u7528")) : null
        );
      };
      const renderSection = (title, rows, startIndex, emptyTitle, emptyHint, loading = false, failed = false) => h(
        import_react.default.Fragment,
        null,
        h("div", { className: "or-section", role: "presentation" }, h("span", { className: "or-section-title" }, title), h("span", { className: "or-count" }, String(rows.length))),
        rows.length === 0 ? loading ? h("div", { className: "or-section-empty or-section-loading", role: "status" }, en ? "Loading\u2026" : "\u6B63\u5728\u8BFB\u53D6\u2026") : failed ? h("div", { className: "or-section-empty", role: "status" }, en ? "Could not load this source." : "\u8BE5\u6765\u6E90\u8BFB\u53D6\u5931\u8D25\u3002") : h("div", { className: "or-section-empty", role: "status" }, h("div", null, emptyTitle), h("div", { className: "or-hint" }, emptyHint)) : rows.slice(Math.max(0, pageStart - startIndex), Math.max(0, pageStart - startIndex) + PAGE_SIZE).map((r, j) => makeRow(r, startIndex + Math.max(0, pageStart - startIndex) + j))
      );
      const first = en ? "Current session files" : "\u5F53\u524D\u4F1A\u8BDD\u6587\u4EF6";
      const second = en ? "Workspace files" : "\u5F53\u524D\u5DE5\u4F5C\u533A\u6587\u4EF6";
      content = h(
        import_react.default.Fragment,
        null,
        renderSection(first, sessionRows, 0, en ? "No delivered files yet" : "\u6682\u65E0\u53EF\u4EA4\u4ED8\u7684\u6587\u4EF6", en ? "Delivered files and files you send in this conversation appear here." : "\u8FD9\u91CC\u53EA\u663E\u793A\u672C\u4F1A\u8BDD\u4E2D\u660E\u786E\u4EA4\u4ED8\u7684\u6587\u4EF6\u548C\u4F60\u53D1\u9001\u7684\u6587\u4EF6\u3002", currentStatus === "loading" || currentStatus === "idle", currentStatus === "failed"),
        renderSection(second, workspaceRows, sessionRows.length, en ? "No workspace files yet" : "\u5DE5\u4F5C\u533A\u6682\u65E0\u5176\u4ED6\u4EA4\u4ED8\u6587\u4EF6", en ? "Files explicitly delivered by other conversations in this workspace appear here." : "\u8FD9\u91CC\u53EA\u663E\u793A\u5F53\u524D\u5DE5\u4F5C\u533A\u5176\u4ED6\u5BF9\u8BDD\u4E2D\u660E\u786E\u4EA4\u4ED8\u7684\u6587\u4EF6\u3002", workspaceStatus === "loading" || workspaceStatus === "idle", workspaceStatus === "failed")
      );
    } else if (tab === "session") {
      const makeSessionRow = (r, i) => {
        const selected = i === active;
        return h(
          "button",
          { ref: selected ? activeRef : void 0, key: `session-${r.id}-${i}`, id: rowId(i), type: "button", role: "option", "aria-selected": selected, className: `or-item${selected ? " or-active" : ""}`, onMouseDown: keep, onClick: () => {
            pick(r, i);
            focusComposer();
          }, onMouseMove: selected ? void 0 : () => hover(i), onMouseEnter: selected ? void 0 : () => hover(i) },
          h("span", { className: "or-glyph" }, h(ChatGlyph)),
          h("span", { className: "or-main" }, h("span", { className: "or-name", title: r.title }, r.title)),
          h("span", { className: "or-side or-session-side" }, r.archived ? h("span", { className: "or-tag" }, en ? "Archived" : "\u5DF2\u5F52\u6863") : null, h("span", { className: "or-time" }, relativeTime(r.updatedAt, data.now, en)))
        );
      };
      content = visibleSessionGroups.map((group, groupIndex) => {
        const headingId = `dsh-output-ref-group-${String(sessionId).replace(/[^\w-]/g, "")}-${groupIndex}`;
        return h(
          "div",
          { key: group.key, className: "or-workspace-group", role: "group", "aria-labelledby": headingId, "data-workspace-key": group.key, "data-current": group.isCurrent ? "true" : void 0 },
          h(
            "div",
            { id: headingId, className: "or-workspace-heading", role: "presentation" },
            h("span", { className: "or-workspace-title", title: group.path || group.title }, group.title),
            h("span", { className: "or-count" }, String(group.count))
          ),
          group.rows.map((r, j) => makeSessionRow(r, group.startIndex + j))
        );
      });
    } else {
      content = view.rows.map((r, j) => {
        const i = pageStart + j;
        const selected = i === active;
        return h(
          "button",
          { ref: selected ? activeRef : void 0, key: `${tab}-${r.id ?? r.sessionId}-${i}`, id: rowId(i), type: "button", role: "option", "aria-selected": selected, className: `or-item${selected ? " or-active" : ""}`, onMouseDown: keep, onClick: () => {
            pick(r, i);
            focusComposer();
          }, onMouseMove: selected ? void 0 : () => hover(i), onMouseEnter: selected ? void 0 : () => hover(i) },
          h("span", { className: "or-glyph" }, h(PluginGlyph, { icon: r.icon })),
          h(
            "span",
            { className: "or-main" },
            h("span", { className: "or-name" }, r.name),
            h("span", { className: "or-sub or-plugin-desc", title: r.description }, r.description || (en ? r.id : r.id))
          )
        );
      });
    }
    const errorText = (() => {
      if (!data.error) return null;
      const failed = data.error;
      const partial = currentRows.length > 0;
      if (!partial) return failed;
      return null;
    })();
    const footer = data.error && !errorText ? en ? "Some sources could not be refreshed; showing the available items." : "\u90E8\u5206\u6765\u6E90\u672A\u5237\u65B0\u6210\u529F\uFF0C\u5F53\u524D\u663E\u793A\u7684\u662F\u53EF\u7528\u6761\u76EE\u3002" : null;
    const anchorEl = h("span", { ref: anchorRef, hidden: true, "aria-hidden": true });
    if (!anchor || typeof document === "undefined") return anchorEl;
    return h(import_react.default.Fragment, null, anchorEl, (0, import_react_dom.createPortal)(h(
      import_client.MenuSurface,
      { ref: rootRef, className: "or-shell", style: { left: anchor.left, width: anchor.width, bottom: anchor.bottom, height }, "data-height": height, role: "dialog", "aria-label": label, "data-dsh-output-picker": "", "data-tab": tab, onMouseDown: keep },
      h(
        "div",
        { className: "or-tabs", role: "tablist", "aria-label": en ? "Reference type" : "\u5F15\u7528\u5206\u7C7B" },
        TABS2.map(([id, zh, enLabel]) => h(
          "button",
          { key: id, type: "button", role: "tab", id: `or-tab-${id}`, "aria-selected": tab === id, "aria-controls": "or-output-tabpanel", tabIndex: -1, className: `or-tab${tab === id ? " or-tab-active" : ""}`, onMouseDown: keep, onClick: () => {
            controller.setTab(sessionId, id);
            focusComposer();
          }, "data-tab": id },
          en ? enLabel : zh,
          counts[id] > 0 ? h("span", { className: "or-tab-count", "aria-hidden": true }, String(counts[id])) : null
        ))
      ),
      h("div", {
        ref: listRef,
        id: "or-output-tabpanel",
        className: "or-list",
        role: "listbox",
        "aria-label": en ? `Suggestions for ${TABS2.find((x) => x[0] === tab)?.[2]}` : `${TABS2.find((x) => x[0] === tab)?.[1]}\u5EFA\u8BAE`,
        "aria-activedescendant": active >= 0 && activeRendered ? rowId(active) : void 0,
        "aria-busy": data.loading === true,
        onScroll: tab === "session" ? (ev) => {
          const el = ev.currentTarget;
          if (el.scrollHeight - el.scrollTop - el.clientHeight <= 48) {
            setSessionLimit((limit) => limit < counts.session ? Math.min(counts.session, limit + PAGE_SIZE) : limit);
          }
        } : void 0
      }, content),
      errorText ? h("div", { className: "or-error", role: "alert" }, errorText === "session-not-visible" ? en ? "This conversation is no longer available. Close and reopen the menu." : "\u5F53\u524D\u5BF9\u8BDD\u4E0D\u53EF\u7528\u4E86\uFF0C\u8BF7\u5173\u95ED\u83DC\u5355\u540E\u91CD\u8BD5\u3002" : en ? "Could not load references. Try closing and reopening the menu." : "\u8BFB\u53D6\u5F15\u7528\u5931\u8D25\uFF0C\u8BF7\u5173\u95ED\u83DC\u5355\u540E\u91CD\u8BD5\u3002") : null,
      state.notice ? h("div", { className: "or-error", role: "alert" }, en ? { missing: "That file is no longer available.", "draft-changed": "The draft changed before insertion; try again.", invalid: "This file name contains characters that cannot be referenced.", "invalid-name": "This file name contains characters that cannot be referenced.", unavailable: "Reference insertion is unavailable in this composer." }[state.notice] ?? state.notice : { missing: "\u8BE5\u6587\u4EF6\u5DF2\u4E0D\u5B58\u5728\uFF0C\u672A\u63D2\u5165\u5F15\u7528\u3002", "draft-changed": "\u8349\u7A3F\u5DF2\u53D8\u5316\uFF0C\u672A\u63D2\u5165\u5F15\u7528\uFF1B\u8BF7\u91CD\u8BD5\u3002", invalid: "\u8BE5\u6587\u4EF6\u540D\u5305\u542B\u65E0\u6CD5\u5F15\u7528\u7684\u5B57\u7B26\u3002", "invalid-name": "\u8BE5\u6587\u4EF6\u540D\u5305\u542B\u65E0\u6CD5\u5F15\u7528\u7684\u5B57\u7B26\u3002", unavailable: "\u5F53\u524D\u8F93\u5165\u6846\u6682\u4E0D\u652F\u6301\u63D2\u5165\u5F15\u7528\u3002" }[state.notice] ?? state.notice) : null,
      h(
        "div",
        { className: "or-foot" },
        h("span", { className: "or-foot-keys" }, en ? "\u2191\u2193 Select  \xB7  Tab Insert  \xB7  \u2190\u2192 Switch  \xB7  Esc Close" : "\u2191\u2193 \u9009\u62E9  \xB7  Tab \u63D2\u5165  \xB7  \u2190\u2192 \u5207\u6362  \xB7  Esc \u5173\u95ED"),
        footer ? h("span", { className: "or-foot-note" }, footer) : h("span", { className: "or-foot-note", "data-status": data.loading ? "loading" : data.filesUpdated ? "fresh" : "ready" }, data.loading ? en ? "Refreshing\u2026" : "\u5237\u65B0\u4E2D\u2026" : en ? "Delivered files; sent attachments are hidden" : "\u4EC5\u663E\u793A\u660E\u786E\u4EA4\u4ED8\u7684\u6587\u4EF6\uFF0C\u4E0D\u663E\u793A\u53D1\u9001\u7684\u9644\u4EF6")
      )
    ), document.body));
  }

  // src/client/api.js
  var api_exports = {};
  __export(api_exports, {
    fetchCatalog: () => fetchCatalog,
    fetchPlugins: () => fetchPlugins,
    fetchSessions: () => fetchSessions
  });

  // src/host/protocol.js
  var ROUTE_PREFIX = "/api/plugins/dsh-output-reference";
  var ROUTE = `${ROUTE_PREFIX}?action=`;

  // src/client/api.js
  async function call(action, params, signal) {
    const base = typeof document !== "undefined" && document.baseURI ? document.baseURI : "http://localhost/";
    const url = new URL(`${ROUTE_PREFIX.replace(/^\//u, "")}?action=${encodeURIComponent(action)}` + (params?.session ? `&session=${encodeURIComponent(params.session)}` : "") + (params?.part ? `&part=${encodeURIComponent(params.part)}` : ""), base).href;
    const res = await fetch(url, { credentials: "same-origin", cache: "no-store", signal });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok) {
      let detail = "";
      try {
        detail = (await res.json()).error ?? "";
      } catch {
      }
      const e = new Error(detail || `HTTP ${res.status}`);
      e.status = res.status;
      throw e;
    }
    if (!type.includes("application/json")) throw new Error("unexpected-response");
    return res.json();
  }
  var fetchCatalog = (session, signal, part) => call("catalog", { session, part }, signal);
  var fetchSessions = (signal, session) => call("sessions", { session }, signal);
  var fetchPlugins = (signal) => call("plugins", void 0, signal);

  // src/client/controller.js
  var api = { fetchCatalog, fetchSessions, fetchPlugins };
  var EMPTY_DATA = Object.freeze({
    files: void 0,
    scope: void 0,
    sessions: [],
    workspaces: [],
    plugins: [],
    loading: true,
    error: null,
    filesUpdated: 0,
    now: Date.now(),
    currentStatus: "idle",
    workspaceStatus: "idle",
    sessionsStatus: "idle",
    pluginsStatus: "idle",
    currentFiles: [],
    workspaceFiles: [],
    errors: Object.freeze({ current: null, workspace: null, sessions: null, plugins: null }),
    catalogFailed: false,
    catalogUpdatedAt: 0
  });
  function errorCode(error) {
    if (error?.status === 403 || error?.message === "session-not-visible") return "session-not-visible";
    if (error?.status === 409 || error?.message === "scope-changed") return "scope-changed";
    if (error?.status === 400 || error?.message === "invalid-part") return "invalid-part";
    return "load-failed";
  }
  function normalizePath(value) {
    return String(value ?? "").replace(/\\/gu, "/").replace(/\/+$/u, "").toLowerCase();
  }
  function sameScope(a, b) {
    if (!a || !b || a.sessionId !== b.sessionId) return false;
    if (a.workspaceId || b.workspaceId) return a.workspaceId === b.workspaceId;
    return normalizePath(a.workspacePath ?? a.sessionPath) === normalizePath(b.workspacePath ?? b.sessionPath);
  }
  function logicalKey(tab, row) {
    return tab === "file" ? row?.key : row?.id;
  }
  var PickerController = class {
    constructor(options = {}) {
      const { onOpenChange, insertReference, validate, transport = api } = options;
      this.listeners = /* @__PURE__ */ new Set();
      this.state = initialPickerState();
      this.sessionId = void 0;
      this.data = EMPTY_DATA;
      this.requests = { current: null, workspace: null, sessions: null, plugins: null };
      this.generation = 0;
      this.rawSessions = [];
      this.rawWorkspaces = [];
      this.sessionsReady = false;
      this.sessionsFetch = null;
      this.fetchSerial = 0;
      this.cache = { sessions: void 0, plugins: void 0, sessionsAt: 0, pluginsAt: 0, sessionsSessionId: void 0 };
      this.lastDraft = "";
      this.lastCaret = 0;
      this.composing = false;
      this.visibleCount = 0;
      this.openElement = void 0;
      this.boundActions = void 0;
      this.transport = transport;
      this.onOpenChange = onOpenChange;
      this.insertReference = insertReference;
      this.validate = validate;
      this.notice = void 0;
      this.dismissed = void 0;
      this.picking = false;
      this.state = { ...this.state, open: false, sessionId: void 0 };
      this.snapshotValue = this.buildSnapshot();
      this.subscribe = this.subscribe.bind(this);
      this.getSnapshot = this.getSnapshot.bind(this);
    }
    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }
    connect(onChange) {
      return this.subscribe(typeof onChange === "function" ? onChange : () => this.buildSnapshot());
    }
    getSnapshot() {
      return this.snapshotValue;
    }
    buildSnapshot() {
      this.snapshotValue = { ...this.state, data: this.data, notice: this.notice };
      return this.snapshotValue;
    }
    dispose() {
      this.invalidateRequests();
      this.abortSessionsFetch();
      this.listeners.clear();
    }
    notify() {
      this.buildSnapshot();
      for (const fn of [...this.listeners]) {
        try {
          fn();
        } catch (error) {
          console.error("[output-reference] listener failed", error);
        }
      }
    }
    /** Current data for tests/imperative callers. */
    dataFor(sessionId) {
      return sessionId === this.sessionId ? this.data : { ...EMPTY_DATA, loading: true };
    }
    getState() {
      return this.snapshotValue;
    }
    /** Called on every draft/caret update. `active` marks whether the menu's trigger is live. */
    track({ sessionId, draft, caret, rev = 0, composing = this.composing, tier = "plain" }) {
      this.composing = composing;
      this.lastDraft = draft;
      this.lastCaret = caret;
      this.lastDraftRev = rev;
      const previousSession = this.sessionId;
      if (previousSession !== void 0 && previousSession !== sessionId && this.state.open) this.state = pickerReduce(this.state, { type: "close" });
      if (previousSession !== void 0 && previousSession !== sessionId) {
        this.invalidateRequests();
        this.abortSessionsFetch();
      }
      this.sessionId = sessionId;
      this.boundActions = void 0;
      const at = composing || tier === "frozen" ? null : activeAt(draft, caret, true);
      if (!at) {
        this.dismissed = void 0;
        if (this.state.open) {
          this.state = pickerReduce(this.state, { type: "close" });
          this.onOpenChange?.(false);
          this.notify();
          this.invalidateRequests();
        }
        return;
      }
      if (this.dismissed && this.dismissed.sessionId === sessionId && this.dismissed.start === at.start && this.dismissed.end === at.end && this.dismissed.query === at.query) return;
      if (this.dismissed && (this.dismissed.sessionId !== sessionId || this.dismissed.start !== at.start || this.dismissed.query !== at.query)) this.dismissed = void 0;
      const wasOpen = this.state.open && this.state.sessionId === sessionId;
      if (this.picking && !wasOpen) return;
      if (!wasOpen) {
        this.state = { ...pickerReduce(initialPickerState(), { type: "open" }), sessionId, query: at.query };
        this.activeAt = at;
        this.notice = void 0;
        this.clampActive();
        this.onOpenChange?.(true);
        this.notify();
        void this.refresh(sessionId, false);
      } else {
        this.activeAt = at;
        if (this.state.query !== at.query) {
          this.state = { ...pickerReduce(this.state, { type: "query", value: at.query }), sessionId };
          this.notice = void 0;
          this.clampActive();
          this.notify();
        }
      }
    }
    invalidateRequests() {
      this.generation += 1;
      for (const key of ["current", "workspace", "plugins"]) {
        this.requests[key]?.abort();
        this.requests[key] = null;
      }
    }
    abortSessionsFetch() {
      this.sessionsFetch?.controller.abort();
      this.sessionsFetch = null;
    }
    /** Request data for a session. The current segment is published before workspace work starts. */
    async refresh(sessionId, soft = true) {
      if (sessionId !== this.sessionId) return;
      if (this.sessionsFetch && this.sessionsFetch.sessionId !== sessionId) this.abortSessionsFetch();
      this.invalidateRequests();
      const gen = this.generation;
      this.sessionsReady = false;
      const old = this.data.sessionId === sessionId ? this.data : EMPTY_DATA;
      this.data = {
        ...old,
        sessionId,
        loading: true,
        error: null,
        currentStatus: "loading",
        workspaceStatus: "loading",
        sessionsStatus: "loading",
        pluginsStatus: "loading",
        errors: { current: null, workspace: null, sessions: null, plugins: null }
      };
      this.notify();
      void this.refreshAux(gen, sessionId);
      const controller = new AbortController();
      this.requests.current = controller;
      let response;
      let failure;
      try {
        response = await this.transport.fetchCatalog(sessionId, controller.signal, "current");
      } catch (error) {
        failure = error;
      }
      if (gen !== this.generation || sessionId !== this.sessionId || controller.signal.aborted) return;
      this.requests.current = null;
      if (failure) {
        const code = errorCode(failure);
        if (code === "session-not-visible") {
          this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: "failed", workspaceStatus: "failed", error: code, errors: { current: code, workspace: code } });
          return;
        }
        this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: "failed", error: code, errors: { current: code } });
        void this.startWorkspace(gen, sessionId, void 0);
        return;
      }
      if (!response || !Array.isArray(response.files)) {
        this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: "failed", error: "load-failed", errors: { current: "load-failed" } });
        void this.startWorkspace(gen, sessionId, void 0);
        return;
      }
      const files = response.files;
      const scope = response.scope;
      if (response.part === void 0) {
        const partial2 = Array.isArray(response.errors) && response.errors.length > 0;
        this.commitData(gen, {
          files,
          currentFiles: files,
          workspaceFiles: [],
          scope,
          currentStatus: partial2 ? "partial" : "ready",
          workspaceStatus: partial2 ? "partial" : "ready",
          errors: { current: partial2 ? "partial" : null, workspace: null }
        });
        this.applySessions(gen, sessionId);
        return;
      }
      if (response.part !== "current" || !scope) {
        this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: "failed", error: "load-failed", errors: { current: "load-failed" } });
        return;
      }
      const partial = Array.isArray(response.errors) && response.errors.length > 0;
      this.commitData(gen, {
        files,
        currentFiles: files,
        workspaceFiles: [],
        scope,
        currentStatus: partial ? "partial" : "ready",
        workspaceStatus: "loading",
        errors: { current: partial ? "partial" : null, workspace: null }
      });
      this.applySessions(gen, sessionId);
      void this.startWorkspace(gen, sessionId, scope);
    }
    async refreshAux(gen, sessionId) {
      const loadPlugins = async () => {
        const cached = this.cache.plugins;
        if (cached && Date.now() - this.cache.pluginsAt < 12e3) {
          this.commitData(gen, { plugins: Array.isArray(cached.plugins) ? cached.plugins : [], pluginsStatus: "ready", errors: { plugins: null } });
          return;
        }
        const controller = new AbortController();
        this.requests.plugins = controller;
        try {
          const value = await this.transport.fetchPlugins(controller.signal);
          if (gen !== this.generation || sessionId !== this.sessionId || controller.signal.aborted) return;
          this.requests.plugins = null;
          this.cache.plugins = value;
          this.cache.pluginsAt = Date.now();
          this.commitData(gen, { plugins: Array.isArray(value?.plugins) ? value.plugins : [], pluginsStatus: "ready", errors: { plugins: null } });
        } catch (error) {
          if (controller.signal.aborted || gen !== this.generation || sessionId !== this.sessionId) return;
          this.requests.plugins = null;
          this.commitData(gen, { pluginsStatus: "failed", errors: { plugins: errorCode(error) } });
        }
      };
      await Promise.all([this.loadSessions(gen, sessionId), loadPlugins()]);
    }
    async loadSessions(gen, sessionId) {
      const cached = this.cache.sessions;
      if (cached && this.cache.sessionsSessionId === sessionId && Date.now() - this.cache.sessionsAt < 4e3) {
        this.rawSessions = Array.isArray(cached.sessions) ? cached.sessions : [];
        this.rawWorkspaces = Array.isArray(cached.workspaces) ? cached.workspaces : [];
        this.sessionsReady = true;
        this.applySessions(gen, sessionId);
        return;
      }
      let fetch2 = this.sessionsFetch;
      if (!fetch2 || fetch2.sessionId !== sessionId) {
        const controller = new AbortController();
        let promise;
        try {
          promise = Promise.resolve(this.transport.fetchSessions(controller.signal, sessionId));
        } catch (error) {
          promise = Promise.reject(error);
        }
        fetch2 = { sessionId, controller, promise };
        this.sessionsFetch = fetch2;
      }
      try {
        const value = await fetch2.promise;
        if (this.sessionsFetch === fetch2) this.sessionsFetch = null;
        if (fetch2.controller.signal.aborted) return;
        this.cache.sessions = value;
        this.cache.sessionsAt = Date.now();
        this.cache.sessionsSessionId = sessionId;
        if (sessionId === this.sessionId) {
          this.rawSessions = Array.isArray(value?.sessions) ? value.sessions : [];
          this.rawWorkspaces = Array.isArray(value?.workspaces) ? value.workspaces : [];
          this.sessionsReady = true;
        }
        if (gen === this.generation && sessionId === this.sessionId) this.applySessions(gen, sessionId);
      } catch (error) {
        if (this.sessionsFetch === fetch2) this.sessionsFetch = null;
        if (fetch2.controller.signal.aborted || gen !== this.generation || sessionId !== this.sessionId) return;
        this.commitData(gen, { sessionsStatus: "failed", errors: { sessions: errorCode(error) } });
      }
    }
    applySessions(gen, sessionId) {
      if (gen !== this.generation || sessionId !== this.sessionId) return;
      if (!this.sessionsReady) return;
      const scope = this.data.scope;
      if (!scope) {
        this.commitData(gen, { sessions: [], workspaces: [], sessionsStatus: "ready", errors: { sessions: null } });
        return;
      }
      const rows = this.rawSessions.filter((s) => s.origin !== "subagent" && s.origin !== "side");
      this.commitData(gen, {
        sessions: rows,
        workspaces: Array.isArray(this.rawWorkspaces) ? this.rawWorkspaces : [],
        sessionsStatus: "ready",
        errors: { sessions: null }
      });
    }
    async startWorkspace(gen, sessionId, expectedScope) {
      const controller = new AbortController();
      this.requests.workspace = controller;
      let response;
      let failure;
      try {
        response = await this.transport.fetchCatalog(sessionId, controller.signal, "workspace");
      } catch (error) {
        failure = error;
      }
      if (gen !== this.generation || sessionId !== this.sessionId || controller.signal.aborted) return;
      this.requests.workspace = null;
      if (failure) {
        const code = errorCode(failure);
        this.commitData(gen, { workspaceFiles: [], workspaceStatus: "failed", error: code, errors: { workspace: code } });
        return;
      }
      if (!response || !Array.isArray(response.files) || response.part !== "workspace" || !response.scope) {
        this.commitData(gen, { workspaceFiles: [], workspaceStatus: "failed", error: "load-failed", errors: { workspace: "load-failed" } });
        return;
      }
      if (expectedScope && !sameScope(expectedScope, response.scope)) {
        this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: "failed", workspaceStatus: "failed", error: "scope-changed", errors: { current: "scope-changed", workspace: "scope-changed" } });
        return;
      }
      const hadScope = Boolean(this.data.scope);
      const scope = this.data.scope ?? response.scope;
      const partial = Array.isArray(response.errors) && response.errors.length > 0;
      this.commitData(gen, {
        files: [...this.data.currentFiles ?? [], ...response.files],
        workspaceFiles: response.files,
        scope,
        workspaceStatus: partial ? "partial" : "ready",
        ...partial ? { error: "partial" } : {},
        errors: { workspace: partial ? "partial" : null }
      });
      if (!hadScope) this.applySessions(gen, sessionId);
    }
    commitData(gen, patch, { reconcile = true } = {}) {
      if (gen !== this.generation) return false;
      const oldData = this.data;
      const oldState = this.state;
      const oldRows = reconcile ? this.rowsFor(oldState, oldData) : [];
      const oldKey = reconcile && oldRows[oldState.active] ? logicalKey(oldState.tab, oldRows[oldState.active]) : void 0;
      const oldIndex = oldState.active;
      const errors = patch.errors ? { ...oldData.errors, ...patch.errors } : oldData.errors;
      const next = { ...oldData, ...patch, errors, now: Date.now() };
      if (patch.files !== void 0) next.filesUpdated = Date.now();
      next.error = patch.error !== void 0 ? patch.error : errors.current ?? errors.workspace ?? errors.sessions ?? errors.plugins ?? null;
      next.loading = ["currentStatus", "workspaceStatus", "sessionsStatus", "pluginsStatus"].some((k) => next[k] === "loading" || next[k] === "idle");
      this.data = next;
      if (reconcile) this.reconcileActive(oldState.tab, oldKey, oldIndex);
      else this.clampActive();
      this.notify();
      return true;
    }
    reconcileActive(tab, oldKey, oldIndex) {
      const rows = this.rowsFor(this.state, this.data);
      if (rows.length === 0) {
        this.state = { ...this.state, active: 0 };
        return;
      }
      let index = oldKey !== void 0 ? rows.findIndex((r) => logicalKey(tab, r) === oldKey && r.missing !== true) : -1;
      if (index < 0) {
        let best = -1;
        let distance = Infinity;
        for (let i = 0; i < rows.length; i += 1) {
          if (rows[i].missing === true) continue;
          const d = Math.abs(i - oldIndex);
          if (d < distance || d === distance && i < best) {
            best = i;
            distance = d;
          }
        }
        index = best;
      }
      this.state = { ...this.state, active: index < 0 ? 0 : index };
    }
    /** Pure visible rows for the current state, shared by reducer/keyboard and pick-time validation. */
    rowsFor(state = this.state, data = this.data) {
      if (!data) return [];
      if (state.tab === "file") {
        if (!Array.isArray(data.files)) return [];
        const sections = splitFileSections(data.files, data.scope);
        return [...filterRows(sections.session, state.query, "all"), ...filterRows(sections.workspace, state.query, "all")];
      }
      if (state.tab === "session") {
        if (!data.scope) return [];
        return buildSessionGroups(data.sessions ?? [], {
          scope: data.scope,
          workspaces: data.workspaces ?? [],
          query: state.query,
          english: this.english === true
        }).rows;
      }
      return filterNamed(data.plugins ?? [], state.query, ["name", "description"]);
    }
    clampActive() {
      const count = this.rowsFor().length;
      if (this.state.active >= count) {
        this.state = { ...this.state, active: Math.max(0, count - 1) };
      }
    }
    setTab(sessionId, tab) {
      if (!this.isOpenFor(sessionId)) return;
      this.state = { ...pickerReduce(this.state, { type: "tab", value: tab }), sessionId };
      this.clampActive();
      this.notify();
    }
    setFileType(sessionId, type) {
      if (!this.isOpenFor(sessionId)) return;
      this.state = { ...pickerReduce(this.state, { type: "type", value: type }), sessionId };
      this.clampActive();
      this.notify();
    }
    setComposing(value) {
      this.composing = Boolean(value);
      if (this.composing && this.state.open) this.dismissGui();
    }
    hoverGui(sessionId, index) {
      if (!this.isOpenFor(sessionId)) return;
      this.state = { ...pickerReduce(this.state, { type: "hover", index, count: this.rowsFor().length }), sessionId };
    }
    dismissGui() {
      if (!this.state.open) return;
      if (this.activeAt) this.dismissed = { sessionId: this.sessionId, start: this.activeAt.start, end: this.activeAt.end, query: this.activeAt.query };
      this.state = pickerReduce(this.state, { type: "close" });
      this.onOpenChange?.(false);
      this.notify();
      this.invalidateRequests();
    }
    close(sessionId) {
      if (this.isOpenFor(sessionId)) this.dismissGui();
    }
    isOpenFor(sessionId) {
      return this.state.open === true && this.sessionId === sessionId;
    }
    fail(code) {
      this.notice = code;
      this.notify();
    }
    /** Keyboard arbitration from the capture-phase composer listener. IME composition is never intercepted. */
    key(sessionId, event) {
      if (!this.isOpenFor(sessionId) || this.composing || event?.isComposing || event?.keyCode === 229) return false;
      const key = event.key;
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        event.stopPropagation();
        this.state = { ...pickerReduce(this.state, { type: key === "ArrowDown" ? "down" : "up", count: this.rowsFor().length }), sessionId };
        this.notify();
        return true;
      }
      if (key === "ArrowLeft" || key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        this.state = { ...pickerReduce(this.state, { type: key === "ArrowLeft" ? "left" : "right" }), sessionId };
        this.clampActive();
        this.notify();
        return true;
      }
      if (key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.dismissGui();
        return true;
      }
      if (key === "Enter" || key === "Tab") {
        const rows = this.rowsFor();
        if (rows.length === 0) {
          event.preventDefault();
          event.stopPropagation();
          return true;
        }
        if (key === "Enter" || key === "Tab") {
          event.preventDefault();
          event.stopPropagation();
          this.pickGui(sessionId, this.state.tab, this.state.active);
          return true;
        }
      }
      return false;
    }
    /** Pick a row without relying on the native menu's grouping. Re-validates against live data and draft. */
    pickGui(sessionId, tab, index) {
      if (!this.isOpenFor(sessionId)) return false;
      const state = this.state;
      const activeTab = state.tab;
      if (tab !== activeTab) return false;
      const rows = this.rowsFor();
      const row = rows[index];
      if (!row) return false;
      if (row.missing === true) return false;
      const at = this.activeAt;
      if (!at || this.lastDraft.slice(at.start, at.end) !== "@" + at.query) return false;
      const query = state.query;
      if (activeTab === "file" && !filterRows([row], query, "all").length) return false;
      if (activeTab === "session" && !this.rowsFor().some((r) => r.id === row.id)) return false;
      if (activeTab === "plugin" && !filterNamed([row], query, ["name", "description"]).length) return false;
      return this.commitPick(sessionId, row, at);
    }
    /** Click targets a logical row key, so an asynchronous segment cannot make it pick the wrong index. */
    pickKey(sessionId, tab, key) {
      if (!this.isOpenFor(sessionId) || this.state.tab !== tab) return false;
      const index = this.rowsFor().findIndex((row) => logicalKey(tab, row) === key && row.missing !== true);
      return index >= 0 ? this.pickGui(sessionId, tab, index) : false;
    }
    buildReference(tab, row, at) {
      if (tab === "file") {
        if (row.kind === "plan") {
          const payload = encodeURIComponent(row.sessionId) + "|" + encodeURIComponent(row.planCallId) + "|" + encodeURIComponent(row.name);
          return { reference: { source: "output-plan", ref: payload, label: row.name, clipboardText: `@plan:${encodeURIComponent(row.planCallId)}` }, span: { start: at.start, end: at.end, draftRev: this.lastDraftRev } };
        }
        const mention = fileMentionFromAbsolute(row.path);
        if (!mention) return void 0;
        return { reference: { source: "reference", ref: mention, label: row.name, appearance: "file", clipboardText: mention }, span: { start: at.start, end: at.end, draftRev: this.lastDraftRev } };
      }
      if (tab === "session") {
        const mention = sessionReference(row);
        return { reference: { source: "reference", ref: mention, label: row.title, appearance: "session", clipboardText: mention }, span: { start: at.start, end: at.end, draftRev: this.lastDraftRev } };
      }
      const encoded = encodeURIComponent(row.id);
      return { reference: { source: "output-plugin", ref: `${encoded}|${encodeURIComponent(row.name)}`, label: row.name, clipboardText: pluginMention(row.id, row.name) }, span: { start: at.start, end: at.end, draftRev: this.lastDraftRev } };
    }
    async commitPick(sessionId, row, at) {
      if (typeof this.insertReference !== "function") {
        this.fail("unavailable");
        return false;
      }
      if (!this.isOpenFor(sessionId) || this.picking) return false;
      if (!at || this.activeAt?.start !== at.start || this.lastDraft.slice(at.start, at.end) !== "@" + at.query) return false;
      const tab = this.state.tab;
      const generation = this.generation;
      const scope = this.data.scope;
      const key = logicalKey(tab, row);
      const payload = this.buildReference(tab, row, at);
      if (!payload) {
        this.fail("invalid-name");
        return false;
      }
      this.picking = true;
      this.notify();
      let exists = true;
      try {
        if (typeof this.validate === "function") exists = await this.validate(sessionId, this.state.tab, row, AbortSignal.timeout(5e3)) !== false;
      } catch {
        exists = true;
      } finally {
        this.picking = false;
      }
      if (!this.isOpenFor(sessionId) || generation !== this.generation || this.state.tab !== tab || (scope || this.data.scope) && !sameScope(scope, this.data.scope) || this.activeAt?.start !== at.start || this.lastDraft.slice(at.start, at.end) !== "@" + at.query || this.lastDraftRev !== payload.span.draftRev || this.sessionId !== sessionId) {
        this.picking = false;
        this.notify();
        return false;
      }
      if (!this.rowsFor().some((r) => logicalKey(tab, r) === key && r.missing !== true)) {
        this.picking = false;
        this.notify();
        return false;
      }
      if (!exists) {
        const markMissing = (files) => files?.map((file) => file.key === row.key ? { ...file, missing: true } : file);
        this.data = { ...this.data, files: markMissing(this.data.files), currentFiles: markMissing(this.data.currentFiles), workspaceFiles: markMissing(this.data.workspaceFiles) };
        this.fail("missing");
        return false;
      }
      let accepted = false;
      try {
        accepted = this.insertReference(sessionId, payload.reference, payload.span) === true;
      } catch (error) {
        console.error("[output-reference] insertion failed", error);
      }
      if (!accepted) {
        this.fail("draft-changed");
        return false;
      }
      this.dismissed = void 0;
      this.state = pickerReduce(this.state, { type: "close" });
      this.onOpenChange?.(false);
      this.notify();
      this.invalidateRequests();
      return true;
    }
  };
  function decodePluginReference(ref) {
    try {
      const [id, title = ""] = String(ref).split("|");
      return { id: decodeURIComponent(id), title: decodeURIComponent(title) };
    } catch {
      return void 0;
    }
  }
  function pluginCodecSerialize(ref) {
    const decoded = decodePluginReference(ref);
    if (!decoded) return Promise.reject(new Error("Invalid plugin reference"));
    return Promise.resolve(pluginMention(decoded.id, decoded.title));
  }
  function pluginCodecClipboardText(ref) {
    const decoded = decodePluginReference(ref);
    return decoded ? pluginMention(decoded.id, decoded.title) : ref;
  }
  function decodePlanReference(ref) {
    try {
      const [sessionId, callId, title = ""] = String(ref).split("|");
      if (!sessionId || !callId) return void 0;
      return { sessionId: decodeURIComponent(sessionId), callId: decodeURIComponent(callId), title: decodeURIComponent(title) };
    } catch {
      return void 0;
    }
  }
  function planCodecSerialize(ref) {
    const decoded = decodePlanReference(ref);
    if (!decoded) return Promise.reject(new Error("Invalid plan reference"));
    return Promise.resolve(`@plan:${encodeURIComponent(decoded.callId)}${decoded.title ? " " + decoded.title : ""}`);
  }
  function btoaUtf8(text2) {
    const bytes = new TextEncoder().encode(JSON.stringify(text2));
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
  }
  function escapeSessionLabel(label) {
    return String(label ?? "").replace(/[\\\]]/gu, (m) => `\\${m}`);
  }
  function sessionReference(row) {
    const payload = btoaUtf8(row.id);
    return `@[${escapeSessionLabel(row.title)}](dsh-session:${payload})`;
  }
  function fileMentionFromAbsolute(path) {
    const p = String(path).replace(/\\/gu, "/");
    if (/[\u0000-\u001f\u007f-\u009f"]/u.test(p)) return void 0;
    return /\s/u.test(p) ? `@"${p}"` : `@${p}`;
  }

  // src/client/native-at-bridge.js
  var guardsByController = /* @__PURE__ */ new WeakMap();
  function guardNativeAt(native, onTrack) {
    if (!native || typeof native.track !== "function") return () => {
    };
    let entry = guardsByController.get(native);
    if (!entry) {
      entry = { original: native.track, guards: [], installed: void 0 };
      guardsByController.set(native, entry);
    }
    const isAtMenuOpen = () => {
      try {
        return native.menu?.getSnapshot?.()?.hit?.trigger === "@";
      } catch {
        return false;
      }
    };
    entry.guards.push(onTrack);
    if (isAtMenuOpen()) {
      try {
        native.dismiss?.();
      } catch {
      }
    }
    const install = () => {
      const { guards } = entry;
      if (guards.length === 0) {
        native.track = entry.original;
        return;
      }
      const wrapped = function guardedNativeTrack(draft, caret, guard, draftRev) {
        for (const observe of [...guards]) {
          try {
            observe?.(draft, caret, guard, draftRev);
          } catch (error) {
            console.warn("[output-reference] track observer failed", error);
          }
        }
        const result = entry.original.call(this, draft, caret, guard, draftRev);
        if (isAtMenuOpen()) {
          try {
            native.dismiss?.();
          } catch {
          }
        }
        return result;
      };
      entry.installed = wrapped;
      native.track = wrapped;
    };
    install();
    let active = true;
    const dispose = () => {
      if (!active) return;
      active = false;
      const at = entry.guards.indexOf(onTrack);
      if (at >= 0) entry.guards.splice(at, 1);
      if (entry.guards.length === 0) {
        if (native.track === entry.installed) native.track = entry.original;
        guardsByController.delete(native);
      } else {
        install();
      }
    };
    dispose.isActive = () => active && entry.guards.includes(onTrack) && native.track === entry.installed;
    return dispose;
  }

  // lib/client.entry.jsx
  var NS = "dsh-output-reference";
  var inject = ["slots", "sessions", "locale", "uiSession", "inputTriggers"];
  var css = "/* All colours, surfaces, radii and focus rings come from the host theme aliases. */\n.or-shell {\n  position: fixed;\n  z-index: 105;\n  display: flex;\n  flex-direction: column;\n  box-sizing: border-box;\n  min-width: 0;\n  /* Height is owned by Picker from the measured popup bottom (2× the old 190px). */\n  flex: none;\n  overflow: hidden;\n  padding: 0;\n  border: 1px solid var(--dsw-alias-border-l1);\n  border-radius: calc(var(--dsw-radius-lg, var(--dsw-radius-md)) + 4px);\n  color: var(--dsw-alias-label-primary);\n  font-family: inherit;\n  font-size: 13px;\n  line-height: 20px;\n  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);\n  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);\n  --dsh-scrollbar-width: 6px;\n  --dsh-scrollbar-thumb-border: 2px;\n  --dsh-scrollbar-track-margin: 12px;\n  box-shadow: var(--dsw-elevation-prominent, 0 8px 28px rgba(0, 0, 0, .12));\n}\n.or-shell *, .or-shell *::before, .or-shell *::after { box-sizing: border-box; }\n.or-tabs {\n  display: flex;\n  flex: none;\n  align-items: stretch;\n  gap: 4px;\n  padding: 12px 14px 0;\n  border-bottom: 1px solid var(--dsw-alias-border-l1);\n}\n.or-tab {\n  position: relative;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 34px;\n  margin: 0;\n  padding: 4px 10px 9px;\n  border: 0;\n  border-radius: var(--dsw-radius-sm, 6px);\n  outline: none;\n  background: transparent;\n  color: var(--dsw-alias-label-secondary);\n  font: inherit;\n  font-size: 13px;\n  font-weight: 500;\n  cursor: pointer;\n  transition: color .12s ease;\n}\n.or-tab:hover { color: var(--dsw-alias-label-primary); }\n.or-tab:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -3px; }\n.or-tab-active { color: var(--dsw-alias-label-primary); }\n.or-tab-active::after {\n  content: '';\n  position: absolute;\n  right: 10px;\n  bottom: -1px;\n  left: 10px;\n  height: 2px;\n  border-radius: 2px;\n  background: var(--dsw-alias-brand-primary);\n}\n.or-tab-count {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  min-width: 17px;\n  height: 17px;\n  padding: 0 4px;\n  border-radius: 9px;\n  background: var(--dsw-alias-interactive-bg-hover);\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 10px;\n  font-weight: 500;\n  font-variant-numeric: tabular-nums;\n  line-height: 17px;\n}\n.or-list { flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto; padding: 2px 6px 7px; overscroll-behavior: contain; scrollbar-gutter: stable; }\n.or-section { display: flex; align-items: center; gap: 6px; min-height: 32px; padding: 8px 9px 4px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; line-height: 18px; }\n.or-section-title { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.or-count { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 11px; font-weight: 400; font-variant-numeric: tabular-nums; }\n.or-workspace-group { min-width: 0; }\n.or-workspace-group + .or-workspace-group { margin-top: 4px; padding-top: 4px; border-top: 1px solid var(--dsw-alias-border-l1); }\n.or-workspace-heading { display: flex; align-items: center; gap: 6px; min-height: 30px; padding: 8px 9px 4px; color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 500; line-height: 18px; }\n.or-workspace-group[data-current=\"true\"] .or-workspace-heading { color: var(--dsw-alias-label-primary); }\n.or-workspace-title { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.or-section-empty { padding: 4px 10px 12px 10px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }\n.or-hint { margin-top: 2px; font-size: 11px; line-height: 17px; opacity: .88; }\n.or-item { display: flex; align-items: center; flex-wrap: wrap; gap: 0 10px; width: 100%; min-height: 44px; margin: 0; padding: 7px 10px; border: 0; border-radius: var(--dsw-radius-md, 8px); background: transparent; color: var(--dsw-alias-label-primary); font: inherit; text-align: left; cursor: pointer; }\n.or-item:hover, .or-item.or-active { background: var(--dsw-alias-interactive-bg-hover); }\n.or-glyph { display: inline-flex; flex: none; align-items: center; justify-content: center; width: 22px; height: 24px; color: var(--dsw-alias-menu-icon); }\n.or-main { display: flex; flex: 1 1 130px; flex-direction: column; min-width: 0; gap: 1px; }\n.or-file-line { display: flex; align-items: center; gap: 10px; width: 100%; min-width: 0; }\n.or-file-line .or-name { flex: 1 1 auto; min-width: 0; }\n.or-name { display: block; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 500; line-height: 19px; }\n.or-source { display: inline-flex; flex: 0 1 auto; align-items: center; gap: 4px; min-width: 0; max-width: min(40%, 220px); color: var(--dsw-alias-label-tertiary); font-size: 11px; font-weight: 400; line-height: 16px; white-space: nowrap; }\n.or-source svg { flex: none; }\n.or-source-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }\n.or-sub { display: block; min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--dsw-alias-label-tertiary); font-size: 11px; font-weight: 400; line-height: 16px; }\n.or-plugin-desc { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }\n.or-tag { display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 0 5px; border-radius: var(--dsw-radius-xs, 4px); background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-secondary); font-size: 10px; line-height: 16px; }\n.or-side { display: inline-flex; flex: none; align-items: center; gap: 5px; max-width: 46%; color: var(--dsw-alias-label-tertiary); font-size: 11px; white-space: nowrap; }\n.or-session-side { margin-left: auto; flex-wrap: wrap; justify-content: flex-end; max-width: 50%; }\n.or-time { flex: none; font-variant-numeric: tabular-nums; }\n.or-missing { opacity: .56; cursor: default; }\n.or-missing:hover { background: transparent; }\n.or-missing-label { color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-label-secondary)); font-size: 10.5px; }\n.or-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-height: 116px; padding: 18px 26px; color: var(--dsw-alias-label-secondary); font-size: 13px; text-align: center; }\n.or-empty-title { max-width: 100%; overflow-wrap: anywhere; }\n.or-empty-hint { max-width: 360px; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }\n.or-spinner { display: inline-block; width: 14px; height: 14px; margin-bottom: 2px; border: 1.5px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); border-radius: 50%; animation: or-spin .7s linear infinite; }\n@keyframes or-spin { to { transform: rotate(360deg); } }\n@media (prefers-reduced-motion: reduce) { .or-spinner { animation: none; } }\n.or-error { flex: none; margin: 0 8px 6px; padding: 6px 9px; border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-sm, 6px); color: var(--dsw-alias-state-error-primary, var(--dsw-alias-label-primary)); font-size: 11.5px; line-height: 17px; overflow-wrap: anywhere; }\n.or-foot { display: flex; flex: none; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; min-width: 0; padding: 8px 14px 9px; border-top: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-tertiary); font-size: 10.5px; line-height: 16px; }\n.or-foot-keys { flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.or-foot-note { flex: none; white-space: nowrap; }\n@media (max-width: 520px) {\n  .or-foot-keys { display: none; }\n  .or-foot { justify-content: flex-start; }\n  .or-tabs { padding: 9px 8px 0; }\n  .or-item { padding: 7px 8px; }\n}\n.or-shell[data-tab=\"plugin\"] .or-list, .or-shell[data-tab=\"session\"] .or-list { padding-top: 8px; }\n.or-shell[data-tab=\"file\"] .or-list { padding-top: 8px; }\n";
  function composer(sessionId, ctx) {
    const binding = ctx.sessions?.binding?.(sessionId);
    if (!binding) return void 0;
    try {
      return ctx.get("conversation")?.input?.for(binding.ctx);
    } catch {
      return void 0;
    }
  }
  function bindComposer(sessionId, controller, ctx) {
    let editor;
    let composing = false;
    let disposed = false;
    let restoreTracker;
    let guardedNative;
    const connectTracker = () => {
      if (disposed) return;
      const binding = ctx.sessions?.binding?.(sessionId);
      if (!binding) return;
      let native;
      try {
        native = ctx.get("inputTriggers")?.sessionOf?.(binding.ctx);
      } catch {
        native = void 0;
      }
      const stillConnected = restoreTracker && guardedNative === native && (restoreTracker.isActive ? restoreTracker.isActive() : true);
      if (stillConnected) return;
      if (restoreTracker) {
        try {
          restoreTracker();
        } catch {
        }
        restoreTracker = void 0;
        guardedNative = void 0;
      }
      if (!native || typeof native.track !== "function") return;
      guardedNative = native;
      restoreTracker = guardNativeAt(native, (draft, caret, guard, draftRev) => {
        if (disposed || composing) return;
        try {
          controller.track({ sessionId, draft, caret, rev: draftRev, tier: guard?.tier === "claimed" || guard?.tier === "frozen" ? guard.tier : "plain" });
        } catch (error) {
          console.warn("[output-reference] tracker update failed", error);
        }
      });
    };
    const onKey = (ev) => {
      if (ev.isComposing || ev.keyCode === 229) return;
      const target = ev.target;
      const onPicker = Boolean(target?.closest?.("[data-dsh-output-picker]"));
      if (!editor || !(target === editor || editor.contains(target) || onPicker)) return;
      if (controller.key(sessionId, ev)) ev.stopImmediatePropagation();
    };
    const onCompStart = () => {
      composing = true;
      controller.setComposing(true);
    };
    const onCompEnd = () => {
      composing = false;
      controller.setComposing(false);
    };
    window.addEventListener("keydown", onKey, true);
    const attach = () => {
      if (disposed) return;
      const cards = [...document.querySelectorAll("[data-composer-card]")];
      const card = cards.find((el2) => {
        const r = el2.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }) ?? cards[0];
      const el = card?.querySelector('[contenteditable="true"]') ?? card?.querySelector("textarea");
      if (el && el !== editor) {
        detachDom();
        editor = el;
        el.addEventListener("compositionstart", onCompStart, true);
        el.addEventListener("compositionend", onCompEnd, true);
      }
      connectTracker();
    };
    const detachDom = () => {
      if (!editor) return;
      editor.removeEventListener("compositionstart", onCompStart, true);
      editor.removeEventListener("compositionend", onCompEnd, true);
      editor = void 0;
    };
    const timer = setInterval(attach, 350);
    attach();
    return () => {
      disposed = true;
      clearInterval(timer);
      window.removeEventListener("keydown", onKey, true);
      detachDom();
      restoreTracker?.();
    };
  }
  function apply(ctx) {
    const controller = new PickerController({
      transport: api_exports,
      validate: async (sessionId, tab, row, signal) => {
        if (tab !== "file") return true;
        if (row.kind === "plan") return true;
        const files = ctx.get("remote:workspaceFiles");
        if (typeof files?.stat !== "function") return true;
        const r = await files.stat(sessionId, { path: row.path }, signal);
        return !(r && r.ok === false && r.error?.code === "workspace-file/not-found");
      },
      insertReference: (sessionId, insert, span) => {
        const input = composer(sessionId, ctx);
        if (!input?.insertReference) return false;
        return input.insertReference(insert, span) === true;
      }
    });
    controller.focusComposer = (sessionId) => {
      try {
        composer(sessionId, ctx)?.focus?.();
      } catch {
      }
    };
    controller.english = preferredEnglish(ctx);
    let current;
    let pendingSessionId;
    let retryTimer;
    const releaseBinding = () => {
      current?.dispose();
      current = void 0;
    };
    const tryBind = () => {
      retryTimer = void 0;
      if (!pendingSessionId || current?.sessionId === pendingSessionId) return;
      if (!ctx.sessions.binding(pendingSessionId)) {
        retryTimer = setTimeout(tryBind, 250);
        return;
      }
      releaseBinding();
      controller.sessionId = void 0;
      controller.dismissGui();
      current = { sessionId: pendingSessionId, dispose: bindComposer(pendingSessionId, controller, ctx) };
    };
    const bindSession = (sessionId) => {
      if (typeof sessionId !== "string") return;
      if (current?.sessionId === sessionId) return;
      if (pendingSessionId !== sessionId) {
        pendingSessionId = sessionId;
        releaseBinding();
        controller.sessionId = void 0;
        controller.dismissGui();
        if (retryTimer) {
          clearTimeout(retryTimer);
          retryTimer = void 0;
        }
      }
      if (!retryTimer) {
        if (ctx.sessions.binding(sessionId)) tryBind();
        else retryTimer = setTimeout(tryBind, 250);
      }
    };
    const syncActiveSession = () => {
      let id;
      try {
        id = ctx.get("uiSession")?.current?.getSnapshot?.()?.key;
      } catch {
        id = void 0;
      }
      if (id) bindSession(id);
    };
    ctx.effect(() => {
      let unsubscribe;
      try {
        unsubscribe = ctx.get("uiSession")?.current?.subscribe?.(syncActiveSession);
      } catch {
        unsubscribe = void 0;
      }
      syncActiveSession();
      const timer = setInterval(syncActiveSession, 500);
      return () => {
        clearInterval(timer);
        try {
          unsubscribe?.();
        } catch {
        }
      };
    }, "output-reference active session watcher");
    ctx.effect(() => {
      const style = document.createElement("style");
      style.dataset.plugin = "@yzen07/dsh-pop-up";
      style.textContent = css;
      document.head.appendChild(style);
      return () => {
        style.remove();
        if (retryTimer) {
          clearTimeout(retryTimer);
          retryTimer = void 0;
        }
        pendingSessionId = void 0;
        releaseBinding();
      };
    }, "output-reference bridge");
    ctx.slots.inject("conversation.input.overlay", () => ctx.slots.register({
      name: "conversation.input.overlay",
      id: "output-reference-picker",
      order: 10,
      inject: (sessionId) => {
        bindSession(sessionId);
        return { controller };
      }
    }, Picker));
    ctx.effect(() => () => {
      controller.dismissGui();
      controller.dispose();
      controller.sessionId = void 0;
    }, "output-reference controller teardown");
    const triggers = ctx.get("inputTriggers");
    if (triggers?.registerSource) {
      const reg = triggers.registerSource({
        trigger: "/",
        name: "output-plugin",
        order: 1e3,
        showGroupTitle: false,
        candidates: async (_session, { signal }) => {
          signal.throwIfAborted?.();
          return [];
        },
        onPick: () => void 0,
        openReference: () => false,
        codec: {
          clipboardText: (ref) => pluginCodecClipboardText(ref),
          serialize: (ref) => pluginCodecSerialize(ref)
        }
      });
      ctx.effect(() => reg, "output-reference plugin chip codec");
      const planReg = triggers.registerSource({
        trigger: "/",
        name: "output-plan",
        order: 1001,
        showGroupTitle: false,
        candidates: async (_session, { signal }) => {
          signal.throwIfAborted?.();
          return [];
        },
        onPick: () => void 0,
        openReference: () => false,
        codec: {
          clipboardText: (ref) => decodePlanReference(ref) ? `@plan:${encodeURIComponent(decodePlanReference(ref).callId)}` : ref,
          serialize: (ref) => planCodecSerialize(ref)
        }
      });
      ctx.effect(() => planReg, "output-reference plan chip codec");
    } else {
      console.warn("[output-reference] inputTriggers service is unavailable; plugin/plan reference codecs were not registered");
    }
  }
  function preferredEnglish(ctx) {
    try {
      const locale = ctx.locale.getSnapshot?.();
      const active = locale?.active ?? locale?.id ?? locale?.locale ?? locale?.current;
      if (typeof active === "string") return active.toLowerCase().startsWith("en");
    } catch {
    }
    return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("en");
  }
  return __toCommonJS(client_entry_exports);
})();

    module.exports = __OutputReferenceBundle;
    })(module, module.exports);
    return module.exports;
  },
});
