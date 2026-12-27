const $ = (id) => document.getElementById(id);
const say = (text) => { $('status').textContent = text; };

async function render() {
  const { bgIndex, bgActive } = await chrome.storage.local.get({ bgIndex: [], bgActive: null });
  const tile = (id, label, thumb) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    button.setAttribute('aria-pressed', String((bgActive ?? null) === id));
    const pic = document.createElement('span');
    pic.className = 'pic';
    if (thumb) pic.style.backgroundImage = `url(${thumb})`;
    button.append(pic, label);
    button.addEventListener('click', () => chrome.storage.local.set({ bgActive: id }));
    li.append(button);
    if (id) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'remove';
      remove.textContent = '刪除';
      remove.setAttribute('aria-label', `刪除這張背景（${label}）`);
      remove.addEventListener('click', () => removeBackground(id).then(() => say('已刪除。')));
      li.append(remove);
    }
    return li;
  };
  $('library').replaceChildren(tile(null, '無背景'), ...bgIndex.map((b) => tile(b.id, b.source, b.thumb)));
  const key = `bg:${bgActive}`;
  const data = bgActive ? (await chrome.storage.local.get(key))[key] : null;
  $('previewImage').style.backgroundImage = data ? `url(${data})` : '';
}

function showTuning() {
  const veil = Number($('veil').value);
  const blur = Number($('blur').value);
  $('veilOut').textContent = `${veil}%`;
  $('blurOut').textContent = `${blur} px`;
  $('previewVeil').style.opacity = veil / 100;
  $('previewImage').style.filter = `blur(${blur / 2}px)`;
  $('previewImage').style.inset = `-${blur}px`;
}

async function run(job, button) {
  say('處理中…');
  if (button) button.disabled = true;
  try { await job(); say('已加入，回到 Muse 就能看到新背景。'); return true; } catch (error) { say(error.message); return false; } finally { if (button) button.disabled = false; }
}

chrome.storage.sync.get(MV_DEFAULTS).then((s) => { $('veil').value = s.bgVeil; $('blur').value = s.bgBlur; showTuning(); });
for (const id of ['veil', 'blur']) {
  $(id).addEventListener('input', showTuning);
  $(id).addEventListener('change', () => chrome.storage.sync.set({ bgVeil: Number($('veil').value), bgBlur: Number($('blur').value) }));
}
render();
chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && (changes.bgIndex || changes.bgActive)) render(); });

// 1. 本機上傳
const upload = (file) => file && run(() => addBackground(file, '本機上傳'), $('choose'));
$('choose').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', () => { upload($('file').files[0]); $('file').value = ''; });
addEventListener('dragover', (e) => { e.preventDefault(); $('drop').classList.add('over'); });
addEventListener('dragleave', (e) => { if (!e.relatedTarget) $('drop').classList.remove('over'); });
addEventListener('drop', (e) => { e.preventDefault(); $('drop').classList.remove('over'); upload(e.dataTransfer.files[0]); });

// 2. Muse 生成：只填入描述，由使用者送出
$('generate').addEventListener('click', async () => {
  const text = $('prompt').value.trim();
  if (!text) return say('請先描述想要的畫面。');
  await navigator.clipboard.writeText(text).catch(() => {});
  let [tab] = await chrome.tabs.query({ url: 'https://muse.ai/*' });
  tab = tab ? await chrome.tabs.update(tab.id, { active: true }) : await chrome.tabs.create({ url: 'https://muse.ai/' });
  if (tab.windowId) await chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
  let result = 'missing';
  for (let i = 0; i < 30; i++) {
    try { result = await chrome.tabs.sendMessage(tab.id, { type: 'fill', text }); break; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  say(result === 'ok' ? '描述已放進 Muse 輸入框，確認後送出即可。'
    : result === 'occupied' ? 'Muse 輸入框已有文字，沒有覆蓋。描述已複製，可以自行貼上。'
    : '描述已複製，請重新整理 Muse 後貼到輸入框。');
});

// 3. 圖片網址
$('urlForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const url = new URL($('url').value.trim());
  if (['unsplash.com', 'www.pexels.com'].includes(url.hostname)) return say('這是圖庫的網頁網址。請打開該頁，把滑鼠移到照片上按「設為 Muse 背景」。');
  // 只針對這個網站要求讀取權限；已允許的網站不會再次詢問
  const allowed = await chrome.permissions.request({ origins: [`${url.origin}/*`] }).catch(() => false);
  if (!allowed) return say('需要允許讀取這個網站，才能取得圖片。');
  if (await run(async () => addBackground(await fetchImage(url.href), url.hostname), event.submitter)) $('url').value = '';
});
