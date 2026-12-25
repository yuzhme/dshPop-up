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
    'PickerController', 'api', 'guardNativeAt',
    'decodePluginReference', 'pluginCodecSerialize', 'pluginCodecClipboardText', 'decodePlanReference', 'planCodecSerialize',
    '__OUTPUT_REFERENCE_CSS__', 'window', 'document', 'navigator',
    'setTimeout', 'setInterval', 'clearInterval',
    `${runtimeSource}\nreturn { NS, inject, apply };`,
  );
  return factory(
    class PickerControllerStub {
      constructor() { this.english = false; }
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

function makeContext(triggers) {
  const effects = [];
  const ctx = {
    slots: {
      inject: () => () => {},
      register: () => () => {},
    },
    locale: { getSnapshot: () => ({ active: 'zh-CN' }) },
    get(name) {
      if (name === 'inputTriggers') return triggers;
      return undefined;
    },
    effect(callback) {
      const dispose = callback();
      effects.push(dispose);
      return () => { if (typeof dispose === 'function') dispose(); };
    },
  };
  return { ctx, effects };
}

test('the client plugin declares inputTriggers as a Cordis service dependency', () => {
  const runtime = loadRuntime();
  assert.ok(runtime.inject.includes('inputTriggers'));
  assert.ok(runtime.inject.includes('uiSession'));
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
