#!/usr/bin/env node
/**
 * Reproducible Agent-Operation Runtime Benchmark (@wcomp/elementum/agent)
 *
 * Compares 3 runtime interaction strategies on the same 6-step Project Settings
 * & Workflow Control screen built with Elementum Web Components:
 *   - Arm A: Browser-Tool Baseline (per-step DOM/a11y read + single click/type)
 *   - Arm B: @wcomp/elementum/agent single-step WebMCP (1 snapshot + N act calls)
 *   - Arm C: @wcomp/elementum/agent batch act({ steps }) + data-agent-confirm + undo()
 *
 * Usage:
 *   node benchmarks/agent-runtime/run.js
 *   node benchmarks/agent-runtime/run.js --write
 */

import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import '../../test-helpers/setup.js';

import '../../src/components/el-input.js';
import '../../src/components/el-switch.js';
import '../../src/components/el-checkbox.js';
import '../../src/components/el-dialog.js';
import '../../src/components/el-button.js';
import { snapshot, act, createAgentSession } from '../../src/agent/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WRITE_RESULTS = process.argv.includes('--write');
const RUNS = 5;

function createSettingsScreen() {
  const root = document.createElement('section');
  root.setAttribute('aria-label', 'Project Settings');
  root.innerHTML = `
    <el-input id="proj-name" label="Project Name" value="Apollo"></el-input>
    <el-input id="proj-slug" label="Project Slug" value="apollo-prod"></el-input>
    <el-input id="proj-region" label="Primary Region" value="us-east-1"></el-input>
    <el-switch id="sw-audit" aria-label="Audit Logging"></el-switch>
    <el-switch id="sw-alerts" aria-label="Slack Alerts"></el-switch>
    <el-checkbox id="cb-strict" aria-label="Require MFA"></el-checkbox>
    <el-dialog id="dlg-review" title="Review Changes"></el-dialog>
    <el-button id="btn-save" variant="primary">Save Settings</el-button>
    <el-button id="btn-delete" variant="danger" data-agent-confirm="Delete Twitter Brand Monitor workflow?">Delete Workflow</el-button>
  `;
  document.body.appendChild(root);
  return root;
}

const STEPS = [
  { role: 'textbox', name: 'Project Name', action: 'fill', value: 'Atlas' },
  { role: 'textbox', name: 'Project Slug', action: 'fill', value: 'atlas-prod' },
  { role: 'textbox', name: 'Primary Region', action: 'fill', value: 'eu-west-1' },
  { role: 'switch', name: 'Audit Logging', action: 'toggle' },
  { role: 'switch', name: 'Slack Alerts', action: 'toggle' },
  { role: 'checkbox', name: 'Require MFA', action: 'toggle' },
];

function serializeVerboseDomTree(el) {
  const attrs = {};
  for (const attr of el.attributes || []) attrs[attr.name] = attr.value;
  return {
    tag: el.tagName?.toLowerCase(),
    attrs,
    text: (el.textContent || '').trim().slice(0, 80),
    shadowHtmlLength: el.shadowRoot?.innerHTML?.length || 0,
    children: Array.from(el.children || []).map(serializeVerboseDomTree),
  };
}

function approxTokens(bytes) {
  return Math.ceil(bytes / 4);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function runArmA_BrowserTools() {
  const root = createSettingsScreen();
  let toolCalls = 0;
  let payloadBytes = 0;
  const t0 = performance.now();

  try {
    // Traditional browser-clicking agents re-read the DOM/a11y tree before each interaction
    for (const step of STEPS) {
      toolCalls++;
      payloadBytes += JSON.stringify(serializeVerboseDomTree(root)).length;
      toolCalls++;
      const res = act(root, step);
      payloadBytes += JSON.stringify({ step, ok: res.ok, state: res.state }).length;
    }
    // Plus 1 read + 1 click for Save Settings
    toolCalls++;
    payloadBytes += JSON.stringify(serializeVerboseDomTree(root)).length;
    toolCalls++;
    const saveRes = act(root, { role: 'button', name: 'Save Settings', action: 'click' });
    payloadBytes += JSON.stringify({ ok: saveRes.ok }).length;

    const elapsedMs = performance.now() - t0;
    const verified =
      root.querySelector('#proj-name').getAttribute('value') === 'Atlas' &&
      root.querySelector('#sw-audit').checked.value === true &&
      root.querySelector('#cb-strict').checked.value === true;

    return { toolCalls, payloadBytes, tokens: approxTokens(payloadBytes), elapsedMs, verified };
  } finally {
    root.remove();
  }
}

function runArmB_SingleStepWebMCP() {
  const root = createSettingsScreen();
  let toolCalls = 0;
  let payloadBytes = 0;
  const t0 = performance.now();

  try {
    toolCalls++;
    const snap = snapshot(root);
    payloadBytes += JSON.stringify(snap).length;

    const refByName = new Map(snap.nodes.map((n) => [n.name, n.ref]));
    for (const step of [...STEPS, { role: 'button', name: 'Save Settings', action: 'click' }]) {
      toolCalls++;
      const cmd = { ref: refByName.get(step.name), action: step.action, ...(step.value !== undefined ? { value: step.value } : {}) };
      const res = act(root, cmd);
      payloadBytes += JSON.stringify({ cmd, ok: res.ok }).length;
    }

    const elapsedMs = performance.now() - t0;
    const verified =
      root.querySelector('#proj-name').getAttribute('value') === 'Atlas' &&
      root.querySelector('#sw-audit').checked.value === true &&
      root.querySelector('#cb-strict').checked.value === true;

    return { toolCalls, payloadBytes, tokens: approxTokens(payloadBytes), elapsedMs, verified };
  } finally {
    root.remove();
  }
}

async function runArmC_BatchSession() {
  const root = createSettingsScreen();
  let toolCalls = 0;
  let payloadBytes = 0;
  const t0 = performance.now();

  try {
    const session = createAgentSession(root, {
      onConfirm: () => false, // Safely decline destructive button by default
    });

    // Tool call 1: semantic snapshot
    toolCalls++;
    const snap = session.snapshot();
    payloadBytes += JSON.stringify(snap).length;

    // Tool call 2: single batch act({ steps }) for all 7 actions
    const refByName = new Map(snap.nodes.map((n) => [n.name, n.ref]));
    const batchCmd = {
      steps: [...STEPS, { role: 'button', name: 'Save Settings', action: 'click' }].map((step) => ({
        ref: refByName.get(step.name),
        action: step.action,
        ...(step.value !== undefined ? { value: step.value } : {}),
      })),
    };
    toolCalls++;
    const res = await session.act(batchCmd);
    payloadBytes += JSON.stringify({ batchCmd, ok: res.ok, completed: res.completed }).length;

    const elapsedMs = performance.now() - t0;
    const verified =
      res.ok === true &&
      res.completed === 7 &&
      root.querySelector('#proj-name').getAttribute('value') === 'Atlas' &&
      root.querySelector('#sw-audit').checked.value === true &&
      root.querySelector('#cb-strict').checked.value === true;

    // Verify safety gate + 1-call undo rollback
    const blockedDelete = await session.act({ role: 'button', name: 'Delete Workflow', action: 'click' });
    const undoRes = session.undo();
    const undoVerified =
      blockedDelete.blocked === true &&
      blockedDelete.confirmRequired === true &&
      undoRes.ok === true &&
      root.querySelector('#proj-name').getAttribute('value') === 'Apollo' &&
      root.querySelector('#sw-audit').checked.value === false;

    return { toolCalls, payloadBytes, tokens: approxTokens(payloadBytes), elapsedMs, verified: verified && undoVerified };
  } finally {
    root.remove();
  }
}

async function measureArm(label, fn) {
  const samples = [];
  for (let i = 0; i < RUNS; i++) {
    samples.push(await fn());
  }
  return {
    label,
    toolCalls: median(samples.map((s) => s.toolCalls)),
    payloadBytes: median(samples.map((s) => s.payloadBytes)),
    tokens: median(samples.map((s) => s.tokens)),
    elapsedMs: Number(median(samples.map((s) => s.elapsedMs)).toFixed(2)),
    verified: samples.every((s) => s.verified),
  };
}

const armA = await measureArm('Browser-Tool Baseline (per-step DOM read + click)', runArmA_BrowserTools);
const armB = await measureArm('Elementum WebMCP (snapshot + single-step act)', runArmB_SingleStepWebMCP);
const armC = await measureArm('Elementum Batch WebMCP (snapshot + batch act + undo)', runArmC_BatchSession);

const toolCallDelta = Math.round(((armA.toolCalls - armC.toolCalls) / armA.toolCalls) * 100);
const tokenDelta = Math.round(((armA.tokens - armC.tokens) / armA.tokens) * 100);

console.log('\nElementum Agent-Operation Runtime Benchmark (median of 5 runs, 7 UI actions)');
console.log('----------------------------------------------------------------------------');
for (const arm of [armA, armB, armC]) {
  console.log(
    `${arm.label.padEnd(54)} | calls: ${String(arm.toolCalls).padStart(2)} | ~tokens: ${String(arm.tokens).padStart(5)} | ${arm.elapsedMs.toFixed(2)}ms | verified: ${arm.verified}`
  );
}
console.log(`Delta (Arm C vs Arm A): ${toolCallDelta}% fewer tool calls, ${tokenDelta}% fewer serialized tokens\n`);

if (!armA.verified || !armB.verified || !armC.verified) {
  console.error('Benchmark verification failed!');
  process.exit(1);
}

if (WRITE_RESULTS) {
  const md = `# Elementum Agent-Operation Runtime Benchmark Results

> Measured via \`npm run bench:runtime -- --write\` (median of ${RUNS} runs, Node ${process.version}, zero external API keys required).

## Task
Operate a live 9-control Elementum Project Settings & Workflow screen:
1. Rename Project Name (\`Apollo\` → \`Atlas\`), Slug (\`apollo-prod\` → \`atlas-prod\`), and Region (\`us-east-1\` → \`eu-west-1\`).
2. Toggle **Audit Logging**, **Slack Alerts**, and **Require MFA**.
3. Click **Save Settings**.
4. In Arm C, also verify that \`data-agent-confirm\` blocks an unapproved **Delete Workflow** click and that \`session.undo()\` reverts all mutations in one call.

## Measured Results

| Runtime Strategy | Tool Calls | Serialized Payload | Est. Tokens (\`bytes / 4\`) | Median Time | Verified |
| :--- | ---: | ---: | ---: | ---: | :---: |
| **${armA.label}** | ${armA.toolCalls} | ${armA.payloadBytes.toLocaleString()} B | ${armA.tokens.toLocaleString()} | ${armA.elapsedMs.toFixed(2)} ms | PASS |
| **${armB.label}** | ${armB.toolCalls} | ${armB.payloadBytes.toLocaleString()} B | ${armB.tokens.toLocaleString()} | ${armB.elapsedMs.toFixed(2)} ms | PASS |
| **${armC.label}** | **${armC.toolCalls}** | **${armC.payloadBytes.toLocaleString()} B** | **${armC.tokens.toLocaleString()}** | **${armC.elapsedMs.toFixed(2)} ms** | **PASS** |

**Summary Delta (Batch WebMCP vs. Per-Step Browser Clicking):**
- **${toolCallDelta}% fewer tool calls** (${armA.toolCalls} → ${armC.toolCalls})
- **${tokenDelta}% fewer serialized tokens** (${armA.tokens.toLocaleString()} → ${armC.tokens.toLocaleString()})
- **100% deterministic rollback** via \`session.undo()\` and **declarative safety gating** via \`data-agent-confirm\`.
`;
  fs.writeFileSync(path.join(__dirname, 'RESULTS.md'), md, 'utf8');
  console.log('Wrote benchmarks/agent-runtime/RESULTS.md');
}
