# 小小採買員 Little Shopper 🛒

讓小孩幫忙買菜的親子購物清單 PWA。大人平常記錄買菜清單，到超市切換成「小孩購物模式」，
5–7 歲小孩看真實照片、聽發音、逐項勾選完成採買任務。

## 功能

- **大人模式**：多份清單、加品項（打字自動搜尋內建圖庫）、改數量、自動分類（分錯可手動移動）、文字匯入（貼上或 .txt，支援「蘋果 x3」格式）
- **小孩購物模式**：一排三張大照片卡、點擊打勾＋音效＋中/英發音、購物車進度條、完成慶祝動畫、離開需通過家長鎖（乘法題）
- **語言**：中文 / English / 中英雙語（雙語模式當學習卡，先念中文再念英文）
- **靜音**：發音與音效可在設定分開開關
- **離線可用**：Service Worker 快取全部資源與照片，超市沒收訊也能用
- 內建 88 張真實食材照片；日用品等 22 項使用 emoji 圖示

## 本機試用

```bash
python3 -m http.server 8642
# 瀏覽器開 http://localhost:8642
```

## 部署到 GitHub Pages（免費，全家手機都能用）

1. 建立 GitHub repo，把整個資料夾推上去
2. repo Settings → Pages → Source 選 main branch
3. 用手機瀏覽器開啟 `https://<帳號>.github.io/<repo>/`
4. iPhone：Safari 分享 → **加入主畫面**；Android：Chrome 選單 → **安裝應用程式**

資料存在各裝置瀏覽器的 localStorage，每支手機是獨立的清單，不需帳號。

## 開發工具

- `node tools/fetch-images.js` — 重新下載圖庫照片（已下載的會跳過），並更新 `js/images.js`
- `python3 tools/gen-icons.py` — 重新產生 App 圖示

照片來源為 spoonacular 食材圖片 CDN，僅供個人家庭使用。

## 檔案結構

```
index.html          主頁面
css/style.css       樣式（大人/小孩兩套介面）
js/app.js           大人模式（清單、匯入、設定）
js/shopping.js      小孩購物模式（勾選、進度、慶祝、家長鎖）
js/speech.js        發音（Web Speech API）與音效（WebAudio 合成）
js/storage.js       localStorage 存取
js/catalog.js       內建圖庫目錄（110 項，中英名稱＋分類）
js/images.js        自動產生：有照片的品項對照表
img/catalog/        圖庫照片
sw.js / manifest.json  PWA 離線與安裝
```
