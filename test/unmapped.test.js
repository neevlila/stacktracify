import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

test('preserves an unmapped frame between two mapped frames', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'stacktracify-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const map = join(dir, 'bundle.js.map');
  const trace = join(dir, 'trace.txt');

  // Generated lines 1 and 3 map to original lines 1 and 2. Line 2 has no mapping.
  writeFileSync(map, JSON.stringify({
    version: 3, sources: ['source.js'], names: [], mappings: 'AAAA;;AACA',
  }));
  writeFileSync(trace, [
    'Error: example',
    '    at first (bundle.js:1:1)',
    '    at middle (bundle.js:2:7)',
    '    at last (bundle.js:3:1)',
  ].join('\n'));

  const cli = fileURLToPath(new URL('../index.js', import.meta.url));
  const output = execFileSync(process.execPath, [cli, map, '--file', trace], {
    encoding: 'utf8',
  });
  assert.equal(output, [
    'Error: example',
    '    at first (source.js:1:0)',
    '    at middle (bundle.js:2:7)',
    '    at last (source.js:2:0)',
    '',
  ].join('\n'));
});
