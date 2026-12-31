// Host-side evidence catalogue. Indexes only attributed outputs; file contents are never served.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathKey, baseName } from '../shared/catalog.js';
import { foldSession } from './evidence.js';
import { isPluginImplementationFile } from './user-files.js';
import { BoundedScheduler } from './limiter.js';

export function workspacePath(registry, workspace) {
  if (workspace?.defaultEnvironmentId) return registry.environments?.mainDirectory?.(workspace.defaultEnvironmentId);
}

/**
 * Convert evidence into per-file records with provenance. Events are folded in order;
 * later deletes of a path remove its earlier AI/user records, and later successful writes restore it.
 */
export class OutputCatalog {
  constructor(ctx) {
    this.ctx = ctx;
    /** @type {Map<string, { title:string, updatedAt:number, workspaceId?:string, cwd?:string }>} */
    this.meta = new Map();
    /** @type {Map<string, { signature:string, entries:any[], at:number }>} */
    this.cache = new Map();
    /** Shared across directory requests from this Host instance. */
    this.evidenceLimiter = new BoundedScheduler({ total: 3, otherMax: 2 });
    this.fileLimiter = new BoundedScheduler({ total: 4 });
    this.readSeq = 0;
    this.latestRead = new Map();
  }

  /**
   * Session-visible metadata from the Host registry and session-query. Never reads event bodies here.
   * `titles: false` skips the expensive title-snapshot fold for callers that only need ids/workspace scope.
   */
  async sessions(signal, options = {}) {
    const includeTitles = options.titles !== false;
    const list = [];
    const workspaces = this.ctx.get('workspaceRegistry');
    const wsBySession = new Map();
    if (workspaces?.list) {
      for (const w of workspaces.list()) {
        const descriptor = { id: w.id, path: workspacePath(workspaces, w) };
        for (const id of w.sessionIds ?? []) {
          if (!wsBySession.has(id)) wsBySession.set(id, descriptor);
        }
      }
    }
    const archived = new Set(workspaces?.archivedSessionIds ?? []);
    const query = this.ctx.get('sessionQuery');
    let records = [];
    if (query?.listSessions) records = await query.listSessions(signal);
    else records = this.ctx.get('sessions')?.list?.() ?? [];
    const ids = records.map(r => r.header?.id ?? r.id ?? r.sessionId).filter(Boolean);
    let titles = [];
    if (includeTitles && ids.length > 0 && query?.readTitleSnapshots) {
      try { titles = await query.readTitleSnapshots(ids, signal); } catch { titles = []; }
    }
    const titleMap = new Map();
    for (const t of titles) if (t.status === 'fulfilled') titleMap.set(t.sessionId, t.value);
    for (const r of records) {
      const h = r.header ?? r;
      const id = h.id ?? r.sessionId;
      if (!id) continue;
      const tr = titleMap.get(id);
      const tv = tr?.title;
      const title = includeTitles
        ? ((typeof tv === 'string' ? tv : (typeof tv?.title === 'string' ? tv.title : undefined)) ?? r.title ?? r.displayTitle ?? id)
        : (r.title ?? r.displayTitle ?? id);
      const ws = wsBySession.get(id);
      list.push({
        header: h, id, title, archived: archived.has(id), workspaceId: ws?.id, workspacePath: ws?.path, origin: h.origin,
        createdAt: h.createdAt ?? 0, live: r.live === true, persisted: r.persisted === true,
      });
    }
    return list;
  }

  /**
   * Session metadata available to one open picker: every ordinary session visible to this caller
   * and attached to a registered workspace. `cwd` is never treated as membership. Archived rows
   * remain available for file source-title lookup; the conversation view excludes them.
   * The requested session is still the authorization anchor and must be visible.
   */
  async sessionChoices(sessionId, signal) {
    const all = await this.sessions(signal, { titles: false });
    const current = all.find(s => s.id === sessionId);
    if (!current) throw codedError('session-not-visible');
    const ra = this.ctx.get('remoteAccess');
    const allowed = (s) => !ra || ra.allows({ kind: 'session', id: s.id });
    if (!allowed(current)) throw codedError('session-not-visible');
    const selected = all.filter(s => s.origin !== 'subagent' && s.origin !== 'side' && s.workspaceId && allowed(s));
    const query = this.ctx.get('sessionQuery');
    let titles = [];
    if (selected.length > 0 && query?.readTitleSnapshots) {
      try { titles = await query.readTitleSnapshots(selected.map(s => s.id), signal); }
      catch (error) { if (signal?.aborted) throw error; titles = []; }
    }
    const titleMap = new Map();
    for (const t of titles) if (t.status === 'fulfilled') titleMap.set(t.sessionId, t.value);
    return selected.map(s => {
      const tv = titleMap.get(s.id)?.title;
      return { ...s, title: (typeof tv === 'string' ? tv : (typeof tv?.title === 'string' ? tv.title : undefined)) ?? s.title };
    });
  }

  /** Determine canonical identity for a file on disk. Falls back to normalized lexical path when missing. */
  async identity(p) {
    let canonical = p;
    try { canonical = await fs.realpath(p); } catch { /* missing/deleted paths use their lexical identity */ }
    const norm = path.resolve(canonical);
    return pathKey(norm);
  }

  /**
   * Build a file listing for one session. No caller-supplied path participates in roots or scopes.
   * `options.part` is the optional two-phase API: current (this conversation only) or workspace
   * (other conversations only). Without it the legacy full listing is returned unchanged.
   */
  async listForSession(sessionId, signal, preloadedSessions, options = {}) {
    const part = options.part;
    if (part !== undefined && part !== 'current' && part !== 'workspace') throw codedError('invalid-part');
    const all = preloadedSessions ?? await this.sessions(signal, { titles: false });
    const current = all.find(s => s.id === sessionId);
    if (!current) return { files: [], scope: undefined, errors: [] };
    const ws = current.workspaceId ? await this.workspaceInfo(current.workspaceId, all) : { id: undefined, path: current.header.cwd };
    const root = ws.path ?? current.header.cwd;
    const ra = this.ctx.get('remoteAccess');
    const allowed = (s) => !ra || ra.allows({ kind: 'session', id: s.id });
    const inWorkspace = (s) => s.id === sessionId || (ws.id ? s.workspaceId === ws.id : (!s.workspaceId && root && s.header?.cwd && pathKey(s.header.cwd) === pathKey(root)));
    if (!allowed(current)) throw codedError('session-not-visible');
    // The open conversation is always refreshed so new files and plans appear immediately.
    // Other conversations in the same workspace reuse their last evidence for a short window.
    const relevant = all.filter(s => (s.id === sessionId || (s.origin !== 'subagent' && s.origin !== 'side')) && inWorkspace(s) && allowed(s));
    const selected = part === 'current' ? relevant.filter(s => s.id === sessionId)
      : part === 'workspace' ? relevant.filter(s => s.id !== sessionId)
      : relevant;
    const errors = [];
    const sessionFold = (s) => this.sessionEvidence(s, all, errors, s.id === sessionId ? 0 : 120_000, signal, s.id === sessionId);
    // Results are written to input-order slots; completion order never changes source precedence.
    const results = await Promise.all(selected.map(async s => ({ s, found: await sessionFold(s) })));
    if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
    const entries = [];
    for (const { s, found } of results) {
      // User-authored files belong only to the session in which the user sent them.
      if (s.id !== sessionId) {
        const kept = found.filter(e => e.kind !== 'user' && e.kind !== 'attachment' && e.kind !== 'shell-turn' && e.kind !== 'workspace');
        const sWs = s.workspaceId ?? ws.id;
        const sCwd = s.workspacePath ?? s.header?.cwd ?? root;
        for (const e of kept) entries.push({ ...e, sessionId: s.id, workspaceId: sWs, cwd: sCwd });
        continue;
      }
      const sWs = s.workspaceId ?? ws.id;
      const sCwd = s.header?.cwd ?? s.workspacePath ?? root;
      for (const e of found) entries.push({ ...e, sessionId: s.id, workspaceId: sWs, cwd: sCwd });
    }
    const files = await this.materialize(entries, relevant, root, signal);
    // Both file sections share the same admission rule: only delivered AI files, paths the user
    // explicitly wrote in the current conversation, and plans from that conversation. Sent
    // attachments and plain writes stay in the private ledger. Stop this plugin's own
    // implementation files at the same boundary.
    const scoped = files.filter(f => {
      if (isPluginImplementationFile(f.path ?? '')) return false;
      if (f.kind === 'plan') return f.sessionId === sessionId;
      if (f.origin === 'attachment' || f.attachment === true) return false;
      if (f.origin === 'user') return f.sessionId === sessionId;
      return f.origin === 'ai' && f.delivered === true;
    });
    // A source may have moved workspace or lost visibility while we were reading. Re-check the
    // registry before returning, and drop affected rows rather than leaking stale scope.
    const fresh = await this.sessions(signal, { titles: false });
    const freshTarget = fresh.find(s => s.id === sessionId);
    if (!freshTarget || !allowed(freshTarget) || (ws.id && freshTarget.workspaceId !== ws.id)) throw codedError('scope-changed');
    const freshAllowed = new Set(fresh
      .filter(s => s.id === sessionId || (s.origin !== 'subagent' && s.origin !== 'side'))
      .filter(allowed)
      .filter(s => s.id === sessionId || (ws.id ? s.workspaceId === ws.id : (!s.workspaceId && root && s.header?.cwd && pathKey(s.header.cwd) === pathKey(root))))
      .map(s => s.id));
    return {
      scope: { sessionId, workspaceId: ws.id, workspacePath: root, sessionPath: current.header.cwd },
      files: scoped.filter(f => freshAllowed.has(f.sessionId)),
      errors,
    };
  }

  async workspaceInfo(workspaceId, sessions) {
    const reg = this.ctx.get('workspaceRegistry');
    const w = reg?.list?.().find(w => w.id === workspaceId);
    return { id: workspaceId, path: workspacePath(reg, w) ?? sessions.find(s => s.workspaceId === workspaceId)?.workspacePath };
  }

  /** Check whether a conversation belongs to this workspace. */
  inWorkspace(s, ws) {
    if (ws.id) return s.workspaceId === ws.id;
    return Boolean(ws.path && s.header?.cwd && pathKey(s.header.cwd) === pathKey(ws.path));
  }

  /** Read one session's evidence, reusing a cached fold while its header/event count is unchanged. */
  async sessionEvidence(s, all, errors, maxAgeMs = 0, signal, priority = false) {
    const query = this.ctx.get('sessionQuery');
    if (!query?.readSession) return [];
    const id = s.id;
    const cached = this.cache.get(id);
    if (cached && maxAgeMs > 0 && Date.now() - cached.at < maxAgeMs) return cached.entries;
    try {
      return await this.evidenceLimiter.run(async () => {
        if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
        const warm = this.cache.get(id);
        if (warm && maxAgeMs > 0 && Date.now() - warm.at < maxAgeMs) return warm.entries;
        const token = ++this.readSeq;
        this.latestRead.set(id, token);
        const snap = await query.readSession(id);
        const events = snap.events ?? [];
        const signature = `${events.length}:${events.at(-1)?.seq ?? -1}:${snap.session?.cwd ?? ''}:${snap.session?.version ?? ''}`;
        const hit = this.cache.get(id);
        if (hit && hit.signature === signature) return hit.entries;
        const attachments = this.ctx.get('attachments');
        const evidence = foldSession(snap.session, events, {
          resolveAttachment: (attachmentId, name) => {
            if (!attachments?.fileHostPath) return undefined;
            const p = attachments.fileHostPath({ attachmentId, name, bytes: 0 });
            return typeof p === 'string' && path.isAbsolute(p) ? p : undefined;
          },
          summary: (sessionId, turn, seq) => {
            try { return this.ctx.get('workspaceChanges')?.summary?.(sessionId, seq); } catch { return undefined; }
          },
        });
        // A late, older read must not overwrite a cache written by a newer read of the same id.
        if (this.latestRead.get(id) === token) this.cache.set(id, { signature, entries: evidence, at: Date.now() });
        return evidence;
      }, { priority, other: !priority, signal });
    } catch (error) {
      if (signal?.aborted) throw error;
      errors.push({ sessionId: id, message: String(error?.message ?? error).slice(0, 240) });
      return [];
    }
  }

  /** Convert raw evidence to per-path current records, preserving session attribution. */
  async materialize(evidences, sessions, root, signal) {
    // Request-local only: identical lexical paths share one stat→realpath probe, but existence
    // is never cached across directory requests. Different aliases are still probed separately
    // and merged later by canonical pathKey.
    const probes = new Map();
    const probe = (p) => {
      let pending = probes.get(p);
      if (!pending) {
        pending = this.fileLimiter.run(async () => {
          if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
          const exists = await this.isFile(p);
          if (!exists) return { exists: false };
          let canonical = p;
          try { canonical = await fs.realpath(p); } catch { canonical = p; }
          return { exists: true, canonical };
        }, { priority: true, signal });
        probes.set(p, pending);
      }
      return pending;
    };
    const bySession = new Map();
    for (const e of evidences) {
      if (!bySession.has(e.sessionId)) bySession.set(e.sessionId, []);
      bySession.get(e.sessionId).push(e);
    }
    const out = [];
    const attachmentsOut = [];
    const attachmentEvidence = [];
    const plansOut = [];
    for (const [sid, list] of bySession) {
      // First, per-path last recorded state from this session. A delete hides earlier AI ownership.
      const states = new Map();
      const workspaceEvidence = [];
      const shellTurns = new Set();
      for (const e of list) {
        if (e.kind === 'shell-turn') { shellTurns.add(e.turn); continue; }
        if (e.kind === 'workspace') { workspaceEvidence.push(e); continue; }
        if (e.kind === 'plan') { plansOut.push({ sid, e }); continue; }
        if (e.kind === 'attachment') {
          // Attachments have no source path; each durable message attachment remains a distinct entry by content id.
          attachmentEvidence.push({ sid, e });
          continue;
        }
        if (e.kind === 'user') {
          if (e.path) {
            const key = pathKey(path.resolve(e.cwd ?? root ?? '', e.path));
            states.set(key, { ...e, key, delivered: false });
          }
          continue;
        }
        if (!e.path) continue;
        const key = pathKey(path.resolve(e.cwd ?? root ?? '', e.path));
        if (e.kind === 'delete') {
          const prev = states.get(key);
          if (prev) { prev.deletedAt = Math.max(prev.deletedAt ?? 0, e.timestamp); prev.delivered = false; }
          // Only AI deletion hides an earlier AI output; a delete must not erase a user-sent file.
          continue;
        }
        const prev = states.get(key);
        if (!prev) states.set(key, { ...e, key, delivered: e.kind === 'delivery' || e.delivered === true });
        else {
          prev.timestamp = Math.max(prev.timestamp, e.timestamp);
          if (prev.deletedAt !== undefined && e.timestamp >= prev.deletedAt) {
            delete prev.deletedAt;
            prev.delivered = false;
          }
          if (e.kind === 'delivery' || e.delivered === true) prev.delivered = true;
          prev.kinds = [...new Set([...(prev.kinds ?? [prev.kind]), e.kind])];
          prev.kind = e.kind === 'user' ? 'user' : prev.kind === 'user' ? 'user' : e.kind;
        }
      }
      // Join actual turn snapshots to verified shell calls and tool mutations. A snapshot alone is not authorship.
      const touchedInTurn = new Map();
      for (const e of list) {
        if ((e.kind === 'create' || e.kind === 'update') && typeof e.turn === 'number') touchedInTurn.set(e.turn, true);
      }
      for (const e of workspaceEvidence) {
        if (!e.path || e.binary) continue;
        if (!shellTurns.has(e.turn) && !touchedInTurn.has(e.turn)) continue;
        if ((e.added ?? 0) <= 0 && (e.deleted ?? 0) <= 0) continue;
        const key = pathKey(path.resolve(e.path));
        if (!states.has(key)) states.set(key, { ...e, key, kind: 'shell' });
        else states.get(key).timestamp = Math.max(states.get(key).timestamp, e.timestamp);
      }
      for (const e of states.values()) {
        if (e.deletedAt !== undefined && e.deletedAt >= e.timestamp) continue;
        out.push({ sid, e, key: e.key });
      }
    }
    // Deduplicate current session's AI output by canonical key. User outputs and other-session outputs remain separate evidence until merged client-side.
    const resolved = [];
    for (const { sid, e } of plansOut) {
      const s = sessions.find(s => s.id === sid);
      resolved.push({
        key: `plan:${sid}:${e.planCallId}`, path: undefined, displayPath: e.name, name: e.name,
        type: 'doc', kind: 'plan', planCallId: e.planCallId, sessionId: sid,
        workspaceId: s?.workspaceId, workspacePath: s?.workspacePath ?? s?.header?.cwd,
        origin: 'ai', timestamp: e.timestamp, missing: false,
      });
    }
    for (const item of out) {
      if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
      const { sid, e } = item;
      const s = sessions.find(s => s.id === sid);
      if (e.kind === 'attachment') {
        const attachmentPath = e.path;
        const entry = this.entry({
          key: `${pathKey(attachmentPath)}#${e.attachmentId}`, sid, s, e, path: attachmentPath,
          displayName: e.displayName, timestamp: e.timestamp, origin: 'attachment', workspaceId: s?.workspaceId, workspacePath: s?.workspacePath ?? s?.header?.cwd,
        });
        entry.missing = e.missing === true;
        entry.attachment = true;
        entry.attachmentId = e.attachmentId;
        entry.name = e.displayName;
        entry.displayPath = e.displayName;
        attachmentsOut.push(Object.assign(entry, { _attached: true }));
        continue;
      }
      const p = path.resolve(e.cwd ?? root ?? '', e.path);
      const origin = e.kind === 'user' ? 'user' : 'ai';
      const checked = await probe(p);
      if (!checked.exists) continue;
      // Canonical key resolves symlink/case aliases when the file exists.
      const canonical = checked.canonical;
      const key = pathKey(canonical);
      // Exclude the plugin's own generated cache files if they happen to have been written by it.
      const entry = this.entry({
        key, sid, s, e, path: canonical, timestamp: e.timestamp, origin, workspaceId: s?.workspaceId, workspacePath: s?.workspacePath ?? s?.header?.cwd,
        source: e.kind === 'shell' ? 'shell' : e.kind === 'delivery' ? 'delivery' : 'tool',
      });
      // Prefer relative path when inside the workspace root (display only; identity is canonical).
      const wsRoot = s?.workspacePath ?? root;
      if (wsRoot && this.isInside(canonical, wsRoot)) entry.displayPath = this.relativeDisplay(canonical, wsRoot);
      else entry.displayPath = canonical;
      resolved.push(Object.assign(entry, { _resolved: true }));
    }
    for (const { sid, e } of attachmentEvidence) {
      const s = sessions.find(item => item.id === sid);
      const attachmentPath = e.path;
      const entry = this.entry({
        key: `${pathKey(attachmentPath)}#${e.attachmentId}`, sid, s, e, path: attachmentPath,
        displayName: e.displayName, timestamp: e.timestamp, origin: 'attachment',
        workspaceId: s?.workspaceId, workspacePath: s?.workspacePath ?? s?.header?.cwd,
      });
      entry.missing = e.missing === true;
      entry.attachment = true;
      entry.attachmentId = e.attachmentId;
      entry.name = e.displayName;
      entry.displayPath = e.displayName;
      attachmentsOut.push(Object.assign(entry, { _attached: true }));
    }
    // Drop raw placeholders and merge duplicate identities for the same session/origin; client handles section merges.
    const merged = new Map();
    for (const raw of resolved) {
      const k = `${raw.sessionId}|${raw.origin}|${raw.key}`;
      const prev = merged.get(k);
      if (!prev) { merged.set(k, raw); continue; }
      prev.timestamp = Math.max(prev.timestamp, raw.timestamp);
    }
    const final = [...merged.values(), ...attachmentsOut];
    for (const x of final) { delete x._resolved; delete x._attached; }
    return final;
  }

  entry({ key, sid, s, e, path: p, displayName, timestamp, origin, workspaceId, workspacePath, source }) {
    const name = displayName ?? baseName(p);
    return {
      key, path: p, displayPath: p, name, sessionId: sid,
      workspaceId, workspacePath, origin, timestamp, source: source ?? undefined,
      delivered: e.delivered === true,
      attachment: origin === 'attachment', missing: false,
    };
  }

  isInside(file, dir) {
    const rel = path.relative(dir, file);
    return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
  }
  relativeDisplay(file, dir) { return path.relative(dir, file).replace(/\\/gu, '/'); }
  async isFile(p) {
    try { const st = await fs.stat(p); return st.isFile(); } catch { return false; }
  }
}

function codedError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}
