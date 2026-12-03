// Concept F, "Dossier": no WebGL. A dark drawing sheet: navy-graphite paper
// with grain, a sheet border with zone references, the iris bore drawn as line
// work (bronze ring, chrome blades as outlines), a warm light pool, and a slow
// light sweep in full motion. Static in calm mode. Canvas-2D only.
import { ringPixels, centreShift } from './scene/compose.js';

export function createDossier(canvas, { animate }) {
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, raf = 0, t0 = performance.now(), running = false, grain;

  function makeGrain() {
    const g = document.createElement('canvas');
    g.width = g.height = 256;
    const c = g.getContext('2d');
    const img = c.createImageData(256, 256);
    let s = 91;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const v = s >>> 24;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 14;
    }
    c.putImageData(img, 0, 0);
    return ctx.createPattern(g, 'repeat');
  }

  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth || innerWidth; h = canvas.clientHeight || innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    grain = makeGrain();
    draw(animate ? (performance.now() - t0) / 1000 : 2.4);
  }

  function blade(cx, cy, r, a, open) {
    // Blade outline: arc from the pivot sweeping inward by the aperture.
    const pivot = [cx + Math.cos(a) * r * .77, cy + Math.sin(a) * r * .77];
    const tipA = a + 2.4 - open * .9;
    const tip = [cx + Math.cos(tipA) * r * (.32 + open * .35), cy + Math.sin(tipA) * r * (.32 + open * .35)];
    ctx.beginPath();
    ctx.moveTo(...pivot);
    ctx.quadraticCurveTo(cx + Math.cos(a + 1.2) * r * .95, cy + Math.sin(a + 1.2) * r * .95, ...tip);
    ctx.quadraticCurveTo(cx + Math.cos(a + .9) * r * .45, cy + Math.sin(a + .9) * r * .45, ...pivot);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(...pivot, 2.2, 0, Math.PI * 2); ctx.stroke();
  }

  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bg = ctx.createRadialGradient(w * .5, h * .48, 0, w * .5, h * .5, Math.max(w, h) * .75);
    bg.addColorStop(0, '#121a26'); bg.addColorStop(.55, '#0a0f17'); bg.addColorStop(1, '#05070b');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // Warm pool low left (the key light seen on paper)
    const warm = ctx.createRadialGradient(w * .18, h * .86, 0, w * .18, h * .86, Math.max(w, h) * .55);
    warm.addColorStop(0, 'rgba(201,140,70,.16)'); warm.addColorStop(1, 'rgba(201,140,70,0)');
    ctx.fillStyle = warm; ctx.fillRect(0, 0, w, h);
    // Grid
    ctx.lineWidth = 1;
    for (const [step, alpha] of [[24, .05], [120, .10]]) {
      ctx.strokeStyle = `rgba(116,216,255,${alpha})`;
      ctx.beginPath();
      for (let x = (w / 2) % step; x < w; x += step) { ctx.moveTo(Math.round(x) + .5, 0); ctx.lineTo(Math.round(x) + .5, h); }
      for (let y = (h / 2) % step; y < h; y += step) { ctx.moveTo(0, Math.round(y) + .5); ctx.lineTo(w, Math.round(y) + .5); }
      ctx.stroke();
    }
    // Sheet border with zone letters
    const m = Math.max(12, Math.min(w, h) * .025);
    ctx.strokeStyle = 'rgba(231,200,143,.42)';
    ctx.strokeRect(m + .5, m + .5, w - 2 * m, h - 2 * m);
    ctx.strokeStyle = 'rgba(231,200,143,.22)';
    ctx.strokeRect(m + 8.5, m + 8.5, w - 2 * m - 16, h - 2 * m - 16);
    if (w > 700) {
      ctx.fillStyle = 'rgba(231,200,143,.55)';
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      const cols = 8, rows = 6;
      for (let i = 0; i < cols; i++) {
        const x = m + (i + .5) * (w - 2 * m) / cols;
        ctx.fillText(String(i + 1), x, h - m - 16);
      }
      for (let j = 0; j < rows; j++) {
        const y = m + (j + .5) * (h - 2 * m) / rows;
        ctx.fillText('ABCDEF'[j], m + 4 + 4, y + 4);
      }
    }
    // Iris bore as line work
    const cx = w / 2, cy = h / 2 + centreShift(w, h) * h, r = ringPixels(w, h);
    const k = animate ? Math.min(1, t / 1.6) : 1;
    ctx.save();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(214,160,92,.55)';
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    ctx.strokeStyle = 'rgba(214,160,92,.30)';
    ctx.beginPath(); ctx.arc(cx, cy, r * .86, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r * 1.62, 0, Math.PI * 2 * k); ctx.stroke();
    ctx.strokeStyle = 'rgba(190,210,232,.30)';
    for (let i = 0; i < 12 * k; i++) blade(cx, cy, r * .93, i / 12 * Math.PI * 2, .86);
    // Bezel graduations
    ctx.strokeStyle = 'rgba(214,160,92,.35)';
    ctx.beginPath();
    for (let i = 0; i < 120 * k; i++) {
      const a = i / 120 * Math.PI * 2, l = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5;
      ctx.moveTo(cx + Math.cos(a) * r * 1.30, cy + Math.sin(a) * r * 1.30);
      ctx.lineTo(cx + Math.cos(a) * (r * 1.30 + l), cy + Math.sin(a) * (r * 1.30 + l));
    }
    ctx.stroke();
    ctx.restore();
    // Light sweep (full motion only), drifting diagonally across the sheet.
    if (animate) {
      const p = ((t * .05) % 1.6) - .3;
      const g = ctx.createLinearGradient(w * p - w * .3, 0, w * p + w * .3, h);
      g.addColorStop(0, 'rgba(255,220,160,0)'); g.addColorStop(.5, 'rgba(255,220,160,.05)'); g.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    ctx.fillStyle = grain; ctx.fillRect(0, 0, w, h);
  }

  function loop(now) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    draw((now - t0) / 1000);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  const visibility = () => { if (document.hidden) stop(); else start(); };
  function start() { if (!animate || running || document.hidden) return; running = true; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', visibility);
  start();
  return {
    setAnimate(value) { animate = value; if (value) start(); else { stop(); draw(2.4); } },
    dispose() { stop(); ro.disconnect(); document.removeEventListener('visibilitychange', visibility); },
  };
}
