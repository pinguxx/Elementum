#!/usr/bin/env node
/**
 * Release Version & Metadata Synchronization Gate
 * Ensures package.json, lockfile, MCP server registry metadata, CHANGELOG,
 * README, QUALITY matrix counts, security/stability policy docs, HTML badges,
 * and Penpot tooling all reference the exact same release version.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function readJson(relPath) {
  return JSON.parse(readText(relPath));
}

const pkg = readJson('package.json');
const version = pkg.version;
const match = /^(\d+\.\d+)\./.exec(version);
const minorLine = match ? `${match[1]}.x` : version;

const failures = [];

function check(label, condition, detail) {
  if (!condition) {
    failures.push(`- ${label}: ${detail}`);
  }
}

// 1. package-lock.json
const lock = readJson('package-lock.json');
check(
  'package-lock.json (root version)',
  lock.version === version,
  `expected "${version}", found "${lock.version}"`
);
check(
  'package-lock.json (packages[""].version)',
  lock.packages?.['']?.version === version,
  `expected "${version}", found "${lock.packages?.['']?.version}"`
);

// 2. server.json (MCP Registry)
const srv = readJson('server.json');
check(
  'server.json (version)',
  srv.version === version,
  `expected "${version}", found "${srv.version}"`
);
check(
  'server.json (packages[0].version)',
  srv.packages?.[0]?.version === version,
  `expected "${version}", found "${srv.packages?.[0]?.version}"`
);
check(
  'server.json (remotes[0].url)',
  srv.remotes?.[0]?.url === 'https://elementum-sage.vercel.app/mcp',
  `expected "https://elementum-sage.vercel.app/mcp", found "${srv.remotes?.[0]?.url}"`
);

// 3. CHANGELOG.md (must include ## [version] AND it must be the latest/topmost release entry)
const changelog = readText('CHANGELOG.md');
const firstChangelogEntry = /^## \[([^\]]+)\]/m.exec(changelog);
check(
  'CHANGELOG.md',
  changelog.includes(`## [${version}]`),
  `missing heading section "## [${version}]"`
);
check(
  'CHANGELOG.md (latest entry)',
  firstChangelogEntry?.[1] === version,
  `expected topmost changelog section to be "[${version}]", found "[${firstChangelogEntry?.[1] || 'none'}]"`
);

// 4. README.md
const readme = readText('README.md');
check(
  'README.md',
  readme.includes(`\`v${version}\``),
  `missing version badge/header "\`v${version}\`"`
);

// 5. QUALITY.md (version + consistent counts)
const quality = readText('QUALITY.md');
check(
  'QUALITY.md (header)',
  quality.includes(`\`@wcomp/elementum@${version}\``),
  `missing summary header "\`@wcomp/elementum@${version}\`"`
);

const totalMatch = /- \*\*Total Registered Custom Elements\*\*: \*\*(\d+)\*\*/.exec(quality);
const pvMatch = /- \*\*🟢 Production Verified\*\*: \*\*(\d+)\*\*/.exec(quality);
const stableMatch = /- \*\*🔵 Stable\*\*: \*\*(\d+)\*\*/.exec(quality);
const expMatch = /- \*\*🟡 Experimental\*\*: \*\*(\d+)\*\*/.exec(quality);
if (!totalMatch || !pvMatch || !stableMatch || !expMatch) {
  check('QUALITY.md (counts)', false, 'missing one or more component tier count lines');
} else {
  const total = Number(totalMatch[1]);
  const pv = Number(pvMatch[1]);
  const stable = Number(stableMatch[1]);
  const exp = Number(expMatch[1]);
  check(
    'QUALITY.md (tier sum)',
    pv + stable + exp === total,
    `Production Verified (${pv}) + Stable (${stable}) + Experimental (${exp}) = ${pv + stable + exp}, expected ${total}`
  );
}

// 6. SECURITY.md
const security = readText('SECURITY.md');
check(
  'SECURITY.md',
  security.includes(`| \`${minorLine}\` |`),
  `missing active support table row "| \`${minorLine}\` |"`
);

// 7. docs/stability-and-1.0.md
const stability = readText('docs/stability-and-1.0.md');
check(
  'docs/stability-and-1.0.md (minor line)',
  stability.includes(`\`${minorLine}\``),
  `missing active minor line reference "\`${minorLine}\`"`
);
check(
  'docs/stability-and-1.0.md (evaluator guide heading)',
  stability.includes(`\`v${version}\``),
  `missing current release reference "\`v${version}\`" in evaluator guide`
);

// 8. HTML navbar badges & showcase evidence cards
for (const htmlFile of ['index.html', 'showcase.html']) {
  const html = readText(htmlFile);
  check(
    htmlFile,
    html.includes(`badge="v${version}"`),
    `missing navbar badge attribute badge="v${version}"`
  );
}
const showcaseHtml = readText('showcase.html');
check(
  'showcase.html (audit snapshot card)',
  showcaseHtml.includes(`Stamped v${version} snapshot`),
  `missing "Stamped v${version} snapshot" in showcase.html Chapter 4`
);
check(
  'showcase.html (evaluator guide card)',
  showcaseHtml.includes(`v${version} Evaluator Guide`),
  `missing "v${version} Evaluator Guide" in showcase.html Chapter 4`
);

// 9. Penpot MCP client metadata
for (const toolFile of ['tools/sync-penpot-mcp.js', 'tools/penpot-to-elementum.js']) {
  const src = readText(toolFile);
  check(
    toolFile,
    src.includes(`version: '${version}'`),
    `missing MCP clientInfo version: '${version}'`
  );
}

// 10. AUDITS.md
const audits = readText('AUDITS.md');
check(
  'AUDITS.md',
  audits.includes(`\`@wcomp/elementum@${version}\``),
  `missing package version reference "\`@wcomp/elementum@${version}\`"`
);

// 11. src/version.js (runtime version export & globalThis.elementum.version)
const versionMod = readText('src/version.js');
check(
  'src/version.js',
  versionMod.includes(`export const VERSION = '${version}';`),
  `missing runtime version constant "export const VERSION = '${version}';"`
);

// 12. Authoritative componentCount & size-budget entrypoint count sync
const cem = readJson('custom-elements.json');
const componentCount = (cem.modules || []).reduce(
  (sum, mod) => sum + (mod.declarations || []).filter((d) => d.tagName).length,
  0
);
const budgets = readJson('size-budget.json');
const budgetCount = Object.keys(budgets).length;

const staleCountRe = new RegExp(
  `\\b(109|113)\\s*(?:\\/\\s*(?:109|113)|(?:zero-dependency|accessible|custom|catalog|registered|tree-shakeable|typed|production)?\\s*(?:Web\\s+Components?|components?|custom\\s+elements?|elements?|Primitives?|Master\\s+Components?))`,
  'i'
);

const countSyncedFiles = [
  'README.md',
  'AGENTS.md',
  'index.html',
  'docs.html',
  'llms.txt',
  'QUALITY.md',
  'AUDITS.md',
  'docs/accessibility-audit.md',
  'docs/stability-and-1.0.md',
  'examples/index.html',
  'examples/registry.html',
];

for (const rel of countSyncedFiles) {
  const text = readText(rel);
  check(
    `${rel} (componentCount=${componentCount})`,
    text.includes(String(componentCount)),
    `expected authoritative component count "${componentCount}" from custom-elements.json`
  );
  const stale = staleCountRe.exec(text);
  check(
    `${rel} (no stale component count)`,
    !stale,
    `found stale component count "${stale?.[0]}" (expected ${componentCount})`
  );
}

if (budgetCount > 0) {
  for (const rel of ['README.md', 'AGENTS.md']) {
    const text = readText(rel);
    check(
      `${rel} (budgetCount=${budgetCount} entrypoints)`,
      text.includes(`${budgetCount} entrypoints`),
      `expected "${budgetCount} entrypoints" matching size-budget.json`
    );
  }
}

if (failures.length > 0) {
  console.error(`❌ Release sync check FAILED for @wcomp/elementum@${version}:\n${failures.join('\n')}`);
  process.exit(1);
}

console.log(
  `✔ Release sync check PASSED: @wcomp/elementum@${version} (${minorLine}, ${componentCount} components, ${budgetCount} budgeted entrypoints) synced across lockfile, src/version.js, server.json, CHANGELOG, README, AGENTS, QUALITY, AUDITS, SECURITY, stability/a11y docs, llms.txt, HTML pages, and Penpot tools.`
);
