// Plate highlight layer: cursor-following anisotropic specular, a chamfer
// highlight that faces the pointer, a liquid-metal (mercury) bead that runs
// along the plate's bevel toward the cursor, and the magnetic submit button.
// Canvas-2D only; it never blocks input and stops drawing when settled.

export function createSheen(plate, { enabled }) {
  const canvas = plate.querySelector('.plate-sheen');
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 1, raf = 0, on = enabled;
  const pointer = { x: -1e4, y: -1e4, inside: false, near: 0 };
  const bead = { s: 0, v: 0, target: 0, alpha: 0, trail: [] };
  let focusBoost = 0;

  const resize = () => {
    const r = plate.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    kick();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(plate);

  const inset = 3.5;
  const perimeter = () => 2 * (w + h - 4 * inset);
  function pointAt(s) {
    const W = w - 2 * inset, H = h - 2 * inset, P = 2 * (W + H);
    s = ((s % P) + P) % P;
    if (s < W) return [inset + s, inset, 0];
    if (s < W + H) return [w - inset, inset + s - W, 1];
    if (s < 2 * W + H) return [w - inset - (s - W - H), h - inset, 2];
    return [inset, h - inset - (s - 2 * W - H), 3];
  }
  function nearestS(x, y) {
    const W = w - 2 * inset, H = h - 2 * inset;
    const cx = Math.min(Math.max(x, inset), w - inset), cy = Math.min(Math.max(y, inset), h - inset);
    const d = [cy - inset, w - inset - cx, h - inset - cy, cx - inset];
    const side = d.indexOf(Math.min(...d));
    return [cx - inset, W + cy - inset, W + H + (w - inset - cx), 2 * W + H + (h - inset - cy)][side];
  }

  function onMove(e) {
    const r = plate.getBoundingClientRect();
    pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top;
    const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
    pointer.near = Math.max(0, 1 - Math.hypot(dx, dy) / 160);
    if (!on) return;
    plate.style.setProperty('--sx', (pointer.x / w * 100).toFixed(1) + '%');
    plate.style.setProperty('--sy', (pointer.y / h * 100).toFixed(1) + '%');
    const ang = Math.atan2(pointer.y - h / 2, pointer.x - w / 2) * 180 / Math.PI + 90;
    plate.style.setProperty('--edge', (ang - 45).toFixed(1) + 'deg');
    bead.target = nearestS(pointer.x, pointer.y);
    magnet(e);
    kick();
  }

  function magnet(e) {
    for (const btn of plate.querySelectorAll('.press:not(:disabled)')) {
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = e.clientX - cx, dy = e.clientY - cy;
      const reach = Math.max(r.width, r.height) / 2 + 60;
      const f = Math.max(0, 1 - Math.hypot(dx * .5, dy) / reach);
      btn.style.setProperty('--mx', (dx / r.width * 14 * f).toFixed(2) + 'px');
      btn.style.setProperty('--my', (dy / r.height * 6 * f).toFixed(2) + 'px');
      btn.style.setProperty('--bx', Math.min(96, Math.max(4, (e.clientX - r.left) / r.width * 100)).toFixed(1) + '%');
    }
  }

  function kick() { if (on && !raf) raf = requestAnimationFrame(tick); }

  let last = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    const P = perimeter();
    let d = bead.target - bead.s;
    if (d > P / 2) d -= P; if (d < -P / 2) d += P;
    bead.v += (d * 90 - bead.v * 15) * dt;
    bead.s += bead.v * dt;
    const want = Math.max(pointer.near, focusBoost) * .95;
    bead.alpha += (want - bead.alpha) * Math.min(1, dt * 6);
    const p = pointAt(bead.s);
    bead.trail.unshift(p);
    if (bead.trail.length > 18) bead.trail.pop();
    draw();
    const moving = Math.abs(bead.v) > 2 || Math.abs(want - bead.alpha) > .01 || Math.abs(d) > 1;
    if (moving) kick(); else last = 0;
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!on) return;
    // Anisotropic sheen: brushed horizontally, so the lobe stretches vertically.
    if (pointer.near > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(pointer.x, pointer.y);
      ctx.scale(.42, 1.6);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 120);
      g.addColorStop(0, `rgba(255,244,214,${.34 * pointer.near})`);
      g.addColorStop(.4, `rgba(255,226,170,${.12 * pointer.near})`);
      g.addColorStop(1, 'rgba(255,226,170,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-120, -120, 240, 240);
      ctx.restore();
    }
    // Mercury bead with a tapered liquid tail along the chamfer.
    if (bead.alpha > .01 && bead.trail.length > 1) {
      const a = bead.alpha;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let i = bead.trail.length - 1; i > 0; i--) {
        const [x0, y0] = bead.trail[i], [x1, y1] = bead.trail[i - 1];
        if (Math.hypot(x1 - x0, y1 - y0) > 40) continue;
        const k = 1 - i / bead.trail.length;
        ctx.strokeStyle = `rgba(20,26,34,${.55 * a * k})`; ctx.lineWidth = 5.5 * k + 1;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = `rgba(214,226,240,${.9 * a * k})`; ctx.lineWidth = 3.6 * k + .6;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${a * k})`; ctx.lineWidth = 1.2 * k + .3;
        ctx.beginPath(); ctx.moveTo(x0 - .6, y0 - .8); ctx.lineTo(x1 - .6, y1 - .8); ctx.stroke();
      }
      const [x, y, side] = bead.trail[0];
      const stretch = 1 + Math.min(1.8, Math.abs(bead.v) / 500);
      ctx.translate(x, y);
      ctx.rotate(side % 2 ? Math.PI / 2 : 0);
      ctx.scale(stretch, 1 / Math.sqrt(stretch));
      const g = ctx.createRadialGradient(-1.2, -1.4, .3, 0, 0, 5.2);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(.35, `rgba(220,230,242,${a})`);
      g.addColorStop(.75, `rgba(110,122,138,${a})`);
      g.addColorStop(1, `rgba(30,36,44,${a})`);
      ctx.shadowColor = `rgba(200,230,255,${.8 * a})`; ctx.shadowBlur = 10;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // A focused field calls the bead to it (mercury bead on focus).
  function onFocus(e) {
    if (!on || !e.target.matches('input, .press')) return;
    const r = plate.getBoundingClientRect(), t = e.target.getBoundingClientRect();
    bead.target = nearestS(t.left - r.left, t.top + t.height / 2 - r.top);
    focusBoost = .8;
    kick();
  }
  function onBlur() { focusBoost = 0; kick(); }

  document.addEventListener('pointermove', onMove, { passive: true });
  plate.addEventListener('focusin', onFocus);
  plate.addEventListener('focusout', onBlur);
  resize();

  return {
    setEnabled(value) {
      on = value;
      if (!on) {
        for (const btn of plate.querySelectorAll('.press')) { btn.style.removeProperty('--mx'); btn.style.removeProperty('--my'); }
        plate.style.setProperty('--sx', '62%'); plate.style.setProperty('--sy', '30%'); plate.style.setProperty('--edge', '135deg');
      }
      draw(); kick();
    },
    resize,
    dispose() { ro.disconnect(); document.removeEventListener('pointermove', onMove); plate.removeEventListener('focusin', onFocus); plate.removeEventListener('focusout', onBlur); cancelAnimationFrame(raf); },
  };
}
