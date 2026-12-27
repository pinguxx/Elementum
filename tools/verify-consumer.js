#!/usr/bin/env node
/**
 * External Consumer Tarball Verification for @wcomp/elementum
 * Packs the real npm artifact (.tgz), installs it into a clean external temp
 * directory outside this repository, and verifies:
 *   1. All package.json subpath exports (ESM resolution + runtime execution)
 *   2. Pure-Node DSD SSR from installed package
 *   3. AG-UI and Behaviors subpath imports
 *   4. Strict TypeScript compilation (`tsc --noEmit --strict`) against installed `index.d.ts`
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const tscBin = path.join(rootDir, 'node_modules', '.bin', process.platform === 'win32' ? 'tsc.cmd' : 'tsc');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'elementum-consumer-'));
console.log(`📦 External Consumer Verification in ${tmpDir}`);

try {
  // 1. Pack actual tarball
  const packOut = execFileSync(npmCmd, ['pack', '--pack-destination', tmpDir], {
    cwd: rootDir,
    encoding: 'utf8',
    shell: process.platform === 'win32',
  }).trim();
  const tgzName = packOut.split(/\r?\n/).pop().trim();
  const tgzPath = path.join(tmpDir, tgzName);
  if (!fs.existsSync(tgzPath)) {
    throw new Error(`Expected tarball not found: ${tgzPath}`);
  }
  console.log(`✔ Packed ${tgzName}`);

  // 2. Create clean external consumer app
  const consumerDir = path.join(tmpDir, 'app');
  fs.mkdirSync(consumerDir, { recursive: true });
  fs.writeFileSync(
    path.join(consumerDir, 'package.json'),
    JSON.stringify({ name: 'external-consumer-test', private: true, type: 'module' }, null, 2)
  );

  // 3. Install packed tarball (verifies zero runtime dependencies & clean files list)
  execFileSync(npmCmd, ['install', '--no-audit', '--no-fund', tgzPath], {
    cwd: consumerDir,
    stdio: 'pipe',
    shell: process.platform === 'win32',
  });
  console.log('✔ Installed tarball into clean external app');

  // 4. Verify runtime ESM subpath exports
  const esmTestFile = path.join(consumerDir, 'verify-esm.mjs');
  fs.writeFileSync(
    esmTestFile,
    `
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as main from '@wcomp/elementum';
import { signal as subSignal, computed as subComputed, effect as subEffect, batch as subBatch } from '@wcomp/elementum/signal';
import { Elementum as CoreElementum, html as coreHtml, css as coreCss, bindAttr as coreBindAttr, version as coreVersion } from '@wcomp/elementum/core';
import { renderComponentToDSD } from '@wcomp/elementum/ssr';
import { createAgUiStore, applyJsonPatch } from '@wcomp/elementum/ag-ui';
import { createPressBehavior, createRovingFocus, createSelectionBehavior, createReorderBehavior, announce } from '@wcomp/elementum/behaviors';
import { ElButton } from '@wcomp/elementum/components/el-button.js';
import { ElBones } from '@wcomp/elementum/components/el-bones.js';
import { registerBones, clearBones, hasBones } from '@wcomp/elementum/bones';

assert.equal(typeof main.signal, 'function');
assert.equal(typeof main.computed, 'function');
assert.equal(typeof main.effect, 'function');
assert.equal(typeof main.Elementum, 'function');
assert.equal(typeof main.version, 'string');
assert.equal(main.version, main.VERSION);
assert.equal(main.Elementum.version, main.version);
assert.equal(globalThis.elementum?.version, main.version);
assert.equal(subSignal, main.signal);
assert.equal(subComputed, main.computed);
assert.equal(subEffect, main.effect);
assert.equal(subBatch, main.batch);
assert.equal(CoreElementum, main.Elementum);
assert.equal(typeof coreHtml, 'function');
assert.equal(typeof coreCss, 'function');
assert.equal(typeof coreBindAttr, 'function');
assert.equal(coreVersion, main.version);
assert.equal(typeof createPressBehavior, 'function');
assert.equal(typeof createRovingFocus, 'function');
assert.equal(typeof createSelectionBehavior, 'function');
assert.equal(typeof createReorderBehavior, 'function');
assert.equal(typeof announce, 'function');

// Pure-Node DSD SSR from installed package
const dsd = renderComponentToDSD('el-button', ElButton, { variant: 'primary' }, 'Click');
assert.ok(dsd.includes('<template shadowrootmode="open">'));
assert.ok(dsd.includes('variant="primary"'));

// Pure-Node Bones registry + DSD SSR
registerBones('consumer-card', { w: 320, h: 120, bones: [[5, 16, 40, 20, 4]] });
assert.equal(hasBones('consumer-card'), true);
const bonesDsd = renderComponentToDSD('el-bones', ElBones, { name: 'consumer-card', loading: true });
assert.ok(bonesDsd.includes('class="bone"'));
assert.ok(bonesDsd.includes('min-height:120px;'));
clearBones('consumer-card');

// AG-UI store from installed package
const store = createAgUiStore({ count: 1 });
store.dispatch({ type: 'STATE_DELTA', delta: [{ op: 'replace', path: '/count', value: 42 }] });
assert.equal(store.state.value.count, 42);
assert.equal(applyJsonPatch({ a: 1 }, [{ op: 'replace', path: '/a', value: 2 }]).a, 2);

// Verify tokens.css & custom-elements.json are resolvable
const tokensPath = fileURLToPath(import.meta.resolve('@wcomp/elementum/tokens.css'));
const cemPath = fileURLToPath(import.meta.resolve('@wcomp/elementum/custom-elements.json'));
assert.ok(fs.readFileSync(tokensPath, 'utf8').includes('--el-color-primary'));
const cem = JSON.parse(fs.readFileSync(cemPath, 'utf8'));
assert.ok(cem.modules.length >= 70);

console.log('✔ All 10 ESM subpath exports & pure-Node SSR/Bones/AG-UI/Behaviors verified');
`
  );
  execFileSync(process.execPath, [esmTestFile], { cwd: consumerDir, stdio: 'inherit' });

  // 4b. Verify installed CLI (`elementum check`) & MCP server (`size-budget.json` included in tarball, #29)
  fs.writeFileSync(
    path.join(consumerDir, 'index.html'),
    '<!doctype html><html><body><el-button variant="primary">Launch</el-button></body></html>\n',
    'utf8'
  );
  const cliBin = path.join(consumerDir, 'node_modules', '@wcomp', 'elementum', 'bin', 'elementum.js');
  const checkJson = execFileSync(process.execPath, [cliBin, 'check', 'index.html', '--json'], {
    cwd: consumerDir,
    encoding: 'utf8',
  });
  const checkReport = JSON.parse(checkJson);
  if (!checkReport.valid || checkReport.totalTagsChecked < 1) {
    throw new Error(`Installed CLI check failed: ${checkJson}`);
  }
  const bonesHelp = execFileSync(process.execPath, [cliBin, 'bones', '--help'], {
    cwd: consumerDir,
    encoding: 'utf8',
  });
  if (!bonesHelp.includes('elementum bones --url=')) {
    throw new Error(`Installed CLI bones --help failed: ${bonesHelp}`);
  }
  const installedBudget = path.join(consumerDir, 'node_modules', '@wcomp', 'elementum', 'size-budget.json');
  if (!fs.existsSync(installedBudget)) {
    throw new Error('size-budget.json missing from installed npm tarball');
  }
  console.log('✔ Installed CLI `elementum check`, `elementum bones --help` & MCP server tarball smoke test passed');

  // 5. Verify strict TypeScript consumer compilation against installed index.d.ts, signal.d.ts & core.d.ts
  const tsFile = path.join(consumerDir, 'verify-types.ts');
  fs.writeFileSync(
    tsFile,
    `
import {
  Elementum,
  version,
  VERSION,
  signal,
  computed,
  ElButton,
  createAgUiStore,
  createPressBehavior,
  createSelectionBehavior,
  renderComponentToDSD,
} from '@wcomp/elementum';
import { signal as subSignal, computed as subComputed, batch as subBatch } from '@wcomp/elementum/signal';
import { Elementum as CoreElementum, html as coreHtml, css as coreCss, bindText } from '@wcomp/elementum/core';

const ver: string = version;
const verUpper: string = VERSION;
const clsVer: string = Elementum.version;
const globalVer: string | undefined = globalThis.elementum?.version;
void [ver, verUpper, clsVer, globalVer];

const count = signal<number>(1);
const subCount = subSignal<number>(2);
const doubled = computed(() => count.value * 2);
const subDoubled = subComputed(() => subCount.value * 2);
subBatch(() => { subCount.value = 3; });
void [CoreElementum, coreHtml, coreCss, bindText, subDoubled];
const btn = document.createElement('el-button');
const typedBtn: ElButton = btn;
void typedBtn;
void doubled;

const store = createAgUiStore({ progress: 0 });
store.dispatch({ type: 'RUN_STARTED', runId: 'r1' });

const sel = createSelectionBehavior({ mode: 'multiple', getKeys: () => ['a', 'b'] });
sel.selectAll();

const cleanup = createPressBehavior(btn);
cleanup();

const htmlOut: string = renderComponentToDSD('el-button', ElButton, { variant: 'primary' }, 'Hi');
void htmlOut;
`
  );
  fs.writeFileSync(
    path.join(consumerDir, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          target: 'ES2022',
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          lib: ['ES2022', 'DOM'],
          strict: true,
          noEmit: true,
          skipLibCheck: true,
        },
        include: ['verify-types.ts'],
      },
      null,
      2
    )
  );
  execFileSync(tscBin, ['-p', path.join(consumerDir, 'tsconfig.json')], {
    cwd: consumerDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  console.log('✔ Strict TypeScript consumer compilation passed (0 errors)');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
