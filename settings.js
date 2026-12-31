// 內容腳本與設定面板共用的預設值
// 各區塊的 *Custom 開關預設關閉：不開啟時完全沿用原本主題，不改變既有外觀。
const MV_DEFAULTS = {
  enabled: true, size: 16, leading: 1.75, bgVeil: 60, bgBlur: 0,

  // 字體：custom 時優先用上傳／GitHub 下載的字體檔，否則用 fontLocalName 指名的本機字體
  fontCustom: false, fontLocalName: '',

  // 對話氣泡
  bubbleCustom: false,
  userBg: '#7c61d4', userText: '#ffffff', userBorder: '#7c61d4',
  agentBg: '#f6f2fd', agentText: '#2f281d', agentBorder: '#e5dcf9',
  bubbleRadius: 20, bubbleShadow: 1, bubbleOpacity: 100, bubbleMaxW: 75,

  // 欄位：聊天室欄（側欄）、對話欄（輸入區）、狀態欄
  panelCustom: false,
  sidebarBg: '#ffffff', sidebarOpacity: 64, sidebarBlur: 8, sidebarWidth: 0, sidebarFont: 14,
  composerBg: '#ffffff', composerOpacity: 90, composerBlur: 8, composerRadius: 24,
  statusBg: '#ffffff', statusOpacity: 64, statusBlur: 8, statusFont: 14,

  // Muse 頭像框
  avatarCustom: false,
  avatarHover: 110, avatarGlow: '#7c61d4', avatarGlowSize: 12,
  avatarBorderW: 2, avatarBorder: '#eaae87', avatarRadius: 50,
  avatarFloat: false, avatarX: 0, avatarY: 0,

  // 春風格紋裝飾：方格紙底＋波浪邊色塊（Pinterest 設計稿＋色卡）
  decorCustom: false,
  // 「Muse 工作中」懸浮狀態氣泡：工作時飄在輸入框右上角，結束自動消失
  statusBubble: false,

  // 自訂 CSS（內容存在 chrome.storage.local，這裡只存開關）
  customCssOn: false,
};
