// Fold durable DSH session events into attributed file evidence. Never treats reads/searches as production.
import path from 'node:path';

const AI_MUTATION_TOOLS = new Set(['write', 'edit', 'str_replace_editor']);
const SAFE_TEXT_LIMIT = 32_000;

/** @typedef {{ path:string, kind:'create'|'update'|'delete'|'move'|'delivery'|'shell'|'user'|'attachment', timestamp:number, seq:number, turn?:number, callId?:string, originPath?:string, attachmentId?:string, bytes?:number }} Evidence */

/** Resolve a path from a tool argument relative to the session's effective cwd. */
function resolveFrom(cwd, p) {
  if (typeof p !== 'string' || p.trim() === '') return undefined;
  return path.resolve(cwd, p);
}

/** Extract a best-effort path from the text forms used by str_replace_editor. Kept conservative. */
function parseStrReplace(args) {
  return typeof args.path === 'string' ? { path: args.path } : {};
}

/** Tool arguments are JSON strings on top-level calls, but objects on PTC dispatch events. */
function argumentsObject(call) {
  const raw = call?.arguments;
  if (raw && typeof raw === 'object') return raw;
  try { return JSON.parse(raw ?? '{}'); } catch { return {}; }
}

function contentText(content) {
  return (Array.isArray(content) ? content : []).filter(b => b?.type === 'text').map(b => b.text ?? '').join('\n');
}

/** Extract a completed file mutation from one accepted tool result. Unknown tool payloads yield nothing. */
function completedMutation(call, result, cwd, timestamp) {
  if (call.name === 'write' || call.name === 'edit' || call.name === 'str_replace_editor') {
    const meta = result.meta && typeof result.meta === 'object' ? result.meta : {};
    const args = argumentsObject(call);
    if (call.name === 'str_replace_editor') Object.assign(args, parseStrReplace(args));
    const rawPath = meta.path ?? meta.filePath ?? meta.file_path ?? args.file_path ?? args.path;
    const p = resolveFrom(cwd, rawPath);
    if (!p) return [];
    // Some write results carry "Created file" / applied diff; all non-error results mean the call succeeded.
    // A session with a tool error is filtered before this is called.
    const op = typeof meta.operation === 'string' ? meta.operation : '';
    if (op === 'delete') return [{ path: p, kind: 'delete', timestamp }];
    return [{ path: p, kind: op === 'create' ? 'create' : 'update', timestamp }];
  }
  return [];
}

/** Parse apply_patch's original argument when only a partial result exists. Used to exclude deleted/moved sources. */
function patchArgumentEffects(call, cwd, timestamp) {
  const input = argumentsObject(call).input;
  if (typeof input !== 'string') return [];
  const lines = input.split(/\r?\n/gu);
  const out = [];
  let current;
  for (const line of lines) {
    const h = /^\*\*\* (Add|Update|Delete) File: (.+)$/u.exec(line);
    const move = /^\*\*\* Move to: (.+)$/u.exec(line);
    if (h) { current = { verb: h[1], from: h[2], to: undefined }; out.push(current); }
    else if (move && current) current.to = move[1];
  }
  return out.map(o => ({ ...o, fromPath: resolveFrom(cwd, o.from), toPath: resolveFrom(cwd, o.to) }));
}

/** Completed mutations from an apply_patch result text, shared by top-level and nested PTC calls. */
function patchResultEvidence(call, text, stopped, cwd, timestamp) {
  const effects = patchArgumentEffects(call, cwd ?? '', timestamp);
  const completed = [];
  if (!stopped && text.includes('Success. Updated the following files:')) {
    for (const line of text.split(/\r?\n/gu)) { const m = /^([AMD])\s+(.+)$/u.exec(line); if (m) completed.push({ code: m[1], path: resolveFrom(cwd, m[2]) }); }
  } else if (stopped) {
    const after = text.split(/^Completed:\s*$/mu)[1]?.split(/^(?:Failed|Unknown|Not executed):\s*$/mu)[0] ?? '';
    for (const line of after.split(/\r?\n/gu)) { const m = /^([AMD])\s+(.+)$/u.exec(line); if (m) completed.push({ code: m[1], path: resolveFrom(cwd, m[2]) }); }
  }
  const out = [];
  for (const c of completed) {
    if (!c.path) continue;
    const eff = effects.find(e => e.toPath === c.path || e.fromPath === c.path);
    if (eff?.verb === 'Delete' || c.code === 'D') { out.push({ kind: 'delete', path: c.path, timestamp }); continue; }
    if (eff?.toPath === c.path && eff.fromPath) {
      out.push({ kind: 'move', path: c.path, originPath: eff.fromPath, timestamp });
      continue;
    }
    out.push({ kind: (eff?.verb === 'Add' || c.code === 'A') ? 'create' : 'update', path: c.path, timestamp });
  }
  return out;
}

/** Read explicit file arguments only. Never treat filenames quoted in prose as deliverables. */
function explicitFilePaths(raw) {
  const files = Array.isArray(raw) ? raw : (typeof raw?.path === 'string' ? [raw] : Array.isArray(raw?.files) ? raw.files : []);
  return files.flatMap(f => typeof f === 'string' && f.trim() ? [f] : typeof f?.path === 'string' && f.path.trim() ? [f.path] : []);
}

function explicitDeliveryArguments(value) {
  if (value && typeof value === 'object') return value;
  if (typeof value !== 'string') return undefined;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : undefined;
  } catch { return undefined; }
}

/** Determine whether a tool result should count as a successful mutation. */
function isSuccessful(result) {
  const m = result.message;
  return m?.isError !== true && result.error === undefined;
}

/** Extract user-sent durable file and image attachments from a human user/message. */
function attachmentsOf(message, timestamp) {
  const out = [];
  const blocks = Array.isArray(message.content) ? message.content : [];
  for (const b of blocks) {
    if ((b.type === 'file' || b.type === 'image') && b.attachment?.attachmentId && b.attachment?.name) {
      out.push({ path: undefined, attachmentName: b.attachment.name, attachmentId: b.attachment.attachmentId, timestamp });
    }
  }
  return out;
}

/** Human-explied local path mentions in a user prompt (conservative: only existing-looking explicit file references). */
function mentionedUserFiles(message, cwd, timestamp) {
  const out = [];
  const text = (Array.isArray(message.content) ? message.content : []).filter(b => b.type === 'text').map(b => b.text).join('\n');
  // Markdown file links: [label](</absolute/path with spaces>) or [label](/path); ignore http(s) and anchors.
  const re = /\]\(<([^>\r\n]+)>\)|\]\(([^)\s\r\n]+(?:\.[A-Za-z0-9]{1,12})?)\)/gu;
  let m;
  while ((m = re.exec(text)) !== null) {
    const target = (m[1] ?? m[2] ?? '').trim();
    if (!target || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/iu.test(target)) continue;
    if (!/[\\/]/u.test(target) && !/\.[A-Za-z0-9]{1,12}$/u.test(target)) continue;
    const p = resolveFrom(cwd, target);
    if (p) out.push({ path: p, kind: 'user', timestamp });
  }
  return out;
}

/**
 * Submitted plans are user-facing Markdown documents even though they never become files on disk.
 * The UI's plan card reads `exit_plan_mode` tool calls and PTC dispatch events; index the same
 * durable payload here so the @ picker can offer the document under the current session.
 */
function submittedPlan(ev, sessionId, time) {
  if (!['tool/call', 'tool/ptc-dispatch', 'tool/ptc-dispatch-start'].includes(ev.type)) return undefined;
  const d = ev.data;
  if (!d || d.name !== 'exit_plan_mode') return undefined;
  const callId = ev.type === 'tool/call' ? d.callId : d.subCallId;
  if (typeof callId !== 'string' || callId === '') return undefined;
  let args = d.arguments;
  if (ev.type === 'tool/call') {
    if (typeof args !== 'string') return undefined;
    try { args = JSON.parse(args); } catch { return undefined; }
  }
  if (!args || typeof args.plan !== 'string') return undefined;
  const markdown = args.plan;
  const title = /^#\s+(\S[^\r\n]*)/u.exec(markdown.trim())?.[1];
  if (!title) return undefined;
  return {
    sessionId, timestamp: time, seq: ev.seq, kind: 'plan', path: undefined,
    name: title, displayPath: title, planCallId: callId, markdown, turn: d.turn,
  };
}

/** Fold a complete DSH session log into evidence. `summary` is the optional existing workspaceChanges turn summary. */
export function foldSession(header, events, opts = {}) {
  const cwd = header.cwd ?? opts.cwd;
  const sessionId = header.id;
  const out = [];
  const calls = new Map();
  const attachmentLocator = opts.resolveAttachment ?? (() => undefined);
  const bashCallIds = new Set();
  const plans = new Map();
  const assistantTextByTurn = new Map();
  const explicitDeliveryTurns = new Set();
  const keyOf = p => process.platform === 'win32' ? p.toLowerCase() : p;

  const declareDelivery = (raw, timestamp, turn, callId) => {
    explicitDeliveryTurns.add(turn);
    for (const localPath of explicitFilePaths(raw)) {
      const p = resolveFrom(cwd, localPath);
      if (!p) continue;
      out.push({ sessionId, timestamp, turn, kind: 'delivery', path: p, callId });
    }
  };

  for (const ev of events) {
    const d = ev.data;
    const time = typeof ev.time === 'number' ? ev.time : (header.createdAt ?? 0);
    if (ev.type === 'session' || ev.type === 'workspace-root/change') continue;
    if (ev.type === 'user/message' && d?.role === 'user' && d.source?.kind === 'user') {
      for (const a of attachmentsOf(d, time)) {
        const stored = attachmentLocator(a.attachmentId, a.attachmentName);
        out.push({ sessionId, timestamp: time, seq: ev.seq, kind: 'attachment', path: stored ?? a.attachmentId, displayName: a.attachmentName, attachmentId: a.attachmentId, missing: stored === undefined });
      }
      if (cwd) for (const u of mentionedUserFiles(d, cwd, time)) out.push({ ...u, sessionId, seq: ev.seq });
      continue;
    }
    if (ev.type === 'assistant/message') {
      // Only assistant-authored calls may contribute production evidence; human tool calls never do.
      for (const block of Array.isArray(d.message?.content) ? d.message.content : []) {
        if (block.type === 'tool-call' && ['bash', 'pwsh', 'terminal', 'run_code', 'workflow'].includes(block.name)) bashCallIds.add(block.id);
      }
      let text = '';
      for (const block of Array.isArray(d.message?.content) ? d.message.content : []) {
        if (block.type === 'text') text += '\n' + (block.text ?? '');
      }
      if (text.trim()) assistantTextByTurn.set(d.turn ?? 'final', text);
      continue;
    }
    if (ev.type === 'deliverables/presented') {
      declareDelivery(d.files, time, d.turn, d.callId);
      continue;
    }
    if (ev.type === 'tool/call') {
      const plan = submittedPlan(ev, sessionId, time);
      if (plan) plans.set(plan.planCallId, plan);
      const call = { name: d.name, arguments: d.arguments, timestamp: time, turn: d.turn };
      if (d.name === 'present') call.delivery = explicitDeliveryArguments(d.arguments);
      calls.set(d.callId, call);
      continue;
    }
    if (ev.type === 'tool/ptc-dispatch' || ev.type === 'tool/ptc-dispatch-start') {
      const plan = submittedPlan(ev, sessionId, time);
      if (plan) plans.set(plan.planCallId, plan);
      const dispatchId = d?.subCallId ?? d?.rootCallId;
      const turn = d?.turn ?? calls.get(d?.rootCallId)?.turn;
      if (d?.name === 'present') {
        const call = calls.get(dispatchId);
        if (ev.type === 'tool/ptc-dispatch-start') {
          const delivery = explicitDeliveryArguments(d.arguments);
          if (delivery) calls.set(dispatchId, { name: 'present', delivery, timestamp: time, turn });
        }
        if (ev.type === 'tool/ptc-dispatch') {
          if (d.isError === true || d.error !== undefined) continue;
          const delivery = explicitDeliveryArguments(d.arguments) ?? call?.delivery;
          if (delivery && cwd) declareDelivery(delivery.files, time, turn, dispatchId);
        }
        continue;
      }
      // run_code executes tools through PTC. Their success is recorded on the final dispatch
      // event (not on -start), and must be folded just like a top-level write/edit/apply_patch.
      if (ev.type === 'tool/ptc-dispatch' && d?.isError !== true && d?.error === undefined && cwd) {
        const call = { name: d.name, arguments: d.arguments, timestamp: time, turn };
        if (d.name === 'apply_patch') {
          const text = contentText(d.content);
          const stopped = d.meta?.stopped === true || d.stopped === true || /^Patch stopped/u.test(text);
          for (const m of patchResultEvidence(call, text, stopped, cwd, time)) {
            out.push({ sessionId, seq: ev.seq, ...m, callId: dispatchId, turn });
          }
        } else {
          for (const m of completedMutation(call, { meta: d.meta, message: { isError: false, content: d.content } }, cwd, time)) {
            out.push({ sessionId, seq: ev.seq, ...m, callId: dispatchId, turn });
          }
        }
      }
      continue;
    }
    if (ev.type === 'tool/result') {
      const callId = d.message?.toolCallId ?? d.message?.source?.callId;
      const call = calls.get(callId);
      if (!call || !isSuccessful(d)) continue;
      if (call.name === 'present') {
        if (call.delivery) declareDelivery(call.delivery.files, Math.max(time, call.timestamp ?? 0), d.turn ?? call.turn, callId);
        continue;
      }
      if (['bash', 'pwsh', 'terminal', 'run_code', 'workflow'].includes(call.name) && bashCallIds.has(callId) && cwd) {
        // A successful shell command is only a shell output candidate for its turn. The Host later accepts it only
        // when the existing workspaceChanges snapshot proves a file changed in that same turn. No command-string parsing.
        out.push({ sessionId, timestamp: Math.max(time, call.timestamp ?? 0), seq: ev.seq, kind: 'shell-turn', path: undefined, turn: d.turn, callId });
        continue;
      }
      if (call.name === 'apply_patch') {
        const text = contentText(d.message.content);
        const stopped = d.meta?.stopped === true || /^Patch stopped/u.test(text);
        for (const m of patchResultEvidence(call, text, stopped, cwd ?? '', time)) {
          out.push({ sessionId, seq: ev.seq, ...m, callId, turn: d.turn ?? call.turn });
        }
        continue;
      }
      for (const m of completedMutation(call, d, cwd ?? opts.cwd, time)) {
        out.push({ sessionId, seq: ev.seq, ...m, callId, turn: d.turn, timestamp: Math.max(time, call.timestamp ?? 0) });
      }
      continue;
    }
    if (ev.type === 'workspace/changes') {
      if (typeof opts.summary === 'function') {
        const s = opts.summary(sessionId, d.turn, ev.seq);
        if (s && typeof s === 'object') {
          for (const f of Array.isArray(s.files) ? s.files : []) {
            const p = f.path && path.isAbsolute(f.path) ? path.normalize(f.path) : resolveFrom(s.cwd ?? cwd, f.path);
            if (!p) continue;
            out.push({ sessionId, timestamp: time, seq: ev.seq, kind: 'workspace', path: p, turn: d.turn, display: f.display, added: f.added, deleted: f.deleted, binary: f.binary === true });
          }
        }
      }
    }
  }
  for (const plan of plans.values()) out.push(plan);
  for (const e of out) {
    if (!e.path || ['delivery', 'user', 'attachment', 'workspace', 'plan'].includes(e.kind)) continue;
    // If this turn used the explicit deliverables channel, that list is authoritative; a path
    // incidentally linked in the final explanation must not turn helper scripts into outputs.
    if (e.turn !== undefined && explicitDeliveryTurns.has(e.turn)) continue;
    const finalText = assistantTextByTurn.get(e.turn ?? 'final');
    if (!finalText) continue;
    const haystack = finalText.replace(/\\/gu, '/').toLowerCase();
    const pathNeedle = e.path.replace(/\\/gu, '/').toLowerCase();
    if (pathNeedle && haystack.includes(pathNeedle)) e.delivered = true;
  }
  // A completed rename keeps the delivery status of the source in this session.
  // Deleting a file clears that status so a later creation at the same path cannot inherit it.
  const deliveredPaths = new Set();
  return out.flatMap(e => {
    if (!e.path || ['plan', 'user', 'attachment', 'workspace'].includes(e.kind)) return [e];
    const key = keyOf(e.path);
    if (e.kind === 'delivery') {
      deliveredPaths.add(key);
      return [e];
    }
    if (e.kind === 'delete') {
      deliveredPaths.delete(key);
      return [e];
    }
    if (e.kind === 'move') {
      const source = keyOf(e.originPath);
      const delivered = deliveredPaths.delete(source) || e.delivered === true;
      if (delivered) deliveredPaths.add(key);
      else deliveredPaths.delete(key);
      if (source === key) return [{ ...e, kind: 'update', delivered }];
      return [{ ...e, kind: 'delete', path: e.originPath, delivered: false }, { ...e, kind: 'update', delivered }];
    }
    if (e.delivered === true) deliveredPaths.add(key);
    return [e];
  });
}

export { AI_MUTATION_TOOLS };
