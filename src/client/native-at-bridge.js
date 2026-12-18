// Version-pinned adapter for DSH 0.3.0-rc.2's per-session InputTriggerController.
// The native composer feeds this tracker once per editor revision. That input is
// the only reliable source of both the chip-aware caret and all native @ sources
// (ui-reference, ui-plugin-manager and optional profile extensions). Passing a
// rewritten draft would also disturb slash queries, so we observe the untouched
// call and close only native menus whose hit is an @ token. Slash menus pass.

/** One installed wrapper per native controller, with activation-owned observers. */
const guardsByController = new WeakMap();

/**
 * @param {object} native InputTriggerController instance for one session.
 * @param {(draft:string, caret:number, guard:any, draftRev:number)=>void} onTrack
 *        Observer for the plugin's own state machine (runs before native tracking).
 * @returns {() => void} idempotent disposer for this activation only.
 */
export function guardNativeAt(native, onTrack) {
  if (!native || typeof native.track !== 'function') return () => {};
  let entry = guardsByController.get(native);
  if (!entry) {
    entry = { original: native.track, guards: [], installed: undefined };
    guardsByController.set(native, entry);
  }
  const isAtMenuOpen = () => {
    try { return native.menu?.getSnapshot?.()?.hit?.trigger === '@'; } catch { return false; }
  };
  // An observer entry is unique for its activation. The installed wrapper reads the current stack,
  // so an old disposer cannot restore an obsolete wrapper or remove a hot-reloaded successor.
  entry.guards.push(onTrack);
  if (isAtMenuOpen()) {
    try { native.dismiss?.(); } catch { /* session changed during activation */ }
  }
  const install = () => {
    const { guards } = entry;
    if (guards.length === 0) { native.track = entry.original; return; }
    const wrapped = function guardedNativeTrack(draft, caret, guard, draftRev) {
      for (const observe of [...guards]) {
        try { observe?.(draft, caret, guard, draftRev); } catch (error) {
          // UI state must never break the native composer (slash commands, recall, submit). Log only.
          console.warn('[output-reference] track observer failed', error);
        }
      }
      const result = entry.original.call(this, draft, caret, guard, draftRev);
      // The controller opens synchronously (and starts a candidate fetch), so close
      // it before returning to React in the same event turn. dismiss() aborts the
      // fetch; it does not touch the draft. All @ sources are covered together.
      if (isAtMenuOpen()) {
        try { native.dismiss?.(); } catch { /* session disposed itself mid-track */ }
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
      // If disposal happens after another feature wrapped this method, leave that wrapper in place.
      if (native.track === entry.installed) native.track = entry.original;
      guardsByController.delete(native);
    } else {
      install();
    }
  };
  dispose.isActive = () => active && entry.guards.includes(onTrack) && native.track === entry.installed;
  return dispose;
}
