/* 染色体图谱绘制器 —— 界面主逻辑 */
(function () {
  'use strict';

  var E = window.ChromoEngine;
  var $ = function (id) { return document.getElementById(id); };
  var api = window.api;

  // ============================================================ 参数定义（label/desc 均走 i18n）
  var GROUPS = [
    {
      title: 'p.seg.title',
      fields: [
        { k: 'show_segment', label: 'p.seg.show', type: 'check', on: '1', off: '0', desc: 'p.seg.showDesc' },
        { k: 'segment_opacity', label: 'p.seg.opacity', type: 'number', min: 0, max: 1, step: 0.05, desc: 'p.seg.opacityDesc' },
        { k: 'segment_border_width', label: 'p.seg.border', type: 'number', unit: 'px', min: 0, max: 10, step: 0.5 },
        { k: 'segment_label_show', label: 'p.seg.labelShow', type: 'check', on: '1', off: '0' },
        { k: 'segment_label_font_size', label: 'p.seg.labelSize', type: 'number', unit: 'px', min: 6, max: 40, step: 1 },
        { k: 'segment_label_color', label: 'p.seg.labelColor', type: 'color' },
        { k: 'segment_label_margin', label: 'p.seg.labelMargin', type: 'number', unit: 'px', min: 0, max: 120, step: 1 },
        { k: 'show_segment_legend', label: 'p.seg.legend', type: 'check', on: '1', off: '0' },
        { k: 'segment_legend_font_size', label: 'p.seg.legendSize', type: 'number', unit: 'px', min: 6, max: 40, step: 1 }
      ]
    },
    {
      title: 'p.cen.title',
      fields: [
        { k: 'show_centromere', label: 'p.cen.show', type: 'check', on: '1', off: '0', desc: 'p.cen.showDesc' },
        { k: 'centromere_style', label: 'p.cen.style', type: 'select', options: [
          ['narrow', 'p.cen.styleNarrow'], ['constriction', 'p.cen.styleConstriction'], ['band', 'p.cen.styleBand'], ['line', 'p.cen.styleLine'], ['triangle', 'p.cen.styleTriangle']
        ] },
        { k: 'centromere_color', label: 'p.cen.color', type: 'color' },
        { k: 'centromere_waist', label: 'p.cen.waist', type: 'number', min: 0, max: 0.5, step: 0.02, desc: 'p.cen.waistDesc' },
        { k: 'centromere_size', label: 'p.cen.size', type: 'number', min: 0.2, max: 5, step: 0.1 },
        { k: 'centromere_label_show', label: 'p.cen.labelShow', type: 'check', on: '1', off: '0' },
        { k: 'centromere_label_font_size', label: 'p.cen.labelSize', type: 'number', unit: 'px', min: 6, max: 40, step: 1 },
        { k: 'centromere_label_color', label: 'p.cen.labelColor', type: 'color' }
      ]
    },
    {
      title: 'p.title.title',
      fields: [
        { k: 'title_show', label: 'p.title.show', type: 'check', on: '1', off: '0' },
        { k: 'title_font_family', label: 'p.title.font', type: 'text', desc: 'p.title.fontDesc' },
        { k: 'title_font_size', label: 'p.title.size', type: 'number', unit: 'px', min: 6, max: 60, step: 1 },
        { k: 'title_font_color', label: 'p.title.color', type: 'color' }
      ]
    },
    {
      title: 'p.canvas.title',
      fields: [
        { k: 'auto_size', label: 'p.canvas.autoSize', type: 'check', on: '1', off: '0', desc: 'p.canvas.autoSizeDesc' },
        { k: 'svg_width', label: 'p.canvas.width', type: 'number', unit: 'px', min: 200, max: 20000, step: 10 },
        { k: 'svg_height', label: 'p.canvas.height', type: 'number', unit: 'px', min: 100, max: 20000, step: 10 },
        { k: 'svg_color', label: 'p.canvas.bg', type: 'color', allowNone: true },
        { k: 'columns', label: 'p.canvas.columns', type: 'number', min: 0, max: 100, step: 1, desc: 'p.canvas.columnsDesc' },
        { k: 'gap_x', label: 'p.canvas.gapX', type: 'number', unit: 'px', min: 0, max: 200, step: 1 },
        { k: 'gap_y', label: 'p.canvas.gapY', type: 'number', unit: 'px', min: 0, max: 200, step: 1 },
        { k: 'padding', label: 'p.canvas.padding', type: 'number', unit: 'px', min: 0, max: 200, step: 1 },
        { k: 'chrom_order', label: 'p.canvas.order', type: 'select', options: [
          ['input', 'p.canvas.orderInput'], ['length_desc', 'p.canvas.orderLenDesc'], ['length_asc', 'p.canvas.orderLenAsc'], ['name', 'p.canvas.orderName']
        ] }
      ]
    },
    {
      title: 'p.container.title',
      fields: [
        { k: 'auto_container', label: 'p.container.auto', type: 'check', on: '1', off: '0', desc: 'p.container.autoDesc' },
        { k: 'svg_chrom_width', label: 'p.container.width', type: 'number', unit: 'px', min: 50, max: 5000, step: 5 },
        { k: 'svg_chrom_height', label: 'p.container.height', type: 'number', unit: 'px', min: 50, max: 5000, step: 5 },
        { k: 'svg_chrom_fill_color', label: 'p.container.fill', type: 'color', allowNone: true },
        { k: 'svg_chrom_border_color', label: 'p.container.border', type: 'color', allowNone: true },
        { k: 'svg_chrom_border_width', label: 'p.container.borderWidth', type: 'number', unit: 'px', min: 0, max: 20, step: 0.5 },
        { k: 'container_radius', label: 'p.container.radius', type: 'number', unit: 'px', min: 0, max: 60, step: 1 }
      ]
    },
    {
      title: 'p.chrom.title',
      fields: [
        { k: 'chrom_init_width', label: 'p.chrom.width', type: 'number', unit: 'px', min: 1, max: 200, step: 1 },
        { k: 'chrom_init_len', label: 'p.chrom.len', type: 'number', unit: 'px', min: 20, max: 5000, step: 5 },
        { k: 'chrom_min_len', label: 'p.chrom.minLen', type: 'number', unit: 'px', min: 0, max: 2000, step: 1, desc: 'p.chrom.minLenDesc' },
        { k: 'chrom_style', label: 'p.chrom.style', type: 'select', options: [
          ['flat', 'p.chrom.styleFlat'], ['gradient', 'p.chrom.styleGradient'], ['outline', 'p.chrom.styleOutline']
        ] },
        { k: 'chrom_fill_color', label: 'p.chrom.fill', type: 'color', allowNone: true },
        { k: 'chrom_grad_start', label: 'p.chrom.gradStart', type: 'color' },
        { k: 'chrom_grad_mid', label: 'p.chrom.gradMid', type: 'color' },
        { k: 'chrom_grad_end', label: 'p.chrom.gradEnd', type: 'color' },
        { k: 'chrom_border_color', label: 'p.chrom.border', type: 'color', allowNone: true },
        { k: 'chrom_border_width', label: 'p.chrom.borderWidth', type: 'number', unit: 'px', min: 0, max: 20, step: 0.5 },
        { k: 'chrom_rx', label: 'p.chrom.rx', type: 'number', unit: 'px', min: 0, max: 100, step: 1 },
        { k: 'chrom_ry', label: 'p.chrom.ry', type: 'number', unit: 'px', min: 0, max: 100, step: 1 }
      ]
    },
    {
      title: 'p.gene.title',
      fields: [
        { k: 'gene_line_type', label: 'p.gene.lineType', type: 'select', options: [
          ['1', 'p.gene.lineSingle'], ['2', 'p.gene.lineDouble']
        ] },
        { k: 'gene_line_color', label: 'p.gene.lineColor', type: 'color' },
        { k: 'gene_line_width', label: 'p.gene.lineWidth', type: 'number', unit: 'px', min: 0, max: 10, step: 0.1 },
        { k: 'show_gene_band', label: 'p.gene.band', type: 'check', on: '1', off: '0' },
        { k: 'show_gene_dot', label: 'p.gene.dot', type: 'check', on: '1', off: '0' }
      ]
    },
    {
      title: 'p.name.title',
      fields: [
        { k: 'gene_display_type', label: 'p.name.type', type: 'select', options: [
          ['1', 'p.name.type1'], ['2', 'p.name.type2'], ['3', 'p.name.type3'],
          ['4', 'p.name.type4'], ['5', 'p.name.type5'], ['6', 'p.name.type6']
        ] },
        { k: 'gene_name_font_family', label: 'p.name.font', type: 'text' },
        { k: 'gene_name_font_size', label: 'p.name.size', type: 'number', unit: 'px', min: 4, max: 60, step: 0.5 },
        { k: 'gene_name_color', label: 'p.name.color', type: 'color' },
        { k: 'geneName2chrom_margin', label: 'p.name.margin', type: 'number', unit: 'px', min: 0, max: 200, step: 1 },
        { k: 'label_avoid', label: 'p.name.avoid', type: 'check', on: '1', off: '0', desc: 'p.name.avoidDesc' },
        { k: 'label_line_height', label: 'p.name.lineHeight', type: 'number', min: 0.6, max: 3, step: 0.05 },
        { k: 'label_sort', label: 'p.name.sort', type: 'select', options: [['position', 'p.name.sortPos'], ['id', 'p.name.sortId']] },
        { k: 'link_polyline_color', label: 'p.name.linkColor', type: 'color' },
        { k: 'link_polyline_width', label: 'p.name.linkWidth', type: 'number', unit: 'px', min: 0, max: 10, step: 0.1 }
      ]
    },
    {
      title: 'p.posi.title',
      fields: [
        { k: 'posi_unit', label: 'p.posi.unit', type: 'select', options: [['Mb', 'Mb'], ['Kb', 'Kb'], ['bp', 'bp'], ['Gb', 'Gb'], ['cM', 'cM']] },
        { k: 'posi_decimal', label: 'p.posi.decimals', type: 'number', min: 0, max: 8, step: 1 },
        { k: 'posi_unit_show', label: 'p.posi.unitShow', type: 'check', on: '1', off: '0' }
      ]
    },
    {
      title: 'p.scale.title',
      fields: [
        { k: 'scale_show', label: 'p.scale.show', type: 'check', on: '1', off: '0' },
        { k: 'scale_unit', label: 'p.scale.unit', type: 'select', options: [['Mb', 'Mb'], ['Kb', 'Kb'], ['bp', 'bp'], ['Gb', 'Gb'], ['cM', 'cM']] },
        { k: 'ruler_KeDu_num', label: 'p.scale.count', type: 'number', min: 1, max: 100, step: 1, desc: 'p.scale.countDesc' },
        { k: 'scale_unit_float', label: 'p.scale.decimals', type: 'number', min: 0, max: 8, step: 1 },
        { k: 'scale_unit_show', label: 'p.scale.unitShow', type: 'check', on: '1', off: '0' },
        { k: 'ruler_x', label: 'p.scale.dist', type: 'number', unit: 'px', min: 0, max: 200, step: 1 },
        { k: 'ruler_length', label: 'p.scale.length', type: 'number', unit: '%', min: 10, max: 100, step: 5, desc: 'p.scale.lengthDesc' },
        { k: 'ruler_width', label: 'p.scale.tickLen', type: 'number', unit: 'px', min: 0, max: 200, step: 1, desc: 'p.scale.tickLenDesc' },
        { k: 'scale_color', label: 'p.scale.color', type: 'color' },
        { k: 'scale_font_size', label: 'p.scale.size', type: 'number', unit: 'px', min: 4, max: 40, step: 0.5 }
      ]
    }
  ];

  var EXTRA_DEFAULTS = {
    chrom_grad_start: '#dbeafe', chrom_grad_mid: '#ffffff', chrom_grad_end: '#bfdbfe',
    scale_unit_show: '1'
  };

  // ---- 水印与捐赠 ----
  var WM_KEY = 'chromomap.donate.dismissed';
  var NOWM_KEY = 'chromomap.export.noWatermark';

  function storeGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* 无痕模式等 */ } }
  function donateDismissed() { return storeGet(WM_KEY) === '1'; }
  function setDonateDismissed() { storeSet(WM_KEY, '1'); }
  // “保存无水印版”开关（位于 帮助 → 选项），默认关闭：导出即带水印
  function noWatermarkOn() { return storeGet(NOWM_KEY) === '1'; }
  function setNoWatermark(v) { storeSet(NOWM_KEY, v ? '1' : '0'); }

  function donateHtml(force) {
    return '<div style="text-align:center">' +
      '<p style="font-size:14px;color:#111827"><b>' + t('donate.thanks') + '</b></p>' +
      '<p>' + t('donate.free') + '</p>' +
      '<p>' + t('donate.welcome') + '</p>' +
      '<p style="margin:12px 0 6px"><img src="donate_qr.png" alt="' + t('donate.qrAlt') + '" ' +
      'style="width:230px;height:230px;border:1px solid #e5e7eb;border-radius:8px"></p>' +
      '<p style="color:#6b7280;font-size:12px">' + t('donate.qrNote') + '</p>' +
      (force ? '' :
      '<label style="display:inline-flex;align-items:center;gap:6px;margin-top:10px;font-size:12px;color:#6b7280;cursor:pointer">' +
      '<input type="checkbox" id="donate-never"> ' + t('donate.never') + '</label>') +
      '</div>';
  }

  // 弹出捐赠提示。force=true 表示从“帮助”菜单主动打开，此时不提供“不再显示”选项
  function showDonate(force, onClose) {
    showModal(t('dlg.donate'), donateHtml(force), null, undefined, onClose);
    var box = $('donate-never');
    if (box) box.addEventListener('change', function () {
      if (box.checked) setDonateDismissed(); else storeSet(WM_KEY, '0');
    });
  }

  // 帮助 → 选项：导出时是否保存无水印版（默认带水印）
  function showOptions() {
    showModal(t('dlg.options'),
      '<p style="margin-bottom:10px">' + t('opt.intro') + '</p>' +
      '<label class="wm-opt"><input type="checkbox" id="opt-nowm"> ' +
      t('opt.noWatermark') + '</label>' +
      '<p style="margin-top:12px;color:#6b7280;font-size:12px">' +
      t('opt.stateLabel') + '<b id="opt-nowm-state"></b></p>', null);
    var box = $('opt-nowm'), st = $('opt-nowm-state');
    if (!box) return;
    box.checked = noWatermarkOn();
    var upd = function () {
      setNoWatermark(box.checked);
      if (st) st.textContent = box.checked ? t('opt.stateOn') : t('opt.stateOff');
    };
    box.addEventListener('change', upd);
    upd();
  }

  function allDefaults() {
    var d = {};
    for (var k in E.DEFAULTS) d[k] = E.DEFAULTS[k];
    for (var k2 in EXTRA_DEFAULTS) d[k2] = EXTRA_DEFAULTS[k2];
    return d;
  }

  var FIELD_MAP = {};
  GROUPS.forEach(function (grp) { grp.fields.forEach(function (f) { FIELD_MAP[f.k] = f; }); });
  function hasOwnProp(obj, k) { return Object.prototype.hasOwnProperty.call(obj, k); }
  function defaultFor(k) { return hasOwnProp(E.DEFAULTS, k) ? E.DEFAULTS[k] : EXTRA_DEFAULTS[k]; }

  // 把来自工程文件 / 粘贴 JSON 的任意值约束到合法类型与范围，避免坏参数让绘制函数抛错。
  function coerceParam(f, v) {
    var def = defaultFor(f.k);
    if (f.type === 'number') {
      if (v === '' || v == null) return def;
      var n = Number(v);
      if (!isFinite(n)) return def;
      if (f.min != null && n < f.min) n = f.min;
      if (f.max != null && n > f.max) n = f.max;
      return n;
    }
    if (f.type === 'check') {
      if (v === true || v === 1) return f.on;
      if (v === false || v === 0) return f.off;
      var cv = String(v).toLowerCase();
      if (cv === String(f.on) || cv === 'true' || cv === 'on' || cv === 'yes') return f.on;
      if (cv === String(f.off) || cv === 'false' || cv === 'off' || cv === 'no') return f.off;
      return def;
    }
    if (f.type === 'select') {
      var sv = String(v);
      for (var i = 0; i < f.options.length; i++) if (f.options[i][0] === sv) return sv;
      return def;
    }
    if (f.type === 'color') {
      var hv = String(v == null ? '' : v).trim();
      if (f.allowNone && isNone(hv)) return 'none';
      if (/^#[0-9a-f]{6}$/i.test(hv)) return hv;
      if (/^#[0-9a-f]{3}$/i.test(hv)) return '#' + hv[1] + hv[1] + hv[2] + hv[2] + hv[3] + hv[3];
      return def;
    }
    return v == null ? def : String(v);
  }

  function applyParamObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return 0;
    var count = 0;
    for (var k in FIELD_MAP) {
      if (hasOwnProp(obj, k)) { state.params[k] = coerceParam(FIELD_MAP[k], obj[k]); count++; }
    }
    return count;
  }

  // ============================================================ 状态
  var state = {
    params: allDefaults(),
    zoom: 1,
    auto: true,
    theme: 'modern',
    demo: 'arabidopsis',
    lastResult: null,
    dirty: false
  };

  // ============================================================ 示例数据
  // 数据来源（详见 README「示例数据来源」）：
  //   拟南芥：TAIR10 长度 + Ensembl Plants r63/Araport11 基因坐标；着丝点为 TAIR10 文献中点。
  //   水稻：IRGSP-1.0 长度 + Ensembl Plants r63/RAP-DB 基因坐标；着丝点取 RGAP 公布的伪分子位置。
  //   人类：GRCh38 长度 + Ensembl 基因坐标；着丝点取 UCSC hg38 centromere models 的并集区间。
  //   区段标注均为演示用占位，不代表真实变异。
  function demoRows(rows) { return rows.map(function (r) { return r.join('\t'); }).join('\n'); }
  var DEMO_ARA_CHROMS = demoRows([["Chr1",30427671],["Chr2",19698289],["Chr3",23459830],["Chr4",18585056],["Chr5",26975502]]);
  var DEMO_ARA_GENES = demoRows([["FT",24331373,24333999,"Chr1","#dc2626"],["AP1",25982294,25986349,"Chr1","#dc2626"],["GI",8061751,8067790,"Chr1",""],["GAI",5148982,5151415,"Chr1",""],["PIN1",27659673,27663253,"Chr1",""],["WUS",7808871,7810811,"Chr2",""],["SVP",9579647,9583901,"Chr2",""],["CLF",9955092,9960386,"Chr2",""],["CLV3",11664978,11665797,"Chr2",""],["EIN3",7260429,7263384,"Chr3",""],["AP3",20119140,20121314,"Chr3","#dc2626"],["FRI",268901,271503,"Chr4",""],["AG",10382856,10388539,"Chr4",""],["AP2",17400610,17403469,"Chr4",""],["BRI1",18324457,18328831,"Chr4",""],["TFL1",1024500,1025872,"Chr5",""],["FLC",3173382,3179448,"Chr5","#dc2626"],["CO",5170162,5173085,"Chr5",""],["PI",6828904,6831515,"Chr5",""],["LFY",24844248,24846989,"Chr5",""]]);
  var DEMO_SEGMENTS = "# 以下区段为功能演示用占位，不代表真实变异事件\nChr1\t12000000\t18000000\t#ef4444\t片段代换\t实心\nChr2\t5000000\t9000000\t#3b82f6\t缺失\t斜线\nChr3\t15000000\t15200000\t#10b981\t插入\t实心\nChr4\t8000000\t12000000\t#f59e0b\t易位\t横纹\nChr5\t20000000\t21000000\t#8b5cf6\t倒位\t点状";
  var DEMO_CENTROMERES = demoRows([["Chr1",15088987,"CEN1"],["Chr2",3608427,"CEN2"],["Chr3",13592000,"CEN3"],["Chr4",3956519,"CEN4"],["Chr5",11742755,"CEN5"]]);
  var DEMO_DATA = {
    arabidopsis: {
      chroms: DEMO_ARA_CHROMS, genes: DEMO_ARA_GENES, segments: DEMO_SEGMENTS, centromeres: DEMO_CENTROMERES,
      layout: { columns: 5, chrom_init_len: 300 }
    },
    rice: {
      chroms: demoRows([["Chr1",43270923],["Chr2",35937250],["Chr3",36413819],["Chr4",35502694],["Chr5",29958434],["Chr6",31248787],["Chr7",29697621],["Chr8",28443022],["Chr9",23012720],["Chr10",23207287],["Chr11",29021106],["Chr12",27531856]]),
      genes: demoRows([["Os01g0883800",38382385,38385469,"Chr1",""],["Os02g0247500",8350092,8351259,"Chr2",""],["Os02g0528200",19355790,19367127,"Chr2",""],["Os03g0285800",9847723,9850384,"Chr3",""],["Os04g0615000",31205267,31214632,"Chr4",""],["Os05g0129200",1707173,1709074,"Chr5",""],["Os06g0133000",1765622,1770653,"Chr6",""],["Os06g0265000",8758936,8765680,"Chr6","#dc2626"],["Os06g0275000",9336376,9338569,"Chr6","#dc2626"],["Os07g0261200",9152377,9155030,"Chr7","#dc2626"],["Os08g0174500",4332106,4334829,"Chr8",""],["Os08g0509600",25274541,25278696,"Chr8","#dc2626"],["Os09g0441900",16411151,16415851,"Chr9","#dc2626"],["Os10g0465700",17180759,17183189,"Chr10",""],["Os11g0587000",22221628,22231042,"Chr11",""],["Os12g0610200",25768808,25773052,"Chr12",""]]),
      segments: "# 以下区段为功能演示用占位，不代表真实变异事件\nChr1\t20000000\t25000000\t#ef4444\t片段代换\t实心\nChr4\t5000000\t6000000\t#3b82f6\t缺失\t斜线\nChr8\t20000000\t21000000\t#10b981\t插入\t实心\nChr11\t8000000\t9500000\t#f59e0b\t倒位\t点状",
      centromeres: demoRows([["Chr1",16700000,"CEN1"],["Chr2",13600000,"CEN2"],["Chr3",19400000,"CEN3"],["Chr4",9700000,"CEN4"],["Chr5",12400000,"CEN5"],["Chr6",15300000,"CEN6"],["Chr7",12100000,"CEN7"],["Chr8",12900000,"CEN8"],["Chr9",2800000,"CEN9"],["Chr10",8200000,"CEN10"],["Chr11",12000000,"CEN11"],["Chr12",11900000,"CEN12"]]),
      layout: { columns: 4, chrom_init_len: 220 }
    },
    human: {
      chroms: demoRows([["chr1",248956422],["chr2",242193529],["chr3",198295559],["chr4",190214555],["chr5",181538259],["chr6",170805979],["chr7",159345973],["chr8",145138636],["chr9",138394717],["chr10",133797422],["chr11",135086622],["chr12",133275309],["chr13",114364328],["chr14",107043718],["chr15",101991189],["chr16",90338345],["chr17",83257441],["chr18",80373285],["chr19",58617616],["chr20",64444167],["chr21",46709983],["chr22",50818468],["chrX",156040895],["chrY",57227415]]),
      genes: demoRows([["DPYD",97077743,97995000,"chr1",""],["TTN",178525989,178830802,"chr2",""],["VHL",10141764,10153676,"chr3",""],["FGFR3",1793286,1808873,"chr4",""],["APC",112707452,112846239,"chr5","#dc2626"],["HFE",26087226,26098343,"chr6",""],["CFTR",117287120,117715971,"chr7",""],["MYC",127735434,127742951,"chr8",""],["ABO",133233278,133276024,"chr9",""],["PTEN",87862638,87971930,"chr10","#dc2626"],["HBB",5225464,5229395,"chr11",""],["PAH",102836889,102958410,"chr12",""],["BRCA2",32315086,32400268,"chr13","#dc2626"],["PSEN1",73136418,73223691,"chr14",""],["FBN1",48408016,48645791,"chr15",""],["HBA1",176660,177527,"chr16",""],["BRCA1",43044292,43170245,"chr17","#dc2626"],["NPC1",23506184,23586969,"chr18",""],["LDLR",11089418,11133830,"chr19",""],["JAG1",10637684,10674396,"chr20",""],["APP",25880535,26171128,"chr21",""],["COMT",19941371,19969975,"chr22",""],["DMD",31097677,33339609,"chrX",""],["SRY",2786855,2787682,"chrY",""]]),
      segments: "# 以下区段为功能演示用占位，不代表真实变异事件\nchr1\t101000000\t103000000\t#ef4444\t片段代换\t实心\nchr7\t123000000\t125000000\t#3b82f6\t缺失\t斜线\nchr17\t45000000\t47000000\t#10b981\t插入\t实心\nchrX\t70000000\t75000000\t#8b5cf6\t倒位\t点状",
      centromeres: demoRows([["chr1",122026459,124932724,"CEN1"],["chr2",92188145,94090557,"CEN2"],["chr3",90772458,93655574,"CEN3"],["chr4",49712061,51743951,"CEN4"],["chr5",46485900,50059807,"CEN5"],["chr6",58553888,59829934,"CEN6"],["chr7",58169653,61528020,"CEN7"],["chr8",44033744,45877265,"CEN8"],["chr9",43389635,45518558,"CEN9"],["chr10",39686682,41593521,"CEN10"],["chr11",51078348,54425074,"CEN11"],["chr12",34769407,37185252,"CEN12"],["chr13",16000000,18051248,"CEN13"],["chr14",16000000,18173523,"CEN14"],["chr15",17083673,19725254,"CEN15"],["chr16",36311158,38265669,"CEN16"],["chr17",22813679,26616164,"CEN17"],["chr18",15460899,20861206,"CEN18"],["chr19",24498980,27190874,"CEN19"],["chr20",26436232,30038348,"CEN20"],["chr21",10864560,12915808,"CEN21"],["chr22",12954788,15054318,"CEN22"],["chrX",58605579,62412542,"CENX"],["chrY",10316944,10544039,"CENY"]]),
      layout: { columns: 6, chrom_init_len: 180 }
    }
  };

  function loadDemo(d, key) {
    if (!d) return;
    state.demo = key || 'arabidopsis';
    $('gene_info').value = d.genes; $('chrom_info').value = d.chroms;
    $('gene_has_header').checked = false;
    $('seg_info').value = d.segments; $('seg_has_header').checked = false;
    $('cen_info').value = d.centromeres; $('cen_has_header').checked = false;
    if (d.layout) {
      state.params.columns = d.layout.columns;
      state.params.chrom_init_len = d.layout.chrom_init_len;
      syncAllParams();
    }
    draw(); fitZoom();
  }

  function demoArabidopsis() { return DEMO_DATA.arabidopsis; }
  function demoRice() { return DEMO_DATA.rice; }
  function demoHuman() { return DEMO_DATA.human; }

  // ============================================================ 提示与弹窗
  var toastTimer = null;
  function toast(msg, isErr) {
    var el = $('toast');
    el.textContent = msg;
    el.className = 'toast' + (isErr ? ' err' : '');
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }

  var modalCb = null;
  var modalOnClose = null;
  function showModal(title, html, onOk, okText, onClose) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    $('modal-ok').textContent = okText || t('modal.ok');
    $('modal-ok').style.display = onOk ? '' : 'none';
    $('modal-cancel').textContent = onOk ? t('modal.cancel') : t('modal.close');
    modalCb = onOk || null;
    modalOnClose = typeof onClose === 'function' ? onClose : null;
    $('modal').hidden = false;
  }
  // 所有关闭路径（取消、确定、Esc）都走这里，并恰好触发一次关闭回调。
  function closeModal() {
    if ($('modal').hidden) return;
    $('modal').hidden = true;
    modalCb = null;
    var cb = modalOnClose;
    modalOnClose = null;
    if (cb) cb();
  }
  $('modal-cancel').addEventListener('click', closeModal);
  $('modal-ok').addEventListener('click', function () {
    var cb = modalCb;
    if (cb && cb() === false) return;
    closeModal();
  });

  // ============================================================ 参数面板
  function isNone(v) { return v == null || String(v).trim() === '' || String(v).toLowerCase() === 'none'; }
  function normHex(v) {
    if (isNone(v)) return '#ffffff';
    v = String(v).trim();
    if (/^#[0-9a-f]{6}$/i.test(v)) return v;
    if (/^#[0-9a-f]{3}$/i.test(v)) return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    return '#ffffff';
  }

  var paramControls = {}; // key -> {row, sync()}

  function buildParams() {
    var host = $('param-groups');
    var old = host.querySelectorAll('.pgroup');
    var oldOpen = [];
    for (var oi = 0; oi < old.length; oi++) oldOpen[oi] = old[oi].open;
    host.innerHTML = '';
    GROUPS.forEach(function (grp, gi) {
      var d = document.createElement('details');
      d.className = 'pgroup';
      d.open = gi < oldOpen.length ? oldOpen[gi] : gi < 4;
      var sum = document.createElement('summary');
      sum.textContent = t(grp.title);
      d.appendChild(sum);
      var body = document.createElement('div');
      body.className = 'pgroup-body';
      grp.fields.forEach(function (f) { body.appendChild(buildRow(f)); });
      d.appendChild(body);
      host.appendChild(d);
    });
  }

  function buildRow(f) {
    var row = document.createElement('div');
    row.className = 'prow';
    row.dataset.key = f.k;
    // 搜索命中要使用用户看到的翻译文案（如“字体”“宽度”“font”），而不是内部 key。
    var searchParts = [t(f.label), f.k];
    if (f.desc) searchParts.push(t(f.desc));
    if (f.options) f.options.forEach(function (o) { searchParts.push(t(o[1]), o[0]); });
    row.dataset.search = searchParts.join(' ').toLowerCase();

    var lab = document.createElement('label');
    lab.textContent = t(f.label);
    if (f.desc) { var sm = document.createElement('small'); sm.textContent = t(f.desc); lab.appendChild(sm); }
    row.appendChild(lab);

    var ctl = document.createElement('div');
    ctl.className = 'ctl';
    row.appendChild(ctl);

    var sync;

    if (f.type === 'check') {
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      ctl.appendChild(cb);
      cb.addEventListener('change', function () {
        state.params[f.k] = cb.checked ? f.on : f.off;
        markChanged(row, f.k);
        scheduleDraw();
      });
      sync = function () { cb.checked = String(state.params[f.k]) === String(f.on); };
    } else if (f.type === 'select') {
      var sel = document.createElement('select');
      f.options.forEach(function (o) {
        var op = document.createElement('option');
        op.value = o[0]; op.textContent = t(o[1]);
        sel.appendChild(op);
      });
      ctl.appendChild(sel);
      sel.addEventListener('change', function () {
        state.params[f.k] = sel.value; markChanged(row, f.k); scheduleDraw();
      });
      sync = function () { sel.value = String(state.params[f.k]); };
    } else if (f.type === 'color') {
      var ci = document.createElement('input');
      ci.type = 'color';
      ctl.appendChild(ci);
      var noneBox = null;
      if (f.allowNone) {
        noneBox = document.createElement('input');
        noneBox.type = 'checkbox';
        noneBox.title = t('noneTip');
        ctl.appendChild(noneBox);
        var nl = document.createElement('span');
        nl.className = 'unit'; nl.textContent = t('none');
        ctl.appendChild(nl);
        noneBox.addEventListener('change', function () {
          state.params[f.k] = noneBox.checked ? 'none' : ci.value;
          ci.disabled = noneBox.checked;
          markChanged(row, f.k); scheduleDraw();
        });
      }
      ci.addEventListener('input', function () {
        state.params[f.k] = ci.value;
        if (noneBox) { noneBox.checked = false; ci.disabled = false; }
        markChanged(row, f.k); scheduleDraw();
      });
      sync = function () {
        var v = state.params[f.k];
        var none = isNone(v);
        ci.value = normHex(v);
        if (noneBox) { noneBox.checked = none; ci.disabled = none; }
      };
    } else {
      var inp = document.createElement('input');
      inp.type = f.type === 'number' ? 'number' : 'text';
      if (f.type === 'number') {
        if (f.min != null) inp.min = f.min;
        if (f.max != null) inp.max = f.max;
        if (f.step != null) inp.step = f.step;
      }
      ctl.appendChild(inp);
      if (f.unit) { var u = document.createElement('span'); u.className = 'unit'; u.textContent = f.unit; ctl.appendChild(u); }
      var handler = function () {
        var v = inp.value;
        if (f.type === 'number') {
          var n = parseFloat(v);
          if (!isFinite(n)) return;
          if (f.min != null && n < f.min) n = Number(f.min);
          if (f.max != null && n > f.max) n = Number(f.max);
          if (state.params[f.k] === n) return;
          state.params[f.k] = n;
        } else {
          if (state.params[f.k] === v) return;
          state.params[f.k] = v;
        }
        markChanged(row, f.k); scheduleDraw();
      };
      inp.addEventListener('input', handler);
      inp.addEventListener('change', function () { handler(); sync(); });
      sync = function () { inp.value = state.params[f.k]; };
    }

    var rs = document.createElement('button');
    rs.className = 'reset'; rs.title = t('resetTip'); rs.textContent = '↺';
    rs.addEventListener('click', function () {
      state.params[f.k] = allDefaults()[f.k];
      sync(); markChanged(row, f.k); scheduleDraw();
    });
    ctl.appendChild(rs);

    sync();
    paramControls[f.k] = { row: row, sync: sync };
    return row;
  }

  function markChanged(row, key) {
    var def = defaultFor(key);
    row.classList.toggle('changed', String(state.params[key]) !== String(def));
  }

  function syncAllParams() {
    for (var k in paramControls) {
      paramControls[k].sync();
      markChanged(paramControls[k].row, k);
    }
    syncColorGrid();
  }

  function filterParams() {
    var q = $('param-search').value.trim().toLowerCase();
    document.querySelectorAll('.pgroup').forEach(function (g) {
      var visible = 0;
      g.querySelectorAll('.prow').forEach(function (r) {
        var hit = !q || r.dataset.search.indexOf(q) >= 0;
        r.style.display = hit ? '' : 'none';
        if (hit) visible++;
      });
      g.style.display = visible ? '' : 'none';
      if (q && visible) g.open = true;
    });
  }
  $('param-search').addEventListener('input', filterParams);

  // ============================================================ 主题
  var THEME_DESC = {
    classic: 'theme.classic', modern: 'theme.modern', academic: 'theme.academic',
    nature: 'theme.nature', dark: 'theme.dark'
  };
  var THEME_SWATCH = {
    classic: 'linear-gradient(90deg,#fff 0 40%,#000 40% 43%,#fff 43% 100%)',
    modern: 'linear-gradient(90deg,#c7d2fe,#eef2ff,#a5b4fc)',
    academic: 'linear-gradient(90deg,#f3f4f6,#e5e7eb,#f3f4f6)',
    nature: 'linear-gradient(90deg,#bbf7d0,#f0fdf4,#86efac)',
    dark: 'linear-gradient(90deg,#334155,#475569,#1e293b)'
  };

  function buildThemes() {
    var grid = $('theme-grid');
    grid.innerHTML = '';
    Object.keys(E.THEMES).forEach(function (key) {
      var card = document.createElement('div');
      card.className = 'theme-card';
      card.dataset.theme = key;
      if (key === state.theme) card.classList.add('active');
      card.innerHTML = '<div class="swatch" style="background:' + THEME_SWATCH[key] + '"></div>' +
        '<div class="name"></div><div class="desc"></div>';
      card.querySelector('.name').textContent = t('theme.' + key + 'Name');
      card.querySelector('.desc').textContent = t(THEME_DESC[key] || '');
      card.addEventListener('click', function () { applyTheme(key); });
      grid.appendChild(card);
    });
  }

  function applyTheme(key) {
    var th = E.THEMES[key];
    if (!th) return;
    var base = allDefaults();
    for (var k in base) state.params[k] = base[k];
    for (var k2 in th.params) state.params[k2] = th.params[k2];
    state.theme = key;
    document.querySelectorAll('.theme-card').forEach(function (c) {
      c.classList.toggle('active', c.dataset.theme === key);
    });
    syncAllParams();
    draw();
    toast(tN('toast.themeApplied', { v: t('theme.' + key + 'Name') }));
  }

  var COLOR_FIELDS = [
    ['svg_color', 'color.bg'], ['title_font_color', 'color.title'],
    ['chrom_fill_color', 'color.chromFill'], ['chrom_border_color', 'color.chromBorder'],
    ['chrom_grad_start', 'color.gradStart'], ['chrom_grad_mid', 'color.gradMid'], ['chrom_grad_end', 'color.gradEnd'],
    ['gene_line_color', 'color.geneLine'], ['gene_name_color', 'color.geneName'],
    ['link_polyline_color', 'color.link'], ['scale_color', 'color.scale'],
    ['svg_chrom_fill_color', 'color.contFill'], ['svg_chrom_border_color', 'color.contBorder']
  ];

  function buildColorGrid() {
    var grid = $('color-grid');
    grid.innerHTML = '';
    COLOR_FIELDS.forEach(function (pair) {
      var wrap = document.createElement('div');
      wrap.className = 'crow';
      var sp = document.createElement('span'); sp.textContent = t(pair[1]);
      var ci = document.createElement('input'); ci.type = 'color'; ci.dataset.key = pair[0];
      ci.addEventListener('input', function () {
        state.params[pair[0]] = ci.value;
        if (paramControls[pair[0]]) { paramControls[pair[0]].sync(); markChanged(paramControls[pair[0]].row, pair[0]); }
        scheduleDraw();
      });
      wrap.appendChild(sp); wrap.appendChild(ci);
      grid.appendChild(wrap);
    });
    syncColorGrid();
  }

  function syncColorGrid() {
    document.querySelectorAll('#color-grid input[type=color]').forEach(function (ci) {
      ci.value = normHex(state.params[ci.dataset.key]);
    });
  }

  // ============================================================ 绘制
  var drawTimer = null;
  function scheduleDraw() {
    state.dirty = true;
    if (!state.auto) return;
    clearTimeout(drawTimer);
    drawTimer = setTimeout(function () { drawTimer = null; draw(); }, 160);
  }

  // 解析结果按“原文 + 是否有表头”缓存：调整参数、主题、缩放或导出时无需重复解析四份文本。
  var parseCache = {};
  function clearParseCache() { parseCache = {}; }
  function cachedParse(name, raw, hasHeader, parseFn, warnings) {
    var ent = parseCache[name];
    if (!ent || ent.raw !== raw || ent.header !== hasHeader) {
      var text = raw, offset = 0;
      if (hasHeader) {
        var m = /^[^\r\n]*(?:\r?\n|$)/.exec(raw);
        if (m) { text = raw.slice(m[0].length); offset = 1; }
      }
      var w = [];
      var items = parseFn(text, w, offset);
      ent = parseCache[name] = { raw: raw, header: hasHeader, items: items, warnings: w };
    }
    for (var i = 0; i < ent.warnings.length; i++) warnings.push(ent.warnings[i]);
    return ent.items;
  }

  function currentInput() {
    var warnings = [];
    var genes = cachedParse('genes', $('gene_info').value, $('gene_has_header').checked, E.parseGenes, warnings);
    var chroms = cachedParse('chroms', $('chrom_info').value, false, E.parseChroms, warnings);
    var segments = cachedParse('segments', $('seg_info').value, $('seg_has_header').checked, E.parseSegments, warnings);
    var centromeres = cachedParse('centromeres', $('cen_info').value, $('cen_has_header').checked, E.parseCentromeres, warnings);
    return { genes: genes, chroms: chroms, segments: segments, centromeres: centromeres, params: state.params, warnings: warnings };
  }

  function draw() {
    clearTimeout(drawTimer);
    drawTimer = null;
    var input = currentInput();
    var res = E.render(input);
    var allWarnings = input.warnings.concat(res.warnings || []);

    // 预览不需要 XML 声明；导出的 res.svg 保持带声明、可独立打开。
    $('canvas').innerHTML = res.svg.replace(/^<\?xml[^>]*\?>\s*/, '');
    res.input = input;
    state.lastResult = res;
    state.dirty = false;

    // 统计
    $('gene-count').textContent = tN('count.genes', { n: input.genes.length });
    $('chrom-count').textContent = tN('count.chroms', { n: input.chroms.length });
    $('seg-count').textContent = tN('count.seg', { n: (input.segments || []).length });
    $('cen-count').textContent = tN('count.cen', { n: (input.centromeres || []).length });

    var st = res.stats || {};
    var html = '';
    if (st.chromosomes) {
      html += '<span class="pill">' + tN('stats.chromosomes', { v: '<b>' + st.chromosomes + '</b>' }) + '</span>' +
        '<span class="pill">' + tN('stats.drawn', { v: '<b>' + st.drawn + '</b>' }) + '</span>' +
        (st.segments ? '<span class="pill">' + tN('stats.segments', { v: '<b>' + st.segments + '</b>' }) + '</span>' : '') +
        (st.centromeres ? '<span class="pill">' + tN('stats.centromeres', { v: '<b>' + st.centromeres + '</b>' }) + '</span>' : '') +
        '<span class="pill">' + tN('stats.layout', { c: '<b>' + st.columns + '</b>', r: '<b>' + st.rows + '</b>' }) + '</span>' +
        '<span class="pill">' + tN('stats.canvas', { w: '<b>' + res.width + '</b>', h: '<b>' + res.height + '</b>' }) + '</span>';
    }
    $('stats').innerHTML = html;

    // 提示
    var card = $('warnings-card');
    if (allWarnings.length) {
      card.hidden = false;
      $('warn-list').innerHTML = '';
      allWarnings.slice(0, 30).forEach(function (w) {
        var li = document.createElement('li'); li.textContent = w;
        $('warn-list').appendChild(li);
      });
    } else {
      card.hidden = true;
    }

    applyZoom();
    return res;
  }

  // ============================================================ 缩放与拖动
  // 用“缩放后的 stage 尺寸”参与滚动布局，而不是只对 canvas 做 transform；
  // 否则放大后滚动范围不增长，边缘会被永久裁切，适应窗口后还会残留滚动条。
  function applyZoom() {
    var c = $('canvas'), stage = $('canvas-stage'), res = state.lastResult;
    if (res) {
      c.style.width = res.width + 'px';
      c.style.height = res.height + 'px';
      stage.style.width = (res.width * state.zoom) + 'px';
      stage.style.height = (res.height * state.zoom) + 'px';
    }
    c.style.transform = 'scale(' + state.zoom + ')';
    $('zoom-label').textContent = Math.round(state.zoom * 100) + '%';
  }
  function setZoom(z) {
    z = Math.max(0.05, Math.min(8, z));
    if (Math.abs(z - state.zoom) < 0.00001) return;
    var wrap = $('canvas-wrap'), stage = $('canvas-stage'), res = state.lastResult;
    var have = !!(res && stage.offsetWidth > 0 && stage.offsetHeight > 0);
    var rx = 0.5, ry = 0.5;
    if (have) {
      rx = (wrap.scrollLeft + wrap.clientWidth / 2 - stage.offsetLeft) / stage.offsetWidth;
      ry = (wrap.scrollTop + wrap.clientHeight / 2 - stage.offsetTop) / stage.offsetHeight;
    }
    state.zoom = z;
    applyZoom();
    if (have) {
      wrap.scrollLeft = Math.max(0, Math.round(stage.offsetLeft + rx * stage.offsetWidth - wrap.clientWidth / 2));
      wrap.scrollTop = Math.max(0, Math.round(stage.offsetTop + ry * stage.offsetHeight - wrap.clientHeight / 2));
    }
  }
  function fitZoom() {
    var wrap = $('canvas-wrap');
    var res = state.lastResult;
    if (!res) return;
    var availW = wrap.clientWidth - 60;
    var availH = wrap.clientHeight - 60;
    if (availW <= 0 || availH <= 0) return;
    setZoom(Math.min(availW / res.width, availH / res.height, 3));
    wrap.scrollLeft = 0;
    wrap.scrollTop = 0;
  }

  $('btn-zoom-in').addEventListener('click', function () { setZoom(state.zoom * 1.2); });
  $('btn-zoom-out').addEventListener('click', function () { setZoom(state.zoom / 1.2); });
  $('btn-fit').addEventListener('click', fitZoom);

  (function pan() {
    var wrap = $('canvas-wrap');
    var down = null;
    var stopPan = function () { down = null; wrap.classList.remove('dragging'); };
    wrap.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      down = { x: e.clientX, y: e.clientY, sl: wrap.scrollLeft, st: wrap.scrollTop };
      wrap.classList.add('dragging');
      if (e.target !== wrap) e.preventDefault();
    });
    window.addEventListener('mousemove', function (e) {
      if (!down) return;
      wrap.scrollLeft = down.sl - (e.clientX - down.x);
      wrap.scrollTop = down.st - (e.clientY - down.y);
    });
    window.addEventListener('mouseup', stopPan);
    window.addEventListener('blur', stopPan);
    wrap.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoom(state.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
    }, { passive: false });
  })();

  // ============================================================ 文件导入
  function pickFile(filters) {
    return api.openDialog({ properties: ['openFile'], filters: filters || [{ name: t('dlg.allFiles'), extensions: ['*'] }] })
      .then(function (r) { return r.canceled ? null : r.filePaths[0]; });
  }

  function importText(kind) {
    pickFile([
      { name: t('dlg.textFiles'), extensions: ['txt', 'tsv', 'csv', 'tab', 'text'] },
      { name: t('dlg.allFiles'), extensions: ['*'] }
    ]).then(function (p) {
      if (!p) return;
      api.readFile(p).then(function (r) {
        if (!r.ok) return toast(tN('toast.readFail', { v: r.error }), true);
        $(kind).value = r.data;
        draw();
        toast(tN('toast.imported', { v: p.split(/[\\/]/).pop() }));
      }).catch(function (err) { toast(tN('toast.readFail', { v: errText(err) }), true); });
    }).catch(function (err) { toast(tN('toast.readFail', { v: errText(err) }), true); });
  }

  function sheetToText(ws) {
    var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); })
      .map(function (r) { return r.map(function (c) { return String(c).trim(); }).join('\t'); })
      .join('\n');
  }

  // Excel 组件（约 880KB）不再阻塞页面首屏；只有点模板 / Excel 导入时才加载，并在悬停时预取。
  var xlsxPromise = null;
  function ensureXlsx() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (!xlsxPromise) {
      xlsxPromise = new Promise(function (resolve, reject) {
        var sc = document.createElement('script');
        sc.src = 'xlsx.full.min.js';
        sc.onload = function () {
          if (window.XLSX) resolve(window.XLSX);
          else { xlsxPromise = null; reject(new Error('XLSX missing')); }
        };
        sc.onerror = function () {
          xlsxPromise = null;
          if (sc.parentNode) sc.parentNode.removeChild(sc);
          reject(new Error('script load failed'));
        };
        document.head.appendChild(sc);
      });
    }
    return xlsxPromise;
  }
  function errText(err) { return err && err.message ? err.message : String(err); }

  function importXlsx(mode) {
    pickFile([{ name: t('dlg.excelFiles'), extensions: ['xlsx', 'xls', 'csv'] }, { name: t('dlg.allFiles'), extensions: ['*'] }])
      .then(function (p) {
        if (!p) return;
        api.readBase64(p).then(function (r) {
          if (!r.ok) return toast(tN('toast.readFail', { v: r.error }), true);
          ensureXlsx().then(function () {
            var wb;
            try { wb = XLSX.read(r.data, { type: 'base64' }); }
            catch (err) { return toast(tN('toast.parseFail', { v: err.message }), true); }
            if (!wb.SheetNames || !wb.SheetNames.length) return toast(t('toast.noSheets'), true);
            if (mode === 'genes' || mode === 'chroms' || mode === 'segments' || mode === 'centromeres') {
              var target = { genes: 'gene_info', chroms: 'chrom_info', segments: 'seg_info', centromeres: 'cen_info' }[mode];
              var headBox = { genes: 'gene_has_header', chroms: null, segments: 'seg_has_header', centromeres: 'cen_has_header' }[mode];
              var ws = wb.Sheets[wb.SheetNames[0]];
              if (!ws) return toast(t('toast.noSheets'), true);
              $(target).value = sheetToText(ws);
              if (headBox) $(headBox).checked = true;
              draw();
              toast(tN('toast.xlsxImported', { v: wb.SheetNames[0] }));
            } else {
              // 自动：按工作表名称匹配；匹配不到则前两张表依次当作基因 + 染色体
              var mapKind = function (n) {
                n = String(n);
                if (/基因|gene/i.test(n)) return 'gene_info';
                if (/染色体长度|chr_length|chrom.*len/i.test(n)) return 'chrom_info';
                if (/区段|seg/i.test(n)) return 'seg_info';
                if (/着丝点|centromere|cen/i.test(n)) return 'cen_info';
                return null;
              };
              var assigned = {};
              var matched = 0;
              wb.SheetNames.forEach(function (n) {
                var k = mapKind(n);
                if (k && !assigned[k]) { assigned[k] = n; matched++; }
              });
              if (!matched) {
                if (wb.SheetNames[0]) assigned.gene_info = wb.SheetNames[0];
                if (wb.SheetNames[1]) assigned.chrom_info = wb.SheetNames[1];
              }
              var kinds = { gene_info: 'gene_has_header', chrom_info: null, seg_info: 'seg_has_header', cen_info: 'cen_has_header' };
              var count = 0;
              for (var kk in assigned) {
                $(kk).value = sheetToText(wb.Sheets[assigned[kk]]);
                if (kinds[kk]) $(kinds[kk]).checked = true;
                count++;
              }
              draw();
              if (count) toast(tN('toast.sheetsImported', { n: count }));
              else toast(t('toast.noSheets'), true);
            }
          }).catch(function (err) { toast(tN('toast.xlsxLoadFail', { v: errText(err) }), true); });
        }).catch(function (err) { toast(tN('toast.readFail', { v: errText(err) }), true); });
      }).catch(function (err) { toast(tN('toast.readFail', { v: errText(err) }), true); });
  }

  function exportTemplate() {
    ensureXlsx().then(function () {
      return api.saveDialog({
        title: t('dlg.templateTitle'),
        defaultPath: t('tpl.defaultName'),
        filters: [{ name: t('dlg.excelFiles'), extensions: ['xlsx'] }]
      });
    }).then(function (r) {
      if (r.canceled) return;
      var wb = XLSX.utils.book_new();
      var geneRows = [['gene_id', 'gene_start', 'gene_end', 'chr_id', 'gene_color']]
        .concat(DEMO_ARA_GENES.split('\n').filter(function (l) { return l.charAt(0) !== '#'; }).map(function (l) {
          var f = l.split(/\s+/); return [f[0], +f[1], +f[2], f[3], f[4] || ''];
        }));
      var chromRows = [['chr_id', 'chr_length']].concat(DEMO_ARA_CHROMS.split('\n').map(function (l) {
        var f = l.split('\t'); return [f[0], +f[1]];
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(geneRows), t('sheet.genes'));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(chromRows), t('sheet.chroms'));
      var segRows = [['chr_id', 'seg_start', 'seg_end', 'seg_color', 'seg_label', 'seg_style']]
        .concat(DEMO_SEGMENTS.split('\n').filter(function (l) { return l.charAt(0) !== '#'; }).map(function (l) {
          var f = l.split('\t');
          return [f[0], +f[1], +f[2], f[3] || '', f[4] || '', f[5] || '实心'];
        }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(segRows), t('sheet.segments'));
      var cenRows = [['chr_id', 'cen_start', 'cen_end', 'cen_label']]
        .concat(DEMO_CENTROMERES.split('\n').filter(function (l) { return l.charAt(0) !== '#'; }).map(function (l) {
          var f = l.split('\t');
          return [f[0], +f[1], +f[2], f[3] || ''];
        }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cenRows), t('sheet.centromeres'));
      var b64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      api.writeFile(r.filePath, b64, 'base64').then(function (w) {
        if (!w.ok) return toast(tN('toast.saveFail', { v: w.error }), true);
        toast(t('toast.templateSaved'));
      });
    }).catch(function (err) { toast(tN('toast.xlsxLoadFail', { v: errText(err) }), true); });
  }

  // ============================================================ 导出
  function currentSvg() {
    if (!state.lastResult || state.dirty) draw();
    return state.lastResult;
  }

  // 统一的导出入口：默认直接导出带水印图片，不弹任何提示。
  // 只有当用户在 帮助 → 选项 里打开了“保存无水印版”开关时，才先弹自愿赞赏提示，
  // 关闭后照常导出无水印图片（无论是否赞赏都能导出）。
  function chooseWatermark(kind) {
    var res = currentSvg();
    if (!noWatermarkOn()) { doExport(kind, res, true); return; }
    if (donateDismissed()) { doExport(kind, res, false); return; }
    showDonate(false, function () { doExport(kind, res, false); });
  }

  // 生成导出用 SVG：带水印时重新渲染一份（预览始终无水印）
  function exportResult(base, withWm) {
    if (!withWm) return base;
    if (!base.input) return base;
    return E.render({
      genes: base.input.genes, chroms: base.input.chroms,
      segments: base.input.segments, centromeres: base.input.centromeres,
      params: base.input.params,
      watermark: { text: t('watermark'), fontSize: 22, opacity: 1, color: '#e60012' }
    });
  }

  var EXPORT_FORMATS = [
    { kind: 'svg', icon: '🖼️', ext: '.svg', name: 'fmt.svgName', desc: 'fmt.svgDesc' },
    { kind: 'png', icon: '📷', ext: '.png', name: 'fmt.pngName', desc: 'fmt.pngDesc' },
    { kind: 'jpg', icon: '🌄', ext: '.jpg', name: 'fmt.jpgName', desc: 'fmt.jpgDesc' },
    { kind: 'tiff', icon: '🗂️', ext: '.tiff', name: 'fmt.tiffName', desc: 'fmt.tiffDesc' },
    { kind: 'pdf', icon: '📄', ext: '.pdf', name: 'fmt.pdfName', desc: 'fmt.pdfDesc' }
  ];

  function showExportPicker() {
    var cards = EXPORT_FORMATS.map(function (f) {
      return '<button type="button" class="export-card" data-export="' + f.kind + '">' +
        '<span class="ec-top"><span class="ec-icon" aria-hidden="true">' + f.icon + '</span><span class="ec-ext">' + f.ext + '</span></span>' +
        '<span class="ec-name">' + t(f.name) + '</span>' +
        '<span class="ec-desc">' + t(f.desc) + '</span></button>';
    }).join('');
    var note = noWatermarkOn() ? t('dlg.exportNoteClean') : t('dlg.exportNoteWm');
    showModal(t('dlg.exportTitle'), '<div class="export-grid">' + cards + '</div><p class="export-note">' + note + '</p>', null);
    $('modal-body').querySelectorAll('[data-export]').forEach(function (b) {
      b.addEventListener('click', function () {
        var kind = b.dataset.export;
        closeModal();
        chooseWatermark(kind);
      });
    });
  }

  function doExport(kind, res, withWm) {
    if (kind === 'svg') return exportSvg(res, withWm);
    if (kind === 'png' || kind === 'jpg' || kind === 'tiff') return exportRaster(kind, res, withWm);
    if (kind === 'pdf') return exportPdf(res, withWm);
  }

  function exportSvg(res, withWm) {
    res = exportResult(res || currentSvg(), withWm);
    api.saveDialog({
      title: t('dlg.svgTitle'),
      defaultPath: 'chromosome_map.svg',
      filters: [{ name: t('dlg.svgFiles'), extensions: ['svg'] }]
    }).then(function (r) {
      if (r.canceled) return;
      api.writeFile(r.filePath, res.svg, 'utf8').then(function (w) {
        if (!w.ok) return toast(tN('toast.saveFail', { v: w.error }), true);
        toast(t('toast.svgSaved'));
      });
    }).catch(function (err) { toast(tN('toast.saveFail', { v: errText(err) }), true); });
  }

  var RASTER_INFO = {
    png: { title: 'dlg.pngTitle', files: 'dlg.pngFiles', extensions: ['png'], name: 'chromosome_map.png', saved: 'toast.pngSaved' },
    jpg: { title: 'dlg.jpgTitle', files: 'dlg.jpgFiles', extensions: ['jpg', 'jpeg'], name: 'chromosome_map.jpg', saved: 'toast.jpgSaved' },
    tiff: { title: 'dlg.tiffTitle', files: 'dlg.tiffFiles', extensions: ['tiff', 'tif'], name: 'chromosome_map.tiff', saved: 'toast.tiffSaved' }
  };

  function rasterSettingsHtml(kind) {
    var scaleOpts = '';
    [['1', 'dlg.pngOpt1'], ['2', 'dlg.pngOpt2'], ['3', 'dlg.pngOpt3'], ['4', 'dlg.pngOpt4']].forEach(function (x) {
      scaleOpts += '<option value="' + x[0] + '"' + (x[0] === '2' ? ' selected' : '') + '>' + t(x[1]) + '</option>';
    });
    var html = '<div class="raster-form">' +
      '<div class="raster-row"><label for="raster-scale">' + t('dlg.pngScale') + '</label>' +
      '<select id="raster-scale">' + scaleOpts + '</select></div>';
    if (kind === 'jpg') {
      html += '<div class="raster-row"><label for="raster-quality">' + t('dlg.jpgQuality') + '</label>' +
        '<select id="raster-quality"><option value="0.8">80%</option><option value="0.9">90%</option>' +
        '<option value="0.95" selected>95%</option><option value="1">100%</option></select></div>';
    }
    html += '<p class="raster-note">' + t('dlg.' + kind + 'Note') + '</p>' +
      '<p class="raster-size">' + t('dlg.pngSize') + '<b id="raster-size"></b></p></div>';
    return html;
  }

  function blobToBase64(blob, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var raw = String(fr.result || '');
      var comma = raw.indexOf(',');
      cb(comma >= 0 ? raw.slice(comma + 1) : raw);
    };
    fr.onerror = function () { toast(t('toast.imageFail'), true); };
    fr.readAsDataURL(blob);
  }

  function exportRaster(kind, res, withWm) {
    var info = RASTER_INFO[kind];
    if (!info) return;
    res = exportResult(res || currentSvg(), withWm);
    api.saveDialog({
      title: t(info.title),
      defaultPath: info.name,
      filters: [{ name: t(info.files), extensions: info.extensions }]
    }).then(function (r) {
      if (r.canceled) return;
      showModal(t('dlg.rasterSettings'), rasterSettingsHtml(kind), function () {
        var scale = parseFloat($('raster-scale').value) || 2;
        var qualityEl = $('raster-quality');
        var quality = qualityEl ? parseFloat(qualityEl.value) : 0.95;
        svgToRaster(res, scale, kind, quality, function (blob) {
          if (!blob) return;
          blobToBase64(blob, function (b64) {
            api.writeFile(r.filePath, b64, 'base64').then(function (w) {
              if (!w.ok) return toast(tN('toast.saveFail', { v: w.error }), true);
              toast(tN(info.saved, { w: Math.round(res.width * scale), h: Math.round(res.height * scale) }));
            }).catch(function (err) { toast(tN('toast.saveFail', { v: errText(err) }), true); });
          });
        });
        return true;
      });
      var sel = $('raster-scale'), sizeEl = $('raster-size');
      if (sel) {
        var upd = function () {
          var sc = parseFloat(sel.value) || 2;
          if (sizeEl) sizeEl.textContent = Math.round(res.width * sc) + ' × ' + Math.round(res.height * sc) + ' px';
        };
        sel.addEventListener('change', upd); upd();
      }
    }).catch(function (err) { toast(tN('toast.saveFail', { v: errText(err) }), true); });
  }

  // 生成真正的无损 RGB TIFF（little-endian、无压缩、单条带），不依赖外部库。
  function encodeTiffRGB(rgba, w, h) {
    var entries = 14;
    var ifdOff = 8;
    var bitsOff = ifdOff + 2 + entries * 12 + 4;
    var xresOff = bitsOff + 6;
    var yresOff = xresOff + 8;
    var pixelOff = yresOff + 8;
    var bytes = new Uint8Array(pixelOff + w * h * 3);
    var dv = new DataView(bytes.buffer);
    bytes[0] = 0x49; bytes[1] = 0x49; // II = little-endian
    dv.setUint16(2, 42, true); dv.setUint32(4, ifdOff, true);
    dv.setUint16(ifdOff, entries, true);
    var e = ifdOff + 2;
    function entShort(tag, val) {
      dv.setUint16(e, tag, true); dv.setUint16(e + 2, 3, true); dv.setUint32(e + 4, 1, true);
      dv.setUint16(e + 8, val, true); dv.setUint16(e + 10, 0, true); e += 12;
    }
    function entLong(tag, val) {
      dv.setUint16(e, tag, true); dv.setUint16(e + 2, 4, true); dv.setUint32(e + 4, 1, true);
      dv.setUint32(e + 8, val, true); e += 12;
    }
    function entAt(tag, type, count, off) {
      dv.setUint16(e, tag, true); dv.setUint16(e + 2, type, true); dv.setUint32(e + 4, count, true);
      dv.setUint32(e + 8, off, true); e += 12;
    }
    entLong(256, w); entLong(257, h); entAt(258, 3, 3, bitsOff); entShort(259, 1);
    entShort(262, 2); entLong(273, pixelOff); entShort(274, 1); entShort(277, 3);
    entLong(278, h); entLong(279, w * h * 3); entAt(282, 5, 1, xresOff); entAt(283, 5, 1, yresOff);
    entShort(284, 1); entShort(296, 2);
    dv.setUint32(ifdOff + 2 + entries * 12, 0, true);
    dv.setUint16(bitsOff, 8, true); dv.setUint16(bitsOff + 2, 8, true); dv.setUint16(bitsOff + 4, 8, true);
    dv.setUint32(xresOff, 300, true); dv.setUint32(xresOff + 4, 1, true);
    dv.setUint32(yresOff, 300, true); dv.setUint32(yresOff + 4, 1, true);
    for (var i = 0, j = pixelOff; i < rgba.length; i += 4, j += 3) {
      bytes[j] = rgba[i]; bytes[j + 1] = rgba[i + 1]; bytes[j + 2] = rgba[i + 2];
    }
    return bytes;
  }

  function svgToRaster(res, scale, kind, quality, cb) {
    var w = Math.max(1, Math.round(res.width * scale));
    var h = Math.max(1, Math.round(res.height * scale));
    var limit = kind === 'tiff' ? 60000000 : (kind === 'jpg' ? 140000000 : 268000000);
    if (w > 32767 || h > 32767 || w * h > limit) {
      toast(tN('toast.pngTooLarge', { w: w, h: h }), true);
      return;
    }
    var img = new Image();
    var url = null;
    var cleanup = function () { if (url) { try { URL.revokeObjectURL(url); } catch (e) {} url = null; } };
    try {
      url = URL.createObjectURL(new Blob([res.svg], { type: 'image/svg+xml;charset=utf-8' }));
    } catch (e) { toast(t('toast.imageFail'), true); return; }
    img.onload = function () {
      try {
        var cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        var ctx = cv.getContext('2d');
        if (!ctx) throw new Error('no 2d context');
        var bg = (res.params && !isNone(res.params.svg_color)) ? res.params.svg_color : '';
        if ((kind === 'jpg' || kind === 'tiff') && !bg) bg = '#ffffff';
        if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
        ctx.drawImage(img, 0, 0, w, h);
        cleanup();
        if (kind === 'tiff') {
          var pixels = ctx.getImageData(0, 0, w, h).data;
          cv.width = 0; cv.height = 0;
          cb(new Blob([encodeTiffRGB(pixels, w, h)], { type: 'image/tiff' }));
        } else {
          var mime = kind === 'jpg' ? 'image/jpeg' : 'image/png';
          var q = parseFloat(quality);
          if (!(q > 0 && q <= 1)) q = 0.95;
          cv.toBlob(function (b) {
            if (!b) { toast(t('toast.imageFail'), true); return; }
            cb(b);
          }, mime, kind === 'jpg' ? q : undefined);
        }
      } catch (e) { cleanup(); toast(t('toast.imageFail'), true); }
    };
    img.onerror = function () { cleanup(); toast(t('toast.imageFail'), true); };
    img.src = url;
  }

  function exportPdf(res, withWm) {
    res = exportResult(res || currentSvg(), withWm);
    api.saveDialog({
      title: t('dlg.pdfTitle'),
      defaultPath: 'chromosome_map.pdf',
      filters: [{ name: t('dlg.pdfFiles'), extensions: ['pdf'] }]
    }).then(function (r) {
      if (r.canceled) return;
      toast(t('toast.pdfMaking'));
      api.exportPdf({ svg: res.svg, width: res.width, height: res.height, filePath: r.filePath })
        .then(function (w) {
          if (!w.ok) return toast(tN('toast.pdfFail', { v: w.error }), true);
          toast(w.printed ? t('toast.pdfPrint') : t('toast.pdfSaved'));
        });
    });
  }

  // ============================================================ 工程文件
  function saveProject() {
    api.saveDialog({
      title: t('dlg.projectTitle'),
      defaultPath: 'chromosome_map.cmp.json',
      filters: [{ name: t('dlg.projectFiles'), extensions: ['json'] }]
    }).then(function (r) {
      if (r.canceled) return;
      var data = {
        app: 'chromomap', version: 1,
        geneText: $('gene_info').value,
        chromText: $('chrom_info').value,
        geneHasHeader: $('gene_has_header').checked,
        segText: $('seg_info').value,
        segHasHeader: $('seg_has_header').checked,
        cenText: $('cen_info').value,
        cenHasHeader: $('cen_has_header').checked,
        params: state.params,
        theme: state.theme
      };
      api.writeFile(r.filePath, JSON.stringify(data, null, 2), 'utf8').then(function (w) {
        if (!w.ok) return toast(tN('toast.saveFail', { v: w.error }), true);
        toast(t('toast.projectSaved'));
      });
    });
  }

  function openProject() {
    pickFile([{ name: t('dlg.projectFiles'), extensions: ['json'] }, { name: t('dlg.allFiles'), extensions: ['*'] }])
      .then(function (p) {
        if (!p) return;
        api.readFile(p).then(function (r) {
          if (!r.ok) return toast(tN('toast.readFail', { v: r.error }), true);
          var d;
          try { d = JSON.parse(r.data); } catch (e) { return toast(t('toast.badProject'), true); }
          if (!d || typeof d !== 'object' || Array.isArray(d)) return toast(t('toast.badProject'), true);
          $('gene_info').value = typeof d.geneText === 'string' ? d.geneText : '';
          $('chrom_info').value = typeof d.chromText === 'string' ? d.chromText : '';
          $('gene_has_header').checked = d.geneHasHeader === true;
          $('seg_info').value = typeof d.segText === 'string' ? d.segText : '';
          $('seg_has_header').checked = d.segHasHeader === true;
          $('cen_info').value = typeof d.cenText === 'string' ? d.cenText : '';
          $('cen_has_header').checked = d.cenHasHeader === true;
          var base = allDefaults();
          for (var k in base) state.params[k] = base[k];
          applyParamObject(d.params);
          state.theme = hasOwnProp(E.THEMES, d.theme) ? d.theme : 'modern';
          document.querySelectorAll('.theme-card').forEach(function (c) {
            c.classList.toggle('active', c.dataset.theme === state.theme);
          });
          syncAllParams();
          draw();
          toast(t('toast.projectOpened'));
        });
      }).catch(function (err) { toast(tN('toast.readFail', { v: err && err.message ? err.message : String(err) }), true); });
  }

  // ============================================================ 帮助
  // 这些内容随语言动态生成；旧实现只在脚本加载时生成一次，切语言后会残留旧语言。
  function helpHtml() {
    return t('help.flow') + t('help.shortcuts') + t('help.preview') + t('help.export') + t('help.donate');
  }
  function formatHtml() {
    return t('help.genesH') + t('help.genesPre') +
      t('help.chromsH') + t('help.chromsPre') +
      '<p>' + t('help.sepHint') + '</p>' +
      t('help.segH') + t('help.segPre') +
      t('help.segStyles') + t('help.segNote') +
      t('help.cenH') + t('help.cenPre') + t('help.cenNote') +
      t('help.xlsx');
  }

  function aboutHtml() {
    return t('about.title') + t('about.body') +
      '<p style="color:#6b7280;font-size:12px">' + (i18nLang === 'en' ? 'Version ' : '版本 ') + (state.appVersion || '2.1.2') + '</p>';
  }

  // ============================================================ 事件绑定
  function bind() {
    // 标签页
    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        document.querySelectorAll('.tab').forEach(function (x) { x.classList.remove('active'); });
        document.querySelectorAll('.panel').forEach(function (p) { p.classList.remove('active'); });
        t.classList.add('active');
        $('tab-' + t.dataset.tab).classList.add('active');
      });
    });

    // 输入框
    $('gene_info').addEventListener('input', scheduleDraw);
    $('chrom_info').addEventListener('input', scheduleDraw);
    $('gene_has_header').addEventListener('change', scheduleDraw);
    $('seg_info').addEventListener('input', scheduleDraw);
    $('seg_has_header').addEventListener('change', scheduleDraw);
    $('cen_info').addEventListener('input', scheduleDraw);
    $('cen_has_header').addEventListener('change', scheduleDraw);

    // 顶部按钮
    $('btn-draw').addEventListener('click', function () { draw(); fitZoom(); });
    $('btn-auto').addEventListener('click', function () {
      state.auto = !state.auto;
      $('auto-state').textContent = state.auto ? t('auto.on') : t('auto.off');
      if (state.auto) draw();
      else { clearTimeout(drawTimer); drawTimer = null; }
    });
    $('btn-export').addEventListener('click', showExportPicker);
    $('btn-template').addEventListener('click', exportTemplate);
    document.querySelectorAll('#btn-template, [data-act^="xlsx-"]').forEach(function (b) {
      var warm = function () { ensureXlsx().catch(function () {}); };
      b.addEventListener('pointerenter', warm);
      b.addEventListener('focus', warm);
    });
    $('btn-import').addEventListener('click', function () {
      ensureXlsx().catch(function () {});
      showModal(t('dlg.importData'), '<p>' + t('dlg.importIntro') + '</p>' +
        '<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">' +
        '<button class="btn" data-imp="xlsx">' + t('dlg.importExcel') + '</button>' +
        '<button class="btn" data-imp="genes">' + t('dlg.importGenes') + '</button>' +
        '<button class="btn" data-imp="chroms">' + t('dlg.importChroms') + '</button></div>', null);
      $('modal-body').querySelectorAll('[data-imp]').forEach(function (b) {
        b.addEventListener('click', function () {
          var m = b.dataset.imp;
          closeModal();
          if (m === 'xlsx') importXlsx('auto'); else importText(m);
        });
      });
    });
    $('btn-project').addEventListener('click', function () {
      showModal(t('dlg.project'), '<div style="display:flex;flex-direction:column;gap:8px">' +
        '<button class="btn" data-prj="save">' + t('dlg.projectSave') + '</button>' +
        '<button class="btn" data-prj="open">' + t('dlg.projectOpen') + '</button></div>', null);
      $('modal-body').querySelectorAll('[data-prj]').forEach(function (b) {
        b.addEventListener('click', function () {
          closeModal();
          if (b.dataset.prj === 'save') saveProject(); else openProject();
        });
      });
    });

    // 数据卡片按钮
    document.querySelectorAll('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.dataset.act;
        if (act === 'paste-genes') pasteInto('gene_info');
        else if (act === 'paste-chroms') pasteInto('chrom_info');
        else if (act === 'file-genes') importText('gene_info');
        else if (act === 'file-chroms') importText('chrom_info');
        else if (act === 'xlsx-genes') importXlsx('genes');
        else if (act === 'xlsx-chroms') importXlsx('chroms');
        else if (act === 'xlsx-segments') importXlsx('segments');
        else if (act === 'xlsx-centromeres') importXlsx('centromeres');
        else if (act === 'paste-segments') pasteInto('seg_info');
        else if (act === 'file-segments') importText('seg_info');
        else if (act === 'clear-segments') { $('seg_info').value = ''; draw(); }
        else if (act === 'demo-segments') { $('seg_info').value = (DEMO_DATA[state.demo] || DEMO_DATA.arabidopsis).segments; $('seg_has_header').checked = false; draw(); }
        else if (act === 'paste-centromeres') pasteInto('cen_info');
        else if (act === 'file-centromeres') importText('cen_info');
        else if (act === 'clear-centromeres') { $('cen_info').value = ''; draw(); }
        else if (act === 'demo-centromeres') { $('cen_info').value = (DEMO_DATA[state.demo] || DEMO_DATA.arabidopsis).centromeres; $('cen_has_header').checked = false; draw(); }
        else if (act === 'clear-genes') { $('gene_info').value = ''; draw(); }
        else if (act === 'clear-chroms') { $('chrom_info').value = ''; draw(); }
        else if (act === 'demo-arabidopsis') { loadDemo(demoArabidopsis(), 'arabidopsis'); }
        else if (act === 'demo-rice') { loadDemo(demoRice(), 'rice'); }
        else if (act === 'demo-human') { loadDemo(demoHuman(), 'human'); }
      });
    });

    // 参数管理
    $('btn-reset-params').addEventListener('click', function () {
      var base = allDefaults();
      for (var k in base) state.params[k] = base[k];
      syncAllParams(); draw(); toast(t('toast.paramsReset'));
    });
    $('btn-copy-params').addEventListener('click', function () {
      var txt = JSON.stringify(state.params, null, 2);
      showModal(t('dlg.paramJson'), '<textarea id="param-json" readonly>' + escHtml(txt) + '</textarea>', null);
      var ta = $('param-json');
      ta.select();
      var done = function () { toast(t('toast.paramsCopied')); };
      var fallback = function () {
        try { if (document.execCommand('copy')) { done(); return; } } catch (e) {}
        toast(t('toast.copyFail'), true);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done, fallback);
      } else fallback();
    });
    $('btn-paste-params').addEventListener('click', function () {
      showModal(t('dlg.pasteParams'), '<textarea id="param-json" placeholder="' + t('dlg.pasteParamsPh') + '"></textarea>', function () {
        var obj;
        try { obj = JSON.parse($('param-json').value); }
        catch (e) { toast(tN('toast.jsonFail', { v: e.message }), true); return false; }
        if (!obj || typeof obj !== 'object' || Array.isArray(obj) || !applyParamObject(obj)) {
          toast(t('toast.paramsInvalid'), true);
          return false;
        }
        syncAllParams(); draw(); toast(t('toast.paramsApplied'));
        return true;
      });
    });

    // 右键另存 SVG
    $('canvas').addEventListener('contextmenu', function (e) { e.preventDefault(); chooseWatermark('svg'); });

    // 帮助（浏览器模式下没有原生菜单）
    $('btn-help').addEventListener('click', function () {
      showModal(t('dlg.help'), '<div style="display:flex;flex-direction:column;gap:8px">' +
        '<button class="btn" data-hlp="help">' + t('dlg.helpTitle') + '</button>' +
        '<button class="btn" data-hlp="help-format">' + t('dlg.formatTitle') + '</button>' +
        '<button class="btn" data-hlp="options">' + t('dlg.options') + '</button>' +
        '<button class="btn" data-hlp="donate">' + t('dlg.donateBtn') + '</button>' +
        '<button class="btn" data-hlp="about">' + t('dlg.about') + '</button></div>', null);
      $('modal-body').querySelectorAll('[data-hlp]').forEach(function (b) {
        b.addEventListener('click', function () {
          var a = b.dataset.hlp;
          closeModal();
          if (a === 'help') showModal(t('dlg.helpTitle'), helpHtml(), null);
          else if (a === 'help-format') showModal(t('dlg.formatTitle'), formatHtml(), null);
          else if (a === 'options') showOptions();
          else if (a === 'donate') showDonate(true);
          else showModal(t('dlg.about'), aboutHtml(), null);
        });
      });
    });

    // 菜单
    api.onMenu(function (action) {
      switch (action) {
        case 'new': $('gene_info').value = ''; $('chrom_info').value = ''; $('seg_info').value = ''; $('cen_info').value = ''; draw(); break;
        case 'import-segments': importText('seg_info'); break;
        case 'import-centromeres': importText('cen_info'); break;
        case 'import-genes': importText('gene_info'); break;
        case 'import-chroms': importText('chrom_info'); break;
        case 'import-xlsx': importXlsx('auto'); break;
        case 'export-template': exportTemplate(); break;
        case 'save-project': saveProject(); break;
        case 'open-project': openProject(); break;
        case 'export-picker': showExportPicker(); break;
        case 'export-svg': chooseWatermark('svg'); break;
        case 'export-png': chooseWatermark('png'); break;
        case 'export-jpg': chooseWatermark('jpg'); break;
        case 'export-tiff': chooseWatermark('tiff'); break;
        case 'export-pdf': chooseWatermark('pdf'); break;
        case 'draw': draw(); break;
        case 'fit': fitZoom(); break;
        case 'zoom-in': setZoom(state.zoom * 1.2); break;
        case 'zoom-out': setZoom(state.zoom / 1.2); break;
        case 'help': showModal(t('dlg.helpTitle'), helpHtml(), null); break;
        case 'help-format': showModal(t('dlg.formatTitle'), formatHtml(), null); break;
        case 'options': showOptions(); break;
        case 'donate': showDonate(true); break;
        case 'about': showModal(t('dlg.about'), aboutHtml(), null); break;
        default:
          if (action.indexOf('theme-') === 0) applyTheme(action.slice(6));
      }
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('modal').hidden) closeModal();
    });
  }

  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function pasteInto(id) {
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (txt) {
        $(id).value = txt; draw(); toast(t('toast.pasted'));
      }).catch(function () { toast(t('toast.clipFail'), true); });
    } else {
      toast(t('toast.manualPaste'), true);
    }
  }

  // ============================================================ 初始化
  function init() {
    // 语言：默认中文，记住上次选择
    var saved = (function () { try { return window.localStorage.getItem('chromomap.lang'); } catch (e) { return null; } })();
    if (saved === 'en' || saved === 'zh') i18nLang = saved;
    setLang(i18nLang);
    $('btn-lang').addEventListener('click', function () {
      setLang(i18nLang === 'zh' ? 'en' : 'zh');
    });
    document.addEventListener('langchange', function () {
      clearParseCache();
      buildParams(); syncAllParams(); buildThemes(); buildColorGrid(); filterParams(); draw();
      $('auto-state').textContent = state.auto ? t('auto.on') : t('auto.off');
    });
    try {
      api.appInfo().then(function (i) { if (i && i.version) state.appVersion = i.version; }).catch(function () {});
    } catch (e) {}
    buildParams();
    buildThemes();
    buildColorGrid();
    bind();

    // 默认载入拟南芥示例并套用“现代蓝”主题
    var th = E.THEMES.modern;
    for (var k in th.params) state.params[k] = th.params[k];
    state.theme = 'modern';
    document.querySelectorAll('.theme-card').forEach(function (c) {
      c.classList.toggle('active', c.dataset.theme === 'modern');
    });
    state.params.columns = DEMO_DATA.arabidopsis.layout.columns;
    state.params.chrom_init_len = DEMO_DATA.arabidopsis.layout.chrom_init_len;
    syncAllParams();

    $('gene_info').value = DEMO_ARA_GENES;
    $('chrom_info').value = DEMO_ARA_CHROMS;
    $('seg_info').value = DEMO_SEGMENTS;
    $('seg_has_header').checked = false;
    $('cen_info').value = DEMO_CENTROMERES;
    $('cen_has_header').checked = false;
    draw();
    if (window.requestAnimationFrame) window.requestAnimationFrame(fitZoom);
    else setTimeout(fitZoom, 60);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
