import { DEFS, WH_IN, WH, ST_IN, ST, PLANE, TOW, USA, TWN } from './art.js';
// 怎麼買：平面插圖和去背圖一層一層疊，跟著捲動演。單位 u＝模型的 1 單位，k＝每單位幾 px
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, eo = x => 1 - (1 - cl(x)) ** 3, io = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2; };
const C12 = Math.cos(12 * Math.PI / 180), S12 = Math.sin(12 * Math.PI / 180), S58 = Math.sin(58 * Math.PI / 180);
// 每張圖的寬高（單位）和鏡頭看的點
const I = { box: [3, 3.4], phone: [2.4, 3.3], card: [2, 4], wh: [4.6, 4], st: [4.5, 3.6], plane: [4.3, 5.6], us: [2.9, 2], tw: [1.4, 2.1], zip: [1.9, 8.2] };
export const FILES = ['gx_0', 'gx_1', 'gx_2', 'gx_3', 'gx_4', 'gx_5', 'gx_6', 'gx_7', 'gx_8', 'gx_9', 'gx_10', 'gxn_0', 'gxt_0', 'zip_0', 'zip_1', 'zip_2', 'zip_3', 'zip_4', 'zip_5'];
export async function makeHow(stage, url, thumbUrl, shotUrl) {
  const L = document.createElement('div'); L.className = 'how'; L.setAttribute('aria-hidden', 'true'); stage.prepend(L);
  const el = (n, cls = '') => { const i = new Image(); i.src = url(n); i.className = cls; i.alt = ''; i.draggable = false; L.append(i); return i; };
  const grp = names => { const g = document.createElement('div'); L.append(g); g.f = names.map(n => { const i = el(n); g.append(i); return i; }); return g; };
  // 由後往前
  const div = (h, cls = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = h; L.append(d); return d; };
  L.insertAdjacentHTML('beforeend', DEFS);
  const zc = document.createElement('canvas'); L.append(zc); const us = div(USA, 'pt ' + (globalThis.MAPV || 'a')), tw = div(TWN, 'pt ' + (globalThis.MAPV || 'a')), phone = div(`<div class="ph"><div><img src="${shotUrl}" alt=""></div></div>`), whI = div(WH_IN), slotW = document.createElement('div'); L.append(slotW);
  const whF = div(WH), stI = div(ST_IN), stF = div(ST), dW = [...whF.querySelectorAll('.dr')], dS = [...stF.querySelectorAll('.dr')];
  const box = grp(['gx_0', 'gx_1', 'gx_2', 'gx_3', 'gx_4', 'gx_5', 'gx_6', 'gx_7', 'gx_8', 'gx_9', 'gx_10', 'gxn_0']), th = el('th', 'th'), lip = el('gx_10', 'lip'); th.src = thumbUrl; box.append(th, lip); box.className = 'bx';
  // 訂單卡：珍珠鍊前後兩層，卡片夾在中間，洞是真的挖空的
  const card = div(`<i class="cb"></i><div class="tk"><div><b>商品資訊</b><img src="${thumbUrl}" alt=""><p><b>金額</b><span>NT$<i></i><i></i><i></i><i></i></span></p></div></div><i class="cf"></i><svg class="fr"><path/></svg>`, 'od'), fr = card.querySelector('.fr'), frp = fr.firstChild, tk = card.querySelector('.tk'), pic = card.querySelector('img'), amt = card.querySelector('p');
  const plane = div(PLANE + TOW + `<img src="${url('gxt_0')}" alt="">`, 'pl'), tow = [plane.children[1], plane.children[2]], flash = document.createElement('i'); flash.className = 'fl'; L.append(flash);
  const all = [...new Set([...L.querySelectorAll('img')])], zips = [0, 1, 2, 3, 4, 5].map(i => { const m = new Image(); m.src = url('zip_' + i); return m; });
  await Promise.all([...all, ...zips].map(m => m.decode().catch(() => { })));
  // 盒子前緣的形狀：截圖掉到這條線後面就看不到
  { const A = -12 * Math.PI / 180, P = (x, y, z) => { const X = x * Math.cos(A) - y * Math.sin(A), Y = x * Math.sin(A) + y * Math.cos(A); return [(X / 3 + .5) * 100, (.5 - ((z - 1.15) * C12 + Y * S12) / 3.4) * 100]; }, a = P(-.93, -.73, 1.08), b = P(.93, -.73, 1.08), c = P(1.0, .60, 1.08); lip.style.clipPath = `polygon(${[[0, a[1]], a, b, c, [100, c[1]], [100, 100], [0, 100]].map(p => p.map(v => v.toFixed(2) + '%').join(' ')).join(',')})`; }
  let fq = 0, W = 0, H = 0, wide = false, S = {}, dpr = 1, last = {};
  const px = (e, w, h, k) => { e.style.width = w * k + 'px'; e.style.height = h * k + 'px'; };
  function size(w, h) {
    W = w; H = h; wide = w / h > .95; dpr = Math.min(devicePixelRatio || 1, 2.5);
    const cx = wide ? W * .655 : W / 2, top = wide ? 84 : Math.max(200, H * .25), bot = H - 52 - (wide ? 26 : 14), AH = bot - top, AW = wide ? W * .60 : W - 20;
    const s = S = { cx, top, bot };
    // 1 手機和盒子
    if (wide) { s.k1 = Math.min(AW / 4.5, AH / 3.3); s.ph = [cx - 1.2 * s.k1, bot - .25 * s.k1]; s.b1 = [cx + .95 * s.k1, bot - .05 * s.k1]; }
    else { s.k1 = Math.min(AW / 2.98, AH / 3.95); s.ph = [cx - .40 * s.k1, bot - 1.22 * s.k1]; s.b1 = [cx + .05 * s.k1, bot - .22 * s.k1]; }
    // 2 訂單卡
    s.k2 = Math.min(AW / (W < 365 ? 2.5 : 2.25), AH / (wide ? 3.0 : 3.05)); s.c2 = [cx + (wide ? 0 : W < 365 ? .42 : .2) * s.k2, top + (wide ? 1.18 : .98) * s.k2]; s.b2 = [cx - (wide ? .75 : .30) * s.k2, bot - .10 * s.k2]; s.bs2 = s.k2 * (wide ? .62 : .66);
    // 3 倉庫、5 門市
    s.k3 = Math.min(AW / 4.1, AH / 3.75); s.w3 = [cx, wide ? bot - .5 * s.k3 : (top + bot) / 2 + 1.55 * s.k3]; s.k5 = Math.min(AW / 3.95, AH / 3.3); s.w5 = [cx, wide ? bot - .55 * s.k5 : (top + bot) / 2 + 1.15 * s.k5];
    // 4 航線
    s.kz = Math.max(wide ? 104 : 112, H / 7.4); s.kp = Math.min(AW / 4.0, wide ? H / 6.6 : 150); s.ys = H * (wide ? .56 : .60); s.F = H * 2.6; s.P2 = H * 1.02; s.P3 = H * 2.04; s.P5 = s.P3 + s.F; s.kn = Math.min(wide ? 130 : 999, (W / 2 - .72 * s.kz) / (wide ? 2 : 2.62));
    px(phone, ...I.phone, s.k1); card.style.setProperty('--u', s.k2 + 'px'); phone.style.setProperty('--u', s.k1 + 'px'); fq = 0; bx4 = null; px(whI, ...I.wh, s.k3); px(whF, ...I.wh, s.k3); px(stI, ...I.st, s.k5); px(stF, ...I.st, s.k5); px(plane, ...I.plane, s.kp); px(us, ...I.us, s.kn); px(tw, ...I.tw, s.kn * 1.25); px(box, ...I.box, s.k1);
    zc.style.width = W + 'px'; zc.style.height = H + 'px'; zc.width = 4 * s.kz * dpr; zc.height = H * dpr; zc.style.width = 4 * s.kz + 'px'; last = {};
  }
  const put = (e, x, y, z = 1, r = 0, o = 1) => { const key = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${r.toFixed(2)}deg) scale(${z.toFixed(4)})`; if (e.t !== key) { e.t = key; e.style.transform = key; } vis(e, o); }, vis = (e, o) => { o = +(+o).toFixed(3); if (e.o !== o) { e.o = o; e.style.opacity = o; e.style.visibility = o < .01 ? 'hidden' : 'visible'; } };
  const slide = (g, v) => { v = +v.toFixed(1); if (g.v === v) return; g.v = v; g.forEach(d => { d.style.transform = `translateX(${d.dataset.d * v}px)`; }); };
  const pick = (g, i) => { if (g.i === i) return; g.i = i; g.f.forEach((m, j) => { m.style.opacity = j === i ? 1 : 0; }); };
  const seen = (y, h) => y + h > -40 && y - h < H + 40;
  // 看著 (0,0,z0) 的圖，地面中心點放在 (x,y) 時，圖的中心在哪
  const up = (z0, y0 = 0) => z0 * C12 + y0 * S12;
  function zipper(slY, y0, y1) { // slY：拉頭在畫面的高度；y0~y1：拉鍊露出來的範圍
    const s = S, c = zc.getContext('2d'), k = s.kz * dpr, PT = .155 * S58 * s.kz; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, zc.width, zc.height); y0 = Math.max(0, y0); y1 = Math.min(H, y1); if (y1 <= y0) return; c.save(); c.beginPath(); c.rect(0, y0 * dpr, zc.width, (y1 - y0) * dpr); c.clip();
    // 齒跟著地面走，拉頭跟著飛機走：差多少就換哪一張
    let ph = ((y0g - slY) / PT) % 1; if (ph < 0) ph += 1; const m = zips[Math.round((1 - ph) * 6) % 6]; if (!m.naturalWidth) return c.restore(); const w = 1.9 * k, h = 8.2 * k, cx = zc.width / 2, mid = (slY + .8 * S58 * s.kz) * dpr, t = mid - h / 2, sx = m.naturalWidth, sy = m.naturalHeight, u = sy / 8.2;
    c.drawImage(m, cx - w / 2, t, w, h);
    const st = .155 * S58 * 14, a = 5.6; for (let y = t + (a + st) * k, i = 0; y < zc.height && i < 9; y += st * k, i++) c.drawImage(m, 0, a * u, sx, st * u, cx - w / 2, y, w, st * k + 1);
    for (let y = t + (.30 - st) * k, i = 0; y > -st * k * 1.2 && i < 9; y -= st * k, i++) c.drawImage(m, 0, .30 * u, sx, st * u, cx - w / 2, y, w, st * k + 1);
    c.restore();
    if (!wide) { const g = c.createLinearGradient(0, s.top * .62 * dpr, 0, s.top * 1.12 * dpr); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(0, 0, zc.width, s.top * 1.12 * dpr); c.globalCompositeOperation = 'source-over'; }
  }
  let y0g = 0, bx4 = null;
  // 核對：四個角的框先對準商品，再移到金額；對過的從淡變實
  function look(s0) {
    if (!bx4) { const f = e => [e.offsetLeft + tk.offsetLeft, e.offsetTop + tk.offsetTop, e.offsetWidth, e.offsetHeight]; const a = f(pic), b = f(amt); if (!a[2]) return; const p = s_ => S.k2 * s_; bx4 = [[a[0] - p(.07), a[1] - p(.07), a[2] + p(.14), a[3] + p(.14)], [b[0] - p(.07), b[1] - p(.04), b[2] + p(.14), b[3] + p(.08)]]; fr.style.width = fr.style.height = '1px'; }
    const m = io((s0 - 1.32) / .16), o = ss(1.12, 1.20, s0) * (1 - ss(1.60, 1.70, s0)), g = mix(1.16, 1, ss(1.12, 1.24, s0)), q = bx4[0].map((v, i) => mix(v, bx4[1][i], m)), X = q[0] - q[2] * (g - 1) / 2, Y = q[1] - q[3] * (g - 1) / 2, w = q[2] * g, h = q[3] * g, n = S.k2 * .13, c = S.k2 * .05;
    const d = `M${X} ${Y + n}v${-(n - c)}q0 ${-c} ${c} ${-c}h${n - c}M${X + w - n} ${Y}h${n - c}q${c} 0 ${c} ${c}v${n - c}M${X + w} ${Y + h - n}v${n - c}q0 ${c} ${-c} ${c}h${-(n - c)}M${X + n} ${Y + h}h${-(n - c)}q${-c} 0 ${-c} ${-c}v${-(n - c)}`;
    if (d !== fq) { fq = d; frp.setAttribute('d', d); } vis(fr, o); vis(pic, .42 + .58 * ss(1.18, 1.28, s0)); vis(amt, .34 + .66 * ss(1.44, 1.54, s0));
  }
  function frame(s0, t, ey = 0, px0 = 0) {
    const s = S; if (!W) return; const go1 = io((s0 - .84) / .34), go2 = io((s0 - 1.80) / .38), fly = cl((s0 - 2.86) / 1.80), go4 = mix(ss(0, 1, fly), fly, .45); const G = s.P2 * go1 + (s.P3 - s.P2) * go2 + s.F * go4, Y = p => p - G + ey; y0g = -G + ey;
    // 1 ------------------------------------------------ 手機
    const sway = Math.sin(t * .8) * .5; let y = Y(0); { const o = seen(y + H / 2, H / 2); vis(phone, o); if (o) put(phone, s.ph[0], y + s.ph[1] - 1.33 * s.k1, 1, 0); }
    const pop = ss(.10, .17, s0), dr = io((s0 - .24) / .22), dn = cl((s0 - .43) / .10), lid = Math.round(10 * (1 - cl((s0 - .54) / .26)));
    // 2 ------------------------------------------------ 訂單卡
    y = ey - H * 1.25 * (1 - eo((s0 - .84) / .42)) - H * 1.3 * go2; { const o = s0 > .84 && s0 < 2.3; vis(card, o); if (o) { const r = (Math.sin(t * 1.1) * .5 + (1 - eo((s0 - .84) / .5)) * 8 + go2 * -4); card.style.transform = `translate3d(${s.c2[0].toFixed(1)}px,${(y + s.c2[1]).toFixed(1)}px,0) rotate(${r.toFixed(2)}deg)`; look(s0); } }
    // 3 ------------------------------------------------ 倉庫
    y = Y(s.P3); const w3y = y + s.w3[1], o3 = seen(w3y - 1.4 * s.k3, 2 * s.k3), door = ss(2.00, 2.22, s0) * (1 - ss(2.54, 2.74, s0)); vis(whI, o3); vis(whF, o3); if (o3) { const yy = w3y - 1.28 * s.k3; put(whI, s.w3[0], yy); put(whF, s.w3[0], yy); slide(dW, door * 82); }
    // 5 ------------------------------------------------ 門市
    y = Y(s.P5); const w5y = y + s.w5[1], o5 = seen(w5y - 1.2 * s.k5, 2 * s.k5), d5 = ss(5.06, 5.34, s0); vis(stI, o5); vis(stF, o5); if (o5) { const yy = w5y - 1.08 * s.k5; put(stI, s.w5[0], yy); put(stF, s.w5[0], yy); slide(dS, d5 * 62); }
    // 4 ------------------------------------------------ 航線：倉庫門口到門市門口
    const inn = eo((s0 - 2.80) / .42), out = ss(4.50, 4.78, s0) ** 1.5, free = ss(4.44, 4.52, s0), pY = mix(-3.2 * s.kp, s.ys, inn) + out * (H + 3.4 * s.kp - s.ys) + Math.sin(t * 1.2) * 3, oP = s0 > 2.78 && s0 < 4.79; vis(plane, oP); if (oP) put(plane, s.cx + Math.sin(t * .7) * 3 + px0 * 6, pY, 1 + .06 * out, Math.sin(t * .6) * 1.1 * (1 - free)); if (oP) { tow.forEach(e => vis(e, 1 - ss(.4, 1, free))); }
    const z0 = w3y - .02 * s.k3, z1 = w5y - 2.0 * s.k5, oz = z0 < H && z1 > 0; vis(zc, oz); if (oz) { zc.t0 = `translate3d(${(s.cx - 2 * s.kz).toFixed(1)}px,0,0)`; zc.style.transform = zc.t0; zipper(oP || s0 > 4 ? pY + .30 * s.kp : -s.kz, z0, z1); }
    { const uy = w3y + .95 * s.kn + (wide ? 130 : 46), x = s.cx - (.72 * s.kz + (wide ? 1.7 : 1.24) * s.kn), o = seen(uy, s.kn); put(us, x, uy, 1, 0, o ? cl((H - 52 - uy - .72 * s.kn) / 26) : 0); const k = s.kn * 1.25, ty = w5y - 2.75 * s.k5 - (wide ? 2.1 : 1.0) * k, x2 = s.cx + (.72 * s.kz + (wide ? 1.0 : .72) * k), o2 = seen(ty, k); put(tw, x2, ty, 1, 0, o2 ? cl((H - 52 - ty - .85 * k) / 26) : 0); }
    // 包裹：一路同一個 ------------------------------------
    const B = (x, gy, k, r = 0, o = 1) => put(box, x, gy - up(1.15) * k, k / s.k1, r, o); let air = 0, face = lid, front = 1;
    if (s0 < 1.8) { const m = go1; B(mix(s.b1[0], s.b2[0], m), mix(s.b1[1], s.b2[1], m) + (s0 < .8 ? ey : 0) - Math.sin(m * Math.PI) * 46, mix(s.k1, s.bs2, m), Math.sin(m * Math.PI) * -5); air = Math.sin(m * Math.PI); }
    else if (s0 < 2.78) { const m = go2, e = io((s0 - 2.24) / .30), kf = s.k3 * .62, ki = s.k3 * .44; B(mix(s.b2[0], s.cx, m), mix(mix(s.b2[1], w3y + .55 * s.k3, m), w3y - .30 * s.k3, e) - Math.sin(m * Math.PI) * 46 - Math.sin(e * Math.PI) * .16 * s.k3, mix(mix(s.bs2, kf, m), ki, e), Math.sin(m * Math.PI) * 5); air = Math.max(Math.sin(m * Math.PI), Math.sin(e * Math.PI)); front = e < .62; }
    else if (s0 < 4.44) B(0, 0, 1, 0, 0);
    else { const m = io((s0 - 4.50) / .46), kf = s.k5 * .66, k0 = s.kp * .60, gy = w5y + (wide ? .42 : .62) * s.k5, by = s.ys - 1.95 * s.kp + .49 * k0; B(s.cx, mix(by, gy, m) + Math.sin(t * 1.2) * 3 * (1 - m), mix(k0, kf, m), Math.sin(m * Math.PI) * 5, ss(.1, .7, free)); air = 1 - ss(.9, 1, m); }
    if (box.fr !== front) { box.fr = front; front ? L.insertBefore(box, card) : slotW.append(box); }
    if (air > .02 && face === 0) face = 11; pick(box, face); const inBox = s0 > .10 && s0 < .56; vis(th, inBox ? 1 : 0); vis(lip, inBox && lid === 10 ? 1 : 0);
    if (inBox) { // 截圖：先縮成左下角那張小圖，再飛進盒子
      const q = 340 / 100, k = s.k1, bx = s.b1[0], by = s.b1[1] - up(1.15) * k, p0 = [s.ph[0] - .22 * k - bx, s.ph[1] - .78 * k - by], p1 = [-.06 * k, -(1.50 * C12 - up(1.15)) * k - .34 * k], p2 = [-.06 * k, .16 * k], ar = Math.sin(dr * Math.PI) * .55 * k; const X = mix(p0[0], p1[0], dr), Yy = mix(mix(p0[1], p1[1], dr) - ar, p2[1], dn * dn), sc = mix(1.55, 1, pop) * mix(1, .92, dr); th.style.width = .62 * k + 'px'; th.style.transform = `translate(-50%,-50%) translate3d(${X.toFixed(1)}px,${Yy.toFixed(1)}px,0) rotate(${(dr * 10 - dn * 6 + sway).toFixed(2)}deg) scale(${sc.toFixed(3)})`; th.style.opacity = ss(.10, .13, s0); }
    { const f = ss(.085, .11, s0) * (1 - ss(.12, .19, s0)); flash.style.opacity = f; flash.style.visibility = f > .01 ? 'visible' : 'hidden'; if (f > .01) { flash.style.width = 1.2 * s.k1 + 'px'; flash.style.height = 2.52 * s.k1 + 'px'; flash.style.transform = `translate(-50%,-50%) translate3d(${s.ph[0]}px,${Y(0) + s.ph[1] - 1.33 * s.k1}px,0)`; } }
  }
  return { size, frame, el: L, get G() { return y0g; } };
}
