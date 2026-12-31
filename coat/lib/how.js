import { DEFS, WH_IN, WH, ST_IN, ST, PLANE, TOW, USA, TWN, BOX, PARCEL } from './art.js';
// 怎麼買：平面插圖和去背圖一層一層疊，跟著捲動演。單位 u＝模型的 1 單位，k＝每單位幾 px
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, eo = x => 1 - (1 - cl(x)) ** 3, io = x => { x = cl(x); return x < .5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2; };
const C12 = Math.cos(12 * Math.PI / 180), S12 = Math.sin(12 * Math.PI / 180), S58 = Math.sin(58 * Math.PI / 180);
// 每張圖的寬高（單位）和鏡頭看的點
const I = { box: [3, 3.4], wh: [4.6, 4], st: [4.5, 3.6], plane: [4.3, 5.6], us: [2.9, 2], tw: [1.4, 2.1], zip: [1.9, 8.2] };
export const START = .6; // 第一步從 .6 開始算，後面倉庫、飛機、門市的時間點都不用動
export async function makeHow(stage, url) {
  const L = document.createElement('div'); L.className = 'how'; L.setAttribute('aria-hidden', 'true'); stage.prepend(L);
  // 由後往前
  const div = (h, cls = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = h; L.append(d); return d; };
  L.insertAdjacentHTML('beforeend', DEFS);
  const zc = document.createElement('canvas'); L.append(zc); const us = div(USA, 'pt ' + (globalThis.MAPV || 'a')), tw = div(TWN, 'pt ' + (globalThis.MAPV || 'a')), whI = div(WH_IN), slotW = document.createElement('div'); L.append(slotW);
  const whF = div(WH), stI = div(ST_IN), stF = div(ST), dW = [...whF.querySelectorAll('.dr')], dS = [...stF.querySelectorAll('.dr')];
  // 盒子：裡面、背心、內衣、前面、蓋子、珍珠和吊牌都在同一張平面圖裡
  const box = div(BOX, 'bx'), part = Object.fromEntries(['sd', 't', 'b', 'l', 'ls', 'pc', 'p', 'g'].map(n => [n, box.querySelector('.b-' + n)]));
  const plane = div(PLANE + TOW + PARCEL, 'pl'), tow = [plane.children[1], plane.children[2]];
  const zips = [0, 1, 2, 3, 4, 5].map(i => { const m = new Image(); m.src = url('zip_' + i); return m; });
  await Promise.all(zips.map(m => m.decode().catch(() => { })));
  let W = 0, H = 0, wide = false, S = {}, dpr = 1, last = {};
  const px = (e, w, h, k) => { e.style.width = w * k + 'px'; e.style.height = h * k + 'px'; };
  function size(w, h) {
    W = w; H = h; wide = w / h > .95; dpr = Math.min(devicePixelRatio || 1, 2.5);
    const cx = wide ? W * .655 : W / 2, top = wide ? 84 : Math.max(200, H * .25), bot = H - 52 - (wide ? 26 : 14), AH = bot - top, AW = wide ? W * .60 : W - 20;
    const s = S = { cx, top, bot };
    // 1、2 盒子
    s.k1 = Math.min(AW / 3.45, AH / 3.2, 190); s.b1 = [cx + .2 * s.k1, wide ? bot - Math.max(.3 * s.k1, (AH - 2.6 * s.k1) / 2) : bot - Math.max(.3 * s.k1, (AH - 2.9 * s.k1) * .55)];
    // 3 倉庫、5 門市
    s.k3 = Math.min(AW / 4.1, AH / 3.75); s.w3 = [cx, wide ? bot - .5 * s.k3 : (top + bot) / 2 + 1.55 * s.k3]; s.k5 = Math.min(AW / 3.95, AH / 3.3); s.w5 = [cx, wide ? bot - .55 * s.k5 : (top + bot) / 2 + 1.15 * s.k5];
    // 4 航線
    s.kz = Math.max(wide ? 104 : 112, H / 7.4); s.kp = Math.min(AW / 4.0, wide ? H / 6.6 : 150); s.ys = H * (wide ? .56 : .60); s.F = H * 2.6; s.P3 = H * 1.02; s.P5 = s.P3 + s.F; s.kn = Math.min(wide ? 130 : 999, (W / 2 - .72 * s.kz) / (wide ? 2 : 2.62));
    px(whI, ...I.wh, s.k3); px(whF, ...I.wh, s.k3); px(stI, ...I.st, s.k5); px(stF, ...I.st, s.k5); px(plane, ...I.plane, s.kp); px(us, ...I.us, s.kn); px(tw, ...I.tw, s.kn * 1.25); px(box, ...I.box, s.k1);
    zc.style.width = W + 'px'; zc.style.height = H + 'px'; zc.width = 4 * s.kz * dpr; zc.height = H * dpr; zc.style.width = 4 * s.kz + 'px'; last = {};
  }
  const put = (e, x, y, z = 1, r = 0, o = 1) => { const key = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-50%) rotate(${r.toFixed(2)}deg) scale(${z.toFixed(4)})`; if (e.t !== key) { e.t = key; e.style.transform = key; } vis(e, o); }, vis = (e, o) => { o = +(+o).toFixed(3); if (e.o !== o) { e.o = o; e.style.opacity = o; e.style.visibility = o < .01 ? 'hidden' : 'visible'; } };
  const slide = (g, v) => { v = +v.toFixed(1); if (g.v === v) return; g.v = v; g.forEach(d => { d.style.transform = `translateX(${d.dataset.d * v}px)`; }); };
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
  let y0g = 0, t1 = -1, drew = '';
  // 丟進盒子：q 是秒。背心先、內衣後，從右上拋進來，落下時盒子輕輕沉一下；c 是蓋上蓋子（0～1），e 是珍珠和吊牌
  const toss = (q, a, x0, y0, x1, y1, r0, r1, hgt) => { const p = cl((q - a) / .7), z = Math.max(0, q - a - .7), b = p < 1 ? 0 : -Math.sin(z * 15) * 5 * Math.exp(-z * 8); return [`translate(${mix(x0, x1, p).toFixed(1)} ${(mix(y0, y1, p) - 4 * hgt * p * (1 - p) + b).toFixed(1)}) rotate(${mix(r0, r1, eo(p)).toFixed(1)})`, ss(0, .12, p)]; }, dip = (q, a) => { const z = q - a - .7; return z > 0 ? Math.sin(Math.min(z * 11, Math.PI)) : 0; };
  function pack(q, c, e, air) {
    const key = [q, c, e, air].map(v => v.toFixed(3)).join(); if (key === drew) return; drew = key; const T = (n, v) => part[n].setAttribute('transform', v), O = (n, v) => { part[n].style.opacity = v.toFixed(3); part[n].style.visibility = v < .01 ? 'hidden' : 'visible'; };
    const sink = ss(.55, .9, c) * 46, a = toss(q, .1, 380, -20, 114, 170 + sink, 70, -9, 150), b = toss(q, .72, 390, 10, 176, 162 + sink, -80, 10, 160), hide = c >= 1 ? 0 : 1; T('t', a[0]); T('b', b[0]); O('t', a[1] * hide); O('b', b[1] * hide);
    // 蓋子靠在盒子左邊，抬起來、轉正、蓋下去
    const m = io(c), up = Math.sin(m * Math.PI) * 74; T('l', `translate(${mix(-136, 0, io(c * 1.12)).toFixed(1)} ${(mix(16, 0, m) - up).toFixed(1)}) rotate(${mix(-76, 0, io(c * 1.12)).toFixed(1)} 150 172)`); O('ls', ss(.9, 1, c));
    part.pc.setAttribute('height', (io(e / .7) * 160).toFixed(1)); O('p', e > 0 ? 1 : 0); O('g', ss(.45, .7, e)); T('g', `rotate(${((1 - eo((e - .45) / .55)) * -16).toFixed(2)} 104 214)`); O('sd', 1 - air);
  }
  function frame(s0, t, ey = 0, px0 = 0, near) { // near：這一段離釘住還差幾個畫面高；沒給就只跟著捲動
    const s = S; if (!W) return; const go2 = io((s0 - 1.80) / .38), fly = cl((s0 - 2.86) / 1.80), go4 = mix(ss(0, 1, fly), fly, .45); const G = s.P3 * go2 + s.F * go4, Y = p => p - G + ey; y0g = -G + ey;
    // 1、2 ------------------------------------------------ 丟進盒子、蓋起來。到了就自己丟一次，捲得快就跟著捲動走完
    if (near === undefined || near < -.9) t1 = -1; else if (t1 < 0 && near > -.14) t1 = t; const q = Math.max(t1 < 0 ? 0 : Math.min(2.2, t - t1), cl((s0 - .66) / .40) * 2.2); let y;
    // 3 ------------------------------------------------ 倉庫
    y = Y(s.P3); const w3y = y + s.w3[1], o3 = seen(w3y - 1.4 * s.k3, 2 * s.k3), door = ss(2.00, 2.22, s0) * (1 - ss(2.54, 2.74, s0)); vis(whI, o3); vis(whF, o3); if (o3) { const yy = w3y - 1.28 * s.k3; put(whI, s.w3[0], yy); put(whF, s.w3[0], yy); slide(dW, door * 82); }
    // 5 ------------------------------------------------ 門市
    y = Y(s.P5); const w5y = y + s.w5[1], o5 = seen(w5y - 1.2 * s.k5, 2 * s.k5), d5 = ss(5.06, 5.34, s0); vis(stI, o5); vis(stF, o5); if (o5) { const yy = w5y - 1.08 * s.k5; put(stI, s.w5[0], yy); put(stF, s.w5[0], yy); slide(dS, d5 * 62); }
    // 4 ------------------------------------------------ 航線：倉庫門口到門市門口
    const inn = eo((s0 - 2.80) / .42), out = ss(4.50, 4.78, s0) ** 1.5, free = ss(4.44, 4.52, s0), pY = mix(-3.2 * s.kp, s.ys, inn) + out * (H + 3.4 * s.kp - s.ys) + Math.sin(t * 1.2) * 3, oP = s0 > 2.78 && s0 < 4.79; vis(plane, oP); if (oP) put(plane, s.cx + Math.sin(t * .7) * 3 + px0 * 6, pY, 1 + .06 * out, Math.sin(t * .6) * 1.1 * (1 - free)); if (oP) { tow.forEach(e => vis(e, 1 - ss(.4, 1, free))); }
    const z0 = w3y - .02 * s.k3, z1 = w5y - 2.0 * s.k5, oz = z0 < H && z1 > 0; vis(zc, oz); if (oz) { zc.t0 = `translate3d(${(s.cx - 2 * s.kz).toFixed(1)}px,0,0)`; zc.style.transform = zc.t0; zipper(oP || s0 > 4 ? pY + .30 * s.kp : -s.kz, z0, z1); }
    { const uy = w3y + .95 * s.kn + (wide ? 130 : 46), x = s.cx - (.72 * s.kz + (wide ? 1.7 : 1.24) * s.kn), o = seen(uy, s.kn); put(us, x, uy, 1, 0, o ? cl((H - 52 - uy - .72 * s.kn) / 26) : 0); const k = s.kn * 1.25, ty = w5y - 2.75 * s.k5 - (wide ? 2.1 : 1.0) * k, x2 = s.cx + (.72 * s.kz + (wide ? 1.0 : .72) * k), o2 = seen(ty, k); put(tw, x2, ty, 1, 0, o2 ? cl((H - 52 - ty - .85 * k) / 26) : 0); }
    // 包裹：一路同一個 ------------------------------------
    const B = (x, gy, k, r = 0, o = 1) => put(box, x, gy - up(1.15) * k, k / s.k1, r, o); let air = 0, front = 1;
    if (s0 < 1.8) { const d = Math.max(dip(q, .1), dip(q, .72)) * .02 * s.k1; B(s.b1[0], s.b1[1] + d + ey, s.k1); }
    else if (s0 < 2.78) { const m = go2, e = io((s0 - 2.24) / .30), kf = s.k3 * .62, ki = s.k3 * .44; B(mix(s.b1[0], s.cx, m), mix(mix(s.b1[1], w3y + .55 * s.k3, m), w3y - .30 * s.k3, e) - Math.sin(m * Math.PI) * 46 - Math.sin(e * Math.PI) * .16 * s.k3, mix(mix(s.k1, kf, m), ki, e), Math.sin(m * Math.PI) * 5); air = Math.max(Math.sin(m * Math.PI), Math.sin(e * Math.PI)); front = e < .62; }
    else if (s0 < 4.44) B(0, 0, 1, 0, 0);
    else { const m = io((s0 - 4.50) / .46), kf = s.k5 * .66, k0 = s.kp * .60, gy = w5y + (wide ? .42 : .62) * s.k5, by = s.ys - 1.95 * s.kp + .49 * k0; B(s.cx, mix(by, gy, m) + Math.sin(t * 1.2) * 3 * (1 - m), mix(k0, kf, m), Math.sin(m * Math.PI) * 5, ss(.1, .7, free)); air = 1 - ss(.9, 1, m); }
    if (box.fr !== front) { box.fr = front; front ? L.insertBefore(box, plane) : slotW.append(box); }
    pack(q, cl((s0 - 1.10) / .26), cl((s0 - 1.34) / .22), air);
  }
  return { size, frame, el: L, get G() { return y0g; } };
}
