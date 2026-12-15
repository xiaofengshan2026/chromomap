const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { ROOT, SRC, flush } = require('./helpers.cjs');

const EXE = path.join(ROOT, 'rust', 'target', 'release', process.platform === 'win32' ? 'chromomap.exe' : 'chromomap');

function get(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, { timeout: 3000 }, (res) => {
      const chunks = []; res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('timeout', () => req.destroy(new Error('request timeout')));
    req.on('error', reject);
  });
}

async function startServer() {
  assert.ok(fs.existsSync(EXE), 'build first: cargo build --release --manifest-path rust/Cargo.toml');
  const child = spawn(EXE, ['--no-open'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let out = ''; let err = '';
  child.stderr.on('data', (d) => { err += String(d); });
  const url = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { reject(new Error('server did not print a URL: ' + out + err)); child.kill(); }, 8000);
    child.stdout.on('data', (d) => { out += String(d); const m = out.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) { clearTimeout(timer); resolve(m[0]); } });
    child.once('exit', (code) => { clearTimeout(timer); reject(new Error('server exited early: ' + code + ' ' + err)); });
  });
  return { child, url, get output() { return out; }, get err() { return err; } };
}

async function stopServer(s) {
  if (!s || !s.child || s.child.exitCode !== null) return;
  s.child.kill();
  await Promise.race([new Promise((r) => s.child.once('exit', r)), flush(1500)]);
}

test('server serves every embedded source asset byte-identically', async (t) => {
  const s = await startServer(); t.after(() => stopServer(s));
  const index = await get(s.url); assert.equal(index.status, 200);
  assert.match(index.headers['content-type'], /^text\/html; charset=utf-8/);
  assert.equal(index.headers['x-content-type-options'], 'nosniff');
  assert.equal(index.body.toString('utf8'), fs.readFileSync(path.join(SRC, 'index.html'), 'utf8'));
  for (const name of fs.readdirSync(SRC)) {
    const full = path.join(SRC, name);
    if (!fs.statSync(full).isFile()) continue;
    const r = await get(new URL(name, s.url));
    assert.equal(r.status, 200, name);
    assert.deepEqual(r.body, fs.readFileSync(full), 'body differs: ' + name);
  }
  assert.equal((await get(s.url + 'engine.js?v=build')).status, 200);
});

test('server rejects unknown paths and traversal attempts', async (t) => {
  const s = await startServer(); t.after(() => stopServer(s));
  for (const p of ['missing.js', '..%2Frust%2FCargo.toml', '%2e%2e/%2e%2e/README.md', '%2e%2e%2fCargo.toml']) {
    const r = await get(s.url + p);
    assert.equal(r.status, 404, p);
    assert.equal(r.body.toString('utf8'), 'not found');
  }
});

test('a second instance automatically binds the next free port', async (t) => {
  const a = await startServer(); const b = await startServer();
  t.after(async () => { await stopServer(a); await stopServer(b); });
  assert.notEqual(a.url, b.url);
  assert.equal((await get(a.url)).status, 200);
  assert.equal((await get(b.url)).status, 200);
});
