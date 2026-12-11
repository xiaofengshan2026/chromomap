/*
 * 浏览器模式适配层
 * 当页面不是在 Electron 里运行（没有 preload 注入的 window.api）时，
 * 用浏览器原生能力提供同名接口：文件选择用 <input type=file>，
 * 保存用 Blob 下载，PDF 用浏览器打印（选择“另存为 PDF”即为矢量 PDF）。
 */
(function () {
  'use strict';
  if (window.api) return; // Electron 环境下已有真实接口

  var registry = {};   // 令牌 -> File
  var usedNames = {};

  function uniqueToken(name) {
    if (!usedNames[name]) { usedNames[name] = 1; return name; }
    usedNames[name] += 1;
    return name + ' (' + usedNames[name] + ')';
  }

  function pickFile(opts) {
    return new Promise(function (resolve) {
      var exts = [];
      var filters = (opts && opts.filters) || [];
      filters.forEach(function (f) { (f.extensions || []).forEach(function (e) { exts.push('.' + e); }); });
      var input = document.createElement('input');
      input.type = 'file';
      if (exts.length && exts.indexOf('.*') === -1) input.accept = exts.join(',');
      input.style.display = 'none';
      document.body.appendChild(input);
      var done = false;
      var finish = function (file) {
        if (done) return;
        done = true;
        if (input.parentNode) input.parentNode.removeChild(input);
        if (!file) return resolve({ canceled: true, filePaths: [] });
        var token = uniqueToken(file.name);
        registry[token] = file;
        resolve({ canceled: false, filePaths: [token] });
      };
      input.addEventListener('change', function () { finish(input.files && input.files[0]); });
      input.addEventListener('cancel', function () { finish(null); });
      input.click();
      // 某些浏览器不触发 cancel 事件：聚焦回来后若仍无文件则视为取消
      window.addEventListener('focus', function onFocus() {
        window.removeEventListener('focus', onFocus);
        setTimeout(function () { if (!done && !(input.files && input.files.length)) finish(null); }, 800);
      });
    });
  }

  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function download(filePath, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filePath || 'download';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  var mimeOf = function (name) {
    var n = String(name || '').toLowerCase();
    if (n.slice(-4) === '.svg') return 'image/svg+xml';
    if (n.slice(-4) === '.png') return 'image/png';
    if (n.slice(-4) === '.pdf') return 'application/pdf';
    if (n.slice(-5) === '.json') return 'application/json';
    if (n.slice(-5) === '.xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    return 'text/plain;charset=utf-8';
  };

  var menuHandler = null;

  window.api = {
    openDialog: function (opts) { return pickFile(opts); },

    saveDialog: function (opts) {
      var name = (opts && opts.defaultPath) || 'output';
      return Promise.resolve({ canceled: false, filePath: name });
    },

    writeFile: function (filePath, data, encoding) {
      try {
        var blob;
        if (encoding === 'base64') {
          blob = new Blob([b64ToBytes(data)], { type: mimeOf(filePath) });
        } else {
          blob = new Blob([data], { type: mimeOf(filePath) });
        }
        download(filePath, blob);
        return Promise.resolve({ ok: true });
      } catch (e) {
        return Promise.resolve({ ok: false, error: e.message });
      }
    },

    readFile: function (filePath) {
      var f = registry[filePath];
      if (!f) return Promise.resolve({ ok: false, error: '文件不存在' });
      return new Promise(function (resolve) {
        var fr = new FileReader();
        fr.onload = function () { resolve({ ok: true, data: fr.result }); };
        fr.onerror = function () { resolve({ ok: false, error: '读取失败' }); };
        fr.readAsText(f, 'utf-8');
      });
    },

    readBase64: function (filePath) {
      var f = registry[filePath];
      if (!f) return Promise.resolve({ ok: false, error: '文件不存在' });
      return new Promise(function (resolve) {
        var fr = new FileReader();
        fr.onload = function () {
          var s = String(fr.result);
          resolve({ ok: true, data: s.slice(s.indexOf(',') + 1) });
        };
        fr.onerror = function () { resolve({ ok: false, error: '读取失败' }); };
        fr.readAsDataURL(f);
      });
    },

    exportPdf: function (payload) {
      // 浏览器没有直接写 PDF 的能力：用打印对话框，选择“另存为 PDF”得到矢量 PDF
      try {
        var w = payload.width || 800, h = payload.height || 600;
        var iframe = document.createElement('iframe');
        iframe.style.position = 'fixed';
        iframe.style.right = '0';
        iframe.style.bottom = '0';
        iframe.style.width = '0';
        iframe.style.height = '0';
        iframe.style.border = '0';
        document.body.appendChild(iframe);
        var doc = iframe.contentWindow.document;
        doc.open();
        doc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>染色体图谱</title>' +
          '<style>@page{size:' + w + 'px ' + h + 'px;margin:0}html,body{margin:0;padding:0}' +
          'svg{display:block;width:' + w + 'px;height:' + h + 'px}</style></head><body>' +
          payload.svg + '</body></html>');
        doc.close();
        setTimeout(function () {
          try { iframe.contentWindow.focus(); iframe.contentWindow.print(); } catch (e) {}
          setTimeout(function () {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          }, 60000);
        }, 400);
        return Promise.resolve({ ok: true, printed: true });
      } catch (e) {
        return Promise.resolve({ ok: false, error: e.message });
      }
    },

    appInfo: function () {
      return Promise.resolve({ version: '1.0.0', mode: 'browser', platform: navigator.platform });
    },

    openExternal: function (target) {
      window.open(target, '_blank', 'noopener');
      return Promise.resolve({ ok: true });
    },

    openDevTools: function () { return Promise.resolve({ ok: false }); },

    onMenu: function (cb) { menuHandler = cb; }
  };

  // 供页面上的按钮 / 快捷键触发原本由 Electron 菜单发出的动作
  window.__menu = function (action) { if (menuHandler) menuHandler(action); };

  window.addEventListener('keydown', function (e) {
    if (!e.ctrlKey && !e.metaKey) return;
    var k = e.key.toLowerCase();
    var map = {
      r: 'draw', '0': 'fit', '=': 'zoom-in', '+': 'zoom-in', '-': 'zoom-out',
      g: 'import-genes', l: 'import-chroms', s: 'save-project'
    };
    if (map[k]) { e.preventDefault(); window.__menu(map[k]); }
  });
})();
