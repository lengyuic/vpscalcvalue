# VPS 剩餘價值計算器

高顏值、零依賴的動態 VPS 剩餘價值與溢折價計算器，支援深淺雙主題、滾動數字動畫、印章蓋章特效、多台打包估值、即時匯率切換、8 套原創動態交易卡片與論壇交易帖生成。

## 主要功能

- **精準剩餘價值計算**：依實際計費週期（月付 / 季付 / 半年 / 年付 / 2~5 年）自動推算精確週期天數，支援「按到期日（可精確到時分）」與「按剩餘天數」兩種輸入模式，並完整支援跨週期預付估值。
- **多台打包估值**：可新增、複製、折疊多台 VPS，支援「整單一口價」與「逐台定價」，亦支援「按溢價金額 / 溢價比例」反推轉賣售價。
- **即時多源匯率**：內建 12 種常用貨幣（USD / CNY / TWD / HKD / EUR / GBP / JPY / SGD / KRW / CAD / AUD / RUB），支援參考匯率 / 購匯匯率 / 結匯匯率與自訂匯率，離線時自動回落至內建基準匯率。
- **動態視覺反饋**：
  - 滾動數字動畫（Rolling Odometer）
  - 12 段精準圓環比例計量表與流動進度條
  - 溢價 / 折價 / 平價動態蓋章特效（點擊印章可重播火花特效）
  - 深色 / 淺色主題圓形擴散過場（View Transitions API）
- **交易卡片與論壇發帖工作室**：
  - 8 套原創 720 × 420 向量卡片皮膚（黑曜金、極光青、深海藍、落日橘、賽博紫、極簡紙、櫻花粉、竹林綠）與 3D 傾斜預覽
  - 匯出高清 2× PNG、SVG，或直接複製圖片、Markdown / BBCode / HTML 嵌入碼與分享連結
  - 一鍵生成適用於 NodeSeek、Hostloc 等論壇的 Markdown / BBCode / HTML / 純文字交易帖

## 執行方式

### 方式一：純靜態開啟（無需任何環境）
直接用瀏覽器開啟 `index.html`，或以任意靜態伺服器啟動：

```bash
python3 -m http.server 8080
```
接著開啟 `http://localhost:8080`。也可直接部署至 GitHub Pages、Cloudflare Pages、Vercel 或 Nginx。

### 方式二：啟動動態 `/card.svg` 伺服器（Node.js，零依賴）
若希望在自己的 VPS 上執行並支援每日自動重算的 `/card.svg`：

```bash
node server.js
# 預設監聽 http://localhost:3000，可透過 PORT=8080 node server.js 指定埠號
```

### 方式三：部署到 Cloudflare Workers（免費、全球 CDN ＋ 動態 `/card.svg`）
專案已內建 `worker.js`、`wrangler.jsonc` 與 `.assetsignore`，支援靜態資源與動態 `/card.svg` 一次部署：

**A. 本機 CLI 一鍵部署**
```bash
npx wrangler login
npx wrangler deploy
```

**B. 透過 GitHub 在 Cloudflare Dashboard 自動部署**
1. 將整個專案推送到 GitHub 倉庫。
2. 登入 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Import a repository**，選擇你的倉庫。
3. 建置指令留空，部署指令填 `npx wrangler deploy`，儲存並部署即可（可在 Settings → Domains & Routes 綁定自訂網域）。
