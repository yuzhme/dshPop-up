// Same-origin, cookie-authenticated Host calls. No disk path ever crosses this boundary.
import { ROUTE_PREFIX } from '../host/protocol.js';

async function call(action, params, signal) {
  // Desktop serves the client from the dsh-app scheme; an origin-root path would miss the Host API.
  // Resolve against the document base, exactly like the other browser plugins in this profile.
  const base = typeof document !== 'undefined' && document.baseURI ? document.baseURI : 'http://localhost/';
  const url = new URL(`${ROUTE_PREFIX.replace(/^\//u, '')}?action=${encodeURIComponent(action)}` + (params?.session ? `&session=${encodeURIComponent(params.session)}` : '') + (params?.part ? `&part=${encodeURIComponent(params.part)}` : ''), base).href;
  const res = await fetch(url, { credentials: 'same-origin', cache: 'no-store', signal });
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json()).error ?? ''; } catch { /* non-JSON proxy page */ }
    const e = new Error(detail || `HTTP ${res.status}`);
    e.status = res.status;
    throw e;
  }
  if (!type.includes('application/json')) throw new Error('unexpected-response');
  return res.json();
}
export const fetchCatalog = (session, signal, part) => call('catalog', { session, part }, signal);
export const fetchSessions = (signal, session) => call('sessions', { session }, signal);
export const fetchPlugins = (signal) => call('plugins', undefined, signal);
