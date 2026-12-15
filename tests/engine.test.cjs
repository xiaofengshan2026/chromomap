const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { loadEngine } = require('./helpers.cjs');

const { E } = loadEngine('zh');
const mkGene = (id, start, end, chr = 'C') => ({ id, start, end, mid: (start + end) / 2, chr, color: '' });
const mkChrom = (id = 'C', length = 1000) => ({ id, length });
const cleanParams = (extra = {}) => Object.assign({ scale_show: '0', show_gene_band: '0', show_gene_dot: '0', show_segment: '0', show_centromere: '0', title_show: '0' }, extra);
const namesIn = (svg) => [...svg.matchAll(/>GENE[0-9]+<\/text>/g)].map((m) => m[0].slice(1, -7));

test('Tab parser keeps empty optional columns in place', () => {
  const seg = E.parseSegments('Chr1\t10\t20\t#f00\t\t斜线', []);
  assert.equal(seg.length, 1);
  assert.equal(seg[0].label, '');
  assert.equal(seg[0].style, 'hatch');
  const cen = E.parseCentromeres('Chr1\t10\t\tCEN', []);
  assert.equal(cen[0].end, 10);
  assert.equal(cen[0].label, 'CEN');
  const cen3 = E.parseCentromeres('Chr1\t10\tCEN', []);
  assert.equal(cen3[0].label, 'CEN');
  assert.equal(cen3[0].end, 10);
});

test('first-row headers are auto recognised, and warning line numbers account for a header', () => {
  const gw = []; const g = E.parseGenes('gene_id\tgene_start\tgene_end\tchr_id\nG1\t1\t2\tC', gw);
  assert.equal(g.length, 1); assert.equal(gw.length, 0); assert.equal(g[0].line, 2);
  const cw = []; const c = E.parseChroms('chr_id\tchr_length\nC\t100', cw);
  assert.equal(c.length, 1); assert.equal(cw.length, 0);
  const bad = []; E.parseGenes('G1\tbad\t3\tC', bad, 1);
  assert.match(bad[0], /第 2 行/);
});

test('prototype-named chromosome ids work in parsing and rendering', () => {
  const w = []; const c = E.parseChroms('toString\t100\nconstructor\t200\n__proto__\t300', w);
  assert.equal(c.length, 3); assert.equal(w.length, 0);
  const r = E.render({ chroms: c, genes: [mkGene('g', 10, 20, 'toString'), mkGene('h', 10, 20, 'constructor')], params: {} });
  assert.equal(r.stats.drawn, 2);
  assert.ok(r.warnings.every((w) => !w.includes('重复')));
});

test('render is non-mutating and rejects/clips out-of-range genes with warnings', () => {
  const genes = [mkGene('in', 100, 200, 'Chr1'), mkGene('cut', 900, 1200, 'Chr1'), mkGene('out', 1050, 1100, 'Chr1')];
  const segs = [{ chr: 'Chr1', start: 900, end: 1200, mid: 1050, color: 'red', label: 'OK', style: 'solid' }];
  const cens = [{ chr: 'Chr1', start: 950, end: 1300, mid: 1125, label: 'CEN' }];
  const input = { chroms: [mkChrom('Chr1')], genes, segments: segs, centromeres: cens, params: {} };
  const before = JSON.stringify({ genes, segs, cens });
  const r1 = E.render(input); const r2 = E.render(input);
  assert.equal(JSON.stringify({ genes, segs, cens }), before);
  assert.equal(r1.stats.drawn, 2);
  assert.equal(r1.stats.segments, 1); assert.equal(r1.stats.centromeres, 1);
  assert.ok(r1.warnings.some((w) => w.includes('cut') && w.includes('截断')));
  assert.ok(r1.warnings.some((w) => w.includes('out') && w.includes('忽略')));
  assert.equal(r2.warnings.length, r1.warnings.length);
  assert.ok(!r1.svg.includes('NaN') && !r1.svg.includes('Infinity'));
});

test('ignored out-of-range segment does not leak into the legend', () => {
  const r = E.render({
    chroms: [mkChrom('C', 1000)], genes: [mkGene('g', 10, 20)],
    segments: [
      { chr: 'C', start: 10, end: 20, mid: 15, color: '#f00', label: 'GOOD', style: 'solid' },
      { chr: 'C', start: 2000, end: 3000, mid: 2500, color: '#0f0', label: 'BAD', style: 'solid' },
    ], params: {},
  });
  assert.ok(r.svg.includes('>GOOD<'));
  assert.ok(!r.svg.includes('>BAD<'));
  assert.equal((r.svg.match(/id="segment-legend"/g) || []).length, 1);
});

test('all six gene display modes label every gene (modes 2 and 3 used to drop half)', () => {
  const genes = Array.from({ length: 8 }, (_, i) => mkGene('GENE' + i, 50 + i * 100, 60 + i * 100));
  for (const type of ['1', '2', '3', '4', '5']) {
    const r = E.render({ chroms: [mkChrom()], genes, params: cleanParams({ gene_display_type: type, label_avoid: '1' }) });
    const names = namesIn(r.svg);
    assert.equal(names.length, 8, 'display type ' + type);
    assert.equal(new Set(names).size, 8, 'display type ' + type);
    const tags = [...r.svg.matchAll(/<text[^>]*>GENE[0-9]+<\/text>/g)].map((m) => m[0]);
    if (type === '2') assert.ok(tags.every((t) => t.includes('text-anchor="end"')));
    if (type === '3') assert.ok(tags.every((t) => t.includes('text-anchor="start"')));
  }
  const none = E.render({ chroms: [mkChrom()], genes, params: cleanParams({ gene_display_type: '6' }) });
  assert.equal(namesIn(none.svg).length, 0);
});

test('display modes 4/5 no longer draw duplicate gene position lines', () => {
  const genes = Array.from({ length: 8 }, (_, i) => mkGene('GENE' + i, 50 + i * 100, 60 + i * 100));
  const count = (type) => (E.render({ chroms: [mkChrom()], genes, params: cleanParams({ gene_display_type: type }) }).svg.match(/<line /g) || []).length;
  assert.equal(count('4'), count('1'));
  assert.equal(count('5'), count('1'));
  assert.ok(count('4') > 0);
});

test('label auto-avoidance keeps clustered labels inside the container and non-overlapping', () => {
  const genes = Array.from({ length: 24 }, (_, i) => mkGene('GENE' + i, 990, 999));
  const r = E.render({ chroms: [mkChrom()], genes, params: cleanParams({ gene_display_type: '2', label_avoid: '1' }) });
  const ys = [...r.svg.matchAll(/<text[^>]* y="([^"]+)"[^>]*>GENE[0-9]+<\/text>/g)].map((m) => Number(m[1]) - 11 * 0.35).sort((a, b) => a - b);
  assert.equal(ys.length, 24);
  const yMin = 28 - 11 * 0.4, yMax = 328 + 11 * 0.4;
  assert.ok(ys[0] >= yMin - 0.02, 'first label stays inside');
  assert.ok(ys[ys.length - 1] <= yMax + 0.02, 'last label stays inside');
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] - ys[i - 1] > 0.01, 'labels must not overlap');
});

test('out-of-range parameter values are clamped instead of throwing or producing NaN', () => {
  const r = E.render({
    chroms: [mkChrom('C', 1000)], genes: [mkGene('g', 10, 20)],
    params: { posi_decimal: -1, scale_unit_float: 99, label_line_height: 0, ruler_KeDu_num: 1e9, columns: 1e5, title_font_size: -5, svg_width: 50, padding: -20 },
  });
  assert.equal(r.params.posi_decimal, 0);
  assert.equal(r.params.scale_unit_float, 8);
  assert.equal(r.params.label_line_height, 0.6);
  assert.equal(r.params.ruler_KeDu_num, 100);
  assert.equal(r.params.columns, 100);
  assert.equal(r.params.title_font_size, 6);
  assert.equal(r.params.padding, 0);
  assert.ok(r.width >= 200);
  assert.ok(!r.svg.includes('NaN') && !r.svg.includes('Infinity'));
  const proto = JSON.parse('{"__proto__":{"padding":999},"padding":-20}');
  const rp = E.render({ chroms: [mkChrom()], genes: [mkGene('g', 1, 2)], params: proto });
  assert.equal(rp.params.padding, 0);
  assert.ok(!Object.keys(rp.params).includes('__proto__'));
  assert.ok(!Object.prototype.hasOwnProperty.call(Object.getPrototypeOf(rp.params), 'padding'));
});

test('localized empty hint and fixed-canvas overflow warnings are emitted', () => {
  const en = loadEngine('en');
  const empty = en.E.render({ chroms: [] });
  assert.ok(empty.svg.includes(en.ctx.I18N.en['eng.emptyHint']));
  assert.ok(!empty.svg.includes('请在左侧'));
  const r = E.render({ chroms: [mkChrom('C', 1000)], genes: [mkGene('g', 1, 2)], params: { auto_size: '0', svg_width: 1200, svg_height: 100 } });
  assert.ok(r.warnings.some((w) => w.includes('固定画布高度不足')));
});

test('watermark renders on every chromosome and is absent without watermark input', () => {
  const chroms = [mkChrom('C1', 1000), mkChrom('C2', 1000)];
  const genes = [mkGene('GENE1', 10, 20, 'C1'), mkGene('GENE2', 10, 20, 'C2')];
  const params = cleanParams();
  const plain = E.render({ chroms, genes, params });
  assert.equal((plain.svg.match(/class="export-watermark"/g) || []).length, 0);
  const r = E.render({ chroms, genes, params, watermark: { text: '本图片使用染色体图谱绘制器制作', fontSize: 22, opacity: 1, color: '#e60012' } });
  const n = (r.svg.match(/class="export-watermark"/g) || []).length;
  assert.ok(n >= chroms.length, 'at least one watermark line per chromosome');
  assert.ok(r.svg.includes('fill="#e60012"'));
});

test('SVG stays well-formed for every centromere style and segment style', () => {
  const genes = [mkGene('g', 10, 20, 'C')];
  for (const cenStyle of ['narrow', 'constriction', 'band', 'line', 'triangle']) {
    for (const segStyle of ['solid', 'hatch', 'stripe', 'dots', 'outline']) {
      const r = E.render({
        chroms: [mkChrom('C', 100)], genes,
        segments: [{ chr: 'C', start: 20, end: 40, mid: 30, color: '#f00', label: 'LAB<&', style: segStyle }],
        centromeres: [{ chr: 'C', start: 30, end: 40, mid: 35, label: 'CEN"&' }],
        params: { centromere_style: cenStyle },
      });
      const doc = new JSDOM(r.svg, { contentType: 'image/svg+xml' }).window.document;
      assert.equal(doc.querySelector('parsererror'), null, cenStyle + '/' + segStyle);
    }
  }
});

test('randomized valid parameter combinations stay finite and error-free', () => {
  let seed = 20261215;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const ri = (a, b) => Math.floor(rnd() * (b - a + 1)) + a;
  const pick = (a) => a[ri(0, a.length - 1)];
  for (let t = 0; t < 60; t++) {
    const chroms = Array.from({ length: ri(1, 6) }, (_, i) => ({ id: 'C' + i, length: ri(100, 50000) }));
    const genes = Array.from({ length: ri(0, 40) }, (_, i) => {
      const c = pick(chroms); const s = ri(-50, c.length + 50); const e = s + ri(0, 500);
      return { id: 'G' + i, start: s, end: e, mid: (s + e) / 2, chr: c.id, color: '' };
    });
    const segments = Array.from({ length: ri(0, 8) }, (_, i) => {
      const c = pick(chroms); const s = ri(-30, c.length + 30); const e = s + ri(0, 2000);
      return { chr: c.id, start: s, end: e, mid: (s + e) / 2, color: '#f00', label: 'S' + i, style: pick(['solid', 'hatch', 'stripe', 'dots', 'outline']) };
    });
    const centromeres = Array.from({ length: ri(0, 4) }, (_, i) => {
      const c = pick(chroms); const s = ri(-30, c.length + 30); const e = s + ri(0, 100);
      return { chr: c.id, start: s, end: e, mid: (s + e) / 2, label: 'CEN' + i };
    });
    const params = {
      gene_display_type: pick(['1', '2', '3', '4', '5', '6']), chrom_style: pick(['flat', 'gradient', 'outline']),
      centromere_style: pick(['narrow', 'constriction', 'band', 'line', 'triangle']), chrom_order: pick(['input', 'length_desc', 'length_asc', 'name']),
      label_sort: pick(['position', 'id']), label_avoid: pick(['0', '1']), auto_container: pick(['0', '1']), auto_size: pick(['0', '1']),
      columns: ri(0, 8), show_segment: pick(['0', '1']), show_centromere: pick(['0', '1']), scale_show: pick(['0', '1']),
      svg_width: ri(200, 1500), svg_height: ri(100, 1500), padding: ri(0, 50), gap_x: ri(0, 40), gap_y: ri(0, 40),
      chrom_init_len: ri(20, 800), chrom_min_len: ri(0, 200), chrom_init_width: ri(1, 40),
      gene_name_font_size: ri(4, 30), title_font_size: ri(6, 40), ruler_KeDu_num: ri(1, 20), posi_decimal: ri(0, 8),
    };
    const r = E.render({ chroms, genes, segments, centromeres, params, watermark: rnd() < 0.4 ? { text: 'test 水印', fontSize: 22 } : undefined });
    assert.ok(Number.isFinite(r.width) && Number.isFinite(r.height));
    assert.ok(!/NaN|undefined|Infinity/.test(r.svg), 'finite SVG at randomized case ' + t);
  }
});

test('ruler tick text never overlaps left-side gene labels', () => {
  const genes = Array.from({ length: 6 }, (_, i) => mkGene('GENE_LEFT_' + i, 100 + i * 110, 150 + i * 110, 'C'));
  const r = E.render({ chroms: [mkChrom('C', 1000)], genes, params: cleanParams({ gene_display_type: '2', scale_show: '1', scale_unit_show: '1', ruler_KeDu_num: 10 }) });
  const doc = new JSDOM(r.svg, { contentType: 'image/svg+xml' }).window.document;
  const texts = [...doc.querySelectorAll('text')];
  const fs = 11;
  const tickLike = texts.filter((t) => t.getAttribute('text-anchor') === 'end' && /^-?\d+(?:\.\d+)?(?:\s+\w+)?$/.test(t.textContent));
  const geneLabels = texts.filter((t) => t.textContent.indexOf('GENE_LEFT_') === 0);
  assert.equal(geneLabels.length, 6);
  const tickRight = Math.max(...tickLike.map((t) => Number(t.getAttribute('x'))));
  const geneLeft = Math.min(...geneLabels.map((t) => Number(t.getAttribute('x')) - E.textWidth(t.textContent, Number(t.getAttribute('font-size')) || fs)));
  assert.ok(geneLeft >= tickRight + 4, 'gene labels must start clear of ruler tick text: ' + geneLeft + ' vs ' + tickRight);
});

test('show ruler unit appends the unit to every tick label like MG2C', () => {
  const params = cleanParams({ scale_show: '1', scale_unit: 'Mb', scale_unit_show: '1', scale_font_size: 10, ruler_KeDu_num: 4, ruler_length: 100 });
  const r = E.render({ chroms: [mkChrom('C', 100000000)], genes: [], params });
  const doc = new JSDOM(r.svg, { contentType: 'image/svg+xml' }).window.document;
  const labels = [...doc.querySelectorAll('text')].map((t) => t.textContent);
  assert.ok(labels.includes('0 Mb')); assert.ok(labels.includes('25 Mb')); assert.ok(labels.includes('100 Mb'));
  const off = E.render({ chroms: [mkChrom('C', 100000000)], genes: [], params: Object.assign({}, params, { scale_unit_show: '0' }) });
  assert.ok(!off.svg.includes(' Mb</text>'));
});

test('ruler length shortens the vertical ruler and its value range; ruler_width only controls tick mark length', () => {
  const base = cleanParams({ scale_show: '1', scale_unit: 'Mb', scale_unit_show: '1', scale_font_size: 10, ruler_KeDu_num: 10, ruler_width: 20, scale_color: '#010203' });
  const measure = (extra) => {
    const r = E.render({ chroms: [mkChrom('C', 100000000)], genes: [], params: Object.assign({}, base, extra) });
    const d = new JSDOM(r.svg, { contentType: 'image/svg+xml' }).window.document;
    const lines = [...d.querySelectorAll('line')].filter((l) => l.getAttribute('stroke') === '#010203');
    const v = lines.find((l) => l.getAttribute('x1') === l.getAttribute('x2'));
    const hs = lines.filter((l) => l.getAttribute('x1') !== l.getAttribute('x2')).map((l) => Math.abs(Number(l.getAttribute('x2')) - Number(l.getAttribute('x1'))));
    const ticks = [...d.querySelectorAll('text')].map((t) => t.textContent).filter((s) => / Mb$/.test(s));
    return { span: Number(v.getAttribute('y2')) - Number(v.getAttribute('y1')), tickW: Math.max(...hs), ticks };
  };
  assert.equal(measure({ ruler_length: 50, ruler_width: 20 }).span, 150);
  assert.equal(measure({ ruler_length: 100, ruler_width: 20 }).span, 300);
  assert.equal(measure({ ruler_length: 100, ruler_width: 40 }).span, 300);
  assert.equal(measure({ ruler_length: 100, ruler_width: 20 }).tickW, 8);
  assert.equal(measure({ ruler_length: 100, ruler_width: 40 }).tickW, 16);
  const half = measure({ ruler_length: 50 }); assert.equal(half.ticks[half.ticks.length - 1], '50 Mb');
});

test('very short chromosomes thin their ruler ticks automatically to prevent overlapping labels', () => {
  const r = E.render({ chroms: [mkChrom('C', 59000000)], genes: [], params: cleanParams({ scale_show: '1', scale_unit: 'Mb', scale_unit_show: '1', scale_font_size: 10, ruler_KeDu_num: 10, chrom_init_len: 40, chrom_min_len: 40 }) });
  const doc = new JSDOM(r.svg, { contentType: 'image/svg+xml' }).window.document;
  const ticks = [...doc.querySelectorAll('text')].filter((t) => / Mb$/.test(t.textContent)).map((t) => ({ t: t.textContent, y: Number(t.getAttribute('y')) })).sort((a, b) => a.y - b.y);
  assert.ok(ticks.length <= 4, 'short ruler should not try to draw all 11 labels');
  for (let i = 1; i < ticks.length; i++) assert.ok(ticks[i].y - ticks[i - 1].y >= 10, 'labels must not overlap vertically');
});

test('all ruler tick marks have the same length and all tick labels share one right edge', () => {
  const r = E.render({ chroms: [mkChrom('C', 100000000)], genes: [], params: cleanParams({ scale_show: '1', scale_unit: 'Mb', scale_unit_show: '1', scale_color: '#010203', ruler_KeDu_num: 10, ruler_width: 20 }) });
  const doc = new JSDOM(r.svg, { contentType: 'image/svg+xml' }).window.document;
  const strokes = [...doc.querySelectorAll('line')].filter((l) => l.getAttribute('stroke') === '#010203' && l.getAttribute('x1') !== l.getAttribute('x2'));
  assert.ok(strokes.length >= 4);
  const widths = [...new Set(strokes.map((l) => Math.abs(Number(l.getAttribute('x2')) - Number(l.getAttribute('x1')))))];
  assert.deepEqual(widths, [8]);
  const tickX = [...doc.querySelectorAll('text')].filter((t) => / Mb$/.test(t.textContent)).map((t) => t.getAttribute('x'));
  assert.equal(new Set(tickX).size, 1, 'all tick labels must be right-aligned at the same x');
});

test('segment border width is gone and segment fills are clipped to rounded/waisted chromosome shapes', () => {
  const seg = { chr: 'C', start: 200, end: 800, mid: 500, color: '#ff0000', label: '跨着丝点', style: 'solid' };
  const cen = { chr: 'C', start: 480, end: 520, mid: 500, label: '' };
  const base = cleanParams({ show_segment: '1', show_centromere: '1', centromere_style: 'narrow', centromere_waist: 0.35, centromere_size: 1 });
  const rr = E.render({ chroms: [mkChrom('C', 1000)], genes: [], segments: [seg], centromeres: [cen], params: Object.assign({}, base, { segment_border_width: 8.5 }) });
  assert.equal(rr.params.segment_border_width, undefined, 'removed border-width parameter must be ignored');
  const doc = new JSDOM(rr.svg, { contentType: 'image/svg+xml' }).window.document;
  const sg = doc.querySelector('g.segments');
  assert.ok(sg && sg.getAttribute('clip-path'), 'segment group must use a chromosome clip path');
  const cid = sg.getAttribute('clip-path').match(/url\(#([^)]+)\)/)[1];
  const cp = doc.getElementById(cid);
  assert.ok(cp && cp.tagName === 'clipPath');
  assert.equal(cp.querySelector('path').getAttribute('clip-rule'), 'evenodd');
  const d = cp.querySelector('path').getAttribute('d');
  assert.equal((d.match(/M/g) || []).length, 3, 'rounded chromosome outline + two waist cutouts');
  const segRect = sg.querySelector('rect.segment');
  assert.equal(segRect.getAttribute('width'), String(rr.params.chrom_init_width));
  assert.equal(segRect.getAttribute('x'), doc.querySelector('#chr-C rect').getAttribute('x'));
  assert.ok(!/stroke-width="8.5"/.test(sg.outerHTML));
  const band = E.render({ chroms: [mkChrom('C', 1000)], genes: [], segments: [seg], centromeres: [cen], params: Object.assign({}, base, { centromere_style: 'band' }) });
  const bd = new JSDOM(band.svg, { contentType: 'image/svg+xml' }).window.document;
  const bcp = bd.getElementById(bd.querySelector('g.segments').getAttribute('clip-path').match(/url\(#([^)]+)\)/)[1]);
  assert.equal((bcp.querySelector('path').getAttribute('d').match(/M/g) || []).length, 1, 'no waist cutouts for band style');
});

test('shared ruler mode draws one ruler per group and scales chromosomes to the group maximum', () => {
  const chroms = [mkChrom('c1', 100000000), mkChrom('c2', 50000000), mkChrom('c3', 25000000), mkChrom('c4', 10000000)];
  const params = cleanParams({ shared_ruler: '1', columns: 2, scale_show: '1', scale_unit: 'Mb', scale_unit_show: '1', scale_color: '#010203', ruler_KeDu_num: 10 });
  const r = E.render({ chroms, genes: [], params });
  const doc = new JSDOM(r.svg, { contentType: 'image/svg+xml' }).window.document;
  const vertical = [...doc.querySelectorAll('line')].filter((l) => l.getAttribute('stroke') === '#010203' && l.getAttribute('x1') === l.getAttribute('x2'));
  assert.equal(vertical.length, 2, 'four chromosomes in two groups must show only two rulers');
  assert.equal(r.stats.columns, 2); assert.equal(r.stats.rows, 2);
  const h = (id) => Number(doc.querySelector('#chr-' + id + ' rect').getAttribute('height'));
  assert.deepEqual([h('c1'), h('c2'), h('c3'), h('c4')], [300, 150, 300, 120]);
  const txt = (id) => [...doc.querySelectorAll('#chr-' + id + ' text')].map((t) => t.textContent);
  assert.ok(txt('c1').includes('100 Mb')); assert.ok(txt('c3').includes('25 Mb'));
  assert.equal(txt('c2').length, 0); assert.equal(txt('c4').length, 0);
  const alone = E.render({ chroms, genes: [], params: Object.assign({}, params, { shared_ruler: '0' }) });
  const ad = new JSDOM(alone.svg, { contentType: 'image/svg+xml' }).window.document;
  assert.equal([...ad.querySelectorAll('line')].filter((l) => l.getAttribute('stroke') === '#010203' && l.getAttribute('x1') === l.getAttribute('x2')).length, 4);
});
