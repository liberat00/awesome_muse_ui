# Muse Vibrant 襯線主題

適用於 https://muse.ai 的 Chrome／Comet 插件。

## 安裝
1. 解壓縮，把資料夾放在不會刪除的位置。
2. 開啟 `chrome://extensions`，打開右上角「開發人員模式」。
3. 按「載入未封裝項目」，選擇含有 `manifest.json` 的 `muse-vibrant` 資料夾。
4. 重新整理 muse.ai。

點工具列圖示可開關主題，並調整對話的文字大小與行距。

## 背景
點工具列圖示 →「加入背景」，可從電腦上傳、用 Muse 生成，或從 Unsplash、Pexels、圖片網址加入。
在 Muse、Unsplash、Pexels 的大圖上移動滑鼠，會出現「設為 Muse 背景」按鈕。

## 從舊版更新
用新檔案覆蓋原資料夾，到 `chrome://extensions` 按重新載入，再重新整理 muse.ai。原有背景與設定會保留。

## 字體（2.0 新增）
點工具列圖示 →「字體、氣泡、欄位與 CSS 設定」，在「字體」區塊：
- 從 GitHub 載入：貼字體檔的 GitHub 網址（blob 頁面或 raw 都可），或 `owner/repo@branch/路徑/font.woff2`。下載後存在這台電腦。
- 從電腦上傳 woff2、woff、ttf、otf（20 MB 以內，建議 woff2）。
- 或直接指名本機已安裝字體（例如 PingFang TC）。
文字大小與行距也在同一區，和小面板共用。

## 氣泡、欄位、頭像框（2.0 新增）
同一設定頁，每區有獨立開關，預設關閉、不影響原外觀：
- 對話氣泡：自己／Muse 氣泡的背景、文字、邊框色卡，圓角、陰影、不透明度、最大寬度。
- 欄位樣式：聊天室欄（側欄）、對話欄（輸入區）、狀態欄的背景色、不透明度、模糊，側欄寬度與字體大小。
- Muse 頭像框：邊框、光暈、形狀、懸停放大、位置偏移、懸浮動畫。

## 自訂 CSS（2.0 新增）
同一設定頁「自訂 CSS」：貼上或上傳 .css，可開關；也可匯出目前樣式 (.css)、匯出／匯入設定 (.json)。規則放進主題的 @layer 並排在主題之後，需要蓋過主題時加 `!important`；不支援 @import。

## 修改配色
編輯 `theme.css` 開頭的變數，再到 `chrome://extensions` 按重新載入。

## 隱私
背景圖片、自訂字體檔與自訂 CSS 只存在這台電腦（背景最多 6 張），小型設定值會透過瀏覽器同步。插件在 muse.ai、unsplash.com、pexels.com 執行；另可讀取 Muse 與圖庫的圖片主機，用來下載你選定的圖片。貼上其他網站的圖片或字體網址時，會先徵求該網站的權限，下載後只作樣式載入，不執行遠端程式碼。不收集或傳送對話內容，內建字體隨插件附上。

## 來源與授權
- 配色：[awesome-design-skills / Vibrant](https://github.com/bergside/awesome-design-skills/tree/main/skills/vibrant)（MIT）
- 字體：Noto Serif TC、Fira Code（SIL OFL 1.1）
- 授權全文在 `licenses/`。本插件為非官方作品，與 Meta 無關。

## 從 GitHub 原始碼安裝的注意
這個 repo 只含文字原始碼，不含內建字體檔（`fonts/`，Noto Serif TC 與 Fira Code 的 woff2 子集）與 `icons/` 的 png。clone 後請自行補上：字體可從 Fontsource 下載 `@fontsource-variable/noto-serif-tc` 與 `@fontsource-variable/fira-code`，把 woff2 放進 `fonts/`（檔名對照 `fonts.css`）；icons 放任意 16／48／128 png。沒有字體檔時插件仍可載入，只是襯線主題會退回系統字體，也可以在設定頁上傳自己的字體。

## 春風格紋裝飾與狀態氣泡（2.1 新增，2.2 更新）
設定頁「春風格紋裝飾與狀態氣泡」兩個開關，預設關閉，匯入 `presets/04-春風格紋.json` 會一起開啟：
- 裝飾：奶油方格紙背景、頂部淺藍白相間波浪車頂（50% 透明）與拱形招牌「棕兔兔的甜點店」、左右欄位九成透亮玻璃（背景透出、白色亮邊）、聊天列與工具欄圖示滑過 vanilla（#F8E8CB）霓虹圓框、選中 pink（#F4BAA5）霓虹圓框。配色來自「春風のクロス / Spring Breeze Cross」色卡。
- 狀態氣泡：Muse 工作時，輸入框右上角浮出「🐰 Muse 工作中」氣泡，完成後消失。只偵測停止按鈕與狀態卡是否存在，不讀取對話內容。
