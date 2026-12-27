// 設定頁新增區塊：字體、氣泡、欄位、頭像、自訂 CSS。
// 小型設定存 chrome.storage.sync（即時生效）；字體檔與 CSS 內容存 local。
(() => {
  const $ = (id) => document.getElementById(id);
  const say = (text) => { $('customStatus').textContent = text; };
  const inputs = [...document.querySelectorAll('[data-setting]')];

  const showOut = (input) => {
    const out = document.querySelector(`[data-out="${input.dataset.setting}"]`);
    if (out) out.textContent = `${input.value}${input.dataset.unit || ''}`;
  };
  const render = (s) => {
    for (const input of inputs) {
      const key = input.dataset.setting;
      if (input.type === 'checkbox') input.checked = !!s[key];
      else input.value = s[key] ?? MV_DEFAULTS[key];
      showOut(input);
    }
  };
  chrome.storage.sync.get(MV_DEFAULTS).then(render);

  for (const input of inputs) {
    const key = input.dataset.setting;
    // 拖曳／選色時先更新數字，放開（change）才寫入，避免超過同步儲存寫入頻率
    input.addEventListener('input', () => showOut(input));
    input.addEventListener('change', () => {
      const value = input.type === 'checkbox' ? input.checked
        : input.type === 'range' ? Number(input.value)
        : input.value.trim();
      chrome.storage.sync.set({ [key]: value }).then(() => say('已儲存，回到 Muse 就能看到。'));
    });
  }

  // ── 字體 ──
  // 回饋一律顯示在字體區的 #fontStatus（v2.0.0 寫到頁面最底部的
  // #customStatus，選完檔畫面上看不到任何變化，看起來像沒反應）。
  const FONT_MAX = 20_000_000;
  const FONT_EXT = /\.(woff2|woff|ttf|otf)$/i;
  const mb = (n) => `${(n / 1_000_000).toFixed(1)} MB`;
  const fontSay = (text, isError = false) => {
    const el = $('fontStatus');
    el.textContent = text;
    el.classList.toggle('error', isError);
    say(text);
  };

  // 依檔頭 magic bytes 判斷實際格式，MIME 與 format() 要對，ttf/otf
  // 不能再一律標成 font/woff2（v2.0.0 的寫法，瀏覽器可能拒載）。
  function sniffFont(buffer) {
    const tag = String.fromCharCode(...new Uint8Array(buffer.slice(0, 4)));
    if (tag === 'wOF2') return { mime: 'font/woff2', format: 'woff2' };
    if (tag === 'wOFF') return { mime: 'font/woff', format: 'woff' };
    if (tag === 'OTTO') return { mime: 'font/otf', format: 'opentype' };
    if (tag === '\x00\x01\x00\x00' || tag === 'true' || tag === 'typ1') return { mime: 'font/ttf', format: 'truetype' };
    if (tag === 'ttcf') throw new Error('這是 .ttc 字體集合檔，瀏覽器無法直接載入，請先拆出單一字體（ttf/otf）再上傳。');
    return null;
  }

  // 在設定頁註冊字體並顯示預覽，讓使用者立刻確認真的換了
  let previewFace = null;
  async function showPreview(source) {
    try {
      const face = new FontFace('MV Custom Font Preview', source);
      await face.load();
      if (previewFace) document.fonts.delete(previewFace);
      previewFace = face;
      document.fonts.add(face);
      const el = $('fontPreview');
      el.style.fontFamily = '"MV Custom Font Preview", serif';
      el.hidden = false;
    } catch { $('fontPreview').hidden = true; }
  }

  async function showFontMeta() {
    const { fontMeta, fontData } = await chrome.storage.local.get(['fontMeta', 'fontData']);
    $('fontCurrent').textContent = fontMeta
      ? `目前自訂字體檔：${fontMeta.name}（${fontMeta.source}${fontMeta.size ? `，${mb(fontMeta.size)}` : ''}）。上方「使用自訂字體」開啟時套用，Muse 頁面即時生效。`
      : '目前：內建思源宋體（尚未加入自訂字體檔）。';
    if (fontMeta && fontData) showPreview(`url("${fontData}")`);
    else $('fontPreview').hidden = true;
  }
  showFontMeta();

  // 先用 FontFace 驗證真的能載入，才存起來；存的是 data URL，只作樣式載入
  async function storeFont(blob, name, source) {
    if (blob.size > FONT_MAX) throw new Error(`「${name}」有 ${mb(blob.size)}，超過 20 MB 上限。請改用 woff2 或子集化後的版本。`);
    const buffer = await blob.arrayBuffer();
    const kind = sniffFont(buffer);
    if (!kind) throw new Error(`「${name}」的檔頭不是 woff2、woff、ttf 或 otf，無法載入。`);
    try { await new FontFace('MV Custom Font', buffer).load(); }
    catch (e) { throw new Error(`瀏覽器無法載入「${name}」（${e.name || '格式錯誤'}），請換一個字體檔試試。`); }
    const dataUrl = await toDataUrl(new Blob([buffer], { type: kind.mime }));
    await chrome.storage.local.set({ fontData: dataUrl, fontMeta: { name, source, size: blob.size, format: kind.format } });
    await chrome.storage.sync.set({ fontCustom: true });
    // 讀回驗證，確保真的存進去了
    const back = await chrome.storage.local.get('fontData');
    if (!back.fontData || back.fontData.length !== dataUrl.length) throw new Error('字體存入失敗（儲存空間問題），請再試一次。');
    render(await chrome.storage.sync.get(MV_DEFAULTS));
    await showFontMeta();
    await showPreview(buffer);
  }

  // GitHub 網址正規化：blob 頁面、raw 網址、owner/repo@branch/path 都收
  function githubRawUrl(raw) {
    const text = raw.trim();
    const shorthand = text.match(/^([\w.-]+)\/([\w.-]+)@([\w./-]+?)\/(.+\.(?:woff2|woff|ttf|otf))$/i);
    if (shorthand) return `https://raw.githubusercontent.com/${shorthand[1]}/${shorthand[2]}/${shorthand[3]}/${shorthand[4]}`;
    let url;
    try { url = new URL(text); } catch { throw new Error('網址格式不對，請貼上 GitHub 字體檔網址。'); }
    if (url.hostname === 'github.com') {
      const m = url.pathname.match(/^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+)$/);
      if (!m) throw new Error('請貼上字體檔本身的 GitHub 網址（路徑含 /blob/）。');
      return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
    }
    if (url.protocol !== 'https:') throw new Error('只支援 https 網址。');
    return url.href;
  }

  $('fontUrlForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const url = githubRawUrl($('fontUrl').value);
      if (!FONT_EXT.test(new URL(url).pathname)) throw new Error('網址結尾要是 .woff2、.woff、.ttf 或 .otf。');
      const origin = new URL(url).origin;
      const allowed = await chrome.permissions.request({ origins: [`${origin}/*`] }).catch(() => false);
      if (!allowed) return fontSay('需要允許讀取這個網站，才能下載字體。', true);
      fontSay('下載字體中…');
      const response = await fetch(url, { credentials: 'omit' });
      if (!response.ok) throw new Error(`下載失敗（${response.status}），請確認網址與分支名稱。`);
      const name = decodeURIComponent(url.split('/').pop());
      await storeFont(await response.blob(), name, new URL(url).hostname);
      $('fontUrl').value = '';
      fontSay(`字體「${name}」已下載並套用，預覽如下，回到 Muse 就能看到。`);
    } catch (error) { fontSay(error.message, true); }
  });

  $('fontChoose').addEventListener('click', () => $('fontFile').click());
  $('fontFile').addEventListener('change', async () => {
    const file = $('fontFile').files[0];
    $('fontFile').value = '';
    if (!file) return;
    // 選檔當下立刻回饋，不要等處理完才有反應
    fontSay(`讀取「${file.name}」（${mb(file.size)}）中…`);
    try {
      if (!FONT_EXT.test(file.name)) throw new Error(`「${file.name}」不是 woff2、woff、ttf 或 otf 字體檔。`);
      await storeFont(file, file.name, '本機上傳');
      fontSay(`字體「${file.name}」已上傳並套用，預覽如下，回到 Muse 就能看到（已開啟的分頁即時生效，不用重新整理）。`);
    } catch (error) { fontSay(error.message, true); }
  });

  $('fontRemove').addEventListener('click', async () => {
    await chrome.storage.local.remove(['fontData', 'fontMeta']);
    await showFontMeta();
    fontSay('已移除自訂字體檔，回到內建字體（或上方指名的本機字體）。');
  });

  // ── 自訂 CSS ──
  chrome.storage.local.get('customCss').then(({ customCss }) => { $('customCss').value = customCss || ''; });
  const saveCss = async (text) => {
    if (/@import/i.test(text)) throw new Error('不支援 @import，請把規則直接貼進來。');
    await chrome.storage.local.set({ customCss: text });
    await chrome.storage.sync.set({ customCssOn: true });
    render(await chrome.storage.sync.get(MV_DEFAULTS));
  };
  $('cssSave').addEventListener('click', async () => {
    try { await saveCss($('customCss').value); say('CSS 已儲存並套用。'); }
    catch (error) { say(error.message); }
  });
  $('cssChoose').addEventListener('click', () => $('cssFile').click());
  $('cssFile').addEventListener('change', async () => {
    const file = $('cssFile').files[0];
    $('cssFile').value = '';
    if (!file) return;
    try {
      const text = await file.text();
      $('customCss').value = text;
      await saveCss(text);
      say(`已匯入 ${file.name} 並套用。`);
    } catch (error) { say(error.message); }
  });

  const download = (name, text, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  // 匯出目前樣式：把目前設定寫成 CSS 變數，加上自訂 CSS 內容
  $('cssExport').addEventListener('click', async () => {
    const s = await chrome.storage.sync.get(MV_DEFAULTS);
    const { customCss } = await chrome.storage.local.get('customCss');
    const lines = [
      '/* Muse Vibrant 目前樣式（匯出）— 可再從設定頁「自訂 CSS」匯入 */',
      ':root {',
      `  --mv-size: ${s.size}px; --mv-leading: ${s.leading};`,
    ];
    if (s.bubbleCustom) lines.push(
      `  --mv-user-bg: ${s.userBg}; --mv-user-text: ${s.userText}; --mv-user-border: ${s.userBorder};`,
      `  --mv-agent-bg: ${s.agentBg}; --mv-agent-text: ${s.agentText}; --mv-agent-border: ${s.agentBorder};`,
      `  --mv-bubble-radius: ${s.bubbleRadius}px; --mv-bubble-opacity: ${s.bubbleOpacity}%; --mv-bubble-maxw: ${s.bubbleMaxW}%;`);
    if (s.panelCustom) lines.push(
      `  --mv-sidebar-bg: ${s.sidebarBg}; --mv-sidebar-opacity: ${s.sidebarOpacity}%; --mv-sidebar-blur: ${s.sidebarBlur}px;`,
      `  --mv-composer-bg: ${s.composerBg}; --mv-composer-opacity: ${s.composerOpacity}%; --mv-composer-radius: ${s.composerRadius}px;`,
      `  --mv-status-bg: ${s.statusBg}; --mv-status-opacity: ${s.statusOpacity}%; --mv-status-blur: ${s.statusBlur}px;`);
    if (s.avatarCustom) lines.push(
      `  --mv-avatar-border: ${s.avatarBorder}; --mv-avatar-glow: ${s.avatarGlow}; --mv-avatar-radius: ${s.avatarRadius}%;`);
    lines.push('}', '');
    if (customCss?.trim()) lines.push('/* 自訂 CSS */', customCss.trim(), '');
    download('muse-vibrant-style.css', lines.join('\n'), 'text/css');
    say('已匯出目前樣式。');
  });

  $('settingsExport').addEventListener('click', async () => {
    const s = await chrome.storage.sync.get(MV_DEFAULTS);
    const { customCss, fontMeta } = await chrome.storage.local.get(['customCss', 'fontMeta']);
    download('muse-vibrant-settings.json',
      JSON.stringify({ app: 'muse-vibrant', version: 2, settings: s, customCss: customCss || '', fontMeta: fontMeta || null }, null, 2),
      'application/json');
    say('已匯出設定（不含背景圖與字體檔本身）。');
  });

  $('settingsChoose').addEventListener('click', () => $('settingsFile').click());
  $('settingsFile').addEventListener('change', async () => {
    const file = $('settingsFile').files[0];
    $('settingsFile').value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.app !== 'muse-vibrant' || typeof data.settings !== 'object') throw new Error('這不是 Muse Vibrant 的設定檔。');
      const clean = {};
      for (const key of Object.keys(MV_DEFAULTS)) if (key in data.settings) clean[key] = data.settings[key];
      await chrome.storage.sync.set(clean);
      if (typeof data.customCss === 'string') {
        await chrome.storage.local.set({ customCss: data.customCss });
        $('customCss').value = data.customCss;
      }
      render(await chrome.storage.sync.get(MV_DEFAULTS));
      say('設定已匯入並套用。');
    } catch (error) { say(error.message || '匯入失敗，請確認檔案。'); }
  });

  $('resetAll').addEventListener('click', async () => {
    if (!confirm('全部恢復預設？背景圖與字體檔會保留，但所有自訂開關與顏色會重置。')) return;
    await chrome.storage.sync.set(MV_DEFAULTS);
    render(MV_DEFAULTS);
    say('已恢復預設。');
  });
})();
