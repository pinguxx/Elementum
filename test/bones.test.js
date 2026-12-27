import '../test-helpers/setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  registerBones,
  getBones,
  hasBones,
  clearBones,
  subscribeBones,
  selectBoneSnapshot,
  extractBonesFromElement,
  formatBoneStyle,
} from '../src/bones.js';
import { ElBones } from '../src/components/el-bones.js';
import '../src/components/el-avatar.js';
import '../src/components/el-button.js';
import '../src/components/el-card.js';
import { renderComponentToDSD } from '../src/ssr.js';
import {
  parseBonesArgs,
  hashBoneDefinition,
  writeBonesArtifacts,
  runBonesCli,
  captureBonesFromUrl,
} from '../bin/bones-cli.js';

function stubRect(el, rect) {
  el.getBoundingClientRect = () => ({
    left: rect.left ?? 0,
    top: rect.top ?? 0,
    right: (rect.left ?? 0) + (rect.width ?? 0),
    bottom: (rect.top ?? 0) + (rect.height ?? 0),
    width: rect.width ?? 0,
    height: rect.height ?? 0,
    x: rect.left ?? 0,
    y: rect.top ?? 0,
  });
}

test('bones registry: CRUD, batch map, subscriptions, and breakpoint selection', () => {
  clearBones();
  const seen = [];
  const unsub = subscribeBones((name) => seen.push(name));

  // Ignore invalid subscriber gracefully
  const noopUnsub = subscribeBones(null);
  noopUnsub();

  assert.equal(getBones(''), null);
  assert.equal(hasBones(''), false);

  const single = { w: 400, h: 160, bones: [[4, 16, 40, 20, 4]] };
  registerBones('card-a', single);
  assert.equal(hasBones('card-a'), true);
  assert.deepEqual(getBones('card-a'), single);

  const responsive = {
    breakpoints: {
      375: { w: 343, h: 200, bones: [[5, 12, 90, 18, 4]] },
      768: { w: 680, h: 160, bones: [[3, 16, 60, 20, 4]] },
      1280: { w: 960, h: 140, bones: [[2, 16, 40, 22, 6]] },
    },
  };
  registerBones({ 'card-b': responsive });
  assert.equal(hasBones('card-b'), true);

  assert.equal(selectBoneSnapshot(null, 500), null);
  assert.equal(selectBoneSnapshot({}, 500), null);
  assert.equal(selectBoneSnapshot({ breakpoints: {} }, 500), null);
  assert.deepEqual(selectBoneSnapshot(single, 500), single);
  assert.equal(selectBoneSnapshot(responsive, 300).w, 343);
  assert.equal(selectBoneSnapshot(responsive, 500).w, 343);
  assert.equal(selectBoneSnapshot(responsive, 900).w, 680);
  assert.equal(selectBoneSnapshot(responsive, 1400).w, 960);
  assert.equal(selectBoneSnapshot(responsive, 0).w, 960);

  clearBones('card-a');
  assert.equal(hasBones('card-a'), false);
  clearBones('nonexistent');
  clearBones();
  assert.equal(hasBones('card-b'), false);

  unsub();
  registerBones('after-unsub', single);
  assert.ok(seen.includes('card-a'));
  assert.ok(seen.includes('card-b'));
  assert.ok(!seen.includes('after-unsub'));
  clearBones();
});

test('formatBoneStyle sanitizes numbers and handles malformed tuples', () => {
  assert.equal(formatBoneStyle(null), '');
  assert.equal(formatBoneStyle([1, 2]), '');
  assert.equal(
    formatBoneStyle([10, 24, 50, 18, 9999]),
    'left:10%;top:24px;width:50%;height:18px;border-radius:9999px;'
  );
  assert.equal(
    formatBoneStyle([-5, NaN, 40, 16]),
    'left:0%;top:0px;width:40%;height:16px;border-radius:4px;'
  );
  assert.equal(
    formatBoneStyle(['10;background:red', 12, 20, 14, 4]),
    'left:0%;top:12px;width:20%;height:14px;border-radius:4px;'
  );
});

test('extractBonesFromElement handles atomic components, ignores, data-bone, and slots', () => {
  assert.equal(extractBonesFromElement(null), null);

  const root = document.createElement('div');
  stubRect(root, { left: 0, top: 0, width: 0, height: 0 });
  assert.equal(extractBonesFromElement(root), null);

  stubRect(root, { left: 100, top: 50, width: 400, height: 200 });

  const avatar = document.createElement('el-avatar');
  stubRect(avatar, { left: 116, top: 66, width: 40, height: 40 });
  root.appendChild(avatar);

  const ignored = document.createElement('div');
  ignored.setAttribute('data-bone', 'ignore');
  ignored.textContent = 'Skip me';
  stubRect(ignored, { left: 160, top: 66, width: 120, height: 20 });
  root.appendChild(ignored);

  const hidden = document.createElement('div');
  hidden.setAttribute('aria-hidden', 'true');
  hidden.textContent = 'Hidden';
  stubRect(hidden, { left: 160, top: 90, width: 120, height: 20 });
  root.appendChild(hidden);

  const displayNone = document.createElement('div');
  displayNone.style.display = 'none';
  displayNone.textContent = 'None';
  stubRect(displayNone, { left: 160, top: 110, width: 120, height: 20 });
  root.appendChild(displayNone);

  const title = document.createElement('h3');
  title.textContent = 'Hello World';
  stubRect(title, { left: 168, top: 68, width: 180, height: 22 });
  root.appendChild(title);

  // Duplicate overlapping box should be deduplicated
  const dupTitle = document.createElement('p');
  dupTitle.textContent = 'Dup';
  stubRect(dupTitle, { left: 168, top: 68, width: 180, height: 22 });
  root.appendChild(dupTitle);

  const pill = document.createElement('div');
  pill.setAttribute('data-bone', 'pill');
  stubRect(pill, { left: 116, top: 130, width: 80, height: 24 });
  root.appendChild(pill);

  const solid = document.createElement('div');
  solid.setAttribute('data-bone', 'solid');
  stubRect(solid, { left: 210, top: 130, width: 120, height: 24 });
  root.appendChild(solid);

  const btn = document.createElement('el-button');
  stubRect(btn, { left: 116, top: 170, width: 100, height: 36 });
  root.appendChild(btn);

  const img = document.createElement('img');
  stubRect(img, { left: 320, top: 66, width: 64, height: 64 });
  root.appendChild(img);

  const mixed = document.createElement('div');
  mixed.appendChild(document.createTextNode('Label'));
  const badge = document.createElement('el-badge');
  stubRect(badge, { left: 340, top: 170, width: 44, height: 20 });
  mixed.appendChild(badge);
  stubRect(mixed, { left: 260, top: 170, width: 130, height: 24 });
  root.appendChild(mixed);

  const snap = extractBonesFromElement(root, { maxBones: 20, minSize: 4 });
  assert.ok(snap);
  assert.equal(snap.w, 400);
  assert.equal(snap.h, 200);
  assert.ok(snap.bones.length >= 6);

  // Avatar should have circular 9999 radius
  const avatarBone = snap.bones.find((b) => b[3] === 40 && b[4] === 9999);
  assert.ok(avatarBone, 'expected circular bone for el-avatar');

  // Pill should have 9999 radius
  const pillBone = snap.bones.find((b) => b[3] === 24 && b[4] === 9999);
  assert.ok(pillBone, 'expected pill bone for data-bone="pill"');
});

test('el-bones renders registered snapshots in pure-Node Declarative Shadow DOM SSR', () => {
  clearBones();
  registerBones('ssr-card', {
    breakpoints: {
      375: { w: 320, h: 180, bones: [[5, 16, 80, 20, 4]] },
      1280: { w: 480, h: 140, bones: [[4, 16, 40, 20, 4], [4, 48, 70, 14, 4]] },
    },
  });

  const dsd = renderComponentToDSD('el-bones', ElBones, {
    name: 'ssr-card',
    loading: true,
    animation: 'pulse',
  });

  assert.ok(dsd.includes('<template shadowrootmode="open">'));
  assert.ok(dsd.includes('class="bones anim-pulse"'));
  assert.ok(dsd.includes('role="status"'));
  assert.ok(dsd.includes('aria-busy="true"'));
  assert.ok(dsd.includes('min-height:140px;'));
  assert.equal((dsd.match(/class="bone"/g) || []).length, 2);

  clearBones('ssr-card');
});

test('el-bones lifecycle: runtime auto mode, fixture fallback, loading toggle, and cleanup', async () => {
  clearBones();
  const el = document.createElement('el-bones');
  el.setAttribute('auto', '');
  el.setAttribute('loading', '');
  el.setAttribute('min-height', '110px');

  const card = document.createElement('div');
  const heading = document.createElement('h4');
  heading.textContent = 'Card Title';
  stubRect(heading, { left: 16, top: 16, width: 200, height: 24 });
  card.appendChild(heading);
  stubRect(card, { left: 0, top: 0, width: 320, height: 120 });
  stubRect(el, { left: 0, top: 0, width: 320, height: 120 });
  el.appendChild(card);

  document.body.appendChild(el);
  await new Promise((r) => setTimeout(r, 20));

  const status = el.shadowRoot.querySelector('[role="status"]');
  assert.ok(status, 'expected loading status container');

  const snap = el.measureNow();
  assert.ok(snap && snap.bones.length >= 1, 'expected measured bone snapshot');

  // Switch to snapshot mode reactively via registerBones
  el.setAttribute('name', 'live-card');
  registerBones('live-card', { w: 320, h: 150, bones: [[5, 10, 60, 20, 4], [5, 40, 80, 14, 4]] });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(el.shadowRoot.querySelectorAll('.bone').length, 2);
  assert.ok(el.shadowRoot.querySelector('.content.is-hidden'));

  // Toggle loading off -> real content visible, bones removed
  el.removeAttribute('loading');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(el.shadowRoot.querySelector('[role="status"]'), null);
  assert.equal(el.shadowRoot.querySelector('.content.is-hidden'), null);

  el.remove();
  clearBones('live-card');
});

test('bin/bones-cli.js: parseBonesArgs, hashing, caching, dry-run, and runBonesCli', async () => {
  const parsed = parseBonesArgs([
    '--url=http://127.0.0.1:4173',
    '--routes=/,/dashboard',
    '--out=dist/bones',
    '--widths=375,1024',
    '--wait=100',
    '--selector=el-bones[name]',
    '--force',
    '--dry-run',
    '--json',
  ]);
  assert.equal(parsed.url, 'http://127.0.0.1:4173');
  assert.deepEqual(parsed.routes, ['/', '/dashboard']);
  assert.equal(parsed.out, 'dist/bones');
  assert.deepEqual(parsed.widths, [375, 1024]);
  assert.equal(parsed.wait, 100);
  assert.equal(parsed.force, true);
  assert.equal(parsed.dryRun, true);
  assert.equal(parsed.json, true);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'el-bones-cli-'));
  try {
    const sampleMap = {
      'hero-card': {
        breakpoints: {
          375: { w: 343, h: 160, bones: [[4, 16, 80, 20, 4]] },
          1280: { w: 800, h: 140, bones: [[2, 16, 40, 20, 4]] },
        },
      },
    };
    const h1 = hashBoneDefinition(sampleMap['hero-card']);
    assert.equal(h1.length, 16);

    // Dry-run does not create files
    const dryRes = writeBonesArtifacts(tmpDir, sampleMap, { dryRun: true });
    assert.equal(dryRes.written.length, 1);
    assert.equal(fs.existsSync(dryRes.registryPath), false);

    // First write creates .bones.json and pure-ESM registry.js
    const writeRes = writeBonesArtifacts(tmpDir, sampleMap);
    assert.equal(writeRes.written.length, 1);
    assert.equal(writeRes.skipped.length, 0);
    const registrySrc = fs.readFileSync(writeRes.registryPath, 'utf8');
    assert.ok(registrySrc.includes("import { registerBones } from '@wcomp/elementum/bones';"));
    assert.ok(!registrySrc.includes('with { type:'));

    // Second write skips unchanged snapshot via hash
    const cachedRes = writeBonesArtifacts(tmpDir, sampleMap);
    assert.equal(cachedRes.written.length, 0);
    assert.equal(cachedRes.skipped.length, 1);

    // --force rewrites even when hash matches
    const forcedRes = writeBonesArtifacts(tmpDir, sampleMap, { force: true });
    assert.equal(forcedRes.written.length, 1);
    assert.equal(forcedRes.skipped.length, 0);

    // runBonesCli help + missing url + injected capture
    const helpRes = await runBonesCli(['--help']);
    assert.equal(helpRes.help, true);
    await assert.rejects(() => runBonesCli([]), /Missing required --url/);

    const cliRes = await runBonesCli([`--url=http://127.0.0.1:4173`, `--out=${tmpDir}`], {
      capture: async () => sampleMap,
    });
    assert.equal(cliRes.count, 1);

    // Mocked chromium path for captureBonesFromUrl
    await assert.rejects(() => captureBonesFromUrl({}), /Missing required --url/);
    const mockBrowser = {
      async newPage() {
        return {
          async setViewportSize() {},
          async goto() {},
          async waitForTimeout() {},
          async evaluate() {
            return [{ name: 'mock-card', width: 375, snapshot: { w: 375, h: 120, bones: [[5, 10, 50, 16, 4]] } }];
          },
        };
      },
      async close() {},
    };
    const captured = await captureBonesFromUrl({
      url: 'http://127.0.0.1:4173',
      routes: ['/'],
      widths: [375],
      wait: 0,
      chromium: { async launch() { return mockBrowser; } },
    });
    assert.ok(captured['mock-card'].breakpoints['375']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
