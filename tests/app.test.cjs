const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, flush } = require('./helpers.cjs');

async function withApp(opts, fn) {
  const dom = await makeApp(opts);
  try { return await fn(dom.window); } finally { dom.window.close(); }
}

// 新版导出入口：先打开“导出图谱”面板，再选格式。
function pickExport(w, kind) {
  const d = w.document;
  d.getElementById('btn-export').click();
  const card = d.querySelector('[data-export="' + kind + '"]');
  assert.ok(card, 'export card for ' + kind);
  card.click();
}

test('initial demo renders and statistics values are bold', async () => {
  await withApp({}, async (w) => {
    const d = w.document;
    assert.equal(d.querySelectorAll('#canvas svg').length, 1);
    assert.equal(d.getElementById('warnings-card').hidden, true);
    const html = d.getElementById('stats').innerHTML;
    assert.match(html, /布局 <b>3<\/b> 列 × <b>2<\/b> 行/);
    assert.match(html, /画布 <b>1200<\/b> × <b>778<\/b> px/);
    assert.equal(d.querySelectorAll('.theme-card.active').length, 1);
    assert.equal(d.querySelector('#btn-lang .lbl').textContent, 'English');
    assert.equal(d.title, '染色体图谱绘制器');
  });
});

test('language switch refreshes theme cards, colors, params, and help text', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document;
    d.getElementById('btn-lang').click();
    assert.equal(d.documentElement.lang, 'en');
    assert.equal(d.title, 'Chromosome Map Designer');
    assert.ok(d.querySelector('#btn-lang .lbl'), 'language button keeps its label span');
    assert.equal(d.querySelector('.theme-card .name').textContent, w.eval("I18N.en['theme.classicName']"));
    assert.equal(d.querySelector('#color-grid .crow span').textContent, w.eval("I18N.en['color.bg']"));
    assert.ok(d.querySelector('.prow[data-key="title_font_size"] label').textContent.startsWith(w.eval("I18N.en['p.title.size']")));
    d.getElementById('btn-help').click(); d.querySelector('[data-hlp="help"]').click();
    const en = w.eval('I18N.en');
    const expected = ['help.flow', 'help.shortcuts', 'help.preview', 'help.export', 'help.donate'].map((k) => en[k]).join('');
    const tmp = d.createElement('div'); tmp.innerHTML = expected;
    assert.equal(d.getElementById('modal-body').textContent, tmp.textContent);
    d.getElementById('modal-cancel').click();
    d.getElementById('btn-lang').click();
    assert.equal(d.documentElement.lang, 'zh-CN');
    assert.equal(d.querySelector('.theme-card .name').textContent, w.eval("I18N.zh['theme.classicName']"));
    d.getElementById('btn-help').click(); d.querySelector('[data-hlp="help"]').click();
    const zh = w.eval('I18N.zh');
    const expectZh = ['help.flow', 'help.shortcuts', 'help.preview', 'help.export', 'help.donate'].map((k) => zh[k]).join('');
    assert.equal(d.getElementById('modal-body').innerHTML, expectZh);
  });
});

test('saved English preference applies to help text on first load', async () => {
  await withApp({ lang: 'en' }, async (w) => {
    const d = w.document;
    assert.equal(d.documentElement.lang, 'en');
    d.getElementById('btn-help').click(); d.querySelector('[data-hlp="help"]').click();
    const en = w.eval('I18N.en');
    const expected = ['help.flow', 'help.shortcuts', 'help.preview', 'help.export', 'help.donate'].map((k) => en[k]).join('');
    const tmp = d.createElement('div'); tmp.innerHTML = expected;
    assert.equal(d.getElementById('modal-body').textContent, tmp.textContent);
    assert.ok(!d.getElementById('modal-body').textContent.includes('基本流程'));
  });
});

test('parameter search finds translated labels and survives a language rebuild', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document;
    d.querySelector('.tab[data-tab="params"]').click();
    const q = d.getElementById('param-search');
    q.value = '字体'; q.dispatchEvent(new w.Event('input', { bubbles: true }));
    const visible = () => [...d.querySelectorAll('.prow')].filter((r) => r.style.display !== 'none').map((r) => r.dataset.key);
    assert.ok(visible().includes('title_font_family'));
    assert.ok(visible().includes('gene_name_font_family'));
    assert.ok(visible().length > 0);
    q.value = 'font'; q.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.ok(visible().includes('title_font_family'));
    d.getElementById('btn-lang').click();
    assert.equal(q.value, 'font');
    assert.ok(visible().length > 0);
    assert.ok(!visible().includes('padding'), 'filter must be re-applied after buildParams on language change');
    q.value = ''; q.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(d.querySelectorAll('.prow').length, 76);
  });
});

test('numeric fields clamp out-of-range input and redraw safely', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document;
    d.querySelector('.tab[data-tab="params"]').click();
    const dec = d.querySelector('.prow[data-key="posi_decimal"] input[type=number]');
    dec.value = '-5'; dec.dispatchEvent(new w.Event('input', { bubbles: true })); dec.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(dec.value, '0');
    const tf = d.querySelector('.prow[data-key="title_font_size"] input[type=number]');
    tf.value = '-5'; tf.dispatchEvent(new w.Event('input', { bubbles: true })); tf.dispatchEvent(new w.Event('change', { bubbles: true }));
    assert.equal(tf.value, '6');
    await flush(240);
    assert.equal(d.querySelector('#canvas svg text[font-weight="600"]').getAttribute('font-size'), '6');
    assert.ok(!d.getElementById('canvas').innerHTML.includes('NaN'));
  });
});

test('pasted parameter JSON is validated and clamped; prototype keys are rejected', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document;
    d.getElementById('btn-paste-params').click();
    let ta = d.getElementById('param-json'); ta.value = '[]'; d.getElementById('modal-ok').click();
    assert.equal(d.getElementById('modal').hidden, false);
    assert.equal(d.getElementById('toast').textContent, w.eval("t('toast.paramsInvalid')"));
    ta.value = JSON.stringify({ title_font_size: -100, columns: 9999, label_sort: 'bogus', padding: -4, __proto__: { padding: 777 } });
    d.getElementById('modal-ok').click();
    assert.equal(d.getElementById('modal').hidden, true);
    assert.equal(d.querySelector('.prow[data-key="title_font_size"] input').value, '6');
    assert.equal(d.querySelector('.prow[data-key="columns"] input').value, '100');
    assert.equal(d.querySelector('.prow[data-key="label_sort"] select').value, 'position');
    assert.equal(d.querySelector('.prow[data-key="padding"] input').value, '0');
    assert.equal(w.Object.prototype.padding, undefined);
  });
});

test('clipboard paste shows success and copy uses the clipboard API', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document; let copied = '';
    Object.defineProperty(w.navigator, 'clipboard', {
      configurable: true,
      value: { readText: () => Promise.resolve('C1\t123'), writeText: (txt) => { copied = txt; return Promise.resolve(); } },
    });
    d.querySelector('[data-act="paste-chroms"]').click();
    await flush(30);
    assert.equal(d.getElementById('chrom_info').value, 'C1\t123');
    assert.equal(d.getElementById('toast').textContent, w.eval("t('toast.pasted')"));
    d.getElementById('btn-copy-params').click();
    await flush(30);
    assert.equal(JSON.parse(copied).title_font_size, 15);
    assert.equal(d.getElementById('toast').textContent, w.eval("t('toast.paramsCopied')"));
  });
});

test('Escape exports the clean image once and removes the stale close callback', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document; const writes = [];
    w.api.saveDialog = () => Promise.resolve({ canceled: false, filePath: 'capture.svg' });
    w.api.writeFile = (path, data) => { writes.push({ path, svg: String(data) }); return Promise.resolve({ ok: true }); };
    pickExport(w, 'svg'); await flush(20);
    assert.equal(writes.length, 1);
    assert.ok(writes[0].svg.includes('export-watermark'));
    assert.equal(d.getElementById('modal').hidden, true);
    // 打开“保存无水印版”，关闭时按 Esc 也必须照常导出无水印版。
    d.getElementById('btn-help').click(); d.querySelector('[data-hlp="options"]').click();
    const box = d.getElementById('opt-nowm'); box.checked = true; box.dispatchEvent(new w.Event('change', { bubbles: true }));
    d.getElementById('modal-cancel').click();
    pickExport(w, 'svg'); await flush(20);
    assert.equal(d.getElementById('modal-title').textContent, w.eval("t('dlg.donate')"));
    w.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await flush(30);
    assert.equal(writes.length, 2);
    assert.ok(!writes[1].svg.includes('export-watermark'));
    // 之前的捐赠弹窗关闭回调不得在别的弹窗取消时再次触发导出。
    d.getElementById('btn-help').click(); d.querySelector('[data-hlp="help"]').click(); d.getElementById('modal-cancel').click(); await flush(30);
    assert.equal(writes.length, 2);
  });
});

test('dont-show-donate preference is honored but help donation stays available', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document; const writes = [];
    w.api.saveDialog = () => Promise.resolve({ canceled: false, filePath: 'capture.svg' });
    w.api.writeFile = (path, data) => { writes.push(String(data)); return Promise.resolve({ ok: true }); };
    d.getElementById('btn-help').click(); d.querySelector('[data-hlp="options"]').click();
    const box = d.getElementById('opt-nowm'); box.checked = true; box.dispatchEvent(new w.Event('change', { bubbles: true }));
    d.getElementById('modal-cancel').click();
    pickExport(w, 'svg'); await flush(10);
    const never = d.getElementById('donate-never'); assert.ok(never, 'never checkbox is available immediately');
    never.checked = true; never.dispatchEvent(new w.Event('change', { bubbles: true }));
    d.getElementById('modal-cancel').click(); await flush(30);
    assert.equal(writes.length, 1);
    pickExport(w, 'svg'); await flush(30);
    assert.equal(d.getElementById('modal').hidden, true);
    assert.equal(writes.length, 2);
    assert.equal(w.localStorage.getItem('chromomap.donate.dismissed'), '1');
    d.getElementById('btn-help').click(); d.querySelector('[data-hlp="donate"]').click();
    assert.equal(d.getElementById('modal').hidden, false);
  });
});

test('malformed project files show an error and do not throw; valid params are clamped', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document; let fileData = 'null';
    w.api.openDialog = () => Promise.resolve({ canceled: false, filePaths: ['fake.json'] });
    w.api.readFile = () => Promise.resolve({ ok: true, data: fileData });
    d.getElementById('btn-project').click(); d.querySelector('[data-prj="open"]').click(); await flush(40);
    assert.equal(d.getElementById('toast').textContent, w.eval("t('toast.badProject')"));
    fileData = JSON.stringify({ geneText: 'C\t100', chromText: 'C\t1000', params: { title_font_size: -99, label_sort: 'bogus', padding: -5 } });
    d.getElementById('btn-project').click(); d.querySelector('[data-prj="open"]').click(); await flush(40);
    assert.equal(d.getElementById('toast').textContent, w.eval("t('toast.projectOpened')"));
    assert.equal(d.querySelector('.prow[data-key="title_font_size"] input').value, '6');
    assert.equal(d.querySelector('.prow[data-key="label_sort"] select').value, 'position');
    assert.equal(d.querySelector('.prow[data-key="padding"] input').value, '0');
  });
});


test('project save and open round-trip preserves data, params, and theme', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document; let saved = null;
    w.api.saveDialog = () => Promise.resolve({ canceled: false, filePath: 'roundtrip.cmp.json' });
    w.api.writeFile = (p, data) => { saved = data; return Promise.resolve({ ok: true }); };
    d.getElementById('btn-project').click(); d.querySelector('[data-prj="save"]').click(); await flush(20);
    assert.ok(saved); const obj = JSON.parse(saved);
    assert.equal(obj.app, 'chromomap'); assert.equal(obj.theme, 'modern');
    assert.match(obj.geneText, /AT1G06180\.1/); assert.equal(obj.params.title_font_size, 15);
    // 改掉数据再打开刚保存的工程，应恢复原来的文本与参数。
    d.getElementById('gene_info').value = ''; d.getElementById('chrom_info').value = '';
    d.querySelector('.prow[data-key="title_font_size"] input').value = '30';
    d.querySelector('.prow[data-key="title_font_size"] input').dispatchEvent(new w.Event('input', { bubbles: true }));
    w.api.openDialog = () => Promise.resolve({ canceled: false, filePaths: ['roundtrip.cmp.json'] });
    w.api.readFile = () => Promise.resolve({ ok: true, data: saved });
    d.getElementById('btn-project').click(); d.querySelector('[data-prj="open"]').click(); await flush(50);
    assert.match(d.getElementById('gene_info').value, /AT1G06180\.1/);
    assert.equal(d.querySelector('.prow[data-key="title_font_size"] input').value, '15');
    assert.equal(d.querySelector('.theme-card.active').dataset.theme, 'modern');
  });
});

test('PDF export passes the watermarked vector SVG and dimensions to the print adapter', async () => {
  await withApp({ lang: 'zh' }, async (w) => {
    const d = w.document; let payload = null;
    w.api.saveDialog = () => Promise.resolve({ canceled: false, filePath: 'map.pdf' });
    w.api.exportPdf = (p) => { payload = p; return Promise.resolve({ ok: true, printed: true }); };
    pickExport(w, 'pdf'); await flush(30);
    assert.ok(payload && payload.svg.includes('export-watermark'));
    assert.ok(payload.width > 0 && payload.height > 0); assert.equal(payload.filePath, 'map.pdf');
    assert.equal(d.getElementById('toast').textContent, w.eval("t('toast.pdfPrint')"));
  });
});

test('all translation references exist in both languages', () => {
  const { loadEngine } = require('./helpers.cjs');
  const { ctx } = loadEngine('zh');
  const zhKeys = Object.keys(ctx.I18N.zh), enKeys = Object.keys(ctx.I18N.en);
  assert.equal(zhKeys.length, enKeys.length);
  assert.deepEqual(zhKeys.filter((k) => !(k in ctx.I18N.en)), []);
  assert.deepEqual(enKeys.filter((k) => !(k in ctx.I18N.zh)), []);
});
