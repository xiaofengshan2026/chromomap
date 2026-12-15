const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { ROOT, flush, edgePath } = require('./helpers.cjs');

const EXE = path.join(ROOT, 'rust', 'target', 'release', 'chromomap.exe');
const edge = edgePath();
let chromium = null;
try { chromium = require('playwright-core').chromium; } catch (e) {}

function startServer() {
  return new Promise((resolve, reject) => {
    const child = spawn(EXE, ['--no-open'], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let out = '', err = '';
    child.stderr.on('data', (d) => { err += String(d); });
    const timer = setTimeout(() => { child.kill(); reject(new Error('server start timeout: ' + out + err)); }, 8000);
    child.stdout.on('data', (d) => {
      out += String(d);
      const m = out.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (m) { clearTimeout(timer); resolve({ child, url: m[0] }); }
    });
    child.once('exit', (code) => { clearTimeout(timer); reject(new Error('server exited early ' + code + ': ' + err)); });
  });
}

async function stopServer(s) {
  if (!s || !s.child || s.child.exitCode !== null) return;
  s.child.kill();
  await Promise.race([new Promise((r) => s.child.once('exit', r)), flush(1500)]);
}

test('real browser end-to-end', { timeout: 180000, skip: (!chromium || !edge) ? 'Edge or playwright-core not available' : false }, async (t) => {
  const s = await startServer();
  const browser = await chromium.launch({ executablePath: edge, headless: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chromomap-e2e-'));
  t.after(async () => { await browser.close(); await stopServer(s); fs.rmSync(tmp, { recursive: true, force: true }); });
  const open = async (width = 1366, height = 768) => {
    const ctx = await browser.newContext({ viewport: { width, height }, acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    // 极少数情况下无头 Edge 在建新上下文后的首次导航会卡住；重试一次，仍是同一个真实页面。
    try { await page.goto(s.url, { waitUntil: 'load', timeout: 30000 }); }
    catch (e1) { await page.goto(s.url, { waitUntil: 'load', timeout: 30000 }); }
    await page.waitForTimeout(300);
    return { ctx, page, errors };
  };

  await t.test('first load is clean, lazy, and fitted inside the viewport', async () => {
    const { ctx, page, errors } = await open();
    try {
      const info = await page.evaluate(() => {
        const w = document.getElementById('canvas-wrap'), svg = document.querySelector('#canvas svg');
        const wr = w.getBoundingClientRect(), sr = svg.getBoundingClientRect();
        return { res: performance.getEntriesByType('resource').map((e) => e.name.split('/').pop()),
          sw: w.scrollWidth, cw: w.clientWidth, sh: w.scrollHeight, ch: w.clientHeight,
          inside: sr.left >= wr.left && sr.right <= wr.right + 0.5 && sr.top >= wr.top && sr.bottom <= wr.bottom + 0.5,
          zoom: document.getElementById('zoom-label').textContent,
          stats: document.getElementById('stats').innerHTML,
          themeCount: document.querySelectorAll('.theme-card').length,
          canvasSvg: document.querySelectorAll('#canvas svg').length };
      });
      assert.equal(info.canvasSvg, 1);
      assert.equal(info.themeCount, 5);
      assert.ok(info.inside, 'initial fit must not clip the SVG');
      assert.ok(info.sw <= info.cw && info.sh <= info.ch, 'no phantom scrollbars after initial fit');
      assert.ok(!info.res.includes('xlsx.full.min.js'), 'Excel bundle must not block first paint');
      assert.ok(info.res.includes('favicon.svg'));
      assert.match(info.stats, /<b>5<\/b> 列/);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });

  await t.test('1024px layout keeps all controls reachable and the map visible', async () => {
    const { ctx, page, errors } = await open(1024, 768);
    try {
      const m = await page.evaluate(() => {
        const rect = (sel) => document.querySelector(sel).getBoundingClientRect();
        const w = document.getElementById('canvas-wrap'), svg = document.querySelector('#canvas svg');
        const wr = w.getBoundingClientRect(), sr = svg.getBoundingClientRect();
        return { docSW: document.documentElement.scrollWidth, innerW: innerWidth,
          tbSW: document.querySelector('.topbar').scrollWidth,
          helpRight: rect('#btn-help').right, langRight: rect('#btn-lang').right,
          pb: rect('.preview-bar').bottom, wt: wr.top,
          inside: sr.left >= wr.left && sr.right <= wr.right + 0.5 && sr.top >= wr.top && sr.bottom <= wr.bottom + 0.5,
          sw: w.scrollWidth, cw: w.clientWidth, x: sr.x, y: sr.y, zw: sr.width };
      });
      assert.equal(m.docSW, 1024); assert.equal(m.tbSW, 1024);
      assert.ok(m.helpRight <= m.innerW && m.langRight <= m.innerW);
      assert.ok(m.pb <= m.wt + 1, 'preview bar must not overlap the canvas');
      assert.ok(m.inside, 'map must remain fully visible at 1024px');
      assert.ok(m.sw <= m.cw);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });

  await t.test('zoom grows scroll bounds; bottom-right is reachable; Fit restores it', async () => {
    const { ctx, page } = await open();
    try {
      for (let i = 0; i < 5; i++) await page.click('#btn-zoom-in');
      await page.waitForTimeout(60);
      const z = await page.evaluate(() => {
        const w = document.getElementById('canvas-wrap'), svg = document.querySelector('#canvas svg');
        const before = svg.getBoundingClientRect();
        w.scrollLeft = w.scrollWidth; w.scrollTop = w.scrollHeight;
        const after = svg.getBoundingClientRect(), wr = w.getBoundingClientRect();
        return { zoom: document.getElementById('zoom-label').textContent, sw: w.scrollWidth, sh: w.scrollHeight,
          cw: w.clientWidth, ch: w.clientHeight, svgW: before.width, svgH: before.height,
          right: after.right, bottom: after.bottom, wr: wr.right, wb: wr.bottom };
      });
      assert.ok(parseFloat(z.zoom) > 150);
      assert.ok(z.sw >= Math.round(z.svgW) + 30, 'scrollWidth must cover the zoomed SVG');
      assert.ok(z.sh >= Math.round(z.svgH) + 30, 'scrollHeight must cover the zoomed SVG');
      assert.ok(z.right <= z.wr + 1 && z.bottom <= z.wb + 1, 'bottom-right must be reachable');
      assert.ok(z.right > z.wr - 80 && z.bottom > z.wb - 80, 'should be able to scroll near the edge');
      await page.click('#btn-fit'); await page.waitForTimeout(60);
      const f = await page.evaluate(() => {
        const w = document.getElementById('canvas-wrap'), svg = document.querySelector('#canvas svg');
        const sr = svg.getBoundingClientRect(), wr = w.getBoundingClientRect();
        return { zoom: document.getElementById('zoom-label').textContent, sw: w.scrollWidth, cw: w.clientWidth,
          inside: sr.left >= wr.left && sr.right <= wr.right + 0.5 && sr.top >= wr.top && sr.bottom <= wr.bottom + 0.5 };
      });
      assert.ok(parseFloat(f.zoom) < 100);
      assert.ok(f.inside); assert.ok(f.sw <= f.cw);
    } finally { await ctx.close(); }
  });

  await t.test('default SVG and PNG exports download valid files; PNG is a real raster', async () => {
    const { ctx, page, errors } = await open();
    try {
      await page.click('#btn-export');
      assert.equal(await page.locator('.export-card').count(), 5);
      const [ds] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('[data-export="svg"]')]);
      const svgPath = path.join(tmp, 'default.svg'); await ds.saveAs(svgPath);
      const svg = fs.readFileSync(svgPath, 'utf8');
      assert.equal(ds.suggestedFilename(), 'chromosome_map.svg');
      assert.ok((svg.match(/class="export-watermark"/g) || []).length >= 5);
      assert.equal(await page.isVisible('#modal'), false);
      await page.keyboard.press('Control+e');
      await page.click('[data-export="png"]');
      await page.waitForSelector('#raster-scale');
      assert.match(await page.textContent('#raster-size'), /^\d+ × \d+ px$/);
      const pngSize = (await page.textContent('#raster-size')).match(/(\d+) × (\d+) px/).slice(1).map(Number);
      const [dp] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#modal-ok')]);
      const pngPath = path.join(tmp, 'default.png'); await dp.saveAs(pngPath);
      const png = fs.readFileSync(pngPath);
      assert.equal(dp.suggestedFilename(), 'chromosome_map.png');
      assert.equal(png.slice(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(png.readUInt32BE(16), pngSize[0]);
      assert.equal(png.readUInt32BE(20), pngSize[1]);
      assert.ok(pngSize[0] >= 2400);
      assert.ok(png.length > 100000);
      assert.match(await page.textContent('#toast'), /PNG 已保存/);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });


  await t.test('JPG and TIFF exports are valid files at the chosen scale and quality', async () => {
    const { ctx, page, errors } = await open();
    try {
      // JPG：1×、90% 质量，用 Edge 自己解码核对像素尺寸
      await page.click('#btn-export'); await page.click('[data-export="jpg"]');
      await page.waitForSelector('#raster-scale');
      assert.equal(await page.locator('#raster-quality').count(), 1);
      await page.selectOption('#raster-scale', '1'); await page.selectOption('#raster-quality', '0.9');
      const jpegSize = (await page.textContent('#raster-size')).match(/(\d+) × (\d+) px/).slice(1).map(Number);
      const [dj] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('#modal-ok')]);
      const jpgPath = path.join(tmp, 'out.jpg'); await dj.saveAs(jpgPath);
      const jpg = fs.readFileSync(jpgPath);
      assert.equal(dj.suggestedFilename(), 'chromosome_map.jpg');
      assert.equal(jpg.slice(0, 3).toString('hex'), 'ffd8ff'); assert.ok(jpg.length > 10000);
      const jpgDims = await page.evaluate(async (b64) => {
        const blob = await (await fetch('data:image/jpeg;base64,' + b64)).blob();
        const img = await createImageBitmap(blob); return { w: img.width, h: img.height };
      }, jpg.toString('base64'));
      assert.deepEqual([jpgDims.w, jpgDims.h], jpegSize);
      await page.waitForFunction(() => document.getElementById('toast').textContent.includes('JPG 已保存'));

      // TIFF：验证 IFD 标签、分辨率、位数、单条带字节数
      await page.click('#btn-export'); await page.click('[data-export="tiff"]');
      await page.waitForSelector('#raster-scale');
      assert.equal(await page.locator('#raster-quality').count(), 0);
      await page.selectOption('#raster-scale', '1');
      const tiffSize = (await page.textContent('#raster-size')).match(/(\d+) × (\d+) px/).slice(1).map(Number);
      const [dt] = await Promise.all([page.waitForEvent('download', { timeout: 30000 }), page.click('#modal-ok')]);
      const tiffPath = path.join(tmp, 'out.tiff'); await dt.saveAs(tiffPath);
      const tif = fs.readFileSync(tiffPath);
      assert.equal(dt.suggestedFilename(), 'chromosome_map.tiff');
      assert.equal(tif.slice(0, 4).toString('hex'), '49492a00');
      const ifd = tif.readUInt32LE(4); assert.equal(tif.readUInt16LE(ifd), 14);
      const tags = {};
      for (let i = 0; i < 14; i++) {
        const off = ifd + 2 + i * 12; const tag = tif.readUInt16LE(off); const type = tif.readUInt16LE(off + 2); const count = tif.readUInt32LE(off + 4);
        tags[tag] = { type, count, val: (type === 3 && count === 1) ? tif.readUInt16LE(off + 8) : tif.readUInt32LE(off + 8) };
      }
      assert.equal(tags[256].val, tiffSize[0]); assert.equal(tags[257].val, tiffSize[1]);
      assert.equal(tags[259].val, 1); assert.equal(tags[262].val, 2); assert.equal(tags[277].val, 3);
      assert.equal(tags[258].type, 3); assert.equal(tags[258].count, 3);
      assert.deepEqual([tif.readUInt16LE(tags[258].val), tif.readUInt16LE(tags[258].val + 2), tif.readUInt16LE(tags[258].val + 4)], [8, 8, 8]);
      assert.equal(tags[282].type, 5); assert.equal(tif.readUInt32LE(tags[282].val), 300);
      assert.equal(tif.readUInt32LE(tags[282].val + 4), 1);
      assert.equal(tags[279].val, tiffSize[0] * tiffSize[1] * 3);
      assert.equal(tif.length, tags[273].val + tags[279].val);
      assert.equal(tags[273].val % 2, 0);
      await page.waitForFunction(() => document.getElementById('toast').textContent.includes('TIFF 已保存'));
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });

  await t.test('no-watermark export via donate dialog works when closed with Escape', async () => {
    const { ctx, page } = await open();
    try {
      await page.click('#btn-help'); await page.click('[data-hlp="options"]');
      await page.check('#opt-nowm'); await page.click('#modal-cancel');
      await page.click('#btn-export');
      await page.click('[data-export="svg"]');
      await page.waitForSelector('#donate-never');
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.keyboard.press('Escape')]);
      const p = path.join(tmp, 'clean.svg'); await d.saveAs(p);
      const svg = fs.readFileSync(p, 'utf8');
      assert.ok(!svg.includes('class="export-watermark"'));
      assert.ok(await page.evaluate(() => document.getElementById('modal').hidden));
      // 关掉帮助弹窗不应误触发导出；通过下载事件数量来确认没有幽灵导出。
      let extra = 0; page.on('download', () => extra++);
      await page.click('#btn-help'); await page.click('[data-hlp="help"]'); await page.click('#modal-cancel'); await page.waitForTimeout(150);
      assert.equal(extra, 0);
    } finally { await ctx.close(); }
  });

  await t.test('language switch, real parameter search, and help work in Edge', async () => {
    const { ctx, page, errors } = await open();
    try {
      await page.click('#btn-lang');
      assert.equal(await page.getAttribute('html', 'lang'), 'en');
      assert.equal(await page.textContent('.theme-card .name'), 'Classic B&W');
      await page.click('#btn-help'); await page.click('[data-hlp="help"]');
      const help = await page.textContent('#modal-body');
      assert.match(help, /Flow/); assert.ok(!help.includes('基本流程'));
      await page.click('#modal-cancel');
      await page.click('.tab[data-tab="params"]');
      await page.fill('#param-search', 'font');
      const vis = await page.evaluate(() => [...document.querySelectorAll('.prow')].filter((r) => r.style.display !== 'none').map((r) => r.dataset.key));
      assert.ok(vis.includes('title_font_family')); assert.ok(vis.includes('gene_name_font_size'));
      await page.click('#btn-lang');
      assert.equal(await page.getAttribute('html', 'lang'), 'zh-CN');
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('.prow')].some((r) => r.dataset.key === 'padding' && r.style.display === 'none')));
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });

  await t.test('Excel bundle loads only on demand; template and auto-import work', async () => {
    const { ctx, page, errors } = await open();
    try {
      assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some((e) => e.name.includes('xlsx'))), false);
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('#btn-template')]);
      const tpl = path.join(tmp, 'template.xlsx'); await d.saveAs(tpl);
      assert.equal(path.extname(tpl), '.xlsx'); assert.ok(fs.statSync(tpl).size > 10000);
      assert.equal(await page.evaluate(() => performance.getEntriesByType('resource').some((e) => e.name.includes('xlsx'))), true);
      await page.click('#btn-import');
      const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-imp="xlsx"]')]);
      await fc.setFiles(tpl);
      await page.waitForFunction(() => document.getElementById('gene-count').textContent.includes('20'), null, { timeout: 8000 });
      await page.waitForTimeout(400);
      const res = await page.evaluate(() => ({ toast: document.getElementById('toast').textContent, warn: document.getElementById('warn-list').textContent, counts: [...document.querySelectorAll('.count')].map((e) => e.textContent) }));
      assert.match(res.toast, /已导入 4 个工作表/);
      assert.ok(!res.warn.includes('无法解析'), 'chrom header row should be auto-recognised');
      assert.equal(res.counts[0], '20 个基因'); assert.equal(res.counts[1], '5 条染色体');
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });

  await t.test('uniform tick marks and shared ruler work through the real UI', async () => {
    const { ctx, page, errors } = await open();
    try {
      assert.equal(await page.locator('.prow[data-key="segment_border_width"]').count(), 0);
      assert.equal(await page.locator('.prow[data-key="shared_ruler"]').count(), 1);
      await page.click('[data-act="demo-human"]'); await page.waitForTimeout(250);
      const before = await page.evaluate(() => {
        const svg = document.querySelector('#canvas svg');
        const lines = [...svg.querySelectorAll('g[id^="chr-"] line')];
        const v = lines.find((l) => l.getAttribute('x1') === l.getAttribute('x2'));
        const rx = v.getAttribute('x1');
        const tick = lines.filter((l) => l.getAttribute('x2') === rx && l.getAttribute('y1') === l.getAttribute('y2') && l.getAttribute('x1') !== rx);
        return { rulers: lines.filter((l) => l.getAttribute('x1') === l.getAttribute('x2')).length, tickWidths: [...new Set(tick.map((l) => Math.abs(Number(l.getAttribute('x2')) - Number(l.getAttribute('x1')))))] };
      });
      assert.equal(before.rulers, 24); assert.deepEqual(before.tickWidths, [8]);
      await page.click('.tab[data-tab="params"]');
      await page.fill('#param-search', '多条染色体共用一个刻度尺'); await page.waitForTimeout(100);
      await page.locator('.prow[data-key="shared_ruler"] input[type=checkbox]').check();
      await page.waitForTimeout(300);
      const after = await page.evaluate(() => {
        const svg = document.querySelector('#canvas svg');
        const ticks = [...document.querySelectorAll('#chr-chr1 text')].filter((t) => / Mb$/.test(t.textContent));
        return { rulers: [...svg.querySelectorAll('g[id^="chr-"] line')].filter((l) => l.getAttribute('x1') === l.getAttribute('x2')).length,
          stats: document.getElementById('stats').textContent, tickXs: [...new Set(ticks.map((t) => t.getAttribute('x')))] };
      });
      assert.equal(after.rulers, 4);
      assert.match(after.stats, /布局 6 列 × 4 行/);
      assert.equal(after.tickXs.length, 1);
      assert.deepEqual(errors, []);
    } finally { await ctx.close(); }
  });
});
