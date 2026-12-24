'use strict';

/**
 * Syntax-checks every JavaScript file without executing it.
 * Usage: npm run check
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const TARGETS = ['server', 'db', 'scripts', 'tests', 'public/js'];
const SKIP = new Set(['node_modules', '.git', 'coverage']);

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (entry.isFile() && entry.name.endsWith('.js')) files.push(full);
  }
  return files;
}

const files = TARGETS.flatMap((target) => walk(path.join(ROOT, target)));
const failures = [];

for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (error) {
    failures.push({ file: path.relative(ROOT, file), message: error.stderr.toString().trim() });
  }
}

if (failures.length === 0) {
  console.log(`Syntax OK: ${files.length} JavaScript files checked.`);
} else {
  for (const failure of failures) {
    console.error(`\n${failure.file}\n${failure.message}`);
  }
  console.error(`\n${failures.length} of ${files.length} files failed.`);
  process.exitCode = 1;
}
