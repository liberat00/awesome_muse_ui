importScripts('library.js');

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id || message?.type !== 'add') return;
  fetchImage(String(message.url))
    .then((blob) => addBackground(blob, message.source))
    .then(() => reply({ ok: true }), (error) => reply({ ok: false, error: error.message }));
  return true;
});
