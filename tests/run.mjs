// Test runner: node tests/run.mjs. Imports every tests/*.test.mjs and runs its tests; exit code 1 on any failure.
// A test file default-exports either an object {name: fn} or an array of [name, fn]; fn may be async and
// fails by throwing (use node:assert).

import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(dir).filter((f) => f.endsWith('.test.mjs')).sort();
let passed = 0, failed = 0;
for (const f of files) {
  let tests;
  try { tests = (await import(pathToFileURL(join(dir, f)).href)).default; } catch (err) {
    failed++; console.log(`FAIL ${f}: could not load\n     ${err.stack || err}`); continue;
  }
  const list = Array.isArray(tests) ? tests : Object.entries(tests || {});
  for (const [name, fn] of list) {
    try { await fn(); passed++; console.log(`ok   ${f} › ${name}`); }
    catch (err) { failed++; console.log(`FAIL ${f} › ${name}\n     ${(err && err.stack) || err}`); }
  }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
