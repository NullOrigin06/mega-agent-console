import { WebGLRenderTarget } from 'three';

export { chooseTier, readSignals } from './probe.js';

export const RESOLUTION_LEVEL = 6;

export class FrameGovernor {
  constructor({ minScale = 0.55, maxScale = 1, startLevel = 0, onShed = () => {} } = {}) {
    if (!(minScale > 0 && maxScale >= minScale) ||
        !(Number.isInteger(startLevel) && startLevel >= 0 && startLevel <= RESOLUTION_LEVEL)) {
      throw new RangeError('Invalid governor scale bounds or starting level');
    }
    Object.assign(this, { minScale, maxScale, onShed, level: startLevel });
    this.resetTiming();
  }

  get state() {
    const scale = this.level < RESOLUTION_LEVEL ? this.maxScale : this.minScale;
    return { level: this.level, scale, median: this.median, p90: this.p90 };
  }

  resetTiming() {
    this.last = undefined;
    this.samples = [];
    this.skip = 12;
    this.bad = 0;
    this.good = 0;
    this.median = this.p90 = null;
  }

  tick(timestamp, hidden = false) {
    if (hidden) {
      this.resetTiming();
      return;
    }
    const delta = timestamp - this.last;
    this.last = timestamp;
    if (!(delta > 0 && delta <= 150)) {
      this.bad = this.good = 0;
      return;
    }
    if (this.skip > 0) {
      this.skip--;
      return;
    }
    this.samples.push(delta);
    if (this.samples.length > 30) this.samples.shift();
    if (this.samples.length < 30) return;

    const sorted = this.samples.slice().sort((a, b) => a - b);
    this.median = (sorted[14] + sorted[15]) / 2;
    this.p90 = sorted[26];
    this.bad = this.median > 21 || this.p90 > 27 ? this.bad + delta : 0;
    this.good = this.median < 18 && this.p90 < 20 ? this.good + delta : 0;
    const step = this.bad >= 650 && this.level < RESOLUTION_LEVEL ? 1
      : this.good >= 3500 && this.level > 0 ? -1 : 0;
    if (step) {
      this.level += step;
      // Let reallocation settle before measuring the new quality level.
      this.resetTiming();
      this.onShed(this.level, this.state);
    }
  }
}

export async function warmUp(renderer, scene, camera, variants, current = () => true) {
  const previousTarget = renderer.getRenderTarget();
  const timings = [];
  let defaultTarget;
  function check() {
    if (!current() || renderer.getContext().isContextLost()) {
      throw new Error('Warm-up superseded or context lost');
    }
  }
  try {
    for (const { name, setup, draw, target, finish, frames = 2 } of variants) {
      check();
      const start = performance.now();
      const destination = target === undefined ? (defaultTarget ??= new WebGLRenderTarget(384, 216)) : target;
      const undo = setup?.();
      try {
        renderer.setRenderTarget(destination);
        await renderer.compileAsync(scene, camera);
        for (let frame = 0; frame < frames; frame++) {
          check();
          if (draw) draw(destination);
          else renderer.render(scene, camera);
        }
        finish?.();
        timings.push({ name, ms: performance.now() - start });
      } finally {
        if (current()) renderer.setRenderTarget(previousTarget);
        undo?.();
      }
    }
    return timings;
  } finally {
    defaultTarget?.dispose();
  }
}

export function watchContext(canvas, { onLost, onRestore, onError }) {
  let active = true;
  let generation = 0;
  const lost = event => {
    event.preventDefault();
    generation++;
    onLost();
  };
  const restored = async () => {
    const version = ++generation;
    const current = () => active && version === generation;
    try {
      await onRestore(current);
    } catch (error) {
      if (current()) onError(error);
    }
  };
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', restored);
  return () => {
    active = false;
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('webglcontextrestored', restored);
  };
}
