#!/usr/bin/env node
/**
 * Bundle size guard — fails if any .js chunk in dist/ exceeds 500 KB (pre-gzip).
 * Prints a size table and writes a Markdown report to $GITHUB_STEP_SUMMARY when set.
 */
import { readdirSync, statSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST_DIR = 'dist';
const MAX_BYTES = 500 * 1024; // 500 KB pre-gzip

function collectJsFiles(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectJsFiles(full, acc);
    else if (entry.isFile() && entry.name.endsWith('.js')) acc.push(full);
  }
  return acc;
}

const files = collectJsFiles(DIST_DIR);

if (files.length === 0) {
  console.error(`No .js files found in ${DIST_DIR}/ — did the build run?`);
  process.exit(1);
}

const rows = files
  .map((f) => ({ file: f, bytes: statSync(f).size }))
  .sort((a, b) => b.bytes - a.bytes);

const kb = (b) => (b / 1024).toFixed(1);
const pad = (s, n) => s.padEnd(n, ' ');

console.log(`\nBundle size report (limit: ${kb(MAX_BYTES)} KB pre-gzip)\n`);
console.log(`${pad('FILE', 60)} SIZE`);
console.log('-'.repeat(70));
for (const r of rows) console.log(`${pad(r.file, 60)} ${kb(r.bytes)} KB`);
console.log('');

const oversize = rows.filter((r) => r.bytes > MAX_BYTES);

const summaryLines = [
  '### Bundle size report',
  '',
  `Limit: ${kb(MAX_BYTES)} KB pre-gzip per .js chunk`,
  '',
  '| File | Size | Status |',
  '|---|---|---|',
  ...rows.map(
    (r) => `| \`${r.file}\` | ${kb(r.bytes)} KB | ${r.bytes > MAX_BYTES ? '❌ over limit' : '✅'} |`
  ),
  '',
];

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryLines.join('\n') + '\n');
} else {
  writeFileSync('bundle-size-report.md', summaryLines.join('\n') + '\n');
}

if (oversize.length > 0) {
  console.error(
    `FAIL: ${oversize.length} chunk(s) exceed ${kb(MAX_BYTES)} KB:\n` +
      oversize.map((r) => `  - ${r.file} (${kb(r.bytes)} KB)`).join('\n')
  );
  process.exit(1);
}

console.log('All chunks within the 500 KB limit. ✅');
