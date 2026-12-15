/*
 * 浏览器模式适配层
 * 当页面不是在 Electron 里运行（没有 preload 注入的 window.api）时，
 * 用浏览器原生能力提供同名接口：文件选择用 <input type=file>，
 * 保存用 Blob 下载，PDF 用浏览器打印（选择“另存为 PDF”即为矢量 PDF）。
 */
(function () {
  'use strict';
  if (window.api) return; // Electron 环境下已有真实接口

  var registry = Object.create(null);   // 令牌 -> File
  var usedNames = Object.create(null);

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
    b64 = String(b64 || '');
    // 同时兼容纯 base64 与 data URL（PNG 导出历史上曾把带前缀的 data URL 传进来）。
    var comma = b64.indexOf(',');
    if (/^data:/i.test(b64) && comma >= 0) b64 = b64.slice(comma + 1);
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
    if (n.slice(-4) === '.jpg' || n.slice(-5) === '.jpeg') return 'image/jpeg';
    if (n.slice(-4) === '.tif' || n.slice(-5) === '.tiff') return 'image/tiff';
    if (n.slice(-4) === '.pdf') return 'application/pdf';
    if (n.slice(-5) === '.json') return 'application/json';
    if (n.slice(-5) === '.xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    return 'text/plain;charset=utf-8';
  };

  var menuHandler = null;
  function apiMsg(key, fallback) { return (typeof window.t === 'function') ? window.t(key) : fallback; }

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
      if (!f) return Promise.resolve({ ok: false, error: apiMsg('api.fileMissing', 'File not found') });
      return new Promise(function (resolve) {
        if (typeof TextDecoder === 'undefined') {
          var fr2 = new FileReader();
          fr2.onload = function () { resolve({ ok: true, data: fr2.result }); };
          fr2.onerror = function () { resolve({ ok: false, error: apiMsg('api.readFailed', 'Read failed') }); };
          fr2.readAsText(f, 'utf-8');
          return;
        }
        var fr = new FileReader();
        fr.onload = function () {
          var bytes = new Uint8Array(fr.result);
          var bomEnc = (bytes[0] === 0xFF && bytes[1] === 0xFE) ? 'utf-16le' : ((bytes[0] === 0xFE && bytes[1] === 0xFF) ? 'utf-16be' : '');
          if (bomEnc) {
            try { resolve({ ok: true, data: new TextDecoder(bomEnc).decode(fr.result) }); return; }
            catch (e0) { /* fall through to UTF-8 */ }
          }
          var text;
          try { text = new TextDecoder('utf-8', { fatal: true }).decode(fr.result); }
          catch (e1) {
            // Windows Excel 导出的 CSV 有时是 GBK/GB18030；UTF-8 严格解码失败时回退。
            try { text = new TextDecoder('gb18030').decode(fr.result); }
            catch (e2) { text = new TextDecoder('utf-8').decode(fr.result); }
          }
          resolve({ ok: true, data: text });
        };
        fr.onerror = function () { resolve({ ok: false, error: apiMsg('api.readFailed', 'Read failed') }); };
        fr.readAsArrayBuffer(f);
      });
    },

    readBase64: function (filePath) {
      var f = registry[filePath];
      if (!f) return Promise.resolve({ ok: false, error: apiMsg('api.fileMissing', 'File not found') });
      return new Promise(function (resolve) {
        var fr = new FileReader();
        fr.onload = function () {
          var s = String(fr.result);
          resolve({ ok: true, data: s.slice(s.indexOf(',') + 1) });
        };
        fr.onerror = function () { resolve({ ok: false, error: apiMsg('api.readFailed', 'Read failed') }); };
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
        var docTitle = (typeof t === 'function') ? t('app.title') : 'Chromosome Map Designer';
        doc.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + docTitle + '</title>' +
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
      return Promise.resolve({ version: '2.1.2', mode: 'browser', platform: navigator.platform });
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
      g: 'import-genes', l: 'import-chroms', s: 'save-project', e: 'export-picker'
    };
    if (map[k]) { e.preventDefault(); window.__menu(map[k]); }
  });
})();
