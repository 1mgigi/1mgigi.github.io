document.querySelectorAll('[data-n]').forEach(m => { m.src = window.U(m.dataset.n); });

// 水鑽：三種亮法慢慢輪流，再加幾顆偶爾閃一下
{ const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; const G = JSON.parse(document.getElementById('gp').textContent), g = document.querySelector('.gems'), im = [...g.children].map(i => [...i.querySelectorAll('img')]), stars = [];
  [...g.children].forEach((i, c) => { for (let k = 0; k < 3; k++) { const p = G[c][(k * 37 + c * 13 + 5) % G[c].length], b = document.createElement('b'); b.style.left = p[0] + '%'; b.style.top = p[1] + '%'; i.append(b); stars.push([b, c * 1.7 + k * 2.3, 3.6 + (k + c) % 3]); } });
  const rowsEl = [...document.querySelectorAll('.row')];
  window.TICK = (y, t) => { const r = g.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { const q = calm ? 0 : t * .35 + y * .0035; im.forEach((m, c) => { m[1].style.opacity = Math.max(0, Math.sin(q + c * .6)).toFixed(3); m[2].style.opacity = Math.max(0, Math.sin(q + c * .6 + Math.PI)).toFixed(3); }); for (const [b, o, d] of stars) { const v = ((t + o) % d) / .7; b.style.opacity = !calm && v < 1 ? Math.sin(v * Math.PI).toFixed(3) : 0; b.style.scale = (.6 + .6 * Math.sin(Math.min(1, v) * Math.PI)).toFixed(3); } }
    rowsEl.forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) e.style.setProperty('--gx', (((i ? -1 : 1) * r.top * .55 + t * 14) % 6000).toFixed(1) + 'px'); }); }; }
