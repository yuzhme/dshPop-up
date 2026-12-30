import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  decodePluginReference,
  pluginCodecSerialize,
  pluginCodecClipboardText,
  decodePlanReference,
  planCodecSerialize,
} from '../src/client/controller.js';

const runtimeSource = readFileSync(new URL('../src/client/runtime.js', import.meta.url), 'utf8')
  .replace(/^export /gm, '');

/** Evaluate the client runtime with the host imports it receives from the build entry. */
function loadRuntime() {
  const document = {
    createElement: () => ({ dataset: {}, textContent: '', remove() {} }),
    head: { appendChild() {} },
  };
  const window = { addEventListener() {}, removeEventListener() {} };
  const factory = new Function(
    'Picker', 'PickerController', 'api', 'guardNativeAt',
    'decodePluginReference', 'pluginCodecSerialize', 'pluginCodecClipboardText', 'decodePlanReference', 'planCodecSerialize',
    '__OUTPUT_REFERENCE_CSS__', 'window', 'document', 'navigator',
    'setTimeout', 'setInterval', 'clearInterval',
    `${runtimeSource}\nreturn { NS, inject, apply };`,
  );
  return factory(
    () => null,
    class PickerControllerStub {
      constructor({ validate }) { this.english = false; this.validate = validate; }
      dismissGui() {}
      dispose() {}
    },
    {},
    () => () => {},
    decodePluginReference,
    pluginCodecSerialize,
    pluginCodecClipboardText,
    decodePlanReference,
    planCodecSerialize,
    '',
    window,
    document,
    { language: 'zh-CN' },
    () => 0,
    () => 0,
    () => {},
  );
}

function makeContext(triggers, services = {}) {
  const effects = [];
  let controller;
  const ctx = {
    slots: {
      inject: (_name, register) => register(),
      register: (slot) => { ({ controller } = slot.inject()); return () => {}; },
    },
    locale: { getSnapshot: () => ({ active: 'zh-CN' }) },
    get(name) {
      if (name === 'inputTriggers') return triggers;
      return services[name];
    },
    effect(callback) {
      const dispose = callback();
      effects.push(dispose);
      return () => { if (typeof dispose === 'function') dispose(); };
    },
  };
  return { ctx, effects, get controller() { return controller; } };
}

test('the client plugin declares inputTriggers as a Cordis service dependency', () => {
  const runtime = loadRuntime();
  assert.ok(runtime.inject.includes('inputTriggers'));
  assert.ok(runtime.inject.includes('uiSession'));
});

test('file validation uses the DSH 0.4 namespace and location object', async () => {
  const row = { path: 'C:/test/report.md' };
  const signal = new AbortController().signal;
  const triggers = { registerSource: () => () => {} };
  let response;
  const calls = [];
  const fixture = makeContext(triggers, {
    get remote() { throw new Error('carrier property must not be accessed'); },
    'remote:workspaceFiles': { stat(...args) { calls.push(args); return response; } },
  });
  loadRuntime().apply(fixture.ctx);
  const { validate } = fixture.controller;
  assert.equal(await validate('s1', 'file', { kind: 'plan' }, signal), true);
  assert.equal(await validate('s1', 'session', row, signal), true);
  assert.deepEqual(calls, []);
  for (const [result, expected] of [
    [{ ok: true }, true],
    [{ ok: false, error: { code: 'workspace-file/not-found' } }, false],
    [{ ok: false, error: { code: 'workspace-file/host-not-authorized' } }, true],
  ]) {
    response = result;
    assert.equal(await validate('s1', 'file', row, signal), expected);
    assert.deepEqual(calls.pop(), ['s1', { path: row.path }, signal]);
  }
  const unavailable = makeContext(triggers, {
    get ['remote.workspaceFiles']() { throw new Error('legacy namespace must not be accessed'); },
  });
  loadRuntime().apply(unavailable.ctx);
  assert.equal(await unavailable.controller.validate('s1', 'file', row, signal), true);
});

test('a throwing or aborted stat probe rejects to the controller instead of reporting the file missing', async () => {
  const row = { path: 'C:/test/report.md' };
  let mode = 'abort';
  const calls = [];
  const fixture = makeContext({ registerSource: () => () => {} }, {
    'remote:workspaceFiles': {
      stat(sessionId, location, signal) {
        calls.push([sessionId, location]);
        if (mode === 'throw') return Promise.reject(new Error('transient RPC failure'));
        return new Promise((_, reject) => {
          if (signal.aborted) return reject(signal.reason);
          signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        });
      },
    },
  });
  loadRuntime().apply(fixture.ctx);
  const { validate } = fixture.controller;
  await assert.rejects(() => validate('s1', 'file', row, AbortSignal.timeout(20)), (error) => error?.name === 'TimeoutError');
  assert.deepEqual(calls.pop(), ['s1', { path: row.path }]);
  mode = 'throw';
  await assert.rejects(() => validate('s1', 'file', row, new AbortController().signal), /transient RPC failure/);
});

test('apply registers both plugin and plan codec sources once inputTriggers is available', async () => {
  const runtime = loadRuntime();
  const registered = [];
  const triggers = {
    registerSource(source) {
      registered.push(source);
      return () => {};
    },
  };
  const { ctx } = makeContext(triggers);

  runtime.apply(ctx);

  assert.deepEqual(registered.map(source => source.name), ['output-plugin', 'output-plan']);
  for (const source of registered) {
    assert.equal(source.trigger, '/');
    assert.equal(typeof source.codec?.serialize, 'function');
    assert.equal(typeof source.codec?.clipboardText, 'function');
  }
  assert.equal(registered[0].codec.clipboardText('pkg|Title'), '@[Title](dsh-plugin:pkg)');
  assert.equal(await registered[0].codec.serialize('pkg|Title'), '@[Title](dsh-plugin:pkg)');
  assert.equal(registered[0].codec.clipboardText('dshmarket|插件市场'), '@[插件市场](dsh-plugin:dshmarket)');
  assert.equal(await registered[0].codec.serialize('dshmarket|插件市场'), '@[插件市场](dsh-plugin:dshmarket)');
  assert.equal(await registered[0].codec.serialize('pkg|pkg'), '@[pkg](dsh-plugin:pkg)');
  assert.equal(await registered[0].codec.serialize('pkg|a]b'), '@[a\\]b](dsh-plugin:pkg)');
  assert.equal(registered[1].codec.clipboardText('s1|c1|Plan'), '@plan:c1');
  assert.equal(await registered[1].codec.serialize('s1|c1|Plan'), '@plan:c1 Plan');
});

test('a missing inputTriggers service warns instead of silently skipping the codec registration', () => {
  const runtime = loadRuntime();
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  try {
    const { ctx } = makeContext(undefined);
    runtime.apply(ctx);
  } finally {
    console.warn = originalWarn;
  }
  assert.ok(warnings.some(line => line.includes('inputTriggers') && line.includes('not registered')));
});
