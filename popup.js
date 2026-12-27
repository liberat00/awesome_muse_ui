const $ = (id) => document.getElementById(id);

function render(s) {
  $('enabled').checked = s.enabled;
  $('controls').disabled = !s.enabled;
  $('size').value = s.size;
  $('leading').value = s.leading;
  $('sizeOut').textContent = `${s.size} px`;
  $('leadingOut').textContent = Number(s.leading).toFixed(2);
  $('sample').style.fontSize = `${s.size}px`;
  $('sample').style.lineHeight = s.leading;
}

const read = () => ({ enabled: $('enabled').checked, size: Number($('size').value), leading: Number($('leading').value) });
const save = (s) => chrome.storage.sync.set(s);

chrome.storage.sync.get(MV_DEFAULTS).then(render);
// 拖曳時即時預覽，放開才寫入，避免超過同步儲存的寫入頻率上限
for (const id of ['size', 'leading']) $(id).addEventListener('input', () => render(read()));
for (const id of ['enabled', 'size', 'leading']) $(id).addEventListener('change', () => { render(read()); save(read()); });
$('reset').addEventListener('click', () => { const s = { ...read(), size: MV_DEFAULTS.size, leading: MV_DEFAULTS.leading }; render(s); save(s); });

for (const id of ['background', 'advanced']) $(id).addEventListener('click', () => { chrome.runtime.openOptionsPage(); window.close(); });
chrome.storage.local.get({ bgIndex: [], bgActive: null }).then(({ bgIndex, bgActive }) => {
  const current = bgIndex.find((b) => b.id === bgActive);
  if (!current) return;
  $('bgThumb').style.backgroundImage = `url(${current.thumb})`;
  $('bgLabel').textContent = '更換背景';
});
