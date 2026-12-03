// Three-free GPU probe and tier choice (copied from landing governor.js), so the
// first bundle that paints the form does not pull in three.js.
export function chooseTier(signals, override) {
  const { saveData, webgl2, maxTexture, maxBuffer, renderer = '',
    cores, memory, coarse, dpr = 1 } = signals;
  if (saveData) {
    return { tier: 0, mode: 'still', reason: 'Reduced data' };
  }
  if (!webgl2 || Math.min(maxTexture, maxBuffer) < 4096) {
    return { tier: 0, mode: 'sequence', reason: 'WebGL2 or framebuffer limits' };
  }
  if (/swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/i.test(renderer)) {
    return { tier: 0, mode: 'sequence', reason: 'Software renderer' };
  }
  const moderate = coarse || memory <= 4 || cores <= 4 || (dpr > 2 && !(memory >= 8));
  const ultra = !moderate && cores >= 8 && memory >= 8 && Math.min(maxTexture, maxBuffer) >= 8192;
  const manual = [0, 1, 2, 3].includes(override);
  const tier = manual ? override : ultra ? 3 : moderate ? 1 : 2;
  return { tier, mode: tier ? 'live' : 'sequence', reason: manual ? 'Manual tier' : 'Device heuristic' };
}

export function readSignals(canvas, preferences) {
  const signals = {
    ...preferences,
    dpr: window.devicePixelRatio,
    coarse: matchMedia('(pointer: coarse)').matches,
    cores: navigator.hardwareConcurrency,
    memory: navigator.deviceMemory
  };
  // Check preferences before allocating a context. Reuse this context for Three.js.
  if (signals.saveData) return { signals, context: null };
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true });
  signals.webgl2 = Boolean(context);
  if (context) {
    signals.maxTexture = context.getParameter(context.MAX_TEXTURE_SIZE);
    signals.maxBuffer = context.getParameter(context.MAX_RENDERBUFFER_SIZE);
    const debug = context.getExtension('WEBGL_debug_renderer_info');
    signals.renderer = debug ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL) : '';
  }
  return { signals, context };
}
