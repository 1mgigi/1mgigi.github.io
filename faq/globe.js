// 飛行地球：官網查進度和後台首頁共用。包裹沿弧線從美國飛到台灣，位置照訂單狀態推估，不是即時定位
// makeGlobe(放地球的 div, {parcels:[{f:0～1 飛到哪, n:件數, t:名稱}], at:(寬,高)=>[圓心x,圓心y,半徑], fly:要不要播起飛, pick:點到第幾個時呼叫})
// land：飛完之後拉近到台灣的地圖（taiwan.js 的 twLand），只有官網「已寄出」用；fast：飛快一點
// 陸地圖 earth.webp 來自 Natural Earth（公有領域），經 world-atlas（ISC）整理
window.makeGlobe = (box, opt) => {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, D = Math.PI / 180, US = [-98, 39], TW = [121, 23.7], NS = document.createElement('canvas'), top = document.createElement('canvas'), g = top.getContext('2d');
  const src = opt.earth || '/faq/earth.webp', P = opt.parcels, at = opt.at || ((w, h) => [w / 2, h * .54, Math.min(w, h) * .43]);
  for (const c of [NS, top]) { c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; box.append(c); }
  const xyz = ([lo, la], r = 1) => [r * Math.cos(la * D) * Math.sin(lo * D), r * Math.sin(la * D), r * Math.cos(la * D) * Math.cos(lo * D)];
  // 大圓航線，中間飛高一點
  const A = xyz(US), B = xyz(TW), om = Math.acos(A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
  const way = f => { const p = Math.sin((1 - f) * om) / Math.sin(om), q = Math.sin(f * om) / Math.sin(om), h = 1 + .2 * Math.sin(Math.PI * f); return [0, 1, 2].map(i => (A[i] * p + B[i] * q) * h); };
  const lonOf = f => { const p = way(f); let l = Math.atan2(p[0], p[2]) / D; return l > 0 ? l - 360 : l; };
  let W = 0, H = 0, cx = 0, cy = 0, R = 1, dpr = 1, lon = -170, lat = 20, off = 0, voff = 0, drag = null, on = false, raf = 0, last = 0, T = 0, fly = calm || !opt.fly ? 1 : 0, gl = null, ok = false, flat = false, sel = -1, hits = [], z = 0, lk = 0, base = [0, 0, 1];
  const land = opt.land; if (land && calm) z = lk = 1;
  const view = p => { const a = lon * D, b = lat * D, x = p[0] * Math.cos(a) - p[2] * Math.sin(a), z = p[0] * Math.sin(a) + p[2] * Math.cos(a), y = p[1] * Math.cos(b) - z * Math.sin(b), w = p[1] * Math.sin(b) + z * Math.cos(b); return [cx + x * R, cy - y * R, w, x * x + y * y]; };
  const seen = v => v[2] > 0 || v[3] > 1;

  // 地球本體：珍珠光澤的薄荷色球，陸地微微浮起
  const initGL = im => {
    gl = NS.getContext('webgl', {alpha:true, premultipliedAlpha:true, antialias:false, powerPreference:'low-power'}); if (!gl) return;
    const Q = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(Q, x); };
    sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}');
    sh(gl.FRAGMENT_SHADER, `precision highp float;uniform sampler2D m;uniform vec3 c;uniform vec2 r;uniform float h;
vec2 ll(vec3 p){float b=r.y,z=p.y*sin(b)*-1.+p.z*cos(b),y=p.y*cos(b)+p.z*sin(b);return vec2(fract((atan(p.x,z)+r.x)/6.2831853+.5),.5-asin(clamp(y,-1.,1.))/3.14159265);}
vec3 sph(vec2 q){return vec3(q,sqrt(max(0.,1.-dot(q,q))));}
void main(){vec2 q=vec2(gl_FragCoord.x-c.x,gl_FragCoord.y-(h-c.y))/c.z;float d=length(q),px=1./c.z;
float halo=smoothstep(1.16,.98,d)*.5;vec4 bg=vec4(vec3(1.)*halo,halo);
if(d>1.+px){gl_FragColor=bg;return;}
vec2 s=q*min(1.,.9995/max(d,1e-4));vec3 p=sph(s);vec4 t=texture2D(m,ll(p));
float e=1.8*px+.004;vec2 k=s*.985;float hx=texture2D(m,ll(sph(k+vec2(e,0.)))).r-texture2D(m,ll(sph(k-vec2(e,0.)))).r,hy=texture2D(m,ll(sph(k+vec2(0.,e)))).r-texture2D(m,ll(sph(k-vec2(0.,e)))).r;
vec3 n=normalize(p-vec3(hx,hy,0.)*.42*p.z),L=normalize(vec3(-.5,.72,.62));float f=max(0.,dot(n,L)),land=smoothstep(.32,.62,t.r);
vec3 sea=mix(vec3(.42,.68,.65),vec3(.70,.88,.85),smoothstep(-.05,.95,f));sea*=1.-.16*t.g*(1.-land);
vec3 soil=mix(vec3(.62,.80,.77),vec3(.985,1.,.99),smoothstep(-.1,.8,f));vec3 col=mix(sea,soil,land);
float band=dot(p,normalize(vec3(.62,.35,.5)));col=mix(col,vec3(.97,.87,.94),.30*smoothstep(.12,0.,abs(band-.80)));col=mix(col,vec3(.82,.89,1.),.34*smoothstep(.13,0.,abs(band-.66)));
vec3 hv=normalize(L+vec3(0.,0.,1.));col+=pow(max(0.,dot(n,hv)),64.)*.16;
float rim=pow(1.-p.z,3.);col=mix(col,vec3(.94,1.,.985),rim*.7);
float a=smoothstep(1.+px,1.-px,d);gl_FragColor=mix(bg,vec4(col,1.),a);}`);
    gl.bindAttribLocation(Q, 0, 'a'); gl.linkProgram(Q); if (!gl.getProgramParameter(Q, gl.LINK_STATUS)) { gl = null; return; } gl.useProgram(Q);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.u = ['c', 'r', 'h'].map(n => gl.getUniformLocation(Q, n)); ok = true;
  };
  const ball = () => { if (ok) { gl.viewport(0, 0, NS.width, NS.height); gl.uniform3f(gl.u[0], cx * dpr, cy * dpr, R * dpr); gl.uniform2f(gl.u[1], lon * D, lat * D); gl.uniform1f(gl.u[2], NS.height); gl.drawArrays(gl.TRIANGLES, 0, 3); } };

  const dot = (v, r, c) => { g.beginPath(); g.arc(v[0], v[1], r, 0, 7); g.fillStyle = c; g.fill(); };
  const line = (a, b, w, c, dash) => { const N = 48; g.beginPath(); let pen = false; for (let i = 0; i <= N; i++) { const v = view(way(a + (b - a) * i / N)); if (!seen(v)) { pen = false; continue; } pen ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]); pen = true; } g.setLineDash(dash || []); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); g.setLineDash([]); };
  // 小包裹：白盒子、薄荷色緞帶
  const crate = (x, y, s, tilt) => {
    g.save(); g.translate(x, y); g.rotate(tilt); const h = s * .5, k = s * .87, f = (p, c) => { g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fillStyle = c; g.fill(); }; g.lineJoin = 'round';
    f([[0, -s], [k, -h], [k, h], [0, s], [-k, h], [-k, -h]], '#fff'); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
    f([[0, -s], [k, -h], [0, 0], [-k, -h]], '#ffffff'); f([[-k, -h], [0, 0], [0, s], [-k, h]], '#dcefec'); f([[k, -h], [0, 0], [0, s], [k, h]], '#b9dcd7');
    f([[-k * .62, -h * 1.38], [-k * .38, -h * 1.62], [k * .62, -h * .62], [k * .38, -h * .38]], '#4f9f96'); f([[k * .38, -h * .38], [k * .62, -h * .62], [k * .62, h * 1.38], [k * .38, h * 1.62]], '#3d8a81'); f([[k * .62, -h * 1.38], [k * .38, -h * 1.62], [-k * .62, -h * .62], [-k * .38, -h * .38]], '#4f9f96'); f([[-k * .38, -h * .38], [-k * .62, -h * .62], [-k * .62, h * 1.38], [-k * .38, h * 1.62]], '#69b3aa');
    g.restore();
  };
  const word = (t, x, y, a, fs) => { g.font = `600 ${fs || 12.5}px ` + getComputedStyle(box).fontFamily; g.textAlign = a || 'center'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = '#ffffffd9'; g.strokeText(t, x, y); g.fillStyle = '#0f211e'; g.fillText(t, x, y); };
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const far = Math.max(0, ...P.map(p => p.f));

  // 拉近到台灣：地球一路放大，海慢慢淡掉，換成縣市地圖
  const dive = () => {
    const [l, b, r, t] = land.box, cl = (l + r) / 2 - 360, cb = (b + t) / 2, x0 = 26, y0 = 40, y1 = opt.pad || 20, w = W - x0 * 2, h = H - y0 - y1, Rf = Math.min(w / ((r - l) * D * Math.cos(cb * D)), h / ((t - b) * D), 5200);
    const e = z < .5 ? 2 * z * z : 1 - Math.pow(-2 * z + 2, 2) / 2, m = Rf / base[2], q = Math.pow(m, e), p = (1 - 1 / q) / (1 - 1 / m), s = v => Math.max(0, Math.min(1, v));
    R = base[2] * q; cx = base[0] + (W / 2 - base[0]) * p; cy = base[1] + (y0 + h / 2 - base[1]) * p; const l0 = lon; lon = l0 + (cl - l0) * p; lat = 20 + (cb - 20) * p;
    NS.style.opacity = 1 - s((z - .42) / .3); NS.style.webkitMaskImage = NS.style.maskImage = z > 0 ? `radial-gradient(closest-side,#000 ${100 - 45 * s(z * 3)}%,transparent)` : ''; if (z < .75) ball();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const a = s((z - .36) / .3), xy = c => view(xyz(c)), f = s((z - .3) / .6), tw = [TW[0] + (land.start[0] - TW[0]) * f, TW[1] + (land.start[1] - TW[1]) * f];
    if (a > 0) land.draw(g, {xy, a, k:lk, t:T, calm, crate:z < 1 ? () => {} : crate, word});
    if (z < .2) { g.globalAlpha = 1 - z / .2; line(0, 1, 5, '#ffffff8c'); line(0, 1, 2, '#0f211e'); const u = xy(US), w = xy(TW); dot(u, 3.4, '#0f211e'); word('美國', u[0] + 2, u[1] + 17); word('台灣', w[0], w[1] + 18); g.globalAlpha = 1; }
    if (z < 1) { const v = xy(tw); g.globalAlpha = 1 - a; dot(v, 4.2, '#fff'); dot(v, 2.9, '#0f211e'); g.globalAlpha = 1; crate(v[0], v[1] - 15.5 - .5 * a, 12 + a, 0); }
  };
  function draw() {
    if (land) { [cx, cy, R] = base; lat = 20; if (z > 0) { lon = -172; return dive(); } }
    const k = ease(fly), mid = -172; lon = (fly < 1 ? -112 + (mid + 112) * k : mid) + off + (calm ? 0 : Math.sin(T * .35) * 3.2 * Math.max(0, Math.min(1, (T - 3) / 3)));
    ball(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (flat) { const s = g.createRadialGradient(cx - R * .35, cy - R * .5, R * .1, cx, cy, R); s.addColorStop(0, '#d8f1ed'); s.addColorStop(1, '#6fb0a8'); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fillStyle = s; g.fill(); }   // 不支援 3D 的瀏覽器：簡單的圓
    const now = far * k; line(now, 1, 1.6, '#0f211e80', [1.5, 5.5]); if (now > .004) { line(0, now, 5, '#ffffff8c'); line(0, now, 2, '#0f211e'); }
    const u = view(xyz(US)), w = view(xyz(TW)), pl = calm ? .4 : (T % 2.4) / 2.4;
    if (seen(u)) { dot(u, 3.4, '#0f211e'); if (opt.names !== false) word('美國', u[0] + 2, u[1] + 17); }
    if (seen(w)) { g.beginPath(); g.arc(w[0], w[1], 4 + 13 * pl, 0, 7); g.strokeStyle = 'rgba(15,33,30,' + .55 * (1 - pl) + ')'; g.lineWidth = 1.6; g.stroke(); dot(w, 4.2, '#fff'); dot(w, 2.9, '#0f211e'); if (opt.names !== false) word('台灣', w[0], w[1] + 18); }
    // 還沒飛的那一段，有一點光往台灣跑
    if (!calm && fly === 1 && far < .97) { const f = far + (1 - far) * ((T * .32) % 1), v = view(way(f)); if (seen(v)) { dot(v, 5, '#ffffff80'); dot(v, 2.3, '#fff'); } }
    hits = P.map((p, i) => {
      const f = p.f * k, v = view(way(f)), v2 = view(way(Math.min(1, f + .02))), tilt = Math.max(-.35, Math.min(.35, Math.atan2(v2[1] - v[1], v[0] - v2[0]) * -.45)) + (calm ? 0 : Math.sin(T * 1.7 + i) * .05); if (!seen(v)) return null;
      const s = (opt.size || 12) * (sel === i ? 1.22 : 1), y = v[1] - 9 - s * .5 + (calm ? 0 : Math.sin(T * 2.1 + i * 1.7) * 1.8);
      g.beginPath(); g.ellipse(v[0], v[1] + 3, s * .75, s * .24, 0, 0, 7); g.fillStyle = '#0f211e30'; g.fill(); crate(v[0], y, s, tilt);
      if (p.n > 0) { const t = String(p.n), x = v[0] + s * .95, z = y - s * .95; g.font = '700 11.5px ' + getComputedStyle(box).fontFamily; const q = Math.max(18, g.measureText(t).width + 10); g.beginPath(); g.roundRect(x - q / 2, z - 9, q, 18, 9); g.fillStyle = p.c || '#0f211e'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(t, x, z + 4); }
      return [v[0], y];
    });
  }
  const fit = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1); for (const c of [NS, top]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } base = [cx, cy, R] = at(W, H); draw(); };
  const tick = t => { raf = 0; if (!box.isConnected) { ro.disconnect(); io.disconnect(); if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext(); return; } const d = Math.min(.05, (t - last) / 1000 || .016); last = t; T += d; if (fly < 1 && (ok || flat)) fly = Math.min(1, fly + d / (opt.fast ? 2 : 1.1 + 1.6 * far)); else if (land && fly === 1 && (ok || flat)) { if (z < 1) z = Math.min(1, z + d / 1.7); else if (lk < 1) lk = Math.min(1, lk + d / land.secs); } if (!drag) { voff += (-off * 9 - voff * 4.2) * d; off += voff * d; } draw(); if (on && !calm) raf = requestAnimationFrame(tick); };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const ro = new ResizeObserver(fit), io = new IntersectionObserver(e => { on = e[e.length - 1].isIntersecting; if (on) go(); }, {threshold:.25});
  const im = new Image(); im.onload = () => { initGL(im); flat = !ok; if (W) draw(); }; im.src = src; ro.observe(box); io.observe(box);
  NS.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; flat = true; NS.style.display = 'none'; });

  // 左右撥動，放開會彈回來；點包裹
  top.style.touchAction = land ? 'auto' : 'pan-y'; if (!land) top.style.cursor = 'grab';
  top.addEventListener('pointerdown', e => { if (land) return; drag = {x:e.clientX, o:off, m:0, t:e.timeStamp, l:e.clientX}; top.setPointerCapture(e.pointerId); });
  top.addEventListener('pointermove', e => { const r = top.getBoundingClientRect(); if (!drag) { if (opt.pick) top.style.cursor = near(e.clientX - r.left, e.clientY - r.top) < 0 ? 'grab' : 'pointer'; return; } const dx = e.clientX - drag.x; drag.m = Math.max(drag.m, Math.abs(dx)); off = Math.max(-75, Math.min(75, drag.o - dx / R / D * .8)); voff = -(e.clientX - drag.l) / Math.max(1, e.timeStamp - drag.t) * 1000 / R / D * .5; drag.l = e.clientX; drag.t = e.timeStamp; if (calm) draw(); });
  const near = (x, y) => { let b = -1, m = 30; hits.forEach((h, i) => { if (h) { const d = Math.hypot(h[0] - x, h[1] - y); if (d < m) { m = d; b = i; } } }); return b; };
  const up = e => { if (!drag) return; const d = drag; drag = null; if (calm) { off = 0; draw(); } if (e.type === 'pointerup' && d.m < 6 && opt.pick) { const r = top.getBoundingClientRect(), i = near(e.clientX - r.left, e.clientY - r.top); if (i >= 0) api.select(i); } };
  top.addEventListener('pointerup', up); top.addEventListener('pointercancel', up);
  const api = {pos:i => { const r = top.getBoundingClientRect(); return hits[i] && [r.left + hits[i][0], r.top + hits[i][1]]; }, select:i => { sel = i; if (opt.pick) opt.pick(i); draw(); }, mark:i => { sel = i; draw(); }, redraw:fit};
  return api;
};
