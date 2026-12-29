# at-post-paket 接手紀錄

## 產品定位與地區標記
- **專案目錄**：`at-post-paket`
- **顯示名稱**：Austrian Post Size & Rate（繁中：奧地利郵政尺寸與運費）
- **分類與地區**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="AT"`（Austria）
- **目前版本**：`v001 · Beta`（`version.js` = `'v001'`）
- **發布狀態**：已完成本機建置、硬防線驗收與獨立評審團 2.1 閉環並完成乾淨本機 `git commit`，**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**。

## 驗收與品質分數
- **預覽與離線單檔**：`node tools/prepare-preview.mjs` → `Preview v001`，`offline.html` 與 `index.html`、`LICENSE`、`version.js` 同步。
- **單元與架構測試**：`node --test tools/verify.mjs` → **21 / 21 通過**（含 `LAW_META`、`Date.UTC()` `reviewDue` 過期檢查、Brief S/M、Päckchen S/M、Paketmarke PM45/PM70/PM120 邊界、Express 31.5kg、Filiale 價差、18 語系 `directory-names.json`、SW 與離線白名單、無孤兒控制項）。
- **靜態掃描**：`node ../webapp-kit/tools/stability-lint.mjs . --strict` → **0 error(s), 0 warn(s)**。
- **無頭實機煙霧**：`node ../webapp-kit/tools/stability-smoke.mjs .` → **8 / 8 關全綠**（`browser: msedge.exe`、`Browser.setDownloadBehavior: deny`）。
- **獨立唯讀「評審團 2.1」實看截圖評分**：
  - 第 1 輪：84 / 100（修正手機比較表 Preis 欄裁切、包裹 SVG 左側尺寸文字截斷、手機版保留 `by TaiOne` 署名與精簡標題）。
  - 第 2 輪複驗：**93 / 100（零 P0 / 零 P1 / 零 P2 必改）**，桌機 `1280×800` `shRatio = 1.18`（頂列 `44px`）、手機 `390×844` Tab 1 `shRatio = 1.00`（頂列 `44px`）、Tab 2 `shRatio = 1.77`。

## 公開清單 18 語系名稱與一句話自然簡介草稿（R040）

| 語系 | 簡短名稱（已寫入 `tools/directory-names.json`） | 一句話自然簡介草稿（供 `webApps` 收錄使用） |
| --- | --- | --- |
| `en` | Austrian Post Size & Rate | Calculate Austrian Post domestic Brief, Päckchen, and Paketmarke PM45/70/120 rates by size and weight (Austria). |
| `zh-TW` | 奧地利郵政尺寸與運費 | 依最長與最短邊總和試算奧地利郵政國內信件、小包與 PM45/70/120 包裹運費（適用奧地利）。 |
| `zh-CN` | 奥地利邮政尺寸与运费 | 按最长与最短边之和测算奥地利邮政国内信函、小包与 PM45/70/120 包裹运费（适用奥地利）。 |
| `ja` | オーストリア郵便サイズ・料金計算 | オーストリア郵便の国内書状・小包・Paketmarke（PM45/70/120）のサイズ規定と料金を計算（オーストリア向け）。 |
| `ko` | 오스트리아 우편 규격·요금 계산기 | 오스트리아 우체국 국내 우편 및 PM45/70/120 소포 요금을 최장·최단변 합계로 계산합니다（오스트리아 전용）. |
| `es` | Tarifas y medidas Correos Austria | Calcula formatos y tarifas nacionales de correos en Austria para cartas, Päckchen y Paketmarke PM45/70/120. |
| `pt` | Medidas e tarifas Correio Áustria | Calcule formatos e tarifas domésticas dos correios da Áustria para cartas, Päckchen e Paketmarke PM45/70/120. |
| `fr` | Tarifs et formats Poste Autriche | Calculez les formats et tarifs nationaux de la Poste autrichienne pour lettres, Päckchen et Paketmarke PM45/70/120. |
| `de` | Österreichische Post Maße & Tarif | Berechnet Inlandstarife der Österreichischen Post für Brief S/M, Päckchen S/M und Paketmarke PM45/70/120 (Österreich). |
| `it` | Formati e tariffe Poste Austria | Calcola formati e tariffe nazionali delle Poste austriache per lettere, Päckchen e Paketmarke PM45/70/120 (Austria). |
| `ru` | Размеры и тарифы Почты Австрии | Калькулятор внутренних тарифов Почты Австрии для писем, Päckchen и посылок PM45/70/120 (Австрия). |
| `tr` | Avusturya Posta Boyut ve Ücret | Avusturya Postası yurt içi mektup, Päckchen ve PM45/70/120 paket ölçü ve ücretlerini hesaplar (Avusturya). |
| `ar` | أبعاد وتعريفات بريد النمسا | حساب أحجام وأسعار البريد الداخلي النمساوي للرسائل والطرود PM45/70/120 داخل النمسا. |
| `hi` | ऑस्ट्रिया पोस्ट आकार व शुल्क | ऑस्ट्रिया पोस्ट के घरेलू पत्र, पैकचेन और PM45/70/120 पार्सल आकार व शुल्क की गणना करें (ऑस्ट्रिया). |
| `bn` | অস্ট্রিয়া পোস্ট মাপ ও মাশুল | অস্ট্রিয়ার অভ্যন্তরীণ ডাকের চিঠি, প্যাকচেন ও PM45/70/120 পার্সেলের মাপ ও মাশুল হিসাব করুন (অস্ট্রিয়া). |
| `id` | Ukuran & Tarif Pos Austria | Hitung ukuran dan tarif domestik Pos Austria untuk surat, Päckchen, dan paket PM45/70/120 (Austria). |
| `vi` | Kích thước & Cước Bưu điện Áo | Tính kích thước và cước nội địa Bưu điện Áo cho thư, Päckchen và gói hàng PM45/70/120 (Áo). |
| `th` | ขนาดและค่าส่งไปรษณีย์ออสเตรีย | คำนวณขนาดและค่าส่งไปรษณีย์ภายในประเทศออสเตรียสำหรับจดหมายและพัสดุ PM45/70/120 (ออสเตรีย) |

## 待辦與交接注意事項
- 轉正式版（摘 `Beta`）前須補齊其餘 16 語介面文字並完成 `PERSONA-QA.md` 實機／假人驗貨。
- 每年底／過 `LAW_META.reviewDue`（`2027-01-01`）須依 `post.at` 最新公告更新 `calc.js` 費率常數與 `taxYear`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T17:40:57.114Z
- **GitHub 儲存庫**：https://github.com/peterkuo/at-post-paket（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/at-post-paket/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs at-post-paket --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 手機點按範圍

保留次要按鈕外觀，調整 44px 點按範圍與間距。回歸時實際展開收合區，檢查中心與四向邊緣是否命中同一按鈕，並測試離線檔。
