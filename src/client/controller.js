// A-trigger controller: owns the small UI state machine and talks to the read-only Host catalogue.
// Kept independent of React so keyboard and insertion rules can be unit tested.
import { initialPickerState, pickerReduce, filterRows, filterNamed, splitFileSections, activeAt, normalizeKeyword, pathKey } from '../shared/catalog.js';
import { fetchCatalog, fetchSessions, fetchPlugins } from './api.js';

export const api = { fetchCatalog, fetchSessions, fetchPlugins };
export const EMPTY_DATA = Object.freeze({
  files: undefined, scope: undefined, sessions: [], plugins: [], loading: true, error: null, filesUpdated: 0, now: Date.now(),
  currentStatus: 'idle', workspaceStatus: 'idle', sessionsStatus: 'idle', pluginsStatus: 'idle',
  currentFiles: [], workspaceFiles: [], errors: Object.freeze({ current: null, workspace: null, sessions: null, plugins: null }),
  catalogFailed: false, catalogUpdatedAt: 0,
});

function errorCode(error) {
  if (error?.status === 403 || error?.message === 'session-not-visible') return 'session-not-visible';
  if (error?.status === 409 || error?.message === 'scope-changed') return 'scope-changed';
  if (error?.status === 400 || error?.message === 'invalid-part') return 'invalid-part';
  return 'load-failed';
}
function normalizePath(value) { return String(value ?? '').replace(/\\/gu, '/').replace(/\/+$/u, '').toLowerCase(); }
function sameScope(a, b) {
  if (!a || !b || a.sessionId !== b.sessionId) return false;
  if (a.workspaceId || b.workspaceId) return a.workspaceId === b.workspaceId;
  return normalizePath(a.workspacePath ?? a.sessionPath) === normalizePath(b.workspacePath ?? b.sessionPath);
}
function logicalKey(tab, row) { return tab === 'file' ? row?.key : row?.id; }

/**
 * The menu is driven from the live composer draft. Requests never gate rendering:
 * the browser filters an already loaded snapshot locally, so @123 never flashes a stale @1 list.
 * While a new session's first catalogue is loading, there are no rows to insert.
 */
export class PickerController {
  constructor(options = {}) {
    const { onOpenChange, insertReference, validate, transport = api } = options;
    this.listeners = new Set();
    this.state = initialPickerState();
    this.sessionId = undefined;
    this.data = EMPTY_DATA;
    this.requests = { current: null, workspace: null, sessions: null, plugins: null };
    this.generation = 0;
    this.rawSessions = [];
    this.sessionsReady = false;
    this.sessionsFetch = null;
    this.fetchSerial = 0;
    this.cache = { sessions: undefined, plugins: undefined, sessionsAt: 0, pluginsAt: 0, sessionsSessionId: undefined };
    this.lastDraft = '';
    this.lastCaret = 0;
    this.composing = false;
    this.visibleCount = 0;
    this.openElement = undefined;
    this.boundActions = undefined;
    /** Optional injected transport for unit tests. */
    this.transport = transport;
    this.onOpenChange = onOpenChange;
    this.insertReference = insertReference;
    this.validate = validate;
    this.notice = undefined;
    this.dismissed = undefined;
    this.picking = false;
    this.state = { ...this.state, open: false, sessionId: undefined };
    this.snapshotValue = this.buildSnapshot();
    this.subscribe = this.subscribe.bind(this);
    this.getSnapshot = this.getSnapshot.bind(this);
  }

  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  connect(onChange) { return this.subscribe(typeof onChange === 'function' ? onChange : () => this.buildSnapshot()); }
  getSnapshot() { return this.snapshotValue; }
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
    for (const fn of [...this.listeners]) { try { fn(); } catch (error) { console.error('[output-reference] listener failed', error); } }
  }

  /** Current data for tests/imperative callers. */
  dataFor(sessionId) { return sessionId === this.sessionId ? this.data : { ...EMPTY_DATA, loading: true }; }
  getState() { return this.snapshotValue; }

  /** Called on every draft/caret update. `active` marks whether the menu's trigger is live. */
  track({ sessionId, draft, caret, rev = 0, composing = this.composing, tier = 'plain' }) {
    this.composing = composing;
    this.lastDraft = draft;
    this.lastCaret = caret;
    this.lastDraftRev = rev;
    const previousSession = this.sessionId;
    if (previousSession !== undefined && previousSession !== sessionId && this.state.open) this.state = pickerReduce(this.state, { type: 'close' });
    if (previousSession !== undefined && previousSession !== sessionId) {
      this.invalidateRequests();
      this.abortSessionsFetch();
    }
    this.sessionId = sessionId;
    this.boundActions = undefined;
    const at = composing || tier === 'frozen' ? null : activeAt(draft, caret, true);
    if (!at) {
      this.dismissed = undefined;
      if (this.state.open) {
        this.state = pickerReduce(this.state, { type: 'close' });
        this.onOpenChange?.(false);
        this.notify();
        this.invalidateRequests();
      }
      return;
    }
    // Escape leaves this exact token closed; editing the token re-arms completion.
    if (this.dismissed && this.dismissed.sessionId === sessionId && this.dismissed.start === at.start && this.dismissed.end === at.end && this.dismissed.query === at.query) return;
    if (this.dismissed && (this.dismissed.sessionId !== sessionId || this.dismissed.start !== at.start || this.dismissed.query !== at.query)) this.dismissed = undefined;
    const wasOpen = this.state.open && this.state.sessionId === sessionId;
    if (this.picking && !wasOpen) return;
    if (!wasOpen) {
      this.state = { ...pickerReduce(initialPickerState(), { type: 'open' }), sessionId, query: at.query };
      this.activeAt = at;
      this.notice = undefined;
      this.clampActive();
      this.onOpenChange?.(true);
      this.notify();
      void this.refresh(sessionId, false);
    } else {
      // Query filtering is purely local and immediate: no request or delay may make @12 appear while the draft says @123.
      this.activeAt = at;
      if (this.state.query !== at.query) {
        this.state = { ...pickerReduce(this.state, { type: 'query', value: at.query }), sessionId };
        this.notice = undefined;
        this.clampActive();
        this.notify();
      }
    }
  }

  invalidateRequests() {
    this.generation += 1;
    for (const key of ['current', 'workspace', 'plugins']) {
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
      ...old, sessionId, loading: true, error: null,
      currentStatus: 'loading', workspaceStatus: 'loading', sessionsStatus: 'loading', pluginsStatus: 'loading',
      errors: { current: null, workspace: null, sessions: null, plugins: null },
    };
    this.notify();
    void this.refreshAux(gen, sessionId);
    const controller = new AbortController();
    this.requests.current = controller;
    let response;
    let failure;
    try { response = await this.transport.fetchCatalog(sessionId, controller.signal, 'current'); }
    catch (error) { failure = error; }
    if (gen !== this.generation || sessionId !== this.sessionId || controller.signal.aborted) return;
    this.requests.current = null;
    if (failure) {
      const code = errorCode(failure);
      if (code === 'session-not-visible') {
        this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: 'failed', workspaceStatus: 'failed', error: code, errors: { current: code, workspace: code } });
        return;
      }
      this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: 'failed', error: code, errors: { current: code } });
      void this.startWorkspace(gen, sessionId, undefined);
      return;
    }
    if (!response || !Array.isArray(response.files)) {
      this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: 'failed', error: 'load-failed', errors: { current: 'load-failed' } });
      void this.startWorkspace(gen, sessionId, undefined);
      return;
    }
    const files = response.files;
    const scope = response.scope;
    // A legacy Host ignores `part` and returns the complete listing without a part field.
    if (response.part === undefined) {
      const partial = Array.isArray(response.errors) && response.errors.length > 0;
      this.commitData(gen, {
        files, currentFiles: files, workspaceFiles: [], scope,
        currentStatus: partial ? 'partial' : 'ready', workspaceStatus: partial ? 'partial' : 'ready',
        errors: { current: partial ? 'partial' : null, workspace: null },
      });
      this.applySessions(gen, sessionId);
      return;
    }
    if (response.part !== 'current' || !scope) {
      this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: 'failed', error: 'load-failed', errors: { current: 'load-failed' } });
      return;
    }
    const partial = Array.isArray(response.errors) && response.errors.length > 0;
    this.commitData(gen, {
      files, currentFiles: files, workspaceFiles: [], scope,
      currentStatus: partial ? 'partial' : 'ready', workspaceStatus: 'loading',
      errors: { current: partial ? 'partial' : null, workspace: null },
    });
    this.applySessions(gen, sessionId);
    void this.startWorkspace(gen, sessionId, scope);
  }

  async refreshAux(gen, sessionId) {
    const loadPlugins = async () => {
      const cached = this.cache.plugins;
      if (cached && Date.now() - this.cache.pluginsAt < 12000) {
        this.commitData(gen, { plugins: Array.isArray(cached.plugins) ? cached.plugins : [], pluginsStatus: 'ready', errors: { plugins: null } });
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
        this.commitData(gen, { plugins: Array.isArray(value?.plugins) ? value.plugins : [], pluginsStatus: 'ready', errors: { plugins: null } });
      } catch (error) {
        if (controller.signal.aborted || gen !== this.generation || sessionId !== this.sessionId) return;
        this.requests.plugins = null;
        this.commitData(gen, { pluginsStatus: 'failed', errors: { plugins: errorCode(error) } });
      }
    };
    await Promise.all([this.loadSessions(gen, sessionId), loadPlugins()]);
  }

  async loadSessions(gen, sessionId) {
    const cached = this.cache.sessions;
    if (cached && this.cache.sessionsSessionId === sessionId && Date.now() - this.cache.sessionsAt < 4000) {
      this.rawSessions = Array.isArray(cached.sessions) ? cached.sessions : [];
      this.sessionsReady = true;
      this.applySessions(gen, sessionId);
      return;
    }
    let fetch = this.sessionsFetch;
    if (!fetch || fetch.sessionId !== sessionId) {
      const controller = new AbortController();
      let promise;
      try { promise = Promise.resolve(this.transport.fetchSessions(controller.signal, sessionId)); }
      catch (error) { promise = Promise.reject(error); }
      fetch = { sessionId, controller, promise };
      this.sessionsFetch = fetch;
    }
    try {
      const value = await fetch.promise;
      if (this.sessionsFetch === fetch) this.sessionsFetch = null;
      if (fetch.controller.signal.aborted) return;
      this.cache.sessions = value;
      this.cache.sessionsAt = Date.now();
      this.cache.sessionsSessionId = sessionId;
      if (sessionId === this.sessionId) {
        this.rawSessions = Array.isArray(value?.sessions) ? value.sessions : [];
        this.sessionsReady = true;
      }
      if (gen === this.generation && sessionId === this.sessionId) this.applySessions(gen, sessionId);
    } catch (error) {
      if (this.sessionsFetch === fetch) this.sessionsFetch = null;
      if (fetch.controller.signal.aborted || gen !== this.generation || sessionId !== this.sessionId) return;
      this.commitData(gen, { sessionsStatus: 'failed', errors: { sessions: errorCode(error) } });
    }
  }

  applySessions(gen, sessionId) {
    if (gen !== this.generation || sessionId !== this.sessionId) return;
    if (!this.sessionsReady) return;
    const scope = this.data.scope;
    if (!scope) {
      this.commitData(gen, { sessions: [], sessionsStatus: 'ready', errors: { sessions: null } });
      return;
    }
    const rows = this.rawSessions
      .filter(s => s.origin !== 'subagent' && s.origin !== 'side')
      .map(s => ({ ...s, project: s.workspaceId === scope.workspaceId ? undefined : (s.workspacePath ?? s.cwd ?? '') }));
    const sameWs = (list) => list.filter(s => {
      if (scope.workspaceId) return s.workspaceId === scope.workspaceId;
      if (s.workspaceId) return false;
      return normalizePath(scope.workspacePath ?? scope.sessionPath) !== '' && normalizePath(scope.workspacePath ?? scope.sessionPath) === normalizePath(s.workspacePath ?? s.cwd);
    });
    const thisSession = rows.find(s => s.id === sessionId);
    const scoped = sameWs(rows);
    if (thisSession && !scoped.some(s => s.id === sessionId)) scoped.push(thisSession);
    scoped.sort((a, b) => (b.live === true ? 1 : 0) - (a.live === true ? 1 : 0) || (b.updatedAt ?? b.createdAt ?? 0) - (a.updatedAt ?? a.createdAt ?? 0));
    this.commitData(gen, { sessions: scoped, sessionsStatus: 'ready', errors: { sessions: null } });
  }

  async startWorkspace(gen, sessionId, expectedScope) {
    const controller = new AbortController();
    this.requests.workspace = controller;
    let response;
    let failure;
    try { response = await this.transport.fetchCatalog(sessionId, controller.signal, 'workspace'); }
    catch (error) { failure = error; }
    if (gen !== this.generation || sessionId !== this.sessionId || controller.signal.aborted) return;
    this.requests.workspace = null;
    if (failure) {
      const code = errorCode(failure);
      this.commitData(gen, { workspaceFiles: [], workspaceStatus: 'failed', error: code, errors: { workspace: code } });
      return;
    }
    if (!response || !Array.isArray(response.files) || response.part !== 'workspace' || !response.scope) {
      this.commitData(gen, { workspaceFiles: [], workspaceStatus: 'failed', error: 'load-failed', errors: { workspace: 'load-failed' } });
      return;
    }
    if (expectedScope && !sameScope(expectedScope, response.scope)) {
      this.commitData(gen, { files: [], currentFiles: [], workspaceFiles: [], currentStatus: 'failed', workspaceStatus: 'failed', error: 'scope-changed', errors: { current: 'scope-changed', workspace: 'scope-changed' } });
      return;
    }
    const hadScope = Boolean(this.data.scope);
    const scope = this.data.scope ?? response.scope;
    const partial = Array.isArray(response.errors) && response.errors.length > 0;
    this.commitData(gen, {
      files: [...(this.data.currentFiles ?? []), ...response.files], workspaceFiles: response.files, scope,
      workspaceStatus: partial ? 'partial' : 'ready', ...(partial ? { error: 'partial' } : {}),
      errors: { workspace: partial ? 'partial' : null },
    });
    if (!hadScope) this.applySessions(gen, sessionId);
  }

  commitData(gen, patch, { reconcile = true } = {}) {
    if (gen !== this.generation) return false;
    const oldData = this.data;
    const oldState = this.state;
    const oldRows = reconcile ? this.rowsFor(oldState, oldData) : [];
    const oldKey = reconcile && oldRows[oldState.active] ? logicalKey(oldState.tab, oldRows[oldState.active]) : undefined;
    const oldIndex = oldState.active;
    const errors = patch.errors ? { ...oldData.errors, ...patch.errors } : oldData.errors;
    const next = { ...oldData, ...patch, errors, now: Date.now() };
    if (patch.files !== undefined) next.filesUpdated = Date.now();
    next.error = patch.error !== undefined ? patch.error : (errors.current ?? errors.workspace ?? errors.sessions ?? errors.plugins ?? null);
    next.loading = ['currentStatus', 'workspaceStatus', 'sessionsStatus', 'pluginsStatus'].some(k => next[k] === 'loading' || next[k] === 'idle');
    this.data = next;
    if (reconcile) this.reconcileActive(oldState.tab, oldKey, oldIndex);
    else this.clampActive();
    this.notify();
    return true;
  }

  reconcileActive(tab, oldKey, oldIndex) {
    const rows = this.rowsFor(this.state, this.data);
    if (rows.length === 0) { this.state = { ...this.state, active: 0 }; return; }
    let index = oldKey !== undefined ? rows.findIndex(r => logicalKey(tab, r) === oldKey && r.missing !== true) : -1;
    if (index < 0) {
      let best = -1;
      let distance = Infinity;
      for (let i = 0; i < rows.length; i += 1) {
        if (rows[i].missing === true) continue;
        const d = Math.abs(i - oldIndex);
        if (d < distance || (d === distance && i < best)) { best = i; distance = d; }
      }
      index = best;
    }
    this.state = { ...this.state, active: index < 0 ? 0 : index };
  }

  /** Pure visible rows for the current state, shared by reducer/keyboard and pick-time validation. */
  rowsFor(state = this.state, data = this.data) {
    if (!data) return [];
    if (state.tab === 'file') {
      if (!Array.isArray(data.files)) return [];
      const sections = splitFileSections(data.files, data.scope);
      // The file page no longer owns a type sub-filter; it always uses the full output catalogue.
      return [...filterRows(sections.session, state.query, 'all'), ...filterRows(sections.workspace, state.query, 'all')];
    }
    if (state.tab === 'session') return data.scope ? filterNamed(data.sessions ?? [], state.query, ['title']) : [];
    return filterNamed(data.plugins ?? [], state.query, ['name', 'description']);
  }
  clampActive() {
    const count = this.rowsFor().length;
    if (this.state.active >= count) { this.state = { ...this.state, active: Math.max(0, count - 1) }; }
  }

  setTab(sessionId, tab) {
    if (!this.isOpenFor(sessionId)) return;
    this.state = { ...pickerReduce(this.state, { type: 'tab', value: tab }), sessionId };
    this.clampActive();
    this.notify();
  }
  setFileType(sessionId, type) {
    if (!this.isOpenFor(sessionId)) return;
    this.state = { ...pickerReduce(this.state, { type: 'type', value: type }), sessionId };
    this.clampActive();
    this.notify();
  }
  setComposing(value) {
    this.composing = Boolean(value);
    if (this.composing && this.state.open) this.dismissGui();
  }
  hoverGui(sessionId, index) {
    if (!this.isOpenFor(sessionId)) return;
    this.state = { ...pickerReduce(this.state, { type: 'hover', index, count: this.rowsFor().length }), sessionId };
  }
  dismissGui() {
    if (!this.state.open) return;
    if (this.activeAt) this.dismissed = { sessionId: this.sessionId, start: this.activeAt.start, end: this.activeAt.end, query: this.activeAt.query };
    this.state = pickerReduce(this.state, { type: 'close' });
    this.onOpenChange?.(false);
    this.notify();
    this.invalidateRequests();
  }
  close(sessionId) { if (this.isOpenFor(sessionId)) this.dismissGui(); }
  isOpenFor(sessionId) { return this.state.open === true && this.sessionId === sessionId; }

  fail(code) { this.notice = code; this.notify(); }

  /** Keyboard arbitration from the capture-phase composer listener. IME composition is never intercepted. */
  key(sessionId, event) {
    if (!this.isOpenFor(sessionId) || this.composing || event?.isComposing || event?.keyCode === 229) return false;
    const key = event.key;
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault(); event.stopPropagation();
      this.state = { ...pickerReduce(this.state, { type: key === 'ArrowDown' ? 'down' : 'up', count: this.rowsFor().length }), sessionId };
      this.notify(); return true;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault(); event.stopPropagation();
      this.state = { ...pickerReduce(this.state, { type: key === 'ArrowLeft' ? 'left' : 'right' }), sessionId };
      this.clampActive(); this.notify(); return true;
    }
    if (key === 'Escape') {
      event.preventDefault(); event.stopPropagation();
      this.dismissGui(); return true;
    }
    if (key === 'Enter' || key === 'Tab') {
      // Tab is handled by the composer below for Alt-free normal typing. Never let a modal pick submit an empty/dirty draft.
      const rows = this.rowsFor();
      if (rows.length === 0) {
        // Picking cannot insert. Still stop a modal picker from submitting the `@query` draft verbatim.
        event.preventDefault(); event.stopPropagation();
        return true;
      }
      if (key === 'Enter' || key === 'Tab') {
        // The build validates this capture-phase interception against the installed composer.
        event.preventDefault(); event.stopPropagation();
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
    if (row.missing === true) return false; // retained as an Unavailable row, but never selectable
    const at = this.activeAt;
    if (!at || this.lastDraft.slice(at.start, at.end) !== '@' + at.query) return false;
    // Defence-in-depth: re-evaluate the keyword at pick time against the visible row.
    const query = state.query;
    if (activeTab === 'file' && !filterRows([row], query, 'all').length) return false;
    if (activeTab === 'session' && !filterNamed([row], query, ['title']).length) return false;
    if (activeTab === 'plugin' && !filterNamed([row], query, ['name', 'description']).length) return false;
    return this.commitPick(sessionId, row, at);
  }

  /** Click targets a logical row key, so an asynchronous segment cannot make it pick the wrong index. */
  pickKey(sessionId, tab, key) {
    if (!this.isOpenFor(sessionId) || this.state.tab !== tab) return false;
    const index = this.rowsFor().findIndex(row => logicalKey(tab, row) === key && row.missing !== true);
    return index >= 0 ? this.pickGui(sessionId, tab, index) : false;
  }

  buildReference(tab, row, at) {
    if (tab === 'file') {
      if (row.kind === 'plan') {
        const payload = encodeURIComponent(row.sessionId) + '|' + encodeURIComponent(row.planCallId) + '|' + encodeURIComponent(row.name);
        return { reference: { source: 'output-plan', ref: payload, label: row.name, clipboardText: `@plan:${encodeURIComponent(row.planCallId)}` }, span: { start: at.start, end: at.end, draftRev: this.lastDraftRev } };
      }
      const mention = fileMentionFromAbsolute(row.path);
      if (!mention) return undefined;
      return { reference: { source: 'reference', ref: mention, label: row.name, appearance: 'file', clipboardText: mention }, span: { start: at.start, end: at.end, draftRev: this.lastDraftRev } };
    }
    if (tab === 'session') {
      const mention = sessionReference(row);
      return { reference: { source: 'reference', ref: mention, label: row.title, appearance: 'session', clipboardText: mention }, span: { start: at.start, end: at.end, draftRev: this.lastDraftRev } };
    }
    const encoded = encodeURIComponent(row.id);
    return { reference: { source: 'output-plugin', ref: `${encoded}|${encodeURIComponent(row.name)}`, label: row.name, clipboardText: `@${row.name}` }, span: { start: at.start, end: at.end, draftRev: this.lastDraftRev } };
  }

  async commitPick(sessionId, row, at) {
    if (typeof this.insertReference !== 'function') { this.fail('unavailable'); return false; }
    if (!this.isOpenFor(sessionId) || this.picking) return false;
    if (!at || this.activeAt?.start !== at.start || this.lastDraft.slice(at.start, at.end) !== '@' + at.query) return false;
    const tab = this.state.tab;
    const generation = this.generation;
    const scope = this.data.scope;
    const key = logicalKey(tab, row);
    const payload = this.buildReference(tab, row, at);
    if (!payload) { this.fail('invalid-name'); return false; }
    this.picking = true;
    this.notify();
    let exists = true;
    try {
      if (typeof this.validate === 'function') exists = (await this.validate(sessionId, this.state.tab, row, AbortSignal.timeout(5000))) !== false;
    } catch { exists = true; /* transient probe failure: the Host read remains the attribution source */ }
    finally { this.picking = false; }
    if (!this.isOpenFor(sessionId) || generation !== this.generation || this.state.tab !== tab || (scope || this.data.scope) && !sameScope(scope, this.data.scope) || this.activeAt?.start !== at.start || this.lastDraft.slice(at.start, at.end) !== '@' + at.query || this.lastDraftRev !== payload.span.draftRev || this.sessionId !== sessionId) { this.picking = false; this.notify(); return false; }
    if (!this.rowsFor().some(r => logicalKey(tab, r) === key && r.missing !== true)) { this.picking = false; this.notify(); return false; }
    if (!exists) { if (row.missing !== true) row.missing = true; this.fail('missing'); return false; }
    let accepted = false;
    try { accepted = this.insertReference(sessionId, payload.reference, payload.span) === true; } catch (error) { console.error('[output-reference] insertion failed', error); }
    if (!accepted) { this.fail('draft-changed'); return false; }
    this.dismissed = undefined;
    this.state = pickerReduce(this.state, { type: 'close' });
    this.onOpenChange?.(false);
    this.notify();
    this.invalidateRequests();
    return true;
  }
}

/** Decode a stored file's serialization. Exposed for tests and recoverable plugin chips. */
export function decodePluginReference(ref) {
  try {
    const [id, title = ''] = String(ref).split('|');
    return { id: decodeURIComponent(id), title: decodeURIComponent(title) };
  } catch { return undefined; }
}
export function pluginCodecSerialize(ref) {
  const decoded = decodePluginReference(ref);
  if (!decoded) return Promise.reject(new Error('Invalid plugin reference'));
  return Promise.resolve(`@plugin:${encodeURIComponent(decoded.id)}${decoded.title ? ' ' + decoded.title : ''}`);
}

export function decodePlanReference(ref) {
  try {
    const [sessionId, callId, title = ''] = String(ref).split('|');
    if (!sessionId || !callId) return undefined;
    return { sessionId: decodeURIComponent(sessionId), callId: decodeURIComponent(callId), title: decodeURIComponent(title) };
  } catch { return undefined; }
}
export function planCodecSerialize(ref) {
  const decoded = decodePlanReference(ref);
  if (!decoded) return Promise.reject(new Error('Invalid plan reference'));
  return Promise.resolve(`@plan:${encodeURIComponent(decoded.callId)}${decoded.title ? ' ' + decoded.title : ''}`);
}

function btoaUtf8(text) {
  const bytes = new TextEncoder().encode(JSON.stringify(text));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
}
function escapeSessionLabel(label) { return String(label ?? '').replace(/[\\\]]/gu, m => `\\${m}`); }

export function sessionReference(row) {
  const payload = btoaUtf8(row.id);
  return `@[${escapeSessionLabel(row.title)}](dsh-session:${payload})`;
}
export function pluginReference(row) {
  return `@plugin:${encodeURIComponent(row.id)} ${String(row.name ?? '').replace(/\s+/gu, ' ').trim()}`;
}
export function fileMentionFromAbsolute(path) {
  // Local files use native @ path syntax, keeping sent-message recognition and tool access aligned.
  const p = String(path).replace(/\\/gu, '/');
  if (/[\u0000-\u001f\u007f-\u009f"]/u.test(p)) return undefined;
  return /\s/u.test(p) ? `@"${p}"` : `@${p}`;
}
