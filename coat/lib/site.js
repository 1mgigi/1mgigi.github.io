// 整站外框：一張固定的畫布在最底下，頁面捲到哪就演到哪。外套（f.js）和怎麼買（g.js）接在同一塊緞面上
import * as T from './three.js';
import { makeHow } from './how.js';
export async function start(makeCoat, url, thumb, shot) {
  const $ = s => document.querySelector(s), root = document.documentElement, cv = $('#gl'), Q = new URLSearchParams(location.search), still = () => { if (dead) return; dead = true; root.classList.add('still'); root.classList.remove('live'); lite(url, thumb, shot); };
  let dead = false; document.querySelectorAll('.soon').forEach(b => b.addEventListener('click', e => { e.preventDefault(); const n = $('.note'); n.classList.add('on'); clearTimeout(n.t); n.t = setTimeout(() => n.classList.remove('on'), 2600); }));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return still();
  let renderer; try { const o = { canvas: cv, antialias: true, powerPreference: 'high-performance', alpha: false }; const gl = cv.getContext('webgl2', o); if (!gl || !gl.getExtension('EXT_color_buffer_half_float') && !gl.getExtension('EXT_color_buffer_float')) return still(); gl.getExtension('EXT_color_buffer_float'); renderer = new T.WebGLRenderer({ ...o, context: gl }); } catch (e) { return still(); }
  const phone = Math.min(innerWidth, innerHeight) < 600, mkCanvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), toTex = c => { const t = new T.CanvasTexture(c); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  let coat, how = null, bad = false; renderer.debug.onShaderError = () => { bad = true; }; try { coat = await makeCoat({ T, renderer, mkCanvas, toTex, phone }); } catch (e) { console.error(e); return still(); }
  let went = 0; const getHow = async () => { if (went) return; went = 1; try { const h = await makeHow($('#how>div'), url, thumb, shot); if (W) h.size(root.clientWidth, h1); how = h; } catch (e) { console.error(e); still(); } };
  let redo = false, W = 0, H = 0, h1 = 0, dpr = Math.min(devicePixelRatio || 1, phone ? 2.5 : 2), y = 0, ty = 0, t0 = 0, last = 0, slow = 0, n = 0, acc = 0, G = {}; const sec = { open: $('#open'), how: $('#how'), close: $('#close') }, caps = [...document.querySelectorAll('[data-s]')].map(e => [e, ...e.dataset.s.split(',').map(Number)]), ops = [...document.querySelectorAll('[data-a]')].map(e => [e, ...e.dataset.a.split(',').map(Number)]), cls = [...document.querySelectorAll('[data-c]')].map(e => [e, ...e.dataset.c.split(',').map(Number)]);
  const measure = () => { h1 = $('#open>div').offsetHeight; for (const k in sec) { const e = sec[k]; G[k] = e ? { a: e.offsetTop, b: e.offsetTop + e.offsetHeight - h1 } : { a: 1e9, b: 1e9 }; } };
  const size = () => { const w = root.clientWidth, h = cv.offsetHeight; if (w === W && Math.abs(h - H) < 2) return; h1 = $('#open>div').offsetHeight; W = w; H = h; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); coat.size(W, H, dpr); how?.size(W, h1); };
  const read = () => { ty = scrollY; }; size(); measure(); read(); y = ty; addEventListener('resize', () => { size(); measure(); read(); }); addEventListener('scroll', read, { passive: true }); new ResizeObserver(measure).observe(document.body);
  const ph = { x: 0, y: 0, on: 0 }, move = (x, yy, down) => { const nx = x / W * 2 - 1, ny = 1 - yy / H * 2; if (ph.on) { coat.pointer(nx, ny, nx - ph.x, ny - ph.y, down); } ph.x = nx; ph.y = ny; ph.on = 1; };
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY, e.buttons ? 1 : 0); }); addEventListener('pointerdown', e => { ph.on = 0; move(e.clientX, e.clientY, 1); coat.pointer(ph.x, ph.y, 0, 0, 2); }); addEventListener('touchmove', e => { const q = e.touches[0]; move(q.clientX, q.clientY, 1); }, { passive: true }); addEventListener('touchend', () => { ph.on = 0; });
  document.addEventListener('visibilitychange', kick); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); still(); });
  let raf = 0; function kick() { if (!raf && !document.hidden && !dead) { last = 0; raf = requestAnimationFrame(loop); } }
  const st = { x: 0 }, tickers = [], lo = Math.min(devicePixelRatio || 1, phone ? 1.75 : 1.25); const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), SM = 5.8, OP = +sec.open.dataset.p || .74; // OP：外套拉開佔第一段的幾成，後面留給那句話
  const show = (e, o) => { if (e.o === o) return; e.o = o; e.style.setProperty('--o', o); e.style.opacity = o; e.style.visibility = o < .02 ? 'hidden' : 'visible'; };
  const band = (v, a, b, c, d) => Math.min(a < -1 ? 1 : cl((v - a) / (b - a || 1)), c > 90 ? 1 : cl(1 - (v - c) / (d - c || 1)));
  function loop(now) { raf = 0; if (dead) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 1 / 60, real = last ? now - last : 16; last = now; if (!t0) t0 = now; const t = (now - t0) / 1000; y += (ty - y) * (1 - Math.exp(-dt * 9)); if (Math.abs(ty - y) < .3 || Math.abs(ty - y) > H * 6) y = ty;
    if (redo) { redo = false; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); }
    const U = 2 * coat.Z * Math.tan(15 * Math.PI / 180) / H, A = G.open, B = G.how, C = G.close; let s = -9, po = 9, pc = -9;
    try { // 外套捲出去以後，底下只剩同一塊緞面，跟著頁面走
      const d1 = y - A.b, d2 = C.a - y, HI = H * 1.3;
      if (d1 < 0) { po = (y - A.a) / (A.b - A.a); coat.off.value.set(0, 0); coat.frame(cl(po / OP), t, dt, false, 0); }
      else if (d2 > 0 && d1 < C.a / 2) { const m = Math.min(d1, HI); coat.off.value.set(0, -(d1 - m) * U); coat.frame(1, t, dt, false, m * U); }
      else { const v = pc = cl((y - C.a) / (C.b - C.a)), m = Math.min(Math.max(0, d2), HI); coat.off.value.set(0, -(d1 + m) * U); coat.frame(1 - Math.min(1, v / .86) * .965, t, dt, false, -m * U); }
      if (how && y > B.a - H && y < B.b + H) { s = cl((y - B.a) / (B.b - B.a)) * SM; how.frame(s, t, 0, st.x); }
      if (y > B.a - H * 3 || n > 90) getHow();
    } catch (e) { console.error(e); return still(); } if (bad) return still();
    st.x += (ph.x - st.x) * .05; tickers.forEach(f => f(y, t, dt));
    for (const [e, a, b, c, d] of caps) show(e, y < B.a - H || y > B.b + H ? 0 : band(s, a, b, c, d)); for (const [e, a, b, c, d] of ops) show(e, po > 8 ? 0 : band(po, a, b, c, d)); for (const [e, a, b, c, d] of cls) show(e, pc < -8 ? 0 : band(pc, a, b, c, d));
    root.classList.toggle('flowing', y > A.b + h1 * .6 && y < C.a - 60); root.classList.toggle('late', po > .9); root.classList.toggle('shut', pc > .7); if (++n === 2) root.classList.add('live');
    if (n > 60) { acc += Math.min(real, 200); if (n % 40 === 0) { const m = acc / 40; acc = 0; M.ms = m; if (m > 40 && dpr > lo) { dpr = Math.max(lo, dpr * .85); redo = true; } else if (m > 90) { if (++slow > 3 && !Q.has('keep')) return still(); } else slow = 0; } }
    if (!document.hidden) raf = requestAnimationFrame(loop); }
  const M = window.__m = { get dpr() { return dpr; }, get y() { return y; }, get G() { return G; }, get how() { return !!how; }, ms: 0, jump(v) { scrollTo(0, v); y = ty = v; } }; M.how2 = () => how; M.tk = f => tickers.push(f); kick();
  return M;
}

// 沒有 WebGL 或設定「減少動態」：不畫外套和緞面，怎麼買照樣能看。減少動態時只在每一步的畫面之間換，不連續移動
async function lite(url, thumb, shot) {
  const $ = q => document.querySelector(q), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, S = $('#how'), st = $('#how>div'), caps = [...document.querySelectorAll('[data-s]')].map(e => [e, ...e.dataset.s.split(',').map(Number)]); let how = null, W = 0, H = 0, want = 1;
  const cl = x => Math.min(1, Math.max(0, x)), draw = t => { want = 0; const w = st.clientWidth, h = st.clientHeight; if (how && (w !== W || h !== H)) how.size(W = w, H = h); let s = cl((scrollY - S.offsetTop) / (S.offsetHeight - h)) * 5.8; if (calm) s = [.05, 1.6, 2.5, 3.8, 5.7][s < .9 ? 0 : s < 1.9 ? 1 : s < 2.9 ? 2 : s < 4.6 ? 3 : 4]; how?.frame(s, 0); for (const [e, a, b, c, d] of caps) { const o = Math.min(cl((s - a) / (b - a)), c > 90 ? 1 : cl(1 - (s - c) / (d - c))); e.style.setProperty('--o', o); e.style.opacity = o; e.style.visibility = o < .02 ? 'hidden' : 'visible'; } window.TICK?.(scrollY, 0); };
  const ask = () => { if (!want) { want = 1; requestAnimationFrame(draw); } }; draw(0); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); try { how = await makeHow(st, url, thumb, shot); } catch (e) { console.error(e); } want = 0; ask();
}
