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
        { k: 'ruler_KeDu_num', label: 'p.scale.count', type: 'number', min: 1, max: 100, step: 1 },
        { k: 'scale_unit_float', label: 'p.scale.decimals', type: 'number', min: 0, max: 8, step: 1 },
        { k: 'scale_unit_show', label: 'p.scale.unitShow', type: 'check', on: '1', off: '0' },
        { k: 'ruler_x', label: 'p.scale.dist', type: 'number', unit: 'px', min: 0, max: 200, step: 1 },
        { k: 'ruler_width', label: 'p.scale.length', type: 'number', unit: 'px', min: 0, max: 200, step: 1 },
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
    showModal(t('dlg.donate'), donateHtml(force), null);
    setTimeout(function () {
      var box = $('donate-never');
      if (box) box.addEventListener('change', function () {
        if (box.checked) setDonateDismissed(); else storeSet(WM_KEY, '0');
      });
    }, 30);
    var closed = false;
    var fin = function () {
      if (closed) return;
      closed = true;
      $('modal-cancel').removeEventListener('click', fin);
      if (onClose) onClose();
    };
    $('modal-cancel').addEventListener('click', fin);
  }

  // 帮助 → 选项：导出时是否保存无水印版（默认带水印）
  function showOptions() {
    showModal(t('dlg.options'),
      '<p style="margin-bottom:10px">' + t('opt.intro') + '</p>' +
      '<label class="wm-opt"><input type="checkbox" id="opt-nowm"> ' +
      t('opt.noWatermark') + '</label>' +
      '<p style="margin-top:12px;color:#6b7280;font-size:12px">' +
      t('opt.stateLabel') + '<b id="opt-nowm-state"></b></p>', null);
    setTimeout(function () {
      var box = $('opt-nowm'), st = $('opt-nowm-state');
      if (!box) return;
      box.checked = noWatermarkOn();
      var upd = function () {
        setNoWatermark(box.checked);
        if (st) st.textContent = box.checked ? t('opt.stateOn') : t('opt.stateOff');
      };
      box.addEventListener('change', upd);
      upd();
    }, 30);
  }

  function allDefaults() {
    var d = {};
    for (var k in E.DEFAULTS) d[k] = E.DEFAULTS[k];
    for (var k2 in EXTRA_DEFAULTS) d[k2] = EXTRA_DEFAULTS[k2];
    return d;
  }

  // ============================================================ 状态
  var state = {
    params: allDefaults(),
    zoom: 1,
    auto: true,
    theme: 'modern',
    lastResult: null,
    dirty: false
  };

  // ============================================================ 示例数据
  var DEMO_ARA_CHROMS = 'Chr1\t30427671\nChr2\t19698289\nChr3\t23459830\nChr4\t18585056\nChr5\t26975502';
  var DEMO_ARA_GENES = [
    'AT1G06180.1 1889408 1891158 Chr1', 'AT1G08810.1 2819065 2820395 Chr1',
    'AT1G09540.1 3086159 3087912 Chr1 red', 'AT1G09770.1 3161841 3165360 Chr1 red',
    'AT1G14350.2 4907953 4911080 Chr1', 'AT1G16490.1 5629655 5630995 Chr1',
    'AT1G17950.1 6177617 6179289 Chr1 red', 'AT1G18570.1 6389411 6391267 Chr1',
    'AT1G22640.1 8006195 8007428 Chr1', 'AT1G25340.1 8885081 8886398 Chr1 red',
    'AT1G26780.1 9271029 9272128 Chr1 red', 'AT1G34670.1 12709128 12710423 Chr1',
    'AT1G35515.1 13077926 13080265 Chr1', 'AT1G48000.1 17704179 17706460 Chr1',
    'AT1G56160.1 21022384 21023587 Chr1', 'AT1G57560.1 21316828 21318064 Chr1',
    'AT1G63910.1 23719783 23721774 Chr1', 'AT1G66230.1 24677154 24678415 Chr1 red',
    'AT1G68320.1 25603842 25605096 Chr1', 'AT1G69560.1 26157755 26159094 Chr1',
    'AT1G71030.1 26795123 26796364 Chr1', 'AT1G74080.1 27855699 27857534 Chr1',
    'AT1G74430.1 27975179 27977434 Chr1', 'AT1G79180.1 29786495 29787802 Chr1',
    'AT2G02820.1 804890 807139 Chr2', 'AT2G16720.1 7255529 7256580 Chr2',
    'AT2G23290.1 9904787 9905920 Chr2', 'AT2G25230.1 10747211 10748467 Chr2 red',
    'AT2G26950.1 11500721 11502136 Chr2 red', 'AT2G31180.1 13286721 13288176 Chr2',
    'AT2G32460.1 13782208 13784471 Chr2', 'AT2G36890.1 15485779 15487277 Chr2',
    'AT2G37630.1 15781615 15783433 Chr2', 'AT2G39880.1 16647945 16649479 Chr2',
    'AT2G40970.1 17097550 17098695 Chr2', 'AT2G47190.1 19376202 19377531 Chr2',
    'AT2G47460.1 19476337 19479478 Chr2',
    'AT3G01530.1 210119 211804 Chr3', 'AT3G02940.1 661873 664006 Chr3',
    'AT3G06490.1 2003393 2006624 Chr3', 'AT3G08500.1 2576794 2578246 Chr3',
    'AT3G09230.1 2833398 2835338 Chr3 red', 'AT3G09370.1 2879366 2882267 Chr3',
    'AT3G11440.1 3602093 3605104 Chr3', 'AT3G12720.1 4043310 4044609 Chr3 red',
    'AT3G13540.1 4420173 4421701 Chr3', 'AT3G13890.1 4576744 4578027 Chr3',
    'AT3G18100.1 6200578 6204583 Chr3 red', 'AT3G23250.1 8309209 8310826 Chr3',
    'AT3G24310.1 8811131 8812364 Chr3', 'AT3G27785.1 10288603 10290934 Chr3',
    'AT3G27810.1 10307421 10310308 Chr3', 'AT3G28910.1 10911157 10913190 Chr3',
    'AT3G30210.1 11838363 11840502 Chr3', 'AT3G46130.1 16945433 16946376 Chr3',
    'AT3G47600.1 17539338 17541230 Chr3', 'AT3G48920.1 18139392 18140561 Chr3',
    'AT3G49690.1 18427735 18429201 Chr3', 'AT3G53200.1 19718282 19719462 Chr3',
    'AT3G55730.1 20681904 20684053 Chr3', 'AT3G61250.1 22671002 22672738 Chr3',
    'AT3G62610.1 23154758 23156585 Chr3',
    'AT4G00540.1 234597 237582 Chr4 red', 'AT4G01060.1 460531 461074 Chr4',
    'AT4G01680.1 716004 717579 Chr4 red', 'AT4G05100.1 2618454 2619887 Chr4',
    'AT4G09460.1 5992966 5994258 Chr4', 'AT4G12350.1 7324912 7326636 Chr4 red',
    'AT4G13480.1 7836675 7837684 Chr4', 'AT4G17785.1 9881635 9883432 Chr4',
    'AT4G18770.1 10311030 10313104 Chr4', 'AT4G21440.1 11418246 11419760 Chr4',
    'AT4G22680.1 11922340 11924216 Chr4', 'AT4G25560.1 13052555 13053618 Chr4',
    'AT4G26930.1 13527770 13529172 Chr4', 'AT4G28110.1 13968029 13969384 Chr4',
    'AT4G32730.1 15790345 15794252 Chr4', 'AT4G33450.1 16095392 16096610 Chr4',
    'AT4G34990.1 16661329 16662367 Chr4', 'AT4G37260.1 17540490 17541799 Chr4',
    'AT4G37780.1 17758243 17759557 Chr4', 'AT4G38620.1 18053551 18054999 Chr4',
    'AT5G02320.1 483123 486434 Chr5', 'AT5G06100.1 1837914 1839997 Chr5',
    'AT5G07690.1 2446764 2448543 Chr5', 'AT5G10280.1 3232569 3234210 Chr5',
    'AT5G11050.1 3502092 3503834 Chr5 red', 'AT5G11510.1 3679808 3684877 Chr5 red',
    'AT5G12870.1 4062724 4064992 Chr5', 'AT5G14340.1 4623367 4624847 Chr5 red',
    'AT5G14750.1 4763452 4764738 Chr5', 'AT5G16600.1 5438291 5440245 Chr5',
    'AT5G17800.1 5877189 5879331 Chr5', 'AT5G23000.1 7696135 7697927 Chr5',
    'AT5G26660.1 9331573 9333174 Chr5', 'AT5G35550.1 13726743 13727860 Chr5',
    'AT5G39700.1 15893761 15894424 Chr5', 'AT5G40330.1 16127725 16129655 Chr5',
    'AT5G49330.1 19998952 20001378 Chr5', 'AT5G52260.1 21220165 21221288 Chr5',
    'AT5G54230.1 22016250 22017933 Chr5', 'AT5G56110.1 22719191 22720664 Chr5',
    'AT5G58850.1 23763945 23765441 Chr5', 'AT5G60890.1 24494691 24496351 Chr5',
    'AT5G62320.1 25028716 25029933 Chr5', 'AT5G65230.1 26068290 26069652 Chr5',
    'AT5G67300.1 26854022 26856006 Chr5'
  ].join('\n');

  // 示例区段：演示“片段代换 / 缺失 / 插入”等事件的标注效果
  var DEMO_SEGMENTS = [
    '# 染色体  起始位置  终止位置  颜色  标注文字  样式',
    'Chr1	12000000	18000000	#ef4444	片段代换	实心',
    'Chr2	5000000	9000000	#3b82f6	缺失	斜线',
    'Chr3	15000000	15200000	#10b981	插入	实心',
    'Chr4	8000000	12000000	#f59e0b	易位	横纹',
    'Chr5	20000000	21000000	#8b5cf6	倒位	点状'
  ].join('\n');

  // 示例着丝点：拟南芥 5 条染色体的着丝点位置
  var DEMO_CENTROMERES = [
    '# 染色体  起始位置  终止位置  标注文字',
    'Chr1	14500000	15500000	CEN1',
    'Chr2	3700000	4600000	CEN2',
    'Chr3	13500000	14300000	CEN3',
    'Chr4	3900000	4700000	CEN4',
    'Chr5	11000000	11800000	CEN5'
  ].join('\n');

  function demoRice() {
    var lens = [43270923, 35937250, 36413819, 35502674, 29958434, 31248787, 29697681, 28443022, 23012720, 23207287, 29021106, 27531856];
    var chroms = lens.map(function (l, i) { return 'Chr' + (i + 1) + '\t' + l; }).join('\n');
    var colors = ['', '', 'red', 'blue', '', 'red', '', 'green', '', 'red', '', ''];
    var genes = [];
    var seed = 20240607;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    for (var c = 0; c < lens.length; c++) {
      var n = 6 + Math.floor(rnd() * 5);
      for (var i = 0; i < n; i++) {
        var s = Math.floor(rnd() * (lens[c] - 60000)) + 10000;
        var len = 800 + Math.floor(rnd() * 50000);
        genes.push('Os' + String(c + 1).padStart(2, '0') + 'g' + String(1000 + i * 37 + c * 7) + '\t' + s + '\t' + (s + len) + '\tChr' + (c + 1) + '\t' + colors[(i + c) % colors.length]);
      }
    }
    return { chroms: chroms, genes: genes.join('\n') };
  }

  function demoHuman() {
    var lens = [248956422, 242193529, 198295559, 190214555, 181538259, 170805979, 159345973, 145138636, 138394717, 133797422, 135086622, 133275309];
    var chroms = lens.map(function (l, i) { return 'chr' + (i + 1) + '\t' + l; }).join('\n');
    var genes = [];
    var seed = 987654321;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    var colors = ['', '', 'red', '', 'blue', '', '', 'red', '', ''];
    for (var c = 0; c < lens.length; c++) {
      var n = 5 + Math.floor(rnd() * 4);
      for (var i = 0; i < n; i++) {
        var s = Math.floor(rnd() * (lens[c] - 200000)) + 50000;
        var len = 2000 + Math.floor(rnd() * 120000);
        genes.push('GENE' + (c + 1) + '-' + (i + 1) + '\t' + s + '\t' + (s + len) + '\tchr' + (c + 1) + '\t' + colors[(i + c) % colors.length]);
      }
    }
    return { chroms: chroms, genes: genes.join('\n') };
  }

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
  function showModal(title, html, onOk, okText) {
    $('modal-title').textContent = title;
    $('modal-body').innerHTML = html;
    $('modal-ok').textContent = okText || t('modal.ok');
    $('modal-ok').style.display = onOk ? '' : 'none';
    $('modal-cancel').textContent = onOk ? t('modal.cancel') : t('modal.close');
    modalCb = onOk || null;
    $('modal').hidden = false;
  }
  function closeModal() { $('modal').hidden = true; modalCb = null; }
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
    host.innerHTML = '';
    GROUPS.forEach(function (grp, gi) {
      var d = document.createElement('details');
      d.className = 'pgroup';
      if (gi < 4) d.open = true;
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
    row.dataset.search = (f.label + ' ' + f.k + ' ' + (f.desc || '')).toLowerCase();

    var lab = document.createElement('label');
    lab.textContent = t(f.label);
    if (f.desc) { var sm = document.createElement('small'); sm.textContent = t(f.desc); lab.appendChild(sm); }
    row.appendChild(lab);

    var ctl = document.createElement('div');
    ctl.className = 'ctl';
    row.appendChild(ctl);

    var ctrls = [];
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
      ctrls.push(cb);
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
      ctrls.push(sel);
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
      ctrls.push(ci);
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
          state.params[f.k] = n;
        } else {
          state.params[f.k] = v;
        }
        markChanged(row, f.k); scheduleDraw();
      };
      inp.addEventListener('input', handler);
      inp.addEventListener('change', handler);
      sync = function () { inp.value = state.params[f.k]; };
      ctrls.push(inp);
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
    var def = allDefaults()[key];
    row.classList.toggle('changed', String(state.params[key]) !== String(def));
  }

  function syncAllParams() {
    for (var k in paramControls) {
      paramControls[k].sync();
      markChanged(paramControls[k].row, k);
    }
    syncColorGrid();
  }

  $('param-search').addEventListener('input', function () {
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
  });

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
      var th = E.THEMES[key];
      var card = document.createElement('div');
      card.className = 'theme-card';
      card.dataset.theme = key;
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
    drawTimer = setTimeout(draw, 220);
  }

  function currentInput() {
    var warnings = [];
    var geneText = $('gene_info').value;
    var chromText = $('chrom_info').value;
    if ($('gene_has_header').checked) {
      geneText = geneText.split(/\r?\n/).slice(1).join('\n');
    }
    var genes = E.parseGenes(geneText, warnings);
    var chroms = E.parseChroms(chromText, warnings);
    var segText = $('seg_info').value;
    if ($('seg_has_header').checked) {
      segText = segText.split(/\r?\n/).slice(1).join('\n');
    }
    var segments = E.parseSegments(segText, warnings);
    var cenText = $('cen_info').value;
    if ($('cen_has_header').checked) {
      cenText = cenText.split(/\r?\n/).slice(1).join('\n');
    }
    var centromeres = E.parseCentromeres(cenText, warnings);
    return { genes: genes, chroms: chroms, segments: segments, centromeres: centromeres, params: state.params, warnings: warnings };
  }

  function draw() {
    var input = currentInput();
    var res = E.render(input);
    var allWarnings = input.warnings.concat(res.warnings || []);

    $('canvas').innerHTML = res.svg;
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
      html += '<span class="pill">' + t('stats.chromosomes').replace('{v}', '<b>' + st.chromosomes + '</b>') + '</span>' +
        '<span class="pill">' + t('stats.drawn').replace('{v}', '<b>' + st.drawn + '</b>') + '</span>' +
        (st.segments ? '<span class="pill">' + t('stats.segments').replace('{v}', '<b>' + st.segments + '</b>') + '</span>' : '') +
        (st.centromeres ? '<span class="pill">' + t('stats.centromeres').replace('{v}', '<b>' + st.centromeres + '</b>') + '</span>' : '') +
        '<span class="pill">' + tN('stats.layout', { c: st.columns, r: st.rows }).replace('{c}', '<b>' + st.columns + '</b>').replace('{r}', '<b>' + st.rows + '</b>') + '</span>' +
        '<span class="pill">' + tN('stats.canvas', { w: res.width, h: res.height }).replace('{w}', '<b>' + res.width + '</b>').replace('{h}', '<b>' + res.height + '</b>') + '</span>';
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
  function applyZoom() {
    var c = $('canvas');
    c.style.transform = 'scale(' + state.zoom + ')';
    $('zoom-label').textContent = Math.round(state.zoom * 100) + '%';
  }
  function setZoom(z) { state.zoom = Math.max(0.05, Math.min(8, z)); applyZoom(); }
  function fitZoom() {
    var wrap = $('canvas-wrap');
    var res = state.lastResult;
    if (!res) return;
    var availW = wrap.clientWidth - 60;
    var availH = wrap.clientHeight - 60;
    if (availW <= 0 || availH <= 0) return;
    setZoom(Math.min(availW / res.width, availH / res.height, 3));
  }

  $('btn-zoom-in').addEventListener('click', function () { setZoom(state.zoom * 1.2); });
  $('btn-zoom-out').addEventListener('click', function () { setZoom(state.zoom / 1.2); });
  $('btn-fit').addEventListener('click', fitZoom);

  (function pan() {
    var wrap = $('canvas-wrap');
    var down = null;
    wrap.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      down = { x: e.clientX, y: e.clientY, sl: wrap.scrollLeft, st: wrap.scrollTop };
      wrap.classList.add('dragging');
    });
    window.addEventListener('mousemove', function (e) {
      if (!down) return;
      wrap.scrollLeft = down.sl - (e.clientX - down.x);
      wrap.scrollTop = down.st - (e.clientY - down.y);
    });
    window.addEventListener('mouseup', function () { down = null; wrap.classList.remove('dragging'); });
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
      });
    });
  }

  function sheetToText(ws) {
    var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); })
      .map(function (r) { return r.map(function (c) { return String(c).trim(); }).join('\t'); })
      .join('\n');
  }

  function importXlsx(mode) {
    pickFile([{ name: t('dlg.excelFiles'), extensions: ['xlsx', 'xls', 'csv'] }, { name: t('dlg.allFiles'), extensions: ['*'] }])
      .then(function (p) {
        if (!p) return;
        api.readBase64(p).then(function (r) {
          if (!r.ok) return toast(tN('toast.readFail', { v: r.error }), true);
          var wb;
          try { wb = XLSX.read(r.data, { type: 'base64' }); }
          catch (err) { return toast(tN('toast.parseFail', { v: err.message }), true); }
            if (mode === 'genes' || mode === 'chroms' || mode === 'segments' || mode === 'centromeres') {
            var target = { genes: 'gene_info', chroms: 'chrom_info', segments: 'seg_info', centromeres: 'cen_info' }[mode];
            var headBox = { genes: 'gene_has_header', chroms: null, segments: 'seg_has_header', centromeres: 'cen_has_header' }[mode];
            var ws = wb.Sheets[wb.SheetNames[0]];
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
            toast(tN('toast.sheetsImported', { n: count }) || t('toast.noSheets'));
          }
        });
      });
  }

  function exportTemplate() {
    api.saveDialog({
      title: t('dlg.templateTitle'),
      defaultPath: t('tpl.defaultName'),
      filters: [{ name: t('dlg.excelFiles'), extensions: ['xlsx'] }]
    }).then(function (r) {
      if (r.canceled) return;
      var wb = XLSX.utils.book_new();
      var geneRows = [['gene_id', 'gene_start', 'gene_end', 'chr_id', 'gene_color']]
        .concat(DEMO_ARA_GENES.split('\n').slice(0, 12).map(function (l) {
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
    });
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

  function doExport(kind, res, withWm) {
    if (kind === 'svg') return exportSvg(res, withWm);
    if (kind === 'png') return exportPng(res, withWm);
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
    });
  }

  function exportPng(res, withWm) {
    res = exportResult(res || currentSvg(), withWm);
    api.saveDialog({
      title: t('dlg.pngTitle'),
      defaultPath: 'chromosome_map.png',
      filters: [{ name: t('dlg.pngFiles'), extensions: ['png'] }]
    }).then(function (r) {
      if (r.canceled) return;
      showModal(t('dlg.pngSettings'),
        '<p>' + t('dlg.pngScale') + '</p>' +
        '<select id="png-scale" style="width:100%;height:32px;margin-top:8px">' +
        '<option value="1">' + t('dlg.pngOpt1') + '</option><option value="2" selected>' + t('dlg.pngOpt2') + '</option>' +
        '<option value="3">' + t('dlg.pngOpt3') + '</option><option value="4">' + t('dlg.pngOpt4') + '</option></select>' +
        '<p style="margin-top:12px">' + t('dlg.pngSize') + '<b id="png-size"></b></p>',
        function () {
          var scale = parseFloat($('png-scale').value) || 2;
          svgToPng(res, scale, function (blob) {
            var fr = new FileReader();
            fr.onload = function () {
              api.writeFile(r.filePath, fr.result, 'base64').then(function (w) {
                if (!w.ok) return toast(tN('toast.saveFail', { v: w.error }), true);
                toast(tN('toast.pngSaved', { w: Math.round(res.width * scale), h: Math.round(res.height * scale) }));
              });
            };
            fr.readAsDataURL(blob);
          });
          return true;
        });
      setTimeout(function () {
        var s = $('png-scale');
        if (!s) return;
        var upd = function () { $('png-size').textContent = Math.round(res.width * parseFloat(s.value)) + ' × ' + Math.round(res.height * parseFloat(s.value)) + ' px'; };
        s.addEventListener('change', upd); upd();
      }, 30);
    });
  }

  function svgToPng(res, scale, cb) {
    var img = new Image();
    var svg64 = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(res.svg);
    img.onload = function () {
      var cv = document.createElement('canvas');
      cv.width = Math.round(res.width * scale);
      cv.height = Math.round(res.height * scale);
      var ctx = cv.getContext('2d');
      ctx.fillStyle = (res.params && !isNone(res.params.svg_color)) ? res.params.svg_color : '#ffffff';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(function (b) { cb(b); }, 'image/png');
    };
    img.onerror = function () { toast(t('toast.pngFail'), true); };
    img.src = svg64;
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
          $('gene_info').value = d.geneText || '';
          $('chrom_info').value = d.chromText || '';
          $('gene_has_header').checked = !!d.geneHasHeader;
          $('seg_info').value = d.segText || '';
          $('seg_has_header').checked = !!d.segHasHeader;
          $('cen_info').value = d.cenText || '';
          $('cen_has_header').checked = !!d.cenHasHeader;
          var base = allDefaults();
          for (var k in base) state.params[k] = base[k];
          if (d.params) for (var k2 in d.params) state.params[k2] = d.params[k2];
          state.theme = d.theme || 'modern';
          document.querySelectorAll('.theme-card').forEach(function (c) {
            c.classList.toggle('active', c.dataset.theme === state.theme);
          });
          syncAllParams();
          draw();
          toast(t('toast.projectOpened'));
        });
      });
  }

  // ============================================================ 帮助
  var HELP_HTML =
    t('help.flow') +
    t('help.shortcuts') +
    t('help.preview') +
    t('help.export') +
    t('help.donate');

  var FORMAT_HTML =
    t('help.genesH') + t('help.genesPre') +
    t('help.chromsH') + t('help.chromsPre') +
    '<p>' + t('help.sepHint') + '</p>' +
    t('help.segH') + t('help.segPre') +
    t('help.segStyles') +
    t('help.segNote') +
    t('help.cenH') + t('help.cenPre') +
    t('help.cenNote') +
    t('help.xlsx');

  function aboutHtml() {
    return t('about.title') + t('about.body') +
      '<p style="color:#6b7280;font-size:12px">' + (i18nLang === 'en' ? 'Version ' : '版本 ') + (state.appVersion || '1.0.0') + '</p>';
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
    });
    $('btn-svg').addEventListener('click', function () { chooseWatermark('svg'); });
    $('btn-png').addEventListener('click', function () { chooseWatermark('png'); });
    $('btn-pdf').addEventListener('click', function () { chooseWatermark('pdf'); });
    $('btn-template').addEventListener('click', exportTemplate);
    $('btn-import').addEventListener('click', function () {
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
        else if (act === 'demo-segments') { $('seg_info').value = DEMO_SEGMENTS; $('seg_has_header').checked = false; draw(); }
        else if (act === 'paste-centromeres') pasteInto('cen_info');
        else if (act === 'file-centromeres') importText('cen_info');
        else if (act === 'clear-centromeres') { $('cen_info').value = ''; draw(); }
        else if (act === 'demo-centromeres') { $('cen_info').value = DEMO_CENTROMERES; $('cen_has_header').checked = false; draw(); }
        else if (act === 'clear-genes') { $('gene_info').value = ''; draw(); }
        else if (act === 'clear-chroms') { $('chrom_info').value = ''; draw(); }
        else if (act === 'demo-arabidopsis') { $('gene_info').value = DEMO_ARA_GENES; $('chrom_info').value = DEMO_ARA_CHROMS; $('gene_has_header').checked = false; draw(); fitZoom(); }
        else if (act === 'demo-rice') { var r = demoRice(); $('gene_info').value = r.genes; $('chrom_info').value = r.chroms; $('gene_has_header').checked = false; draw(); fitZoom(); }
        else if (act === 'demo-human') { var h = demoHuman(); $('gene_info').value = h.genes; $('chrom_info').value = h.chroms; $('gene_has_header').checked = false; draw(); fitZoom(); }
      });
    });

    // 参数管理
    $('btn-reset-params').addEventListener('click', function () {
      var base = allDefaults();
      for (var k in base) state.params[k] = base[k];
      syncAllParams(); draw(); toast(t('toast.paramsReset'));
    });
    $('btn-copy-params').addEventListener('click', function () {
      require_clip(JSON.stringify(state.params, null, 2));
      showModal(t('dlg.paramJson'), '<textarea id="param-json" readonly>' + escHtml(JSON.stringify(state.params, null, 2)) + '</textarea>', null);
      var ta = $('param-json'); ta.select();
      try { document.execCommand('copy'); toast(t('toast.paramsCopied')); } catch (e) {}
    });
    $('btn-paste-params').addEventListener('click', function () {
      showModal(t('dlg.pasteParams'), '<textarea id="param-json" placeholder="' + t('dlg.pasteParamsPh') + '"></textarea>', function () {
        try {
          var obj = JSON.parse($('param-json').value);
          for (var k in obj) if (k in state.params) state.params[k] = obj[k];
          syncAllParams(); draw(); toast(t('toast.paramsApplied'));
          return true;
        } catch (e) { toast(tN('toast.jsonFail', { v: e.message }), true); return false; }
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
          if (a === 'help') showModal(t('dlg.helpTitle'), HELP_HTML, null);
          else if (a === 'help-format') showModal(t('dlg.formatTitle'), FORMAT_HTML, null);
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
        case 'export-svg': chooseWatermark('svg'); break;
        case 'export-png': chooseWatermark('png'); break;
        case 'export-pdf': chooseWatermark('pdf'); break;
        case 'draw': draw(); break;
        case 'fit': fitZoom(); break;
        case 'zoom-in': setZoom(state.zoom * 1.2); break;
        case 'zoom-out': setZoom(state.zoom / 1.2); break;
        case 'help': showModal(t('dlg.helpTitle'), HELP_HTML, null); break;
        case 'help-format': showModal(t('dlg.formatTitle'), FORMAT_HTML, null); break;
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
    window.addEventListener('resize', function () { /* 保持当前缩放 */ });
  }

  function require_clip() { /* 占位：复制由 execCommand 完成 */ }
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  function pasteInto(id) {
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (t) {
        $(id).value = t; draw(); toast(t('toast.pasted'));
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
      buildParams(); syncAllParams(); draw();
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
    syncAllParams();

    $('gene_info').value = DEMO_ARA_GENES;
    $('chrom_info').value = DEMO_ARA_CHROMS;
    $('seg_info').value = DEMO_SEGMENTS;
    $('seg_has_header').checked = false;
    $('cen_info').value = DEMO_CENTROMERES;
    $('cen_has_header').checked = false;
    draw();
    setTimeout(fitZoom, 60);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
