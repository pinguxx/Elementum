#!/usr/bin/env node
/**
 * Elementum Design System MCP Server (Node.js stdio entrypoint)
 * Exposes component schemas, tokens, and markup generation tools to AI coding agents.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';
import { createMcpHandler } from './core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'custom-elements.json'), 'utf8'));
const tokens = JSON.parse(fs.readFileSync(path.join(rootDir, 'tokens', 'figma-tokens.json'), 'utf8'));
const tokensCss = fs.readFileSync(path.join(rootDir, 'src', 'tokens.css'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const metadata = JSON.parse(fs.readFileSync(path.join(rootDir, 'mcp', 'component-metadata.json'), 'utf8'));
let sizeBudgets = {};
try {
  sizeBudgets = JSON.parse(fs.readFileSync(path.join(rootDir, 'size-budget.json'), 'utf8'));
} catch {
  sizeBudgets = {};
}

export const { TOOLS, handleToolCall, handleJsonRpcLine } = createMcpHandler({
  manifest,
  tokens,
  tokensCss,
  pkg,
  metadata,
  sizeBudgets,
});

// Start JSON-RPC stdio loop only when executed directly as CLI
function isDirectCliRun(metaUrl, argv1 = process.argv[1]) {
  if (!argv1) return false;
  const selfPath = path.resolve(fileURLToPath(metaUrl));
  const argPath = path.resolve(argv1);
  if (argPath === selfPath) return true;
  try {
    return fs.realpathSync(argPath) === fs.realpathSync(selfPath);
  } catch {
    return false;
  }
}

export function startStdioServer() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false,
  });

  rl.on('line', (line) => {
    const response = handleJsonRpcLine(line);
    if (response) {
      process.stdout.write(JSON.stringify(response) + '\n');
    }
  });

  return rl;
}

if (isDirectCliRun(import.meta.url)) {
  startStdioServer();
}
