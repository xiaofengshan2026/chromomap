const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp } = require('./helpers.cjs');

test('browser writeFile accepts both plain base64 and a data URL prefix', async () => {
  const dom = await makeApp(); const w = dom.window;
  try {
    const blobs = [];
    w.URL.createObjectURL = (b) => { blobs.push(b); return 'blob:test'; };
    w.URL.revokeObjectURL = () => {};
    w.HTMLAnchorElement.prototype.click = function () {};
    const bytes = [0x89, 0x50, 0x4e, 0x47];
    const r1 = await w.api.writeFile('a.png', 'data:image/png;base64,' + Buffer.from(bytes).toString('base64'), 'base64');
    const r2 = await w.api.writeFile('b.png', Buffer.from(bytes).toString('base64'), 'base64');
    assert.equal(r1.ok, true); assert.equal(r2.ok, true);
    assert.equal(blobs.length, 2); assert.equal(blobs[0].size, 4); assert.equal(blobs[1].size, 4);
    const out = await new Promise((resolve, reject) => {
      const fr = new w.FileReader(); fr.onload = () => resolve(Array.from(new Uint8Array(fr.result))); fr.onerror = reject; fr.readAsArrayBuffer(blobs[0]);
    });
    assert.deepEqual(out, bytes);
  } finally { dom.window.close(); }
});

test('browser readFile handles UTF-8, GB18030, and UTF-16 BOM files correctly', async () => {
  const dom = await makeApp(); const w = dom.window;
  try {
    w.TextDecoder = TextDecoder; // jsdom 不内置 TextDecoder 时，用 Node 的实现模拟真实浏览器
    let nextFile = null;
    w.HTMLInputElement.prototype.click = function () {
      if (this.type !== 'file') return;
      const file = nextFile;
      Object.defineProperty(this, 'files', { configurable: true, value: file ? [file] : [] });
      this.dispatchEvent(new w.Event('change'));
    };
    const gbkText = '基因名称\t起始\t终止\t染色体';
    // 由 GB18030 编码的同一串文字（测试文件里不依赖编码库）
    const gbk = Buffer.from('u/nS8sP7s8YJxvDKvAnW1da5Cci+yavM5Q==', 'base64');
    nextFile = new w.File([gbk], 'gbk.txt', { type: 'text/plain' });
    const picked = await w.api.openDialog({ filters: [] });
    const r = await w.api.readFile(picked.filePaths[0]);
    assert.equal(r.ok, true); assert.equal(r.data, gbkText);
    nextFile = new w.File(['染色体\tChr1\t100'], 'utf8.txt', { type: 'text/plain' });
    const picked2 = await w.api.openDialog({ filters: [] });
    const r2 = await w.api.readFile(picked2.filePaths[0]);
    assert.equal(r2.ok, true); assert.equal(r2.data, '染色体\tChr1\t100');
    nextFile = new w.File([Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from('基因\tChr1\t9\t100', 'utf16le')])], 'utf16.txt', { type: 'text/plain' });
    const picked3 = await w.api.openDialog({ filters: [] });
    const r3 = await w.api.readFile(picked3.filePaths[0]);
    assert.equal(r3.ok, true); assert.equal(r3.data, '基因\tChr1\t9\t100');
  } finally { dom.window.close(); }
});

test('browser appInfo reports the current version', async () => {
  const dom = await makeApp();
  try { assert.equal((await dom.window.api.appInfo()).version, '2.1.0'); } finally { dom.window.close(); }
});
