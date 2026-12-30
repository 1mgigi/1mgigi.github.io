// 旅程的頁面部分：滑一下走一幕、換字、提示、載入 3D、跑不動時換靜態圖
const $ = id => document.getElementById(id), pin = $('pin'), still = $('still'), hint = $('hint'), N = 7;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl = (() => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } })();
const caps = [...pin.querySelectorAll('.cap')], CAP = [0, 1, 2, 3, 4, 4, 5], SAY = ['開始', '傳送商品資訊', '確認購買', '美國倉庫', '飛回台灣', '跨過太平洋', '到貨取件'];
const HERE = new URL('./', import.meta.url).href; let why = '', api = null, dead = !gl || calm, stage = 0, moved = false, word = 0;
$('beads').innerHTML = SAY.map((s, i) => `<button type="button" aria-label="第 ${i + 1} 幕：${s}"></button>`).join(''); const beads = [...$('beads').children];
const say = k => { if (k === word) return; word = k; caps.forEach((c, i) => { c.classList.toggle('on', i === k); c.classList.toggle('gone', i < k); }); };
const flat = () => { $('stl').srcset = `${HERE}still/l${stage}.webp`; still.src = `${HERE}still/p${stage}.webp`; say(CAP[stage]); };
let sayT = 0; const words = () => { clearTimeout(sayT); if (CAP[stage] === word) return; const old = caps[word]; old?.classList.remove('on'); old?.classList.toggle('gone', CAP[stage] > word); word = -1; sayT = setTimeout(() => say(CAP[stage]), 430); };   // 舊字先收，布幕拉到一半新字才出來
const mark = () => { beads.forEach((b, i) => { b.classList.toggle('on', i === stage); b.toggleAttribute('aria-current', i === stage); }); pin.classList.toggle('first', stage === 0); };
function go(i) { i = Math.min(N - 1, Math.max(0, i)); if (i === stage) return; stage = i; moved = true; mark(); if (dead) flat(); else { api?.go(i); words(); } }
const home = () => pin.getBoundingClientRect().top > -8;       // 頁面在最上面，旅程才接手滑動
const can = d => home() && (d > 0 ? stage < N - 1 : stage > 0);  // 最後一幕再往上滑、第一幕再往下拉，都交還給頁面
// 手指：滑一下走一幕，一次手勢最多一幕
let tc = null;
pin.addEventListener('touchstart', e => { tc = e.touches.length === 1 && !e.target.closest('a,button') ? { x: e.touches[0].clientX, y: e.touches[0].clientY, own: null } : null; }, { passive: true });
pin.addEventListener('touchmove', e => {
  if (!tc || e.touches.length > 1) { tc = null; return; } const x = e.touches[0].clientX - tc.x, y = tc.y - e.touches[0].clientY; if (!x && !y) return;
  if (tc.own === null) { if (Math.abs(x) > Math.abs(y) * 1.2) { tc = null; return; } tc.own = can(Math.sign(y)); }   // 第一下就決定歸誰，中途不換手
  if (!tc.own) return; if (e.cancelable) e.preventDefault(); if (tc.done) return;
  if (Math.abs(y) > 34 && can(Math.sign(y))) { tc.done = true; api?.drag(0); go(stage + Math.sign(y)); } else api?.drag(Math.max(-1, Math.min(1, y / 60)));
}, { passive: false });
for (const k of ['touchend', 'touchcancel']) pin.addEventListener(k, () => { if (tc) api?.drag(0); tc = null; }, { passive: true });
// 滑鼠滾輪：撥一下走一幕；走到最後再撥，才往下看頁面
let wt = 0, ws = 0, wa = 0, used = false;
pin.addEventListener('wheel', e => {
  if (e.ctrlKey || !home() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const now = e.timeStamp, d = Math.sign(e.deltaY), y = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
  if (now - wt > 160 || (used && now - ws > 1000 && y > 40)) { used = false; wa = 0; } wt = now;
  if (!used && ((d > 0 && stage === N - 1) || (d < 0 && !stage))) return; e.preventDefault(); wa += d * y; if (!used && Math.abs(wa) > 16) { used = true; ws = now; go(stage + d); }
}, { passive: false });
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || !home() || document.querySelector('dialog[open]') || /^(input|textarea|select)$/i.test(e.target.tagName)) return;
  const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === ' ' && !e.target.closest?.('a,button') ? (e.shiftKey ? -1 : 1) : 0); if (!d || (d > 0 && stage === N - 1) || (d < 0 && !stage)) return; e.preventDefault(); if (!e.repeat) go(stage + d);
});
beads.forEach((b, i) => { b.onclick = () => go(i); });
addEventListener('resize', () => api?.size());
// 放著沒動：包裹跳一下、提示再點一次
setInterval(() => { if (stage || !home() || document.hidden || !pin.classList.contains('ready')) return; hint.classList.remove('again'); void hint.offsetWidth; hint.classList.add('again'); }, 6500);

// 3D 等頁面先好了再載；載不到就維持靜態圖，一樣可以一幕一幕滑
let seen = true; const ready = () => pin.classList.add('ready'), quit = (cv, e) => { why = e ? String(e.message || e).slice(0, 80) : ''; dead = true; api = null; cv?.remove(); flat(); ready(); };
async function load() {
  if (dead) { flat(); ready(); return; }
  const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); still.parentNode.after(cv);
  try {
    await Promise.race([Promise.all(['800 60px Go', '600 20px Go'].map(f => document.fonts.load(f, '代購'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
    const { start } = await import('./scene.js');
    api = await start(cv, { base: HERE, surface: pin, onSlow: () => quit(cv, '這台裝置跑不動'), onFail: e => quit(cv, e) });
    self.trip3d = api; if (stage) api.go(stage); if (seen && !document.hidden) api.resume(); cv.classList.add('on'); setTimeout(ready, moved ? 0 : 2600);
  } catch (e) { console.warn('3D 沒開起來，用靜態圖', e); quit(cv, e); }
}
new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; seen && !document.hidden ? api?.resume() : api?.pause(); }).observe(pin);
document.addEventListener('visibilitychange', () => { document.hidden || !seen ? api?.pause() : api?.resume(); });
mark(); document.readyState === 'complete' ? load() : addEventListener('load', load);
