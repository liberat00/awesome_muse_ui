// 滑鼠移到大圖上時顯示「設為 Muse 背景」。用於 Muse、Unsplash、Pexels。
(() => {
  const sites = {
    'muse.ai': { source: 'Muse 生成', ok: (img, src) => !img.closest('[data-hatch-avatar-layer], [data-hatch-avatar-interaction]') && !src.startsWith('https://muse.ai/images/') },
    'unsplash.com': { source: 'Unsplash', ok: (_, src) => /^https:\/\/images\.unsplash\.com\/(photo|reserve|\d)/.test(src) },
    'www.pexels.com': { source: 'Pexels', ok: (_, src) => src.startsWith('https://images.pexels.com/photos/') },
  };
  const site = sites[location.hostname];
  if (!site) return;

  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    button { position: fixed; z-index: 2147483647; min-height: 36px; padding: 0 16px; border: 0; border-radius: 18px;
      background: #7C61D4; color: #fff; font: 600 14px/36px "Muse Vibrant Serif", "Noto Serif TC", serif; cursor: pointer; box-shadow: 0 4px 16px #2F281D59; }
    button:hover { background: #6546C4; }
    button:disabled { cursor: default; }
    button[hidden] { display: none; }`);
  shadow.adoptedStyleSheets = [sheet];
  const button = document.createElement('button');
  button.type = 'button';
  button.hidden = true;
  shadow.append(button);

  let target = null;
  let busy = false;
  let frame = 0;
  const label = '設為 Muse 背景';
  const hide = () => { if (!busy) { button.hidden = true; target = null; } };

  function locate(x, y) {
    if (busy) return;
    const stack = document.elementsFromPoint(x, y);
    if (stack[0] === host) return;
    const img = stack.find((el) => {
      if (!(el instanceof HTMLImageElement)) return false;
      const box = el.getBoundingClientRect();
      const src = el.currentSrc || el.src;
      return box.width >= 160 && box.height >= 100 && el.naturalWidth >= 240 && /^(https|blob|data):/.test(src) && site.ok(el, src);
    });
    if (!img) return hide();
    if (!host.isConnected) document.documentElement.append(host);
    const box = img.getBoundingClientRect();
    target = img;
    button.textContent = label;
    button.disabled = false;
    button.style.left = `${Math.max(8, box.left + 12)}px`;
    button.style.top = `${Math.max(8, box.top + 12)}px`;
    button.hidden = false;
  }

  addEventListener('pointermove', (event) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => locate(event.clientX, event.clientY));
  }, { passive: true });
  addEventListener('scroll', hide, { passive: true, capture: true });

  const readBlob = async (src) => {
    const blob = await (await fetch(src)).blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // 避免點擊同時觸發頁面本身的圖片連結
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup']) button.addEventListener(type, (e) => e.stopPropagation());
  button.addEventListener('click', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!target || busy) return;
    busy = true;
    button.disabled = true;
    button.textContent = '處理中…';
    try {
      const src = target.currentSrc || target.src;
      const url = src.startsWith('blob:') ? await readBlob(src) : src;
      const result = await chrome.runtime.sendMessage({ type: 'add', url, source: site.source });
      button.textContent = result?.ok ? '已設為 Muse 背景' : result?.error || '加入失敗，請下載後再上傳。';
    } catch {
      button.textContent = chrome.runtime?.id ? '加入失敗，請下載後再上傳。' : '插件已更新，請重新整理頁面。';
    }
    setTimeout(() => { busy = false; hide(); }, 2600);
  });
})();
