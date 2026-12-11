/*
 * 染色体图谱绘制引擎（纯函数，无依赖）
 * 输入: { genes, chroms, params }
 * 输出: { svg, width, height, warnings, stats }
 * 参数体系分为 8 类，并在此基础上扩展了主题配色、渐变染色体、区段标注、着丝点标记等美化参数。
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- 工具函数
  var UNIT_DIV = { bp: 1, Kb: 1e3, Mb: 1e6, Gb: 1e9, cM: 1 };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function num(v, d) {
    var n = parseFloat(v);
    return isFinite(n) ? n : d;
  }

  // 估算文本像素宽度（无需 DOM，可在 Node 中运行）
  function textWidth(str, fs) {
    var w = 0;
    str = String(str == null ? '' : str);
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c > 0x2e7f) w += fs * 1.0;                 // CJK
      else if (c === 32) w += fs * 0.28;
      else if ('iljtI.,;:\'|!()[]{}'.indexOf(str[i]) >= 0) w += fs * 0.3;
      else if (c >= 65 && c <= 90) w += fs * 0.64;    // A-Z
      else if (c >= 48 && c <= 57) w += fs * 0.56;    // 0-9
      else if ('mwMW'.indexOf(str[i]) >= 0) w += fs * 0.85;
      else w += fs * 0.53;
    }
    return w;
  }

  function fmtPos(pos, unit, decimal, showUnit) {
    var div = UNIT_DIV[unit] || 1;
    var s = (pos / div).toFixed(decimal);
    return showUnit ? s + ' ' + unit : s;
  }

  function isNone(c) {
    return c == null || String(c).trim() === '' || String(c).trim().toLowerCase() === 'none';
  }

  // ---------------------------------------------------------------- 默认参数
  var DEFAULTS = {
    // 染色体标题
    title_show: '1',
    title_font_family: 'Times New Roman',
    title_font_size: 14,
    title_font_color: '#1f2937',
    // SVG 容器
    svg_width: 1200,
    svg_height: 800,
    svg_color: '#ffffff',
    auto_size: '1',
    // 单染色体容器
    svg_chrom_width: 300,
    svg_chrom_height: 420,
    svg_chrom_fill_color: 'none',
    svg_chrom_border_width: 1,
    svg_chrom_border_color: 'none',
    auto_container: '1',
    container_radius: 8,
    // 染色体
    chrom_init_width: 12,
    chrom_init_len: 300,
    chrom_fill_color: 'none',
    chrom_style: 'flat',          // flat | gradient | outline
    chrom_rx: 6,
    chrom_ry: 6,
    chrom_border_width: 1,
    chrom_border_color: '#111827',
    chrom_min_len: 40,
    // 基因位置线
    gene_line_color: '#374151',
    gene_line_width: 1,
    gene_line_type: '1',
    show_gene_band: '1',          // 在染色体上用色块标出基因区间
    show_gene_dot: '1',
    // 基因名称
    gene_display_type: '1',
    gene_name_font_family: 'Arial',
    gene_name_font_size: 11,
    gene_name_color: '#111827',
    geneName2chrom_margin: 14,
    label_avoid: '1',             // 标签自动避让
    label_line_height: 1.25,
    // 名称与位置线连线
    link_polyline_width: 0.8,
    link_polyline_color: '#9ca3af',
    // 基因位置
    posi_unit: 'Mb',
    posi_decimal: 2,
    posi_unit_show: '1',
    // 刻度尺
    scale_show: '1',
    scale_unit: 'Mb',
    ruler_width: 20,
    ruler_x: 26,
    ruler_KeDu_num: 10,
    scale_unit_float: 0,
    scale_color: '#374151',
    scale_font_size: 10,
    // 布局与外观
    columns: 0,                   // 0 = 自动
    gap_x: 16,
    gap_y: 16,
    padding: 24,
    chrom_order: 'input',         // input | length_desc | length_asc | name
    label_sort: 'position',       // position | id
    // 区段标注（用于标识代换、缺失、插入、易位等事件）
    show_segment: '1',
    segment_opacity: 0.85,
    segment_border_width: 1,
    segment_label_show: '1',
    segment_label_font_size: 11,
    segment_label_color: '#111827',
    segment_label_margin: 10,
    show_segment_legend: '1',
    segment_legend_font_size: 12,
    // 着丝点
    show_centromere: '1',
    centromere_style: 'narrow',         // narrow | constriction | band | line | triangle
    centromere_color: '#1d4ed8',
    centromere_waist: 0.28,
    centromere_size: 1,
    centromere_label_show: '1',
    centromere_label_font_size: 11,
    centromere_label_color: '#111827'
  };

  // ---------------------------------------------------------------- 数据解析
  function parseGenes(text, warnings) {
    var out = [];
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var line = raw.trim();
      if (!line || line.charAt(0) === '#') continue;
      var f = line.split(/[\t,;]+|\s{1,}/).filter(function (x) { return x !== ''; });
      if (f.length < 2) continue;
      var s = parseFloat(f[1]);
      var e = f.length >= 3 ? parseFloat(f[2]) : s;
      if (!isFinite(s) || !isFinite(e)) {
        if (i > 0 && /[a-zA-Z]/.test(f[0]) && /start|begin|pos/i.test(f[1] || '')) continue; // 表头
        warnings.push(tN('eng.geneRowBad', { n: i + 1, v: raw.slice(0, 60) }));
        continue;
      }
      if (e < s) { var t = s; s = e; e = t; }
      out.push({
        id: f[0],
        start: s,
        end: e,
        mid: (s + e) / 2,
        chr: f.length >= 4 ? f[3] : '',
        color: f.length >= 5 && f[4] ? f[4] : '',
        line: i + 1
      });
    }
    return out;
  }

  function parseChroms(text, warnings) {
    var out = [];
    var seen = {};
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var line = raw.trim();
      if (!line || line.charAt(0) === '#') continue;
      var f = line.split(/[\t,;]+|\s{1,}/).filter(function (x) { return x !== ''; });
      if (f.length < 2) continue;
      var len = parseFloat(f[1]);
      if (!isFinite(len) || len <= 0) {
        if (i > 0 && /length|len|长度/i.test(f[1] || '')) continue; // 表头
        warnings.push(tN('eng.chromRowBad', { n: i + 1, v: raw.slice(0, 60) }));
        continue;
      }
      if (seen[f[0]]) {
        warnings.push(tN('eng.chromDup', { v: f[0] }));
        continue;
      }
      seen[f[0]] = true;
      out.push({ id: f[0], length: len });
    }
    return out;
  }

  // ---------------------------------------------------------------- 区段解析
  // 每行：染色体  起始位置  终止位置  颜色  标注文字(可选)  样式(可选)
  var SEG_STYLE = {
    'solid': 'solid', '实心': 'solid', '填充': 'solid', 'fill': 'solid',
    'hatch': 'hatch', '斜线': 'hatch', '斜纹': 'hatch',
    'stripe': 'stripe', '横纹': 'stripe', '横线': 'stripe',
    'dots': 'dots', '点状': 'dots', '点': 'dots',
    'outline': 'outline', '边框': 'outline', '仅边框': 'outline', '空心': 'outline'
  };

  function parseSegments(text, warnings) {
    var out = [];
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var line = raw.trim();
      if (!line || line.charAt(0) === '#') continue;
      var f = line.indexOf('\t') >= 0
        ? line.split(/\t+/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; })
        : line.split(/[\s,;]+/).filter(function (x) { return x !== ''; });
      if (f.length < 3) {
        warnings.push(tN('eng.segColsBad', { n: i + 1, v: raw.slice(0, 60) }));
        continue;
      }
      var a = parseFloat(f[1]), b = parseFloat(f[2]);
      if (!isFinite(a) || !isFinite(b)) {
        if (i > 0 && /start|begin|起始|位置/i.test(f[1] || '')) continue; // 表头
        warnings.push(tN('eng.segPosBad', { n: i + 1, v: raw.slice(0, 60) }));
        continue;
      }
      if (b < a) { var t = a; a = b; b = t; }
      var styleRaw = f.length >= 6 ? String(f[5]).toLowerCase() : 'solid';
      out.push({
        chr: f[0],
        start: a,
        end: b,
        mid: (a + b) / 2,
        color: f.length >= 4 && f[3] ? f[3] : '#ef4444',
        label: f.length >= 5 ? f[4] : '',
        style: SEG_STYLE[styleRaw] || 'solid',
        line: i + 1
      });
    }
    return out;
  }

  // ---------------------------------------------------------------- 着丝点解析
  // 每行：染色体  位置  [终止位置]  [标注文字]
  //   2 列：染色体 + 位置（点状着丝点）
  //   3 列且第 3 列为数字：染色体 + 起始 + 终止（区间着丝点）
  //   3 列且第 3 列非数字：染色体 + 位置 + 标注文字
  //   4 列：染色体 + 起始 + 终止 + 标注文字
  function parseCentromeres(text, warnings) {
    var out = [];
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var raw = lines[i];
      var line = raw.trim();
      if (!line || line.charAt(0) === '#') continue;
      var f = line.indexOf('\t') >= 0
        ? line.split(/\t+/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; })
        : line.split(/[\s,;]+/).filter(function (x) { return x !== ''; });
      if (f.length < 2) {
        warnings.push(tN('eng.cenColsBad', { n: i + 1, v: raw.slice(0, 60) }));
        continue;
      }
      var a = parseFloat(f[1]);
      if (!isFinite(a)) {
        if (i > 0 && /pos|position|位置|着丝点/i.test(f[1] || '')) continue; // 表头
        warnings.push(tN('eng.cenPosBad', { n: i + 1, v: raw.slice(0, 60) }));
        continue;
      }
      var b = a, label = '';
      var third = f.length >= 3 ? parseFloat(f[2]) : NaN;
      if (isFinite(third)) {
        b = third;
        if (f.length >= 4) label = f[3];
      } else if (f.length >= 3) {
        label = f[2];
      }
      if (b < a) { var t = a; a = b; b = t; }
      out.push({ chr: f[0], start: a, end: b, mid: (a + b) / 2, label: label, line: i + 1 });
    }
    return out;
  }

  // ---------------------------------------------------------------- 标签避让
  function stackLabels(items, yMin, yMax, minGap) {
    // items: [{y, ...}] 已按 y 升序；返回带 labelY 的数组
    var n = items.length;
    var ys = items.map(function (it) { return Math.max(yMin, Math.min(yMax, it.y)); });
    if (n === 0) return ys;
    var space = yMax - yMin;
    if (n * minGap > space) minGap = Math.max(1, space / n);
    for (var pass = 0; pass < 4; pass++) {
      // 自上而下推开
      for (var i = 1; i < n; i++) {
        if (ys[i] - ys[i - 1] < minGap) ys[i] = ys[i - 1] + minGap;
      }
      // 越界则整体上移
      var over = ys[n - 1] - yMax;
      if (over > 0) {
        for (var j = n - 1; j >= 0; j--) {
          ys[j] -= over;
          if (j > 0 && ys[j] - ys[j - 1] >= minGap) break;
        }
      }
      var under = yMin - ys[0];
      if (under > 0) {
        for (var k = 0; k < n; k++) {
          ys[k] += under;
          if (k < n - 1 && ys[k + 1] - ys[k] >= minGap) break;
        }
      }
    }
    return ys;
  }

  // ---------------------------------------------------------------- 主渲染
  function render(input) {
    var warnings = [];
    var P = {};
    var k;
    for (k in DEFAULTS) P[k] = DEFAULTS[k];
    if (input.params) for (k in input.params) P[k] = input.params[k];

    var genes = input.genes || [];
    var chroms = input.chroms || [];
    var segments = input.segments || [];
    var segOn = String(P.show_segment) !== '0' && segments.length > 0;
    var segLabelOn = segOn && String(P.segment_label_show) !== '0';
    var segFs = num(P.segment_label_font_size, 11);
    var segMargin = num(P.segment_label_margin, 10);
    var segOpacity = Math.max(0, Math.min(1, num(P.segment_opacity, 0.85)));
    var segBorderW = num(P.segment_border_width, 1);
    var segLegendOn = segOn && String(P.show_segment_legend) !== '0';
    var legFs = num(P.segment_legend_font_size, 12);

    var centromeres = input.centromeres || [];
    var cenOn = String(P.show_centromere) !== '0' && centromeres.length > 0;
    var cenLabelOn = cenOn && String(P.centromere_label_show) !== '0';
    var cenFs = num(P.centromere_label_font_size, 11);
    var cenStyle = String(P.centromere_style || 'narrow');
    var cenColor = isNone(P.centromere_color) ? '#111827' : P.centromere_color;
    var cenWaist = Math.max(0, Math.min(0.5, num(P.centromere_waist, 0.35)));
    var cenSize = Math.max(0.2, num(P.centromere_size, 1));

    if (!chroms.length) {
      return { svg: emptySvg(P), width: P.svg_width, height: 200, warnings: [t('eng.noChroms')], stats: {} };
    }

    // 排序
    var order = P.chrom_order;
    if (order === 'length_desc') chroms = chroms.slice().sort(function (a, b) { return b.length - a.length; });
    else if (order === 'length_asc') chroms = chroms.slice().sort(function (a, b) { return a.length - b.length; });
    else if (order === 'name') chroms = chroms.slice().sort(function (a, b) {
      return String(a.id).localeCompare(String(b.id), undefined, { numeric: true });
    });

    var maxLen = 0;
    chroms.forEach(function (c) { if (c.length > maxLen) maxLen = c.length; });

    // 按染色体分组
    var byChr = {};
    chroms.forEach(function (c) { byChr[c.id] = []; });
    var orphan = 0;
    genes.forEach(function (g) {
      if (byChr[g.chr]) byChr[g.chr].push(g);
      else orphan++;
    });
    if (orphan) warnings.push(tN('eng.orphanGenes', { n: orphan }));
    // 区段按染色体分组
    var segByChr = {};
    chroms.forEach(function (c) { segByChr[c.id] = []; });
    var segOrphan = 0;
    if (segOn) {
      segments.forEach(function (sg) {
        if (!segByChr[sg.chr]) { segOrphan++; return; }
        var cl = 0;
        chroms.forEach(function (c) { if (c.id === sg.chr) cl = c.length; });
        if (sg.start >= cl) {
          warnings.push(tN('eng.segStartOOB', { chr: sg.chr, s: sg.start, e: sg.end }));
          return;
        }
        if (sg.end > cl) {
          warnings.push(tN('eng.segEndOOB', { chr: sg.chr, s: sg.start, e: sg.end, v: cl }));
          sg.end = cl;
          sg.mid = (sg.start + sg.end) / 2;
        }
        segByChr[sg.chr].push(sg);
      });
      if (segOrphan) warnings.push(tN('eng.segOrphan', { n: segOrphan }));
    }
    // 着丝点按染色体分组
    var cenByChr = {};
    chroms.forEach(function (c) { cenByChr[c.id] = []; });
    var cenOrphan = 0;
    if (cenOn) {
      centromeres.forEach(function (cn) {
        if (!cenByChr[cn.chr]) { cenOrphan++; return; }
        var cl = 0;
        chroms.forEach(function (c) { if (c.id === cn.chr) cl = c.length; });
        if (cn.start >= cl) {
          warnings.push(tN('eng.cenStartOOB', { chr: cn.chr, p: cn.start }));
          return;
        }
        if (cn.end > cl) {
          warnings.push(tN('eng.cenEndOOB', { chr: cn.chr, p: cn.end, v: cl }));
          cn.end = cl;
          cn.mid = (cn.start + cn.end) / 2;
        }
        cenByChr[cn.chr].push(cn);
      });
      if (cenOrphan) warnings.push(tN('eng.cenOrphan', { n: cenOrphan }));
    }
    var emptyChr = chroms.filter(function (c) { return byChr[c.id].length === 0; });
    if (emptyChr.length) warnings.push(tN('eng.emptyChr', { v: emptyChr.map(function (c) { return c.id; }).join('、') }));

    var fs = num(P.gene_name_font_size, 11);
    var tfs = num(P.title_font_size, 14);
    var displayType = String(P.gene_display_type);
    var showName = displayType !== '6';
    var nameLeft = showName && (displayType === '1' || displayType === '2' || displayType === '4');
    var nameRight = showName && (displayType === '1' || displayType === '3' || displayType === '5');
    var posLeft = displayType === '5';
    var posRight = displayType === '4';
    var margin = num(P.geneName2chrom_margin, 14);
    var lineH = fs * num(P.label_line_height, 1.25);
    var rulerX = num(P.ruler_x, 26);
    var rulerW = num(P.ruler_width, 20);
    var sfs = num(P.scale_font_size, 10);
    var scaleOn = String(P.scale_show) !== '0';

    // 每个染色体的基因排序
    chroms.forEach(function (c) {
      var arr = byChr[c.id];
      if (P.label_sort === 'id') arr.sort(function (a, b) { return String(a.id).localeCompare(String(b.id), undefined, { numeric: true }); });
      else arr.sort(function (a, b) { return a.mid - b.mid || a.start - b.start; });
    });

    // 预计算每条染色体的布局尺寸
    var tickCount = Math.max(1, Math.round(num(P.ruler_KeDu_num, 10)));
    var scaleDiv = UNIT_DIV[P.scale_unit] || 1;
    var tickLabelW = 0;
    for (var ti = 0; ti <= tickCount; ti++) {
      var lab = (maxLen / scaleDiv * ti / tickCount).toFixed(num(P.scale_unit_float, 0));
      tickLabelW = Math.max(tickLabelW, textWidth(lab, sfs));
    }
    var rulerArea = scaleOn ? rulerX + Math.max(rulerW, tickLabelW + 6) : 0;

    function chromPx(len) {
      var px = num(P.chrom_init_len, 300) * len / maxLen;
      return Math.max(num(P.chrom_min_len, 40), px);
    }

    var layout = chroms.map(function (c) {
      var genes2 = byChr[c.id];
      var nameW = 0, posW = 0;
      genes2.forEach(function (g) {
        nameW = Math.max(nameW, textWidth(g.id, fs));
        var p = fmtPos(g.mid, P.posi_unit, num(P.posi_decimal, 2), String(P.posi_unit_show) !== '0');
        posW = Math.max(posW, textWidth(p, fs));
      });
      var leftLabelW = Math.max(nameLeft ? nameW : 0, posLeft ? posW : 0);
      var rightLabelW = Math.max(nameRight ? nameW : 0, posRight ? posW : 0);
      var segW = 0;
      if (segLabelOn) {
        segByChr[c.id].forEach(function (sg) {
          if (sg.label) segW = Math.max(segW, textWidth(sg.label, segFs));
        });
      }
      if (cenLabelOn) {
        cenByChr[c.id].forEach(function (cn) {
          var lab = cn.label || t('cenDefault');
          segW = Math.max(segW, textWidth(lab, cenFs));
        });
      }
      var segArea = segW ? segW + segMargin + 8 : 0;
      var barW = num(P.chrom_init_width, 12);
      var padIn = 10;
      var w = padIn + rulerArea + (leftLabelW ? leftLabelW + margin : 0) + barW + (rightLabelW ? rightLabelW + margin : 0) + segArea + padIn;
      var titleH = String(P.title_show) !== '0' ? tfs * 1.7 : 4;
      var h = titleH + chromPx(c.length) + 12;
      return { chr: c, genes: genes2, segs: segByChr[c.id], cens: cenByChr[c.id], w: w, h: h, barW: barW, titleH: titleH, leftLabelW: leftLabelW, rightLabelW: rightLabelW, segW: segW, segArea: segArea };
    });

    // 容器尺寸（auto_container 关闭时使用用户给定值）
    var autoC = String(P.auto_container) !== '0';
    var cw = Math.max.apply(null, layout.map(function (l) { return l.w; }));
    var ch = Math.max.apply(null, layout.map(function (l) { return l.h; }));
    if (!autoC) {
      cw = num(P.svg_chrom_width, 300);
      ch = num(P.svg_chrom_height, 420);
    }
    layout.forEach(function (l) {
      if (!autoC && (l.w > cw + 1 || l.h > ch + 1)) {
        warnings.push('染色体 ' + l.chr.id + ' 的内容超出单染色体容器，建议开启“自动调整容器大小”或调大容器宽高。');
      }
    });

    // 导出水印：每条染色体下方各一条（只在导出时由调用方传入 watermark 才绘制，预览不显示）
    var wmText = input.watermark ? String(input.watermark.text || '') : '';
    var wmOn = !!wmText;
    var wmFs = 0, wmOp = 1, wmColor = '#e60012', wmLines = [], wmLineH = 0, wmPerH = 0;
    if (wmOn) {
      wmFs = Math.max(10, num(input.watermark.fontSize, 24));
      wmOp = Math.max(0.05, Math.min(1, num(input.watermark.opacity, 1)));
      wmColor = isNone(input.watermark.color) ? '#e60012' : input.watermark.color;
      // 按容器宽度自动折行（不缩小字号），保证水印字够大
      var wmAvail = Math.max(60, cw - 8);
      var wmCur = '';
      wmLines = [];
      for (var wi0 = 0; wi0 < wmText.length; wi0++) {
        var wmCh = wmText.charAt(wi0);
        if (wmCur && textWidth(wmCur + wmCh, wmFs) > wmAvail) { wmLines.push(wmCur); wmCur = ''; }
        wmCur += wmCh;
      }
      if (wmCur) wmLines.push(wmCur);
      wmLineH = Math.ceil(wmFs * 1.3);
      wmPerH = wmLines.length * wmLineH + 10;
      layout.forEach(function (l) { l.h += wmPerH; });
      ch = Math.max.apply(null, layout.map(function (l) { return l.h; }));
      if (!autoC) ch = Math.max(ch, num(P.svg_chrom_height, 420) + wmPerH);
    }

    // 网格排布
    var pad = num(P.padding, 24);
    var gapX = num(P.gap_x, 16), gapY = num(P.gap_y, 16);
    var svgW = num(P.svg_width, 1200);
    var cols = Math.round(num(P.columns, 0));
    if (cols <= 0) cols = Math.max(1, Math.floor((svgW - pad * 2 + gapX) / (cw + gapX)));
    cols = Math.max(1, Math.min(cols, layout.length));
    var rows = Math.ceil(layout.length / cols);
    var autoSize = String(P.auto_size) !== '0';
    var svgH = autoSize ? Math.max(120, pad * 2 + rows * ch + (rows - 1) * gapY) : num(P.svg_height, 800);
    var usedW = pad * 2 + cols * cw + (cols - 1) * gapX;
    if (usedW > svgW + 1 && autoSize) svgW = Math.ceil(usedW);

    var body = [];
    var defs = [];
    var uid = 'cm' + Math.random().toString(36).slice(2, 8);

    // 图例条目（去重，按首次出现顺序）
    var legend = [];
    if (segLegendOn) {
      var seenKey = {};
      segments.forEach(function (sg) {
        if (!segByChr[sg.chr]) return;
        var key = sg.label + '|' + sg.color + '|' + sg.style;
        if (seenKey[key]) return;
        seenKey[key] = true;
        legend.push({ label: sg.label || (sg.chr + ':' + sg.start + '-' + sg.end), color: sg.color, style: sg.style });
      });
    }
    var legendH = 0;
    if (legend.length) {
      var perRow = Math.max(1, Math.floor((svgW - pad * 2) / 160));
      legendH = 16 + Math.ceil(legend.length / perRow) * (legFs * 1.9);
      svgH += legendH;
    }

    // 纹理定义
    var patIds = {};
    function patternFor(color, style) {
      var key = style + color;
      if (patIds[key]) return patIds[key];
      var id = uid + 'p' + Object.keys(patIds).length;
      patIds[key] = id;
      if (style === 'hatch') {
        defs.push('<pattern id="' + id + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
          '<rect width="6" height="6" fill="' + esc(color) + '" fill-opacity="' + r2(segOpacity * 0.28) + '"/>' +
          '<line x1="0" y1="0" x2="0" y2="6" stroke="' + esc(color) + '" stroke-width="2.2"/></pattern>');
      } else if (style === 'stripe') {
        defs.push('<pattern id="' + id + '" width="6" height="5" patternUnits="userSpaceOnUse">' +
          '<rect width="6" height="5" fill="' + esc(color) + '" fill-opacity="' + r2(segOpacity * 0.28) + '"/>' +
          '<line x1="0" y1="0" x2="6" y2="0" stroke="' + esc(color) + '" stroke-width="2"/></pattern>');
      } else if (style === 'dots') {
        defs.push('<pattern id="' + id + '" width="6" height="6" patternUnits="userSpaceOnUse">' +
          '<rect width="6" height="6" fill="' + esc(color) + '" fill-opacity="' + r2(segOpacity * 0.22) + '"/>' +
          '<circle cx="3" cy="3" r="1.6" fill="' + esc(color) + '"/></pattern>');
      }
      return id;
    }

    // 渐变定义
    if (P.chrom_style === 'gradient') {
      defs.push(
        '<linearGradient id="' + uid + 'g" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0%" stop-color="' + esc(P.chrom_grad_start || '#dbeafe') + '"/>' +
        '<stop offset="50%" stop-color="' + esc(P.chrom_grad_mid || '#ffffff') + '"/>' +
        '<stop offset="100%" stop-color="' + esc(P.chrom_grad_end || '#bfdbfe') + '"/>' +
        '</linearGradient>');
    }

    var barFill = isNone(P.chrom_fill_color) ? 'none' : P.chrom_fill_color;
    if (P.chrom_style === 'gradient' && isNone(P.chrom_fill_color)) barFill = 'url(#' + uid + 'g)';
    if (P.chrom_style === 'outline') barFill = 'none';
    var borderColor = isNone(P.chrom_border_color) ? 'none' : P.chrom_border_color;

    layout.forEach(function (L, idx) {
      var col = idx % cols, row = Math.floor(idx / cols);
      var ox = pad + col * (cw + gapX);
      var oy = pad + row * (ch + gapY);
      var g = [];
      var chr = L.chr;
      var barLen = chromPx(chr.length);
      var barTop = oy + L.titleH;
      // 水平居中容器内容
      var contentW = L.w;
      var innerX = ox + Math.max(0, (cw - contentW) / 2);
      var barX = innerX + 10 + rulerArea + (L.leftLabelW ? L.leftLabelW + margin : 0);
      var y0 = barTop, y1 = barTop + barLen;

      // 容器
      if (!isNone(P.svg_chrom_fill_color) || (!isNone(P.svg_chrom_border_color) && num(P.svg_chrom_border_width, 1) > 0)) {
        g.push('<rect x="' + r2(ox) + '" y="' + r2(oy) + '" width="' + r2(cw) + '" height="' + r2(ch) + '" rx="' + num(P.container_radius, 8) + '" ry="' + num(P.container_radius, 8) + '" fill="' + esc(isNone(P.svg_chrom_fill_color) ? 'none' : P.svg_chrom_fill_color) + '" stroke="' + esc(isNone(P.svg_chrom_border_color) ? 'none' : P.svg_chrom_border_color) + '" stroke-width="' + num(P.svg_chrom_border_width, 1) + '"/>');
      }

      // 标题
      if (String(P.title_show) !== '0') {
        g.push('<text x="' + r2(ox + cw / 2) + '" y="' + r2(oy + tfs * 1.15) + '" text-anchor="middle" font-family="' + esc(P.title_font_family) + '" font-size="' + tfs + '" font-weight="600" fill="' + esc(P.title_font_color) + '">' + esc(chr.id) + '</text>');
      }

      // 刻度尺
      if (scaleOn) {
        var rx = barX - rulerX;
        g.push('<line x1="' + r2(rx) + '" y1="' + r2(y0) + '" x2="' + r2(rx) + '" y2="' + r2(y1) + '" stroke="' + esc(P.scale_color) + '" stroke-width="1"/>');
        for (var i = 0; i <= tickCount; i++) {
          var ty = y0 + barLen * i / tickCount;
          var major = (i === 0 || i === tickCount || i % 5 === 0);
          var tl = major ? Math.max(6, rulerW * 0.4) : Math.max(3, rulerW * 0.2);
          g.push('<line x1="' + r2(rx - tl) + '" y1="' + r2(ty) + '" x2="' + r2(rx) + '" y2="' + r2(ty) + '" stroke="' + esc(P.scale_color) + '" stroke-width="1"/>');
          var tv = (chr.length / scaleDiv * i / tickCount).toFixed(num(P.scale_unit_float, 0));
          g.push('<text x="' + r2(rx - tl - 3) + '" y="' + r2(ty + sfs * 0.35) + '" text-anchor="end" font-family="' + esc(P.gene_name_font_family) + '" font-size="' + sfs + '" fill="' + esc(P.scale_color) + '">' + esc(tv) + '</text>');
        }
        if (String(P.scale_unit_show) === '1') {
          g.push('<text x="' + r2(rx - rulerW * 0.4) + '" y="' + r2(y0 - 5) + '" text-anchor="end" font-family="' + esc(P.gene_name_font_family) + '" font-size="' + sfs + '" fill="' + esc(P.scale_color) + '">' + esc(P.scale_unit) + '</text>');
        }
      }

      // 染色体本体
      g.push('<rect x="' + r2(barX) + '" y="' + r2(y0) + '" width="' + r2(L.barW) + '" height="' + r2(barLen) + '" rx="' + num(P.chrom_rx, 6) + '" ry="' + num(P.chrom_ry, 6) + '" fill="' + esc(barFill) + '" stroke="' + esc(borderColor) + '" stroke-width="' + num(P.chrom_border_width, 1) + '"/>');

      // 区段填色（画在染色体本体之上、基因色块之下）
      if (segOn && L.segs && L.segs.length) {
        L.segs.forEach(function (sg) {
          var sy = y0 + barLen * (sg.start / chr.length);
          var ey = y0 + barLen * (sg.end / chr.length);
          var sh = Math.max(2, ey - sy);
          var fillAttr, strokeAttr;
          if (sg.style === 'outline') {
            fillAttr = 'fill="none"';
            strokeAttr = ' stroke="' + esc(sg.color) + '" stroke-width="' + r2(Math.max(1.5, segBorderW * 1.5)) + '"';
          } else if (sg.style === 'solid') {
            fillAttr = 'fill="' + esc(sg.color) + '" fill-opacity="' + r2(segOpacity) + '"';
            strokeAttr = segBorderW > 0 ? ' stroke="' + esc(sg.color) + '" stroke-width="' + r2(segBorderW) + '"' : '';
          } else {
            fillAttr = 'fill="url(#' + patternFor(sg.color, sg.style) + ')"';
            strokeAttr = ' stroke="' + esc(sg.color) + '" stroke-width="' + r2(segBorderW > 0 ? segBorderW : 1) + '"';
          }
          g.push('<rect class="segment" x="' + r2(barX) + '" y="' + r2(sy) + '" width="' + r2(L.barW) + '" height="' + r2(sh) + '" ' + fillAttr + strokeAttr + '/>');
          // 两侧加粗短横，突显区段边界
          g.push('<line x1="' + r2(barX - 4) + '" y1="' + r2(sy) + '" x2="' + r2(barX + L.barW + 4) + '" y2="' + r2(sy) + '" stroke="' + esc(sg.color) + '" stroke-width="1.4"/>');
          g.push('<line x1="' + r2(barX - 4) + '" y1="' + r2(sy + sh) + '" x2="' + r2(barX + L.barW + 4) + '" y2="' + r2(sy + sh) + '" stroke="' + esc(sg.color) + '" stroke-width="1.4"/>');
        });
      }

      // 着丝点（先收集到 cenG，稍后画在基因色块之上，避免被色块盖住）
      var cenG = [];
      if (cenOn && L.cens && L.cens.length) {
        var cenBg = isNone(P.svg_color) ? '#ffffff' : P.svg_color;
        var cenEdge = isNone(P.chrom_border_color) ? cenColor : P.chrom_border_color;
        L.cens.forEach(function (cn) {
          var cy0 = y0 + barLen * (cn.start / chr.length);
          var cy1 = y0 + barLen * (cn.end / chr.length);
          var cym = (cy0 + cy1) / 2;
          var span = cy1 - cy0;
          var half = Math.max(3, Math.min(L.barW * 0.55, Math.max(span / 2, 4 * cenSize)));
          var w2 = L.barW * cenWaist;
          if (cenStyle === 'narrow') {
            // 窄带：染色体在此处向内收腰，收腰后的部分整体填实心色
            var nh = span > 0 ? Math.max(span, 4) : Math.max(4, 6 * cenSize);
            var ny = cym - nh / 2;
            var nw = Math.max(2, L.barW - 2 * w2);
            var nxl = barX + w2, nxr = barX + L.barW - w2;
            var slope = Math.min(nh, Math.max(3, 5 * cenSize));
            // 左右各挖一个梯形缺口，形成平滑收腰
            cenG.push('<path class="centromere" d="M' + r2(barX - 0.5) + ' ' + r2(ny - slope) +
              ' L' + r2(nxl) + ' ' + r2(ny) + ' L' + r2(nxl) + ' ' + r2(ny + nh) +
              ' L' + r2(barX - 0.5) + ' ' + r2(ny + nh + slope) + ' Z" fill="' + esc(cenBg) + '"/>');
            cenG.push('<path class="centromere" d="M' + r2(barX + L.barW + 0.5) + ' ' + r2(ny - slope) +
              ' L' + r2(nxr) + ' ' + r2(ny) + ' L' + r2(nxr) + ' ' + r2(ny + nh) +
              ' L' + r2(barX + L.barW + 0.5) + ' ' + r2(ny + nh + slope) + ' Z" fill="' + esc(cenBg) + '"/>');
            // 收腰处两侧的轮廓线
            cenG.push('<path class="centromere" d="M' + r2(barX) + ' ' + r2(ny - slope) + ' L' + r2(nxl) + ' ' + r2(ny) +
              ' M' + r2(barX) + ' ' + r2(ny + nh + slope) + ' L' + r2(nxl) + ' ' + r2(ny + nh) +
              ' M' + r2(barX + L.barW) + ' ' + r2(ny - slope) + ' L' + r2(nxr) + ' ' + r2(ny) +
              ' M' + r2(barX + L.barW) + ' ' + r2(ny + nh + slope) + ' L' + r2(nxr) + ' ' + r2(ny + nh) +
              '" fill="none" stroke="' + esc(cenEdge) + '" stroke-width="' + num(P.chrom_border_width, 1) + '" stroke-linejoin="round"/>');
            // 实心窄带
            cenG.push('<rect class="centromere" x="' + r2(nxl) + '" y="' + r2(ny) + '" width="' + r2(nw) + '" height="' + r2(nh) +
              '" rx="' + r2(Math.min(2, nw / 4)) + '" fill="' + esc(cenColor) + '"/>');
          } else if (cenStyle === 'band') {
            var bh = Math.max(3, span || half * 2);
            var by = span > 0 ? cy0 : cym - bh / 2;
            cenG.push('<rect class="centromere" x="' + r2(barX) + '" y="' + r2(by) + '" width="' + r2(L.barW) + '" height="' + r2(bh) + '" fill="' + esc(cenColor) + '" fill-opacity="0.85" stroke="' + esc(cenColor) + '" stroke-width="1"/>');
          } else if (cenStyle === 'line') {
            cenG.push('<line class="centromere" x1="' + r2(barX - 4) + '" y1="' + r2(cym) + '" x2="' + r2(barX + L.barW + 4) + '" y2="' + r2(cym) + '" stroke="' + esc(cenColor) + '" stroke-width="' + r2(Math.max(1.5, 2 * cenSize)) + '"/>');
          } else if (cenStyle === 'triangle') {
            var tx = barX + L.barW, th = Math.max(5, half * 1.4), tw = Math.max(6, L.barW * 0.7);
            cenG.push('<path class="centromere" d="M' + r2(tx + 1) + ' ' + r2(cym - th) + ' L' + r2(tx + 1 + tw) + ' ' + r2(cym) + ' L' + r2(tx + 1) + ' ' + r2(cym + th) + ' Z" fill="' + esc(cenColor) + '"/>');
          } else {
            // 缢缩：左右两侧各挖一个三角形缺口
            var xl = barX - 0.5, xr = barX + L.barW + 0.5;
            cenG.push('<path class="centromere" d="M' + r2(xl) + ' ' + r2(cym - half) + ' L' + r2(xl + w2) + ' ' + r2(cym) + ' L' + r2(xl) + ' ' + r2(cym + half) + ' Z" fill="' + esc(cenBg) + '" stroke="' + esc(cenEdge) + '" stroke-width="1" stroke-linejoin="round"/>');
            cenG.push('<path class="centromere" d="M' + r2(xr) + ' ' + r2(cym - half) + ' L' + r2(xr - w2) + ' ' + r2(cym) + ' L' + r2(xr) + ' ' + r2(cym + half) + ' Z" fill="' + esc(cenBg) + '" stroke="' + esc(cenEdge) + '" stroke-width="1" stroke-linejoin="round"/>');
          }
        });
      }

      // 基因
      var items = L.genes.map(function (gene) {
        return {
          gene: gene,
          y: y0 + barLen * (gene.mid / chr.length),
          ys: y0 + barLen * (gene.start / chr.length),
          ye: y0 + barLen * (gene.end / chr.length)
        };
      });

      // 分侧：左右交替，尽量平衡
      var left = [], right = [];
      var avoid = String(P.label_avoid) !== '0';
      var capacity = Math.max(1, Math.floor(barLen / lineH));
      items.forEach(function (it, i) {
        var side = (i % 2 === 0) ? 'L' : 'R';
        if (avoid) {
          // 某侧已满则放到另一侧
          if (side === 'L' && left.length >= capacity && right.length < capacity) side = 'R';
          else if (side === 'R' && right.length >= capacity && left.length < capacity) side = 'L';
        }
        it.side = side;
        (side === 'L' ? left : right).push(it);
      });

      // 左侧文字（名称或位置）
      var leftText = [], rightText = [];
      var posStr = function (it) { return fmtPos(it.gene.mid, P.posi_unit, num(P.posi_decimal, 2), String(P.posi_unit_show) !== '0'); };
      if (displayType === '4' || displayType === '5') {
        // 每个基因两侧都标注：一侧名称、一侧位置
        items.forEach(function (it) {
          leftText.push({ it: it, text: nameLeft ? it.gene.id : posStr(it), isName: !!nameLeft });
          rightText.push({ it: it, text: nameRight ? it.gene.id : posStr(it), isName: !!nameRight });
        });
      } else {
        if (nameLeft) left.forEach(function (it) { leftText.push({ it: it, text: it.gene.id, isName: true }); });
        if (nameRight) right.forEach(function (it) { rightText.push({ it: it, text: it.gene.id, isName: true }); });
      }

      function placeSide(list, side) {
        if (!list.length) return;
        list.sort(function (a, b) { return a.it.y - b.it.y; });
        var ys = avoid ? stackLabels(list.map(function (x) { return { y: x.it.y }; }), y0 - fs * 0.4, y1 + fs * 0.4, lineH)
          : list.map(function (x) { return x.it.y; });
        list.forEach(function (x, i) { x.labelY = ys[i]; });
        list.forEach(function (x) {
          var gene = x.it.gene;
          var color = gene.color || (x.isName ? P.gene_name_color : P.gene_line_color);
          var edgeX = side === 'L' ? barX : barX + L.barW;
          var dir = side === 'L' ? -1 : 1;
          var labelX = edgeX + dir * margin;
          // 基因位置线
          var lw = num(P.gene_line_width, 1);
          if (String(P.gene_line_type) === '2') {
            [x.it.ys, x.it.ye].forEach(function (yy) {
              g.push('<line x1="' + r2(barX) + '" y1="' + r2(yy) + '" x2="' + r2(barX + L.barW) + '" y2="' + r2(yy) + '" stroke="' + esc(gene.color || P.gene_line_color) + '" stroke-width="' + lw + '"/>');
            });
          } else {
            g.push('<line x1="' + r2(barX - 3 * (side === 'L' ? 1 : 0)) + '" y1="' + r2(x.it.y) + '" x2="' + r2(barX + L.barW + 3 * (side === 'R' ? 1 : 0)) + '" y2="' + r2(x.it.y) + '" stroke="' + esc(gene.color || P.gene_line_color) + '" stroke-width="' + lw + '"/>');
          }
          // 连线
          g.push('<polyline points="' + r2(edgeX + dir * 2) + ',' + r2(x.it.y) + ' ' + r2(labelX - dir * 2) + ',' + r2(x.labelY) + '" fill="none" stroke="' + esc(P.link_polyline_color) + '" stroke-width="' + num(P.link_polyline_width, 0.8) + '"/>');
          // 文本
          g.push('<text x="' + r2(labelX) + '" y="' + r2(x.labelY + fs * 0.35) + '" text-anchor="' + (side === 'L' ? 'end' : 'start') + '" font-family="' + esc(P.gene_name_font_family) + '" font-size="' + fs + '" fill="' + esc(color) + '">' + esc(x.text) + '</text>');
        });
      }

      // 基因区间色块 & 圆点（画在染色体上方）
      if (String(P.show_gene_band) !== '0') {
        items.forEach(function (it) {
          var hh = Math.max(2, it.ye - it.ys);
          g.push('<rect x="' + r2(barX) + '" y="' + r2(it.ys) + '" width="' + r2(L.barW) + '" height="' + r2(hh) + '" fill="' + esc(it.gene.color || P.gene_line_color) + '" fill-opacity="' + (it.gene.color ? '0.85' : '0.35') + '" stroke="none"/>');
        });
      }
      if (String(P.show_gene_dot) !== '0') {
        items.forEach(function (it) {
          g.push('<circle cx="' + r2(barX + L.barW / 2) + '" cy="' + r2(it.y) + '" r="' + Math.max(1.5, Math.min(3.5, L.barW / 4)) + '" fill="' + esc(it.gene.color || P.gene_line_color) + '"/>');
        });
      }

      if (cenG.length) g.push(cenG.join(''));

      placeSide(leftText, 'L');
      placeSide(rightText, 'R');

      // 区段标注文字：位于右侧标签区之外，独立一栏，避免与基因名重叠
      var anns = [];
      if (segLabelOn && L.segs) {
        L.segs.forEach(function (sg) {
          if (sg.label) anns.push({ kind: 'seg', y: y0 + barLen * (sg.mid / chr.length), color: sg.color, text: sg.label, fs: segFs, fill: P.segment_label_color });
        });
      }
      if (cenLabelOn && L.cens) {
        L.cens.forEach(function (cn) {
          anns.push({ kind: 'cen', y: y0 + barLen * (cn.mid / chr.length), color: cenColor, text: cn.label || t('cenDefault'), fs: cenFs, fill: P.centromere_label_color });
        });
      }
      if (anns.length) {
        var segX = barX + L.barW + (L.rightLabelW ? margin + L.rightLabelW : 0) + segMargin;
        var edgeR = barX + L.barW;
        anns.sort(function (a, b) { return a.y - b.y; });
        var maxFs = 0;
        anns.forEach(function (x) { maxFs = Math.max(maxFs, x.fs); });
        var ys2 = stackLabels(anns.map(function (x) { return { y: x.y }; }), y0 - maxFs * 0.4, y1 + maxFs * 0.4, maxFs * 1.3);
        anns.forEach(function (x, i) {
          var ly = ys2[i];
          g.push('<polyline points="' + r2(edgeR + 2) + ',' + r2(x.y) + ' ' + r2(segX - 3) + ',' + r2(ly) + '" fill="none" stroke="' + esc(x.color) + '" stroke-width="1" stroke-dasharray="' + (x.kind === 'cen' ? '3,2' : 'none') + '"/>');
          if (x.kind === 'cen') {
            g.push('<circle cx="' + r2(segX + 3) + '" cy="' + r2(ly) + '" r="' + r2(Math.max(2, x.fs * 0.28)) + '" fill="' + esc(x.color) + '"/>');
            g.push('<text x="' + r2(segX + 9) + '" y="' + r2(ly + x.fs * 0.35) + '" text-anchor="start" font-family="' + esc(P.gene_name_font_family) + '" font-size="' + x.fs + '" fill="' + esc(x.fill) + '">' + esc(x.text) + '</text>');
          } else {
            g.push('<rect x="' + r2(segX) + '" y="' + r2(ly - x.fs * 0.42) + '" width="3" height="' + r2(x.fs * 0.84) + '" fill="' + esc(x.color) + '"/>');
            g.push('<text x="' + r2(segX + 6) + '" y="' + r2(ly + x.fs * 0.35) + '" text-anchor="start" font-family="' + esc(P.gene_name_font_family) + '" font-size="' + x.fs + '" fill="' + esc(x.fill) + '">' + esc(x.text) + '</text>');
          }
        });
      }

      // 水印：每条染色体下方一条，居中、红色大字
      if (wmOn) {
        var wmCx = ox + cw / 2;
        var wmTop = oy + L.titleH + barLen + 8;
        wmLines.forEach(function (ln, wi) {
          g.push('<text class="export-watermark" x="' + r2(wmCx) + '" y="' + r2(wmTop + (wi + 0.8) * wmLineH) +
            '" text-anchor="middle" font-family="' + esc(P.gene_name_font_family) + '" font-size="' + r2(wmFs) +
            '" font-weight="700" fill="' + esc(wmColor) + '" fill-opacity="' + r2(wmOp) + '">' + esc(ln) + '</text>');
        });
      }

      body.push('<g id="chr-' + esc(chr.id) + '">' + g.join('') + '</g>');
    });

    if (legend.length) {
      var lg = [];
      var ly0 = svgH - legendH + 8;
      var perRow2 = Math.max(1, Math.floor((svgW - pad * 2) / 160));
      var colW = (svgW - pad * 2) / perRow2;
      lg.push('<line x1="' + r2(pad) + '" y1="' + r2(ly0 - 4) + '" x2="' + r2(svgW - pad) + '" y2="' + r2(ly0 - 4) + '" stroke="#d1d5db" stroke-width="1"/>');
      legend.forEach(function (it, i) {
        var r = Math.floor(i / perRow2), c = i % perRow2;
        var lx = pad + c * colW, ly = ly0 + 10 + r * (legFs * 1.9);
        var fill2 = it.style === 'solid' ? esc(it.color)
          : (it.style === 'outline' ? 'none' : 'url(#' + patternFor(it.color, it.style) + ')');
        lg.push('<rect x="' + r2(lx) + '" y="' + r2(ly - legFs * 0.7) + '" width="' + r2(legFs * 1.5) + '" height="' + r2(legFs) + '" fill="' + fill2 + '" stroke="' + esc(it.color) + '" stroke-width="1"/>');
        lg.push('<text x="' + r2(lx + legFs * 1.5 + 6) + '" y="' + r2(ly + legFs * 0.32) + '" font-family="' + esc(P.gene_name_font_family) + '" font-size="' + legFs + '" fill="' + esc(P.segment_label_color) + '">' + esc(it.label) + '</text>');
      });
      body.push('<g id="segment-legend">' + lg.join('') + '</g>');
    }

    var bg = isNone(P.svg_color) ? '' :
      '<rect x="0" y="0" width="' + r2(svgW) + '" height="' + r2(svgH) + '" fill="' + esc(P.svg_color) + '"/>';

    var svg = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" version="1.1" ' +
      'width="' + r2(svgW) + '" height="' + r2(svgH) + '" viewBox="0 0 ' + r2(svgW) + ' ' + r2(svgH) + '">' +
      (defs.length ? '<defs>' + defs.join('') + '</defs>' : '') +
      bg + body.join('') + '</svg>';

    return {
      svg: svg,
      params: P,
      width: Math.ceil(svgW),
      height: Math.ceil(svgH),
      warnings: warnings,
      stats: {
        chromosomes: chroms.length,
        genes: genes.length - orphan,
        drawn: layout.reduce(function (a, l) { return a + l.genes.length; }, 0),
        segments: segOn ? layout.reduce(function (a, l) { return a + l.segs.length; }, 0) : 0,
        centromeres: cenOn ? layout.reduce(function (a, l) { return a + l.cens.length; }, 0) : 0,
        columns: cols,
        rows: rows,
        containerWidth: Math.ceil(cw),
        containerHeight: Math.ceil(ch)
      }
    };
  }

  function r2(v) { return Math.round(v * 100) / 100; }

  function emptySvg(P) {
    var w = num(P.svg_width, 1200), h = 160;
    return '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<rect width="' + w + '" height="' + h + '" fill="#ffffff"/>' +
      '<text x="' + w / 2 + '" y="' + h / 2 + '" text-anchor="middle" font-family="Microsoft YaHei" font-size="16" fill="#9ca3af">请在左侧输入染色体长度与基因位置数据，然后点击“绘制图谱”</text></svg>';
  }

  // ---------------------------------------------------------------- 主题
  var THEMES = {
    classic: {
      label: '经典黑白',
      params: {
        svg_color: '#ffffff', chrom_style: 'flat', chrom_fill_color: 'none', chrom_border_color: '#000000',
        chrom_border_width: 1, chrom_rx: 14, chrom_ry: 14, chrom_init_width: 10,
        title_font_color: '#000000', title_font_family: 'Times New Roman', title_font_size: 14,
        gene_name_font_family: 'Times New Roman', gene_name_font_size: 11, gene_name_color: '#000000',
        gene_line_color: '#000000', link_polyline_color: '#000000', link_polyline_width: 0.5,
        scale_color: '#000000', show_gene_band: '0', show_gene_dot: '0', svg_chrom_fill_color: 'none',
        svg_chrom_border_color: 'none', chrom_min_len: 40
      }
    },
    modern: {
      label: '现代蓝',
      params: {
        svg_color: '#ffffff', chrom_style: 'gradient', chrom_fill_color: 'none',
        chrom_grad_start: '#c7d2fe', chrom_grad_mid: '#eef2ff', chrom_grad_end: '#a5b4fc',
        chrom_border_color: '#4f46e5', chrom_border_width: 1.2, chrom_rx: 6, chrom_ry: 6, chrom_init_width: 14,
        title_font_color: '#312e81', title_font_family: 'Microsoft YaHei', title_font_size: 15,
        gene_name_font_family: 'Arial', gene_name_font_size: 11, gene_name_color: '#1f2937',
        gene_line_color: '#4f46e5', link_polyline_color: '#a5b4fc', link_polyline_width: 0.8,
        scale_color: '#4338ca', show_gene_band: '1', show_gene_dot: '1',
        svg_chrom_fill_color: '#f8fafc', svg_chrom_border_color: '#e2e8f0', svg_chrom_border_width: 1, container_radius: 10
      }
    },
    academic: {
      label: '学术黑白',
      params: {
        svg_color: '#ffffff', chrom_style: 'flat', chrom_fill_color: '#f3f4f6', chrom_border_color: '#111827',
        chrom_border_width: 1, chrom_rx: 6, chrom_ry: 6, chrom_init_width: 12,
        title_font_color: '#111827', title_font_family: 'Arial', title_font_size: 14,
        gene_name_font_family: 'Arial', gene_name_font_size: 10, gene_name_color: '#111827',
        gene_line_color: '#111827', link_polyline_color: '#6b7280', link_polyline_width: 0.6,
        scale_color: '#111827', show_gene_band: '1', show_gene_dot: '0',
        svg_chrom_fill_color: 'none', svg_chrom_border_color: 'none'
      }
    },
    nature: {
      label: '期刊彩图',
      params: {
        svg_color: '#ffffff', chrom_style: 'gradient', chrom_fill_color: 'none',
        chrom_grad_start: '#bbf7d0', chrom_grad_mid: '#f0fdf4', chrom_grad_end: '#86efac',
        chrom_border_color: '#15803d', chrom_border_width: 1.2, chrom_rx: 8, chrom_ry: 8, chrom_init_width: 16,
        title_font_color: '#14532d', title_font_family: 'Arial', title_font_size: 15,
        gene_name_font_family: 'Arial', gene_name_font_size: 11, gene_name_color: '#1f2937',
        gene_line_color: '#15803d', link_polyline_color: '#86efac', link_polyline_width: 0.8,
        scale_color: '#166534', show_gene_band: '1', show_gene_dot: '1',
        svg_chrom_fill_color: 'none', svg_chrom_border_color: 'none'
      }
    },
    dark: {
      label: '深色',
      params: {
        svg_color: '#0f172a', chrom_style: 'gradient', chrom_fill_color: 'none',
        chrom_grad_start: '#334155', chrom_grad_mid: '#475569', chrom_grad_end: '#1e293b',
        chrom_border_color: '#94a3b8', chrom_border_width: 1, chrom_rx: 6, chrom_ry: 6, chrom_init_width: 14,
        title_font_color: '#e2e8f0', title_font_family: 'Microsoft YaHei', title_font_size: 15,
        gene_name_font_family: 'Arial', gene_name_font_size: 11, gene_name_color: '#e2e8f0',
        gene_line_color: '#38bdf8', link_polyline_color: '#475569', link_polyline_width: 0.8,
        scale_color: '#94a3b8', show_gene_band: '1', show_gene_dot: '1',
        svg_chrom_fill_color: '#1e293b', svg_chrom_border_color: '#334155', svg_chrom_border_width: 1, container_radius: 10
      }
    }
  };

  var api = {
    DEFAULTS: DEFAULTS,
    THEMES: THEMES,
    render: render,
    parseGenes: parseGenes,
    parseChroms: parseChroms,
    parseSegments: parseSegments,
    parseCentromeres: parseCentromeres,
    textWidth: textWidth
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ChromoEngine = api;
})(typeof window !== 'undefined' ? window : this);
