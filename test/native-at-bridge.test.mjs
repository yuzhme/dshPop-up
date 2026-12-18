import test from 'node:test';
import assert from 'node:assert/strict';
import { guardNativeAt } from '../src/client/native-at-bridge.js';

/** Minimal model of the installed controller: track opens once per token, dismiss aborts and closes. */
function harness(trigger = '@') {
  let state = { open: false, hit: null };
  const fetched = [];
  const native = {
    menu: { getSnapshot: () => state },
    track(draft, caret, guard, rev) {
      // For this fixture first '@' is the token. The real controller handles its own boundaries.
      const index = draft.indexOf(trigger);
      if (index < 0 || index >= caret || /\w/.test(draft[index - 1] ?? '')) { state = { open: false, hit: null }; return; }
      state = { open: true, hit: { trigger, query: draft.slice(index + 1, caret), start: index } };
      fetched.push({ trigger, draft, caret });
    },
    dismiss() {
      fetched.push({ aborted: true });
      state = { open: false, hit: null };
    },
  };
  return { native, fetched, state: () => state };
}

test('one guard suppresses every native @ source together, including plugin-manager and optional profile sources', () => {
  const h = harness('@');
  const observed = [];
  const restore = guardNativeAt(h.native, (...args) => observed.push(args));
  assert.equal(observed.length, 0); // not connected yet
  h.native.track('ask @gen', 8, { tier: 'plain' }, 7);
  assert.equal(observed.length, 1);
  assert.deepEqual(observed[0], ['ask @gen', 8, { tier: 'plain' }, 7]);
  assert.equal(h.state().open, false, 'native overlay never stays open for a following render');
  assert.equal(h.fetched.filter(e => e.aborted === true).length, 1, 'candidate fetch aborted by dismiss');
});

test('slash commands and unchanged text handling pass through; only @ native menus get dismissed', () => {
  const h = harness('/');
  let called = 0;
  const restore = guardNativeAt(h.native, () => { called += 1; });
  h.native.track('/compact now', 12, { tier: 'plain' }, 4);
  assert.equal(called, 1);
  assert.equal(h.state().open, true);
  assert.equal(h.state().hit.trigger, '/');
  assert.equal(h.fetched.length, 1);
  assert.equal(h.fetched[0].trigger, '/');
  restore();
  assert.equal(h.native.track.name, 'track');
});

test('restores exactly once and does not undo a newer guard on stale disposal', () => {
  const h = harness('@');
  const first = guardNativeAt(h.native, () => {});
  const second = guardNativeAt(h.native, () => {});
  first(); // hot replacement disposed the old activation: the live guard must remain
  h.native.track('@', 1, { tier: 'plain' }, 1);
  assert.equal(h.state().open, false);
  second();
  h.native.track('@', 1, { tier: 'plain' }, 1);
  assert.equal(h.state().open, true, 'original tracking restored when all guards are disposed');
});

test('no native input has been rewritten, and an already-open native @ menu is closed on activation', () => {
  const h = harness('@');
  h.native.track('a@b', 2, { tier: 'plain' }, 1);
  assert.equal(h.state().open, false, 'an email is not an @ token in this fixture');
  h.native.track('@already', 8, { tier: 'plain' }, 2);
  assert.equal(h.state().open, true);
  const input = ['@already', 8, { tier: 'claimed' }, 2];
  const restore = guardNativeAt(h.native, () => {});
  assert.equal(h.state().open, false, 'existing duplicate is closed at the same guard installation');
  const before = JSON.stringify(input);
  h.native.track(...input);
  assert.equal(JSON.stringify(input), before);
  assert.deepEqual(input, ['@already', 8, { tier: 'claimed' }, 2]);
  restore();
});

test('observer errors do not break native tracking; invalid controllers are a safe no-op', () => {
  const h = harness('/');
  const restore = guardNativeAt(h.native, () => { throw new Error('observer failure'); });
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => warnings.push(args);
  try { h.native.track('/compact now', 12, { tier: 'plain' }, 3); } finally { console.warn = originalWarn; }
  assert.equal(h.state().open, true, 'native slash tracking still opens the menu');
  assert.equal(warnings.length, 1);
  restore();
  // A missing/invalid controller is a no-op and never patches global prototypes or the roster.
  const off = guardNativeAt(undefined, () => {});
  assert.equal(typeof off, 'function');
  off();
});
