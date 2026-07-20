// 開發用腳本：為 catalog 裡的品項下載真實照片到 img/catalog/，
// 並產生 js/images.js（記錄哪些品項有照片，App 與 Service Worker 都會用到）。
// 用法: node tools/fetch-images.js
const fs = require('fs');
const path = require('path');
const { CATALOG } = require('../js/catalog.js');

const OUT_DIR = path.join(__dirname, '..', 'img', 'catalog');
const IMAGES_JS = path.join(__dirname, '..', 'js', 'images.js');
const BASE = 'https://img.spoonacular.com/ingredients_500x500/';
const EXTS = ['jpg', 'png'];

fs.mkdirSync(OUT_DIR, { recursive: true });

async function tryFetch(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') || '';
    if (!type.startsWith('image/')) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2500) return null; // 太小通常是佔位圖
    return buf;
  } catch {
    return null;
  }
}

async function fetchItem(item) {
  // 已下載過就跳過（重跑腳本不會重抓）
  for (const ext of EXTS) {
    const existing = path.join(OUT_DIR, `${item.id}.${ext}`);
    if (fs.existsSync(existing)) return `${item.id}.${ext}`;
  }
  for (const slug of item.slugs) {
    for (const ext of EXTS) {
      const buf = await tryFetch(`${BASE}${slug}.${ext}`);
      if (buf) {
        const file = `${item.id}.${ext}`;
        fs.writeFileSync(path.join(OUT_DIR, file), buf);
        return file;
      }
    }
  }
  return null;
}

(async () => {
  const manifest = {};
  const missing = [];
  let done = 0;
  // 依序抓（避免對來源伺服器造成負擔），一項最多嘗試 slugs×2 個網址
  for (const item of CATALOG) {
    if (!item.slugs.length) { missing.push(item.id); continue; }
    const file = await fetchItem(item);
    if (file) { manifest[item.id] = file; done++; }
    else missing.push(item.id);
    process.stdout.write(`\r${done} downloaded, ${missing.length} missing...`);
  }
  const js = `// 由 tools/fetch-images.js 自動產生：有真實照片的品項 → 檔名\nconst CATALOG_IMAGES = ${JSON.stringify(manifest, null, 0)};\nif (typeof module !== 'undefined') module.exports = CATALOG_IMAGES;\n`;
  fs.writeFileSync(IMAGES_JS, js);
  console.log(`\n完成：${done} 張照片，${missing.length} 項使用 emoji 備用圖示`);
  if (missing.length) console.log('無照片品項:', missing.join(', '));
})();
