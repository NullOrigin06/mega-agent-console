// Minimal headless-Chrome driver over the DevTools protocol, following the
// approach of mega-landing-next/slice/browser-check.mjs (no Puppeteer).
// --swiftshader forces the software renderer; default asks ANGLE for the GPU (D3D11).
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const BASE = process.env.AUTH_PROTO_URL ?? 'http://localhost:5350/';
export const delay = ms => new Promise(r => setTimeout(r, ms));

export async function launch({ swiftshader = process.argv.includes('--swiftshader'), name = 'qa' } = {}) {
  const out = new URL('../node_modules/.cache/auth-review/', import.meta.url);
  await mkdir(out, { recursive: true });
  const profile = fileURLToPath(new URL(name + (swiftshader ? '-sw' : '-gpu') + '-profile/', out));
  const browser = spawn(process.env.AUTH_PROTO_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
    '--headless=new', '--no-sandbox', '--use-gl=angle',
    ...(swiftshader ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : ['--use-angle=d3d11', '--disable-software-rasterizer', '--ignore-gpu-blocklist']),
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-first-run',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--disable-breakpad', '--disable-gpu-shader-disk-cache', '--no-default-browser-check', '--remote-debugging-port=0',
    '--hide-scrollbars', '--user-data-dir=' + profile, 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  const stderr = [];
  browser.stderr.on('data', d => stderr.push(d.toString()));
  let endpoint;
  for (let i = 0; i < 160 && !endpoint; i++) {
    const address = /DevTools listening on ws:\/\/([^\s/]+)/.exec(stderr.join(''))?.[1];
    if (address) {
      const pages = await fetch('http://' + address + '/json/list', { signal: AbortSignal.timeout(400) }).then(r => r.json()).catch(() => []);
      endpoint = pages.find(p => p.type === 'page')?.webSocketDebuggerUrl;
    }
    if (!endpoint) await delay(100);
  }
  if (!endpoint) { browser.kill(); throw new Error('Chrome CDP endpoint unavailable\n' + stderr.join('')); }
  const ws = new WebSocket(endpoint);
  await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
  let seq = 0;
  const pending = new Map();
  const issues = [], requests = [], responses = []; const listeners=[];
  ws.addEventListener('message', event => {
    const msg = JSON.parse(event.data); for(const listener of listeners) listener(msg);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject, timer } = pending.get(msg.id);
      pending.delete(msg.id); clearTimeout(timer);
      if (msg.error) reject(Error(msg.error.message)); else resolve(msg.result);
    }
    if (msg.method === 'Runtime.exceptionThrown') issues.push({ kind: 'exception', text: msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text });
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
      issues.push({ kind: msg.params.type, text: msg.params.args.map(a => a.value ?? a.description).join(' ') });
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') issues.push({ kind: 'log', text: msg.params.entry.text + ' ' + (msg.params.entry.url ?? '') });
    if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url);
    if (msg.method === 'Network.responseReceived') responses.push({ url: msg.params.response.url, status: msg.params.response.status });
  });
  const cdp = (method, params = {}, timeout = 60000) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => { pending.delete(id); reject(Error(method + ' timed out')); }, timeout);
    pending.set(id, { resolve, reject, timer });
    ws.send(JSON.stringify({ id, method, params }));
  });
  async function evaluate(expression, timeout = 30000) {
    const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, timeout);
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  async function until(expression, attempts = 200) {
    for (let i = 0; i < attempts; i++) {
      try { if (await evaluate(expression, 8000)) return true; } catch (e) { if (!/timed out|Cannot find context|Execution context/.test(e.message)) throw e; }
      await delay(100);
    }
    throw Error('Timeout waiting for ' + expression + '\n' + JSON.stringify(issues.slice(-5)));
  }
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable'); await cdp('Log.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.__contexts = [];
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      const q = new URLSearchParams(location.search);
      if (name.startsWith('webgl') && q.has('qaNoGl')) return null;
      if (name.startsWith('webgl') && q.has('still')) args[0] = { ...args[0], preserveDrawingBuffer: true };
      const gl = get.call(this, name, ...args);
      if (gl && name.startsWith('webgl') && !__contexts.includes(gl)) {
        __contexts.push(gl);
        const ext = gl.getExtension.bind(gl);
        const info = ext('WEBGL_debug_renderer_info');
        window.__qaRenderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
        // QA only: let a software renderer exercise the live scene for captures,
        // without changing the app's production tier selection.
        if (q.has('qaLive')) gl.getExtension = key => key === 'WEBGL_debug_renderer_info' ? null : ext(key);
      }
      return gl;
    };` });
  const viewport = (width, height, mobile = false) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  const media = (reduce) => cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduce ? 'reduce' : 'no-preference' }] });
  const navigate = url => cdp('Page.navigate', { url: new URL(url, BASE).href });
  const shot = async () => Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64');
  return { onEvent: fn => listeners.push(fn), cdp, evaluate, until, viewport, media, navigate, shot, issues, requests, responses, swiftshader,
    close() { try { ws.close(); } catch {} browser.kill(); } };
}


