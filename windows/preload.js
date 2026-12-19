// Same bridge the Mac app uses: window.webkit.messageHandlers.native.postMessage("id url")
const { ipcRenderer } = require('electron');
window.webkit = { messageHandlers: { native: { postMessage(msg) {
  const s = String(msg), sp = s.indexOf(' '), id = Number(s.slice(0, sp)), url = s.slice(sp + 1);
  ipcRenderer.invoke('gwc-fetch', url).then(t => window.__nativeResolve && window.__nativeResolve(id, t));
} } } };
