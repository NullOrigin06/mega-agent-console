// SHARED SCENE MODULE (candidate for extraction into a package used by both
// the landing and the console sign-in). Public surface:
//   createBoreScene(options) -> { ready, setPointer, setMood, setSuccess, arrive,
//                                 setCompose, resize, report, pause, resume, dispose }
// It knows nothing about forms, auth states or the landing's story timeline.
import * as THREE from 'three';
import { createMetalLibrary } from './finishes.js';
import { makeEnvironment, makeBackdrop, makeLights } from './studio.js';
import { createBore } from './bore.js';
import { makeDust, makeShafts } from './atmosphere.js';
import { createFilm } from './film.js';
import { FrameGovernor, warmUp, watchContext } from './governor.js';
import { cameraDistance, centreShift } from './compose.js';
export { ringPixels, cameraDistance } from './compose.js';

const TIERS = {
  0: { dof: false, dust: 70, env: 256, dpr: 1, live: false },
  1: { dof: false, dust: 70, env: 256, dpr: 1, live: true },
  2: { dof: true, dust: 110, env: 512, dpr: 1.5, live: true },
  3: { dof: true, dust: 160, env: 512, dpr: 2, live: true },
};

// Rest pose per mood: aperture, leak strength, exposure.
const MOODS = {
  idle: { open: .80, leak: .85, exposure: .9 },
  auth: { open: .74, leak: 1.25, exposure: .95 },
  fail: { open: .70, leak: .55, exposure: .84 },
  hold: { open: .66, leak: .45, exposure: .8 },
  review: { open: .78, leak: .7, exposure: .88 },
  granted: { open: .92, leak: 1.6, exposure: .98 },
};

const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function createBoreScene({ canvas, context, tier = 2, motion = 'full', still = false, compose = 'login',
  stillTime = 4.2, onLost = () => {}, onRestored = () => {}, onError = () => {} }) {
  let active = true;
  const cfg = { ...TIERS[tier] ?? TIERS[2] };
  const live = cfg.live && motion === 'full' && !still;
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: still });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const camera = new THREE.PerspectiveCamera(30, 1, .05, 80);
  let graph = null;
  let shed = { chroma: false, grain: false, dof: false, dust: false, bloom: false, scale: false };
  const governor = new FrameGovernor({
    onShed(level) {
      shed = { chroma: level >= 1, grain: level >= 2, dof: level >= 3, dust: level >= 4, bloom: level >= 5, scale: level >= 6 };
      resize();
    },
  });

  const state = {
    time: still ? stillTime : 0, open: .86, vel: 0, leak: .85, exposure: .9, mood: 'idle',
    success: 0, arrival: 1, compose, pointer: { x: 0, y: 0 }, pointerEase: { x: 0, y: 0 },
    width: 1, height: 1, dpr: 1, cpu: [], frames: 0, raf: 0, running: false, lost: false, ready: false,
  };

  function build() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(.004, .005, .008);
    const metals = createMetalLibrary();
    const env = makeEnvironment(renderer, cfg.env);
    scene.environment = env.texture;
    scene.environmentIntensity = .62;
    const backdrop = makeBackdrop();
    scene.add(backdrop);
    const lights = makeLights(scene);
    const bore = createBore(scene, metals, { detail: 1 });
    const dust = makeDust(cfg.dust, 6);
    const shafts = makeShafts();
    scene.add(dust, shafts);
    const film = createFilm(renderer, scene, camera, tier);
    return {
      scene, metals, env, backdrop, lights, bore, dust, shafts, film,
      dispose() {
        film.dispose(); bore.dispose(); metals.dispose(); env.dispose();
        for (const o of [backdrop, dust, shafts]) { o.geometry.dispose(); o.material.dispose(); }
      },
    };
  }

  const distanceFor = cameraDistance;

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, cfg.dpr) * (shed.scale ? .7 : 1);
    state.width = w; state.height = h; state.dpr = dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const shift = centreShift(w, h);
    if (shift) camera.setViewOffset(w, h, 0, -shift * h, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    graph?.film.resize(w, h);
    if (graph) graph.dust.material.uniforms.ratio.value = dpr * Math.min(1.4, h / 900);
    if (!state.running) draw();
  }

  function pose() {
    const aspect = state.width / state.height;
    const D = distanceFor(aspect);
    const u = state.success;
    const push = smooth(.10, .70, u);
    const p = state.pointerEase;
    // Landing composition: a touch further out and square-on, as the finale ends.
    const landing = state.compose === 'landing' ? 1 - smooth(0, 1, state.arrival) : 0;
    const z = THREE.MathUtils.lerp(D * (1 + .08 * landing), .75, push * push);
    camera.fov = 30 + 22 * smooth(.55, 1, u);
    camera.position.set(-.30 * (1 - push) * (1 - landing) + p.x * .10, .16 * (1 - push) * (1 - landing) + p.y * .07, z);
    camera.lookAt(p.x * .03, p.y * .02, 0);
    camera.updateProjectionMatrix();
    return { D: z, push };
  }

  function step(dt) {
    const target = MOODS[state.mood] ?? MOODS.idle;
    let open = target.open;
    if (state.success > 0) open = THREE.MathUtils.lerp(target.open, 1.42, smooth(0, .55, state.success));
    if (live) {
      // Damped spring: mechanical, small overshoot, settles (zeta ~ .55).
      const k = 60, c = 2 * .55 * Math.sqrt(k);
      state.vel += (k * (open - state.open) - c * state.vel) * dt;
      state.open += state.vel * dt;
      state.leak += (target.leak - state.leak) * Math.min(1, dt * 4);
      state.exposure += (target.exposure - state.exposure) * Math.min(1, dt * 3);
      state.pointerEase.x += (state.pointer.x - state.pointerEase.x) * Math.min(1, dt * 5);
      state.pointerEase.y += (state.pointer.y - state.pointerEase.y) * Math.min(1, dt * 5);
      state.arrival = Math.min(1, state.arrival + dt / 1.1);
    } else {
      state.open = open; state.vel = 0; state.leak = target.leak; state.exposure = target.exposure;
      if (!state.holdLanding) state.arrival = 1;
      else state.open = 1.0;
    }
    if (state.success > 0 && !live) state.open = open;
  }

  function draw() {
    if (!graph || state.lost) return;
    const t0 = performance.now();
    const { D, push } = pose();
    const u = state.success;
    const live = state.running;
    const sweep = live ? (state.time * .045) % 1.6 - .2 : .62;
    const pulse = state.mood === 'auth' ? .25 * (.5 + .5 * Math.sin(state.time * 6)) : 0;
    graph.bore.frame({ open: state.open, sweep, leak: state.leak + pulse + 3.2 * smooth(.05, .6, u),
      time: state.time, pointer: motion === 'full' && !still ? state.pointerEase : null });
    const L = graph.lights;
    L.pointer.intensity = motion === 'full' && !still ? 9 : 0;
    L.pointer.position.set(state.pointerEase.x * 2.6, state.pointerEase.y * 1.7, 1.7);
    L.leak.intensity = 2.5 + 2 * state.leak + 30 * smooth(.1, .7, u);
    L.key.intensity = 1.9 * (state.mood === 'hold' ? .8 : 1);
    graph.dust.visible = !shed.dust && cfg.dust > 0;
    graph.dust.material.uniforms.time.value = state.time;
    graph.dust.material.uniforms.focus.value = D;
    graph.dust.material.uniforms.opacity.value = .8 * (1 - push);
    graph.shafts.material.uniforms.time.value = state.time;
    graph.shafts.material.uniforms.opacity.value = .55 * (1 - push) + .2 * pulse;
    graph.backdrop.material.uniforms.exitMix.value = push;
    graph.film.render({
      focus: D, range: 1.6, bokeh: 3.6 + 2 * push,
      dofOn: cfg.dof && !shed.dof && push < .98,
      bloomOn: !shed.bloom, bloomBoost: 1.2 * smooth(.05, .5, u) * (1 - smooth(.8, 1, u)) + pulse,
      grainOn: !shed.grain, chroma: !shed.chroma && motion === 'full' ? .004 + .02 * push : 0,
      exposure: state.exposure * (1 + .8 * smooth(.4, 1, u)) * (state.width / state.height < .6 ? 1.35 : 1), seed: live ? state.frames % 64 : 3,
    });
    state.cpu.push(performance.now() - t0);
    if (state.cpu.length > 120) state.cpu.shift();
    state.frames++;
  }

  let last = 0;
  function loop(now) {
    if (!state.running) return;
    state.raf = requestAnimationFrame(loop);
    const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    state.time += dt;
    governor.tick(now, document.hidden);
    step(dt);
    draw();
  }

  function start() {
    if (!live || state.running || state.lost || document.hidden) return;
    state.running = true;
    last = 0;
    governor.resetTiming();
    state.raf = requestAnimationFrame(loop);
  }
  function stop() {
    state.running = false;
    cancelAnimationFrame(state.raf);
  }
  const onVisibility = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVisibility);

  async function boot(current = () => active) {
    graph = build();
    resize();
    // Pre-warm every program behind the (already usable) DOM form.
    const timings = await warmUp(renderer, graph.scene, camera, [
      { name: 'scene', frames: 1 },
      { name: 'post', draw: () => draw(), target: null, frames: 2 },
    ], current);
    if (!active || !current()) return timings;
    state.ready = true;
    step(0);
    draw();
    if (still || !live) { draw(); draw(); }
    state.cpu.length = 0;
    start();
    return timings;
  }

  const unwatch = watchContext(canvas, {
    onLost() { state.lost = true; state.ready = false; stop(); onLost(); },
    async onRestore(current) {
      graph?.dispose();
      graph = null;
      state.lost = false;
      await boot(current);
      onRestored();
    },
    onError,
  });

  const ready = boot().catch(error => { onError(error); throw error; });
  const wake = () => { if (!state.running) { step(0); draw(); } };

  return {
    ready, renderer,
    setPointer(x, y) { state.pointer.x = x; state.pointer.y = y; },
    setMood(mood) { state.mood = MOODS[mood] ? mood : 'idle'; if (mood === 'fail' && live) state.vel -= 1.6; wake(); },
    setSuccess(u) { state.success = clamp01(u); wake(); },
    arrive(kind = 'instant') {
      // Iris settles from slightly closed with overshoot (live only).
      if (!live) return;
      state.open = kind === 'landing' ? 1.0 : .62;
      state.vel = kind === 'landing' ? -.4 : 0;
      state.arrival = 0;
    },
    // Landing hand-off frame: square-on, aperture as the landing finale ends.
    setHandoffFrame() { state.compose = 'landing'; state.arrival = 0; state.holdLanding = true; wake(); },
    setCompose(kind) { state.compose = kind; wake(); },
    resize,
    pause: stop, resume: start,
    report() {
      const sorted = state.cpu.slice().sort((a, b) => a - b);
      const pick = q => sorted.length ? +sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))].toFixed(2) : null;
      return {
        tier, live, motion, ready: state.ready, lost: state.lost, frames: state.frames,
        cpuMedianMs: pick(.5), cpuP90Ms: pick(.9), governor: governor.state, shed,
        draws: renderer.info.render.calls, dpr: state.dpr,
      };
    },
    dispose() {
      active = false;
      stop();
      unwatch();
      document.removeEventListener('visibilitychange', onVisibility);
      graph?.dispose();
      renderer.dispose();
    },
  };
}
