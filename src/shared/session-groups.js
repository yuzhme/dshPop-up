// Pure conversation grouping for the picker. Kept browser/Node safe so the controller's
// selectable rows and the rendered groups always come from the same ordering rules.
import { textMatches } from './catalog.js';

const CURRENT_LABEL = { zh: '当前工作区', en: 'Current workspace' };
const UNNAMED_LABEL = { zh: '未命名工作区', en: 'Unnamed workspace' };
const RAW_SESSION_TITLE = /^session-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function displayPath(value) {
  return typeof value === 'string' ? value.trim().replace(/\\/gu, '/').replace(/\/+$/u, '') : '';
}

function pathLabel(value) {
  const p = displayPath(value);
  if (!p) return '';
  const parts = p.split('/').filter(Boolean);
  return parts.at(-1) ?? p;
}

function shortPathLabel(value) {
  const p = displayPath(value);
  if (!p) return '';
  const parts = p.split('/').filter(Boolean);
  return parts.length > 2 ? parts.slice(-2).join('/') : (parts.join('/') || p);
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
  return (b.live === true ? 1 : 0) - (a.live === true ? 1 : 0)
    || rowTime(b) - rowTime(a)
    || String(a.id).localeCompare(String(b.id));
}

function isUntitledPlaceholder(row) {
  const title = typeof row.title === 'string' ? row.title.trim() : '';
  return title === '' || RAW_SESSION_TITLE.test(title);
}

function disambiguate(groups) {
  const count = (keyOf) => {
    const out = new Map();
    for (const group of groups) {
      const key = keyOf(group);
      out.set(key, (out.get(key) ?? 0) + 1);
    }
    return out;
  };
  const baseCount = count(group => group.baseTitle.toLocaleLowerCase());
  for (const group of groups) {
    if (group.isCurrent || baseCount.get(group.baseTitle.toLocaleLowerCase()) <= 1) continue;
    group.title = `${group.baseTitle} — ${shortPathLabel(group.path) || group.key}`;
  }
  // Two paths can share their last two segments; fall back to the full normalized path.
  const titleCount = count(group => group.title.toLocaleLowerCase());
  for (const group of groups) {
    if (group.isCurrent || titleCount.get(group.title.toLocaleLowerCase()) <= 1) continue;
    group.title = `${group.baseTitle} — ${displayPath(group.path) || group.key}`;
  }
}

/**
 * Group ordinary conversations by workspace, always placing the open conversation's workspace
 * first. Groups with no conversation matching the literal query are omitted entirely.
 *
 * @param {any[]} sessions
 * @param {{ scope?: any, workspaces?: any[], query?: string, english?: boolean }} [options]
 * @returns {{ groups: any[], rows: any[] }}
 */
export function buildSessionGroups(sessions, options = {}) {
  const { scope, workspaces = [], query = '', english = false } = options;
  const registry = [];
  const byId = new Map();
  for (const workspace of Array.isArray(workspaces) ? workspaces : []) {
    const id = workspace?.id == null ? '' : String(workspace.id);
    if (!id || byId.has(id)) continue;
    const entry = {
      id,
      title: text(workspace.title),
      path: text(workspace.path),
      order: registry.length,
    };
    registry.push(entry);
    byId.set(id, entry);
  }

  const scopeId = scope?.workspaceId == null ? '' : String(scope.workspaceId);

  const identify = (row) => {
    const rawId = row.workspaceId == null ? '' : String(row.workspaceId);
    if (!rawId) return undefined;
    const workspace = byId.get(rawId);
    return {
      key: `w:${rawId}`,
      registry: workspace,
      workspaceId: rawId,
      path: text(row.workspacePath) || workspace?.path || '',
    };
  };

  const groups = new Map();
  for (const row of Array.isArray(sessions) ? sessions : []) {
    if (!row || !row.id || row.archived === true || row.origin === 'subagent' || row.origin === 'side' || isUntitledPlaceholder(row)) continue;
    const info = identify(row);
    if (!info) continue;
    const current = Boolean(scopeId && info.workspaceId === scopeId);
    let group = groups.get(info.key);
    if (!group) {
      group = {
        key: info.key,
        title: '',
        baseTitle: current ? (english ? CURRENT_LABEL.en : CURRENT_LABEL.zh) : workspaceTitle(info, english),
        isCurrent: current,
        path: info.path || info.registry?.path || '',
        order: info.registry?.order,
        rows: [],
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
    group.rows = group.rows
      .filter(row => textMatches([text(row.title), group.baseTitle, group.path].join(' '), query))
      .sort(compareRows);
    if (group.rows.length === 0) continue;
    group.title = group.baseTitle;
    visible.push(group);
  }

  const rank = (group) => {
    if (group.isCurrent) return -1;
    if (Number.isInteger(group.order)) return group.order;
    return Number.MAX_SAFE_INTEGER;
  };
  visible.sort((a, b) => rank(a) - rank(b)
    || a.title.localeCompare(b.title, 'zh-CN')
    || a.key.localeCompare(b.key));
  disambiguate(visible);

  let startIndex = 0;
  for (const group of visible) {
    group.startIndex = startIndex;
    group.count = group.rows.length;
    startIndex += group.count;
  }
  return { groups: visible, rows: visible.flatMap(group => group.rows) };
}

/** Return only the leading increment of rows while retaining headers only for non-empty groups. */
export function windowSessionGroups(groups, limit) {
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
