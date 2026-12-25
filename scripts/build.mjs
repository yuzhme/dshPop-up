// Build the browser half into a single DSH module-loader factory. React and the shared UI primitive module
// come from the running browser module table. CSS is a string owned by the plugin's client lifetime.
import { build } from 'esbuild';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'lib');
const temporary = path.join(out, 'client.entry.jsx');
await mkdir(out, { recursive: true });
const css = await readFile(path.join(root, 'src/client/Picker.css'), 'utf8');
// The entry is generated in lib only; sources remain separate and reviewable.
await writeFile(temporary, [
  'import React from "react";',
  'import { Picker } from "../src/client/Picker.jsx";',
  'import { PickerController, decodePluginReference, pluginCodecSerialize, pluginCodecClipboardText, decodePlanReference, planCodecSerialize } from "../src/client/controller.js";',
  'import * as api from "../src/client/api.js";',
  'import { guardNativeAt } from "../src/client/native-at-bridge.js";',
  await import('node:fs/promises').then(m => m.readFile(path.join(root, 'src/client/runtime.js'), 'utf8')),
].join('\n'), 'utf8');
try {
  const result = await build({
    entryPoints: [temporary],
    bundle: true,
    write: false,
    platform: 'browser',
    format: 'iife',
    target: 'es2022',
    absWorkingDir: root,
    jsx: 'automatic',
    globalName: '__OutputReferenceBundle',
    banner: { js: 'const __hostRequire = name => require(name);' },
    plugins: [{
      name: 'host-modules',
      setup(b) {
        const modules = ['react', 'react/jsx-runtime', 'react-dom', '@deepseek-ai/dsh-client-ui-primitives/client'];
        for (const id of modules) {
          const pattern = new RegExp('^' + id.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&') + '$');
          b.onResolve({ filter: pattern }, () => ({ path: id, namespace: 'host-module' }));
          b.onLoad({ filter: /.*/, namespace: 'host-module' }, args => {
            if (args.path === 'react/jsx-runtime') return { contents: 'const r = __hostRequire("react"); module.exports = { Fragment: r.Fragment, jsx: r.createElement, jsxs: r.createElement };', loader: 'js' };
            return { contents: `module.exports = __hostRequire(${JSON.stringify(args.path)});`, loader: 'js' };
          });
        }
      },
    }],
    minify: false,
    legalComments: 'none',
    logLevel: 'warning',
  });
  let body = result.outputFiles[0].text;
  body = body.replaceAll('__CSS_HERE__', '/* css installed by the entry */');
  body = body.replaceAll('__OUTPUT_REFERENCE_CSS__', JSON.stringify(css));
  const wrapped = [
    'window.__ModuleLoader__.load({',
    "  id: '@yzen07/dsh-pop-up',",
    '  factory(require) {',
    '    const module = { exports: {} };',
    '    (function(module, exports) {',
    body,
    '    module.exports = __OutputReferenceBundle;',
    '    })(module, module.exports);',
    '    return module.exports;',
    '  },',
    '});',
    '',
  ].join('\n');
  await writeFile(path.join(out, 'client.js'), wrapped, 'utf8');
  await writeFile(path.join(out, 'picker.css'), css, 'utf8');
  console.log(`built lib/client.js (${Buffer.byteLength(wrapped)} bytes)`);
} finally {
  await rm(temporary, { force: true });
}
