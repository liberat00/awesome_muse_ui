// 只在 <html> 上加屬性與變數，並注入字體與自訂 CSS 的 <style>；不讀取、不傳送對話內容。
(() => {
  const root = document.documentElement;
  let settings = { ...MV_DEFAULTS };
  let bgUrl = '';
  let fontData = '';   // 上傳／GitHub 下載的字體檔（data URL，存 local）
  let customCss = '';  // 使用者匯入的 CSS（存 local）

  const shadowOf = (n) => ['none', '0 2px 8px #2F281D1F', '0 6px 20px #2F281D33', '0 12px 32px #2F281D4D'][n] || 'none';
  // 字體名稱只允許一般字元，避免跳出 CSS 字串
  const cleanFamily = (name) => String(name || '').replace(/["'\\;{}()<>]/g, '').trim().slice(0, 80);

  const fontFamily = () => {
    if (!settings.fontCustom) return '';
    if (fontData) return '"MV Custom Font"';
    const local = cleanFamily(settings.fontLocalName);
    return local ? `"${local}"` : '';
  };

  const attrs = () => ({
    'data-muse-vibrant': settings.enabled,
    'data-mv-bg': settings.enabled && !!bgUrl,
    'data-mv-bubble': settings.enabled && settings.bubbleCustom,
    'data-mv-panels': settings.enabled && settings.panelCustom,
    'data-mv-avatar': settings.enabled && settings.avatarCustom,
    'data-mv-avatar-float': settings.enabled && settings.avatarCustom && settings.avatarFloat,
  });

  const vars = () => {
    const s = settings;
    const v = {
      '--mv-size': `${s.size}px`,
      '--mv-leading': String(s.leading),
      '--mv-bg': bgUrl && `url("${bgUrl}")`,
      '--mv-bg-veil': `${s.bgVeil}%`,
      '--mv-bg-blur': `${s.bgBlur}px`,
      '--mv-custom-family': fontFamily(),
    };
    if (s.bubbleCustom) Object.assign(v, {
      '--mv-user-bg': s.userBg, '--mv-user-text': s.userText, '--mv-user-border': s.userBorder,
      '--mv-agent-bg': s.agentBg, '--mv-agent-text': s.agentText, '--mv-agent-border': s.agentBorder,
      '--mv-bubble-radius': `${s.bubbleRadius}px`,
      '--mv-bubble-shadow': shadowOf(Number(s.bubbleShadow)),
      '--mv-bubble-opacity': `${s.bubbleOpacity}%`,
      '--mv-bubble-maxw': `${s.bubbleMaxW}%`,
    });
    if (s.panelCustom) Object.assign(v, {
      '--mv-sidebar-bg': s.sidebarBg, '--mv-sidebar-opacity': `${s.sidebarOpacity}%`,
      '--mv-sidebar-blur': `${s.sidebarBlur}px`, '--mv-sidebar-font': `${s.sidebarFont}px`,
      '--mv-sidebar-width': s.sidebarWidth > 0 ? `${s.sidebarWidth}px` : '',
      '--mv-composer-bg': s.composerBg, '--mv-composer-opacity': `${s.composerOpacity}%`,
      '--mv-composer-blur': `${s.composerBlur}px`, '--mv-composer-radius': `${s.composerRadius}px`,
      '--mv-status-bg': s.statusBg, '--mv-status-opacity': `${s.statusOpacity}%`,
      '--mv-status-blur': `${s.statusBlur}px`, '--mv-status-font': `${s.statusFont}px`,
    });
    if (s.avatarCustom) Object.assign(v, {
      '--mv-avatar-hover': String(s.avatarHover / 100),
      '--mv-avatar-glow': s.avatarGlow, '--mv-avatar-glow-size': `${s.avatarGlowSize}px`,
      '--mv-avatar-border-w': `${s.avatarBorderW}px`, '--mv-avatar-border': s.avatarBorder,
      '--mv-avatar-radius': `${s.avatarRadius}%`,
      '--mv-avatar-x': `${s.avatarX}px`, '--mv-avatar-y': `${s.avatarY}px`,
    });
    return v;
  };

  // 注入用的 <style>：字體 @font-face 與使用者 CSS 各一個，內容只作樣式載入
  const styleEl = (id) => {
    let el = document.getElementById(id);
    if (!el) { el = document.createElement('style'); el.id = id; root.append(el); }
    return el;
  };
  const syncStyles = () => {
    // format() 依 data URL 的 MIME 給提示，ttf/otf 不能標成 woff2
    const fontFormat = { 'font/woff2': 'woff2', 'font/woff': 'woff', 'font/otf': 'opentype', 'font/ttf': 'truetype' }
      [(fontData.match(/^data:([^;,]+)/) || [])[1]] || '';
    const fontCss = settings.enabled && settings.fontCustom && fontData
      ? `@font-face { font-family: "MV Custom Font"; font-display: swap; src: url("${fontData}")${fontFormat ? ` format("${fontFormat}")` : ''}; }` : '';
    const fontEl = styleEl('mv-font-style');
    if (fontEl.textContent !== fontCss) fontEl.textContent = fontCss;
    // 放進同一個 @layer 且排在 theme.css 之後，使用者規則才能蓋過主題的 !important
    const userCss = settings.enabled && settings.customCssOn && customCss.trim()
      ? `@layer muse-vibrant {\n${customCss}\n}` : '';
    const userEl = styleEl('mv-user-css');
    if (userEl.textContent !== userCss) userEl.textContent = userCss;
  };

  // 只在值不同時寫入，避免與下方的觀察器互相觸發
  const apply = () => {
    for (const [name, on] of Object.entries(attrs())) if (root.hasAttribute(name) !== on) root.toggleAttribute(name, on);
    const all = vars();
    // 先清掉這次沒設到的 --mv-* 變數（例如關閉某區塊後殘留的值）
    for (const name of [...root.style].filter((n) => n.startsWith('--mv-') && !(n in all))) root.style.removeProperty(name);
    for (const [name, value] of Object.entries(all)) {
      const want = settings.enabled ? value : '';
      if (root.style.getPropertyValue(name) !== want) root.style.setProperty(name, want);
    }
    syncStyles();
  };

  let loadToken = 0;
  async function loadBackground(id) {
    const token = ++loadToken;
    const key = `bg:${id}`;
    const data = id ? (await chrome.storage.local.get(key))[key] : null;
    const next = data ? URL.createObjectURL(await (await fetch(data)).blob()) : '';
    if (token !== loadToken) { if (next) URL.revokeObjectURL(next); return; }
    const old = bgUrl;
    bgUrl = next;
    apply();
    if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);
  }

  apply();
  chrome.storage.sync.get(MV_DEFAULTS).then((saved) => { settings = saved; apply(); }).catch(() => {});
  chrome.storage.local.get(['bgActive', 'fontData', 'customCss']).then((local) => {
    fontData = local.fontData || '';
    customCss = local.customCss || '';
    loadBackground(local.bgActive);
    apply();
  }).catch(() => {});

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local') {
      if (changes.bgActive) loadBackground(changes.bgActive.newValue).catch(() => {});
      if (changes.fontData) fontData = changes.fontData.newValue || '';
      if (changes.customCss) customCss = changes.customCss.newValue || '';
      apply();
      return;
    }
    if (area !== 'sync') return;
    for (const [key, { newValue }] of Object.entries(changes)) settings[key] = newValue ?? MV_DEFAULTS[key];
    apply();
  });

  // Muse 重新渲染時可能清掉 <html> 的屬性、行內樣式或注入的 <style>，補回即可。
  new MutationObserver(apply).observe(root, {
    attributes: true,
    attributeFilter: ['data-muse-vibrant', 'data-mv-bg', 'data-mv-bubble', 'data-mv-panels', 'data-mv-avatar', 'data-mv-avatar-float', 'style'],
    childList: true,
  });

  // 把生成描述放進輸入框，由使用者自己確認送出。
  async function fillComposer(text) {
    let box = null;
    for (let i = 0; i < 40 && !box; i++) {
      box = document.querySelector('[data-hatch-composer-chrome] :is(textarea, [contenteditable="true"])');
      if (!box) await new Promise((r) => setTimeout(r, 250));
    }
    if (!box) return 'missing';
    const isField = box instanceof HTMLTextAreaElement;
    if ((isField ? box.value : box.textContent).trim()) return 'occupied';
    box.focus();
    if (!document.execCommand('insertText', false, text)) return 'missing';
    return 'ok';
  }

  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id !== chrome.runtime.id || message?.type !== 'fill') return;
    fillComposer(String(message.text)).then(reply);
    return true;
  });
})();
