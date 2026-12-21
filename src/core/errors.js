// Global error handling: logs, shows a dismissible on-screen report with a COPY LOG button.
export const errorLog = [];
let box = null;
export function reportError(title, err) {
  const msg = (err && err.stack) || String(err);
  errorLog.push(title + ': ' + msg);
  if (errorLog.length > 20) errorLog.shift();
  console.error(title, err);
  if (!box) { box = document.createElement('div'); box.id = 'errbox'; document.body.appendChild(box); }
  box.textContent = '';
  const h = document.createElement('b'); h.textContent = 'ERROR: ' + title;
  const p = document.createElement('pre'); p.textContent = msg.slice(0, 700);
  const c = document.createElement('button'); c.textContent = 'COPY LOG';
  c.onclick = () => { try { navigator.clipboard.writeText(errorLog.join('\n\n')); } catch (e) { /* clipboard unavailable */ } };
  const x = document.createElement('button'); x.textContent = 'DISMISS';
  x.onclick = () => { box.remove(); box = null; };
  box.append(h, p, c, x);
}
export function reportFatal(err) {
  reportError('Game failed to start', err);
  const l = document.getElementById('loading'); if (l) l.style.display = 'none';
}
export function installErrorHandling() {
  addEventListener('error', (e) => reportError('Runtime error', e.error || e.message));
  addEventListener('unhandledrejection', (e) => reportError('Unhandled promise', e.reason));
}
