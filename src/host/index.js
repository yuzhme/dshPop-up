// Host half: read-only output catalogue over the authenticated Connection API.
import { OutputCatalog } from './catalog.js';

export const name = 'dsh-output-reference';
export const inject = ['connection', 'sessionQuery'];

const ROUTE = '/plugins/dsh-output-reference';
const ENDPOINT = '/api' + ROUTE;

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}

/** Validate a caller-supplied session id against the Host's visible session set before touching its events. */
async function sessionList(catalog, signal, ctx, scopeSessionId) {
  const all = scopeSessionId ? await catalog.sessionChoices(scopeSessionId, signal) : await catalog.sessions(signal);
  const ra = ctx.get('remoteAccess');
  return all.filter(s => !ra || ra.allows({ kind: 'session', id: s.id })).map(s => ({ id: s.id, title: s.title, archived: s.archived, workspaceId: s.workspaceId, workspacePath: s.workspacePath, cwd: s.header.cwd, createdAt: s.createdAt, origin: s.origin ?? s.header.origin, live: s.live }));
}

/** Workspace descriptors referenced by the visible conversation list, in registry display order. */
function workspaceList(ctx, sessions) {
  const used = new Set(sessions.map(s => s.workspaceId).filter(Boolean));
  const registry = ctx.get('workspaceRegistry');
  return (registry?.list?.() ?? [])
    .filter(w => used.has(w.id))
    .map(w => ({ id: w.id, title: typeof w.title === 'string' ? w.title : '', path: typeof w.path === 'string' ? w.path : '' }));
}

async function pluginsList(ctx) {
  // Localized metadata already read by the plugin package provider; no plugin starts for this read.
  const manager = ctx.get('pluginManager');
  if (!manager?.listBundles || !manager?.listPlugins) return [];
  const [bundles, rows] = await Promise.all([manager.listBundles(), manager.listPlugins()]);
  const enabledRows = new Map();
  for (const r of rows) {
    if (!r.meta) continue;
    if (!enabledRows.has(r.moduleName)) enabledRows.set(r.moduleName, r.enabled === true);
    else enabledRows.set(r.moduleName, enabledRows.get(r.moduleName) || r.enabled === true);
  }
  // Only entries whose Host fibers are live (enabled and not failed) are selectable.
  const active = new Set(rows.filter(r => r.enabled === true && r.fiberPhase === 'active' && r.meta).map(r => r.moduleName));
  const out = [];
  const seen = new Set();
  for (const b of bundles) {
    if (!b.enabled || !b.rows || b.rows.length === 0 || seen.has(b.name)) continue;
    if (b.name === '@local/dsh-output-reference') continue;
    if (!b.rows.some(r => active.has(r.moduleName) && r.moduleName !== '@local/dsh-output-reference')) continue;
    if (b.meta?.error) continue;
    const pick = (value) => typeof value === 'string' ? value : (value && (value.zh || value.en) ? (value['zh-CN'] || value.zh || value.en) : undefined);
    const title = pick(b.meta?.title) || b.name;
    const description = pick(b.meta?.description) || b.description || '';
    if (!title && !description) continue;
    out.push({ id: b.name, name: title, description: description.slice(0, 240), icon: typeof b.meta?.icon === 'string' && b.meta.icon.startsWith('data:image/') ? b.meta.icon : undefined });
    seen.add(b.name);
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {object} config
 */
export function apply(ctx, config) {
  const catalog = new OutputCatalog(ctx);
  const register = (route) => ctx.effect(() => {
    // Access through ctx.get: Cordis Context is a proxy and `this.ctx` of a tied service is the
    // caller context, not an HTTP request's scope. The registered disposer is awaited by effect teardown.
    // On a cold desktop start this plugin can apply before the Connection fetch registry is exposed.
    // Retry briefly instead of silently leaving the picker's API routes at 404 for the whole process.
    let off;
    let timer;
    let disposed = false;
    let attempts = 0;
    const attempt = () => {
      if (disposed || off) return;
      const connection = ctx.get('connection');
      if (typeof connection?.fetch?.register === 'function') {
        try {
          off = connection.fetch.register(route);
          if (typeof off === 'function') return;
        } catch (error) {
          console.warn(`[output-reference] could not register ${route.path}:`, error);
          return;
        }
      }
      if (++attempts < 40) timer = setTimeout(attempt, 250);
      else console.warn('[output-reference] authenticated Connection fetch routes are unavailable; picker HTTP actions will return 404');
    };
    attempt();
    return () => { disposed = true; clearTimeout(timer); off?.(); };
  }, `dsh-output-reference ${route.path}`);

  register({
    path: ENDPOINT,
    methods: ['GET'],
    requestBody: 'buffered',
    async fetch(request) {
      try {
        const url = new URL(request.url);
        const signal = request.signal;
        if (url.pathname === ENDPOINT && url.searchParams.get('action') === 'plugins') return json(200, { plugins: await pluginsList(ctx) });
        if (url.pathname === ENDPOINT && url.searchParams.get('action') === 'catalog') {
          const requested = url.searchParams.get('session') ?? '';
          const part = url.searchParams.get('part');
          if (part !== null && part !== 'current' && part !== 'workspace') return json(400, { error: 'invalid-part' });
          const all = await catalog.sessions(signal, { titles: false });
          if (!all.some(s => s.id === requested)) return json(403, { error: 'session-not-visible' });
          const ra = ctx.get('remoteAccess');
          if (ra && !ra.allows({ kind: 'session', id: requested })) return json(403, { error: 'session-not-visible' });
          const result = await catalog.listForSession(requested, signal, all, part === null ? undefined : { part });
          return json(200, part === null ? result : { ...result, part });
        }
        if (url.pathname === ENDPOINT && url.searchParams.get('action') === 'sessions') {
          const requested = url.searchParams.get('session') ?? '';
          const sessions = await sessionList(catalog, signal, ctx, requested || undefined);
          return json(200, requested ? { sessions, workspaces: workspaceList(ctx, sessions) } : { sessions });
        }
        return json(404, { error: 'unknown action' });
      } catch (error) {
        if (error?.code === 'session-not-visible') return json(403, { error: 'session-not-visible' });
        if (error?.code === 'scope-changed') return json(409, { error: 'scope-changed' });
        if (error?.code === 'invalid-part') return json(400, { error: 'invalid-part' });
        if (error?.name === 'AbortError') return json(499, { error: 'aborted' });
        return json(500, { error: String(error?.message ?? error).slice(0, 300) });
      }
    },
  });
}

export default apply;
