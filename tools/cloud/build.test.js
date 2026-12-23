const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const build = path.join(__dirname, 'build.js');

test('build.js recusa rodar com VITE_EMULATORS definida e não mexe em public/', () => {
  const marker = path.join(__dirname, '../../public/.build-test-marker');
  fs.mkdirSync(path.dirname(marker), { recursive: true });
  fs.writeFileSync(marker, 'x');
  try {
    const r = spawnSync(process.execPath, [build], { env: { ...process.env, VITE_EMULATORS: '1' }, encoding: 'utf8' });
    assert.strictEqual(r.status, 1);
    assert.match(r.stderr, /VITE_EMULATORS/);
    assert.ok(fs.existsSync(marker), 'public/ não pode ser apagada antes da recusa');
  } finally {
    fs.rmSync(marker, { force: true });
  }
});
