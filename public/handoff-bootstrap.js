// Parser-blocking local script: show the landing frame before the app loads.
(() => {
  try {
    if (!new URLSearchParams(location.search).has('signin')) return;
    const raw = sessionStorage.getItem('mega:landing-handoff');
    if (!raw || raw.length > 200000) return;
    const f = JSON.parse(raw), now = Date.now();
    if (!f || f.v !== 1 || !Number.isFinite(f.t) || now < f.t || now-f.t > 120000 ||
        !Number.isInteger(f.w) || !Number.isInteger(f.h) || f.w <= 0 || f.h <= 0 || f.w > 2048 || f.h > 2048 ||
        typeof f.jpeg !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.jpeg)) return;
    const img = document.createElement('img');
    img.id = 'handoff-bootstrap'; img.alt = ''; img.src = f.jpeg;
    img.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:999;pointer-events:none';
    document.body.append(img);
    setTimeout(() => { img.remove(); try { sessionStorage.removeItem('mega:landing-handoff'); } catch {} }, 4000);
  } catch {}
})();
