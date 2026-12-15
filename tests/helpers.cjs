const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const SCRIPT_FILES = ['i18n.js', 'engine.js', 'browser-api.js', 'app.js'];

function readSrc(name) { return fs.readFileSync(path.join(SRC, name), 'utf8'); }
function flush(ms = 0) { return new Promise((resolve) => setTimeout(resolve, ms)); }

// 在 Node 中加载纯绘图引擎（带中文字典），不需要浏览器。
function loadEngine(lang = 'zh') {
  const ctx = {
    console,
    document: { documentElement: {}, querySelectorAll() { return []; }, dispatchEvent() {} },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(readSrc('i18n.js'), ctx);
  if (lang === 'en') ctx.i18nLang = 'en';
  vm.runInContext(readSrc('engine.js'), ctx);
  return { E: ctx.ChromoEngine, ctx };
}

async function makeApp(opts = {}) {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM(readSrc('index.html'), {
    url: 'http://127.0.0.1:8377/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  try {
    w.localStorage.clear();
    if (opts.lang) w.localStorage.setItem('chromomap.lang', opts.lang);
    for (const file of SCRIPT_FILES) w.eval(readSrc(file));
  } catch (err) {
    w.close();
    throw err;
  }
  await flush(100);
  return dom;
}

function edgePath() {
  const candidates = [process.env.CHROMOMAP_BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'];
  return candidates.find((p) => p && fs.existsSync(p));
}

module.exports = { ROOT, SRC, SCRIPT_FILES, readSrc, flush, loadEngine, makeApp, edgePath };
