// 背景圖庫：圖片縮到桌面尺寸後只存在這台電腦的 chrome.storage.local。
const BG_MAX = 6;
const BG_EDGE = 2560;
const BG_BYTES = 1_100_000; // 6 張仍低於 10 MB 的儲存上限

const toDataUrl = async (blob) => {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${blob.type};base64,${btoa(binary)}`;
};

async function encode(bitmap, edge, quality) {
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.max(1, Math.round(bitmap.width * scale)), Math.max(1, Math.round(bitmap.height * scale)));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.convertToBlob({ type: 'image/webp', quality });
}

// 依序處理，避免同時加入兩張時互相覆蓋清單
let bgQueue = Promise.resolve();
const bgSerial = (job) => (bgQueue = bgQueue.catch(() => {}).then(job));

const addBackground = (blob, source) => bgSerial(async () => {
  let bitmap;
  try { bitmap = await createImageBitmap(blob); } catch { throw new Error('無法讀取這張圖片，請改用 JPG、PNG 或 WebP。'); }
  let out;
  for (const [edge, quality] of [[BG_EDGE, 0.86], [BG_EDGE, 0.72], [1920, 0.72], [1600, 0.6], [1280, 0.5]]) {
    out = await encode(bitmap, edge, quality);
    if (out.size <= BG_BYTES) break;
  }
  const thumb = await toDataUrl(await encode(bitmap, 360, 0.7));
  bitmap.close();

  const id = crypto.randomUUID();
  const { bgIndex, bgActive } = await chrome.storage.local.get({ bgIndex: [], bgActive: null });
  const index = [{ id, source, thumb }, ...bgIndex];
  const dropped = index.splice(BG_MAX);
  if (dropped.length) await chrome.storage.local.remove(dropped.map((b) => `bg:${b.id}`));
  await chrome.storage.local.set({ [`bg:${id}`]: await toDataUrl(out) });
  await chrome.storage.local.set({ bgIndex: index, bgActive: id });
  return id;
});

const removeBackground = (id) => bgSerial(async () => {
  const { bgIndex, bgActive } = await chrome.storage.local.get({ bgIndex: [], bgActive: null });
  await chrome.storage.local.set({ bgIndex: bgIndex.filter((b) => b.id !== id), bgActive: bgActive === id ? null : bgActive });
  await chrome.storage.local.remove(`bg:${id}`);
});

// 圖庫縮圖換成桌面尺寸
function fullSizeUrl(raw) {
  const url = new URL(raw);
  if (url.hostname === 'images.unsplash.com') { url.search = ''; url.searchParams.set('w', '2560'); url.searchParams.set('q', '85'); url.searchParams.set('fm', 'jpg'); }
  if (url.hostname === 'images.pexels.com') { url.search = ''; url.searchParams.set('auto', 'compress'); url.searchParams.set('w', '2560'); }
  return url.href;
}

async function fetchImage(raw) {
  const isData = raw.startsWith('data:image/');
  if (!isData && !raw.startsWith('https://')) throw new Error('只支援 https 開頭的圖片網址。');
  let response;
  try { response = await fetch(isData ? raw : fullSizeUrl(raw), { credentials: 'omit' }); } catch { throw new Error('這個網站不允許直接取圖，請下載後再上傳。'); }
  if (!response.ok) throw new Error(`圖片下載失敗（${response.status}），請下載後再上傳。`);
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw new Error('這是網頁網址，不是圖片。請在圖片上按右鍵，選「複製圖片網址」。');
  return blob;
}
