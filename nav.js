// 往下捲收起選單、往上捲再出來；用鍵盤選到選單時一定看得到
(() => {
  const n = document.querySelector('.nav'); let y = scrollY; const top = () => n.classList.toggle('at0', scrollY < 12); top(); addEventListener('scroll', top, {passive:true});
  addEventListener('scroll', () => { const t = Math.max(0, scrollY), d = t - y; if (Math.abs(d) < 6) return; n.classList.toggle('up', d > 0 && t > 160); y = t; }, {passive:true});
  n.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) n.classList.remove('up'); });
})();
