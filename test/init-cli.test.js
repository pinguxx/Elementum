import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import {
  detectFramework,
  buildMcpConfig,
  buildAgentRulesSnippet,
  runInit,
  runCheck,
  isCliEntry,
  REMOTE_MCP_URL,
} from '../bin/elementum.js';

test('detectFramework identifies Next.js, React, Vue, Svelte, Vite, and Vanilla projects', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'el-init-detect-'));
  try {
    assert.equal(detectFramework(tmp), 'vanilla');

    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ dependencies: { next: '^16.0.0', react: '^19.0.0' } }));
    assert.equal(detectFramework(tmp), 'next');

    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ dependencies: { react: '^19.0.0' } }));
    assert.equal(detectFramework(tmp), 'react');

    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ dependencies: { vue: '^3.5.0' } }));
    assert.equal(detectFramework(tmp), 'vue');

    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ dependencies: { '@angular/core': '^19.2.0' } }));
    assert.equal(detectFramework(tmp), 'angular');

    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ devDependencies: { svelte: '^5.0.0' } }));
    assert.equal(detectFramework(tmp), 'svelte');

    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ devDependencies: { vite: '^8.0.0' } }));
    assert.equal(detectFramework(tmp), 'vite');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('runInit writes .mcp.json, .cursor/mcp.json, elementum.rules.md, and elementum-tokens.css while preserving existing MCP servers', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'el-init-run-'));
  try {
    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ dependencies: { react: '^19.0.0' } }));
    fs.writeFileSync(path.join(tmp, '.mcp.json'), JSON.stringify({ mcpServers: { existing: { url: 'https://example.com/mcp' } } }));

    // Dry run should not create .cursor/mcp.json
    const dry = runInit(['--dry-run'], tmp);
    assert.equal(dry.framework, 'react');
    assert.equal(dry.dryRun, true);
    assert.equal(fs.existsSync(path.join(tmp, '.cursor', 'mcp.json')), false);

    // Real run
    const res = runInit([], tmp);
    assert.equal(res.framework, 'react');
    assert.deepEqual(res.written, ['.mcp.json', '.cursor/mcp.json', 'elementum.rules.md', 'elementum-tokens.css']);

    const mcp = JSON.parse(fs.readFileSync(path.join(tmp, '.mcp.json'), 'utf8'));
    assert.equal(mcp.mcpServers.existing.url, 'https://example.com/mcp');
    assert.equal(mcp.mcpServers.elementum.url, REMOTE_MCP_URL);

    const cursorMcp = JSON.parse(fs.readFileSync(path.join(tmp, '.cursor', 'mcp.json'), 'utf8'));
    assert.deepEqual(cursorMcp, buildMcpConfig());

    const rules = fs.readFileSync(path.join(tmp, 'elementum.rules.md'), 'utf8');
    assert.ok(rules.includes('@wcomp/elementum/react'));
    assert.ok(rules.includes('showModal()'));

    const tokens = fs.readFileSync(path.join(tmp, 'elementum-tokens.css'), 'utf8');
    assert.ok(tokens.includes('--el-color-primary'));

    // Second run with --mcp-only skips rules & tokens
    const mcpOnlyRes = runInit(['--mcp-only'], tmp);
    assert.deepEqual(mcpOnlyRes.written, ['.mcp.json', '.cursor/mcp.json']);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('runInit in a vanilla project creates a working starter index.html and works when invoked via symlinked bin', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'el-init-vanilla-'));
  try {
    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ dependencies: { '@wcomp/elementum': '^0.8.2' } }));
    const binDir = path.join(tmp, 'node_modules', '.bin');
    fs.mkdirSync(binDir, { recursive: true });
    const symlinkBin = path.join(binDir, 'elementum');
    const realBin = path.resolve('bin/elementum.js');
    fs.symlinkSync(realBin, symlinkBin);

    assert.equal(isCliEntry(new URL(`file://${realBin}`).href, symlinkBin), true);

    const stdout = execFileSync(process.execPath, [symlinkBin, 'init'], {
      cwd: tmp,
      encoding: 'utf8',
    });
    assert.ok(stdout.includes('Initialized Elementum (detected: vanilla)'));
    assert.ok(fs.existsSync(path.join(tmp, '.mcp.json')));
    assert.ok(fs.existsSync(path.join(tmp, '.cursor', 'mcp.json')));
    assert.ok(fs.existsSync(path.join(tmp, 'elementum.rules.md')));
    assert.ok(fs.existsSync(path.join(tmp, 'elementum-tokens.css')));
    assert.ok(fs.existsSync(path.join(tmp, 'index.html')));

    // Verify generated starter index.html passes `elementum check` with 0 errors and 0 warnings
    const checkReport = await runCheck(['index.html'], tmp);
    assert.equal(checkReport.valid, true);
    assert.equal(checkReport.errorCount, 0);
    assert.equal(checkReport.warningCount, 0);
    assert.ok(checkReport.totalTagsChecked >= 8);

    // Verify --example flag in a React project with a src/ directory writes src/ElementumDemo.tsx
    const reactTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'el-init-react-ex-'));
    try {
      fs.writeFileSync(path.join(reactTmp, 'package.json'), JSON.stringify({ dependencies: { react: '^19.0.0' } }));
      fs.mkdirSync(path.join(reactTmp, 'src'), { recursive: true });
      const exRes = runInit(['--example'], reactTmp);
      assert.equal(exRes.framework, 'react');
      assert.ok(exRes.written.includes('src/ElementumDemo.tsx'));
      assert.ok(fs.existsSync(path.join(reactTmp, 'src', 'ElementumDemo.tsx')));
    } finally {
      fs.rmSync(reactTmp, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('buildAgentRulesSnippet adapts import hint for vanilla vs react', () => {
  assert.ok(buildAgentRulesSnippet('vanilla').includes("import '@wcomp/elementum';"));
  assert.ok(buildAgentRulesSnippet('next').includes("from '@wcomp/elementum/react';"));
});

test('runCheck scans HTML/TSX files and reports invalid component usage or passes valid markup', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'el-check-run-'));
  try {
    const validFile = path.join(tmp, 'valid.html');
    fs.writeFileSync(validFile, '<el-button variant="primary">Save</el-button>');
    const okReport = await runCheck(['valid.html'], tmp);
    assert.equal(okReport.valid, true);
    assert.equal(okReport.filesScanned, 1);
    assert.equal(okReport.totalTagsChecked, 1);
    assert.equal(okReport.errorCount, 0);

    const invalidFile = path.join(tmp, 'invalid.html');
    fs.writeFileSync(invalidFile, '<el-button variant="not-a-variant">Bad</el-button><el-unknown-widget></el-unknown-widget>');
    const badReport = await runCheck([], tmp);
    assert.equal(badReport.valid, false);
    assert.equal(badReport.filesScanned, 2);
    assert.ok(badReport.errorCount >= 2);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('runCheck flags common AI mistakes: el-switch e.detail.value, dialog.open = true, and small-app barrel import (#17)', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'el-check-ai-'));
  try {
    fs.writeFileSync(
      path.join(tmp, 'app.js'),
      `import '@wcomp/elementum';
const switchEl = document.querySelector('el-switch');
switchEl.addEventListener('change', (e) => console.log(e.detail.value));
const dialog = document.querySelector('el-dialog');
dialog.open = true;
`
    );
    fs.writeFileSync(
      path.join(tmp, 'index.html'),
      `<el-switch label="Dark"></el-switch><el-dialog title="Confirm">Body</el-dialog>`
    );
    const report = await runCheck([], tmp);
    const messages = report.fileReports.flatMap((r) => r.a11yIssues.map((i) => i.message)).join('\n');
    assert.ok(messages.includes('e.detail?.checked'), 'should flag e.detail.value on el-switch');
    assert.ok(messages.includes('showModal()'), 'should flag dialog.open = true');
    assert.ok(messages.includes('barrel imported'), 'should flag barrel import when < 15 tags used');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('ElDialog supports dialog.open = true / false property assignment as an alias for showModal() and close()', async () => {
  await import('../test-helpers/setup.js');
  await import('../src/components/el-dialog.js');
  const dlg = document.createElement('el-dialog');
  dlg.setAttribute('title', 'Property Open Test');
  document.body.appendChild(dlg);
  try {
    assert.equal(dlg.open, false);
    dlg.open = true;
    assert.equal(dlg.open, true);
    assert.equal(dlg.getAttribute('data-state'), 'open');
    dlg.open = false;
    assert.equal(dlg.open, false);
    assert.equal(dlg.getAttribute('data-state'), 'closed');
  } finally {
    dlg.remove();
  }
});

test('bin/elementum.js routes piped zero-arg invocations and `mcp` to read-only stdio MCP without writing files', async () => {
  const realBin = path.resolve('bin/elementum.js');
  const emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'el-bin-mcp-'));

  const runStdioRoundTrip = (args) =>
    new Promise((resolve, reject) => {
      const proc = spawn(process.execPath, [realBin, ...args], {
        cwd: emptyDir,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      const responses = [];
      let stdoutBuf = '';
      let stderrBuf = '';
      const timer = setTimeout(() => {
        proc.kill();
        reject(new Error(`Timed out waiting for stdio MCP response (${args.join(' ')}): ${stderrBuf}`));
      }, 5000);

      proc.stderr.on('data', (chunk) => {
        stderrBuf += chunk.toString();
      });
      proc.stdout.on('data', (chunk) => {
        stdoutBuf += chunk.toString();
        const lines = stdoutBuf.split('\n');
        stdoutBuf = lines.pop();
        for (const line of lines) {
          if (line.trim()) responses.push(JSON.parse(line));
        }
        if (responses.length >= 2) {
          clearTimeout(timer);
          proc.kill();
          resolve(responses);
        }
      });
      proc.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });

      proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }) + '\n');
      proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) + '\n');
    });

  try {
    // Zero-arg piped stdio invocation (e.g. npx -y @wcomp/elementum) must NOT run init or write files
    const bareResponses = await runStdioRoundTrip([]);
    assert.deepEqual(bareResponses[0], { jsonrpc: '2.0', id: 1, result: {} });
    assert.equal(bareResponses[1].result.tools.length, 13);
    assert.deepEqual(fs.readdirSync(emptyDir), []);

    // Explicit `mcp` subcommand behaves identically with zero disk writes
    const mcpResponses = await runStdioRoundTrip(['mcp']);
    assert.deepEqual(mcpResponses[0], { jsonrpc: '2.0', id: 1, result: {} });
    assert.equal(mcpResponses[1].result.tools.length, 13);
    assert.deepEqual(fs.readdirSync(emptyDir), []);

    // --help includes init, check, and mcp
    const helpOut = execFileSync(process.execPath, [realBin, '--help'], { cwd: emptyDir, encoding: 'utf8' });
    assert.ok(helpOut.includes('npx @wcomp/elementum init'));
    assert.ok(helpOut.includes('npx @wcomp/elementum check'));
    assert.ok(helpOut.includes('npx @wcomp/elementum mcp'));

    // Unknown subcommand exits non-zero cleanly
    assert.throws(
      () => execFileSync(process.execPath, [realBin, 'unknown-subcommand'], { cwd: emptyDir, stdio: 'pipe' }),
      (err) => err.status === 1 && err.stderr.toString().includes('Unknown command: unknown-subcommand')
    );

    // Verify in-process starter & example generation across Vanilla, React, Vue, and Svelte
    const starterRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'el-init-starters-'));
    try {
      const vanillaDir = path.join(starterRoot, 'vanilla');
      fs.mkdirSync(vanillaDir, { recursive: true });
      const vRes = runInit([], vanillaDir);
      assert.equal(vRes.framework, 'vanilla');
      assert.ok(vRes.written.includes('index.html'));
      const html = fs.readFileSync(path.join(vanillaDir, 'index.html'), 'utf8');
      assert.ok(html.includes('el-navbar') && html.includes('el-dialog'));

      for (const [fw, dep, file] of [
        ['react', { react: '^19.0.0' }, 'ElementumDemo.tsx'],
        ['vue', { vue: '^3.5.0' }, 'ElementumDemo.vue'],
        ['svelte', { svelte: '^5.0.0' }, 'ElementumDemo.svelte'],
      ]) {
        const fwDir = path.join(starterRoot, fw);
        fs.mkdirSync(fwDir, { recursive: true });
        fs.writeFileSync(path.join(fwDir, 'package.json'), JSON.stringify({ dependencies: dep }));
        const fwRes = runInit(['--example'], fwDir);
        assert.equal(fwRes.framework, fw);
        assert.ok(fwRes.written.includes(file));
        assert.ok(fs.existsSync(path.join(fwDir, file)));
      }
    } finally {
      fs.rmSync(starterRoot, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }
});

test('runCheck (#35): scans imperative document.createElement("el-*") and chained setAttribute calls in JS files', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'el-imperative-check-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, 'app.js'),
      `
        const btn = document.createElement('el-button');
        btn.setAttribute('variant', 'totally-invalid-variant');
        const ghost = document.createElement('el-not-a-real-component');
      `,
      'utf8'
    );
    const report = await runCheck([], tmpDir);
    assert.ok(report.errorCount >= 2, `Expected >= 2 errors, got ${report.errorCount}`);
    assert.ok(report.totalTagsChecked >= 2);
    const msgs = report.fileReports.flatMap((r) => r.usageIssues.map((i) => i.message || JSON.stringify(i)));
    assert.ok(msgs.some((m) => /totally-invalid-variant/i.test(m)), `Expected invalid variant issue, got: ${msgs.join('; ')}`);
    assert.ok(msgs.some((m) => /el-not-a-real-component/i.test(m)), `Expected unknown tag issue, got: ${msgs.join('; ')}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

