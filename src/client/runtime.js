export const NS = 'dsh-output-reference';
export const inject = ['slots', 'sessions', 'locale', 'uiSession', 'inputTriggers'];
const css = __OUTPUT_REFERENCE_CSS__;

/** Read the active composer input for this session through the native facade. */
function composer(sessionId, ctx) {
  const binding = ctx.sessions?.binding?.(sessionId);
  if (!binding) return undefined;
  try { return ctx.get('conversation')?.input?.for(binding.ctx); } catch { return undefined; }
}

/**
 * Capture-phase keyboard routing plus the one input-coordinate adapter.
 *
 * Native trigger tracking receives the editor's detect projection (each existing chip is one U+FFFC) and the real
 * editor caret. Our caller-visible InputState.draft is clipboard text instead, so DOM/offset reconstruction drifts
 * after the first chip. We therefore tee the native tracker's arguments into our controller and never guess offsets.
 * The wrapper forwards unchanged to the installed tracker. It is disposed when the session or plugin is released.
 */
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
    try { native = ctx.get('inputTriggers')?.sessionOf?.(binding.ctx); } catch { native = undefined; }
    const stillConnected = restoreTracker && guardedNative === native && (restoreTracker.isActive ? restoreTracker.isActive() : true);
    if (stillConnected) return;
    if (restoreTracker) { try { restoreTracker(); } catch { /* old controller already disposed */ } restoreTracker = undefined; guardedNative = undefined; }
    if (!native || typeof native.track !== 'function') return;
    // DSH ships several native @ sources (ui-reference, ui-plugin-manager, plus optional
    // profile sources). Muting one source is not ownership; guard the shared tracker
    // entry so all native @ candidate menus are aborted in the same input event.
    guardedNative = native;
    restoreTracker = guardNativeAt(native, (draft, caret, guard, draftRev) => {
      if (disposed || composing) return;
      try {
        controller.track({ sessionId, draft, caret, rev: draftRev, tier: guard?.tier === 'claimed' || guard?.tier === 'frozen' ? guard.tier : 'plain' });
      } catch (error) { console.warn('[output-reference] tracker update failed', error); }
    });
  };
  const onKey = (ev) => {
    if (ev.isComposing || ev.keyCode === 229) return;
    const target = ev.target;
    const onPicker = Boolean(target?.closest?.('[data-dsh-output-picker]'));
    if (!editor || !(target === editor || editor.contains(target) || onPicker)) return; // never steal keys from another control
    // Lexical/DSH registers its composer handlers before plugins do. An element-level listener is therefore too late:
    // intercept at window capture, using stopImmediatePropagation so native Enter cannot also queue/submit the draft.
    // controller.key returns true only for gestures our open picker actually owns; every other key passes untouched.
    if (controller.key(sessionId, ev)) ev.stopImmediatePropagation();
  };
  const onCompStart = () => { composing = true; controller.setComposing(true); };
  const onCompEnd = () => { composing = false; controller.setComposing(false); };
  window.addEventListener('keydown', onKey, true);
  const attach = () => {
    if (disposed) return;
    const cards = [...document.querySelectorAll('[data-composer-card]')];
    const card = cards.find(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) ?? cards[0];
    const el = card?.querySelector('[contenteditable="true"]') ?? card?.querySelector('textarea');
    if (el && el !== editor) {
      detachDom();
      editor = el;
      el.addEventListener('compositionstart', onCompStart, true);
      el.addEventListener('compositionend', onCompEnd, true);
    }
    connectTracker();
  };
  const detachDom = () => {
    if (!editor) return;
    editor.removeEventListener('compositionstart', onCompStart, true);
    editor.removeEventListener('compositionend', onCompEnd, true);
    editor = undefined;
  };
  const timer = setInterval(attach, 350);
  attach();
  return () => { disposed = true; clearInterval(timer); window.removeEventListener('keydown', onKey, true); detachDom(); restoreTracker?.(); };
}

export function apply(ctx) {
  const controller = new PickerController({
    transport: api,
    validate: async (sessionId, tab, row, signal) => {
      if (tab !== 'file') return true;
      if (row.kind === 'plan') return true;
      // Direct, optional service lookup avoids the Remote carrier's guarded property access.
      const files = ctx.get('remote:workspaceFiles');
      if (typeof files?.stat !== 'function') return true;
      const r = await files.stat(sessionId, { path: row.path }, signal);
      return !(r && r.ok === false && r.error?.code === 'workspace-file/not-found');
    },
    insertReference: (sessionId, insert, span) => {
      const input = composer(sessionId, ctx);
      if (!input?.insertReference) return false;
      return input.insertReference(insert, span) === true;
    },
  });
  controller.focusComposer = (sessionId) => { try { composer(sessionId, ctx)?.focus?.(); } catch { /* composer was closed */ } };
  controller.english = preferredEnglish(ctx);
  // The slot's inject callback runs when a composer mounts. Bind only its own session; release the previous binding
  // when navigating so another conversation never feeds this menu and its draft is never touched.
  let current;
  let pendingSessionId;
  let retryTimer;
  const releaseBinding = () => { current?.dispose(); current = undefined; };
  const tryBind = () => {
    retryTimer = undefined;
    if (!pendingSessionId || current?.sessionId === pendingSessionId) return;
    if (!ctx.sessions.binding(pendingSessionId)) {
      // On a cold app start the overlay slot can mount just before its session scope is retained.
      // Keep trying briefly rather than giving up ownership for the whole session.
      retryTimer = setTimeout(tryBind, 250);
      return;
    }
    releaseBinding();
    controller.sessionId = undefined;
    controller.dismissGui();
    current = { sessionId: pendingSessionId, dispose: bindComposer(pendingSessionId, controller, ctx) };
  };
  const bindSession = (sessionId) => {
    if (typeof sessionId !== 'string') return;
    if (current?.sessionId === sessionId) return;
    if (pendingSessionId !== sessionId) {
      pendingSessionId = sessionId;
      releaseBinding();
      controller.sessionId = undefined;
      controller.dismissGui();
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = undefined; }
    }
    if (!retryTimer) {
      if (ctx.sessions.binding(sessionId)) tryBind();
      else retryTimer = setTimeout(tryBind, 250);
    }
  };
  // A session switch can reuse the overlay component without rerunning its inject callback, and
  // DSH can replace a retained session's InputTriggerController. Watch the active session and
  // let bindComposer's attach loop verify the actual controller, so native @ can never win after navigation.
  const syncActiveSession = () => {
    let id;
    try { id = ctx.get('uiSession')?.current?.getSnapshot?.()?.key; } catch { id = undefined; }
    if (id) bindSession(id);
  };
  ctx.effect(() => {
    let unsubscribe;
    try { unsubscribe = ctx.get('uiSession')?.current?.subscribe?.(syncActiveSession); } catch { unsubscribe = undefined; }
    syncActiveSession();
    const timer = setInterval(syncActiveSession, 500);
    return () => { clearInterval(timer); try { unsubscribe?.(); } catch { /* service is already disposed */ } };
  }, 'output-reference active session watcher');
  ctx.effect(() => {
    const style = document.createElement('style');
    style.dataset.plugin = '@yzen07/dsh-pop-up';
    style.textContent = css;
    document.head.appendChild(style);
    return () => { style.remove(); if (retryTimer) { clearTimeout(retryTimer); retryTimer = undefined; } pendingSessionId = undefined; releaseBinding(); };
  }, 'output-reference bridge');
  ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
    name: 'conversation.input.overlay', id: 'output-reference-picker', order: 10,
    inject: sessionId => { bindSession(sessionId); return { controller }; },
  }, Picker));
  ctx.effect(() => () => { controller.dismissGui(); controller.dispose(); controller.sessionId = undefined; }, 'output-reference controller teardown');
  // Plugin chips are serialized through this codec-only source on the shared trigger registry. It does not add
  // an @ menu source or change native candidates: it only resolves submitted chip payloads. inputTriggers is in
  // `inject`, so this registration runs after the service is active.
  const triggers = ctx.get('inputTriggers');
  if (triggers?.registerSource) {
    const reg = triggers.registerSource({
      trigger: '/', name: 'output-plugin', order: 1000, showGroupTitle: false,
      candidates: async (_session, { signal }) => { signal.throwIfAborted?.(); return []; },
      onPick: () => undefined,
      openReference: () => false,
      codec: {
        clipboardText: ref => pluginCodecClipboardText(ref),
        serialize: ref => pluginCodecSerialize(ref),
      },
    });
    ctx.effect(() => reg, 'output-reference plugin chip codec');
    const planReg = triggers.registerSource({
      trigger: '/', name: 'output-plan', order: 1001, showGroupTitle: false,
      candidates: async (_session, { signal }) => { signal.throwIfAborted?.(); return []; },
      onPick: () => undefined,
      openReference: () => false,
      codec: {
        clipboardText: ref => decodePlanReference(ref) ? `@plan:${encodeURIComponent(decodePlanReference(ref).callId)}` : ref,
        serialize: ref => planCodecSerialize(ref),
      },
    });
    ctx.effect(() => planReg, 'output-reference plan chip codec');
  } else {
    console.warn('[output-reference] inputTriggers service is unavailable; plugin/plan reference codecs were not registered');
  }
}

function preferredEnglish(ctx) {
  try {
    const locale = ctx.locale.getSnapshot?.();
    const active = locale?.active ?? locale?.id ?? locale?.locale ?? locale?.current;
    if (typeof active === 'string') return active.toLowerCase().startsWith('en');
  } catch { /* use the browser language */ }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en');
}
