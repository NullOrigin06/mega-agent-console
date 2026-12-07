// Faithful isolated port of the approved ambient study; decorative geometry only.
import { useEffect, useRef } from 'react';
import { useTheme } from '../../theme/useTheme';
import { useAmbientBus } from '../ambient/useAmbientBus';
/* Localized Duty Field study. Decorative reference geometry only; no job inputs. */
const NS = 'http://www.w3.org/2000/svg';
type ModelKey = 'hx' | 'shop' | 'site';
type Theme = 'dark' | 'light';
type Mode = 'auto' | 'on' | 'off';
type Point = number[];
type Line = { a: Point; b: Point; c: number };
type Emit = (a: Point, b: Point, color: string, alpha: number, width: number) => void;
type Capability = { ok: boolean; renderer: string };
interface Visibility { visible: boolean; running: boolean; static: boolean; reasons: string[] }
const KEYS: ModelKey[] = ['hx', 'shop', 'site'];
const SOFTWARE = /swiftshader|llvmpipe|software|basic render|microsoft basic/i;
const palettes = {
  dark: { base:'#242d38', end:'#1d2530', grid:'#9aabba', inks:['#bdc9d1','#ba9175','#bbac8c','#7f9eb7'] },
  light: { base:'#f7f4ed', end:'#ece8df', grid:'#737f86', inks:['#506579','#946d52','#887751','#577b98'] }
};
function geometry(kind: ModelKey) {
  const lines: Line[]=[];
  const line=(a: Point,b: Point,c=0)=>lines.push({a,b,c});
  const ring=(y: number,r: number,c=0)=>{for(let i=0;i<48;i++){let a=i*Math.PI/24,b=(i+1)*Math.PI/24;line([r*Math.cos(a),y,r*Math.sin(a)],[r*Math.cos(b),y,r*Math.sin(b)],c);}};
  if(kind==='hx') {
    // Build on a vertical axis then turn the decorative assembly horizontally.
    for(const y of [-83,-78,-69,69,78,83]) ring(y,24, y===-78||y===78?1:0);
    for(let i=0;i<12;i++){let a=i*Math.PI/6;line([24*Math.cos(a),-78,24*Math.sin(a)],[24*Math.cos(a),78,24*Math.sin(a)],0);}
    for(let i=-3;i<=3;i++) {let z=i*5;line([-Math.sqrt(380-z*z),-82,z],[-Math.sqrt(380-z*z),82,z],3);line([Math.sqrt(380-z*z),-82,z],[Math.sqrt(380-z*z),82,z],3);}
    for(const y of [-53,49]) {for(const x of [-4,4])line([x,y,-23],[x,y,-38],1);line([-7,y,-38],[7,y,-38],1);line([-7,y,-41],[7,y,-41],1);}
    for(const y of [-48,48]){line([-16,y,18],[-21,y,35],2);line([16,y,18],[21,y,35],2);line([-25,y,35],[25,y,35],2);}
    for(const s of lines) for(const p of [s.a,s.b]){let [x,y,z]=p;p[0]=y;p[1]=z;p[2]=x;}
  } else {
    const r=kind==='shop'?28:44, bottom=30, top=kind==='shop'?-27:-26;
    for(const y of kind==='shop'?[top,bottom]:[top,-8,11,bottom])ring(y,r,y===top?1:0);
    for(let i=0;i<12;i++){let a=i*Math.PI/6;line([r*Math.cos(a),top,r*Math.sin(a)],[r*Math.cos(a),bottom,r*Math.sin(a)],0);}
    if(kind==='shop'){
      for(const end of [-1,1])for(let j=1;j<4;j++){const a=j*Math.PI/8;ring((end<0?top:bottom)+end*13*Math.sin(a),r*Math.cos(a),1);}
      for(let i=0;i<8;i++){const a=i*Math.PI/4;for(const end of [-1,1]){let prev=[r*Math.cos(a),end<0?top:bottom,r*Math.sin(a)];for(let j=1;j<=6;j++){let t=j*Math.PI/12,p=[r*Math.cos(t)*Math.cos(a),(end<0?top:bottom)+end*13*Math.sin(t),r*Math.cos(t)*Math.sin(a)];line(prev,p,1);prev=p;}}}
      for(const x of [-18,18]){line([x,40,0],[x,49,0],2);line([x-7,49,0],[x+7,49,0],2);}
      line([-4,-39,0],[-4,-51,0],1);line([4,-39,0],[4,-51,0],1);line([-8,-51,0],[8,-51,0],1);
    } else {
      for(let i=0;i<12;i++){let a=i*Math.PI/6;line([r*Math.cos(a),top,r*Math.sin(a)],[0,-49,0],1);}
      ring(bottom+4,r+4,2);ring(-49,4,1);
      for(const x of [r+3,r+9])line([x,-24,0],[x,34,0],3);
      for(let y=-22;y<34;y+=7)line([r+3,y,0],[r+9,y,0],3);
    }
  }
  return lines;
}
const MODELS=KEYS.map(geometry);
// Driver initialization can be slow on a cold GPU. Probe off the input thread.
function capability(done: (value: Capability) => void){
  let worker: Worker | undefined,url: string | undefined,timeout: ReturnType<typeof setTimeout> | undefined,finished=false;
  const finish=(value: Capability)=>{if(finished)return;finished=true;clearTimeout(timeout);worker?.terminate();if(url)URL.revokeObjectURL(url);done(value);};
  try{
    if(!globalThis.OffscreenCanvas||!globalThis.Worker)throw Error('Worker probe unavailable');
    const source=`let gl;try{const c=new OffscreenCanvas(1,1);gl=c.getContext('webgl2',{failIfMajorPerformanceCaveat:true});if(!gl)postMessage({ok:false,renderer:'WebGL2 unavailable'});else{const ext=gl.getExtension('WEBGL_debug_renderer_info');const renderer=gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER);postMessage({ok:!${SOFTWARE}.test(renderer),renderer});}}catch{postMessage({ok:false,renderer:'Worker capability probe failed'});}finally{gl?.getExtension('WEBGL_lose_context')?.loseContext();}`;
    url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));worker=new Worker(url);
    worker.onmessage=e=>finish(e.data);worker.onerror=()=>finish({ok:false,renderer:'Worker probe blocked'});
    timeout=setTimeout(()=>finish({ok:false,renderer:'Worker probe timeout'}),3000);
  }catch{queueMicrotask(()=>finish({ok:false,renderer:'Worker probe unavailable'}));}
  return ()=>{finished=true;clearTimeout(timeout);worker?.terminate();if(url)URL.revokeObjectURL(url);};
}

/** Mount into an empty, positioned region with an explicit height (recommended 132px).
 * Callback receives {visible, running, static, reasons}; pause/resume accept reason strings.
 */
export function mount(element: HTMLElement, {theme='dark',mode='auto',onVisibilityChange}: {theme?: Theme; mode?: Mode; onVisibilityChange?: (state: Visibility) => void}={}) {
  if(!(element instanceof HTMLElement))throw new TypeError('mount requires an HTMLElement');
  if(!palettes[theme]||!['auto','on','off'].includes(mode))throw new TypeError('Invalid ambient options');
  const started=performance.now(), root=document.createElement('div');
  root.setAttribute('aria-hidden','true');root.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:strict';element.append(root);
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('preserveAspectRatio','none');svg.style.cssText='position:absolute;inset:0;width:100%;height:100%';root.append(svg);
  const canvas=document.createElement('canvas');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none';root.append(canvas);
  const ctx=canvas.getContext('2d',{alpha:false});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),forced=matchMedia('(forced-colors: active)');
  let cap={ok:false,renderer:'Not probed (static preference)'},probed=false,probing=false,cancelProbe: (() => void) | null | undefined;
  let w=1,h=132,dpr=1,raf=0,timer=0,dead=false,inView=false,hover: ModelKey | null=null,from=[1,1,1],weights=[1,1,1],hoverAt=0;
  let last=0,clock=0,px=0,py=0,tier=navigator.hardwareConcurrency<=4||(navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData?1:2;
  let samples: number[]=[],bad=0,signature='',needsSize=true;
  const reasons=new Set<string>(), stats={frames:0,cpuMs:0,maxCpuMs:0,lastCpuMs:0,intervals:[] as number[],cpuSamples:[] as number[],probeWallMs:0,tier,renderer:cap.renderer,startupMs:0,staticPaints:0,staticMs:0};
  const motion=()=>mode!=='off'&&!reduced.matches&&!forced.matches&&cap.ok&&tier>0&&!!ctx;
  const blocked=()=>document.hidden||!inView||reasons.size>0||w<1||h<1;
  const position=(p: Point,index: number,t: number)=>{
    const amp=mode==='on'?0.045:0.016, yaw=-0.43+(t?Math.sin(t/19+index)*amp:0)+(mode==='on'?px*0.018:0);
    const pitch=0.28+(t?Math.cos(t/23+index)*amp:0);
    const x=p[0]*Math.cos(yaw)+p[2]*Math.sin(yaw),z=-p[0]*Math.sin(yaw)+p[2]*Math.cos(yaw);
    const scale=Math.min(h/132, w/900);
    return [w*([.53,.735,.91][index])+x*scale,h*.49+(p[1]*Math.cos(pitch)-z*Math.sin(pitch))*scale,z];
  };
  function segments(t: number,emit: Emit){
    MODELS.forEach((model,index)=>{for(let i=0;i<model.length;i++){
      if(tier===1&&i%3===1&&model[i].c===0)continue;
      const s=model[i],a=position(s.a,index,t),b=position(s.b,index,t);
      let alpha=(.30+Math.max(0,Math.min(1,((a[2]+b[2])/2+45)/90))*.36)*weights[index];
      const wave=t?Math.pow(Math.max(0,Math.cos(i*.07-t*(mode==='on'?.65:.22))),12):.18;
      alpha*=.86+wave*(mode==='on'?.65:.25);
      if(mode==='on'&&t)alpha*=1+Math.max(0,1-Math.hypot((a[0]/w-.5)-px,(a[1]/h-.5-py)*.3)/.3)*.14;
      emit(a,b,palettes[theme].inks[s.c],Math.min(.9,alpha),.72);
    }});
  }
  function pattern(t: number,line: Emit){
    const p=palettes[theme], fade=.5+(t?Math.sin(t/15)*.12:0);
    for(let x=Math.round(w*.37);x<w;x+=24)line([x,0],[x,h],p.grid,.065, .5);
    for(let y=12;y<h;y+=24)line([w*.36,y],[w,y],p.grid,.065,.5);
    // Drafting centre lines: long dash / short dash, always behind the wire.
    for(const x of [w*.53,w*.735,w*.91])for(let y=20;y<h-17;y+=20){line([x,y],[x,y+11],p.inks[3],.17*fade,.6);line([x,y+15],[x,y+17],p.inks[3],.17*fade,.6);}
    for(const x of [w*.39,w*.65,w*.82,w-12]){line([x,12],[x+8,12],p.inks[2],.4*fade,.7);line([x,8],[x,16],p.inks[2],.4*fade,.7);}
    for(const [a,b] of [[.445,.615],[.705,.765],[.865,.955]]){
      const y=h-13,x1=w*a,x2=w*b;line([x1,y],[x2,y],p.inks[3],.36*fade,.6);
      for(const [x,sign] of [[x1,1],[x2,-1]]){line([x,y-5],[x,y+4],p.inks[3],.36*fade,.6);line([x,y],[x+sign*4,y-2],p.inks[3],.36*fade,.6);line([x,y],[x+sign*4,y+2],p.inks[3],.36*fade,.6);}
    }
  }
  function size(){const r=element.getBoundingClientRect();w=r.width;h=r.height;needsSize=false;dpr=Math.max(.65,Math.min(devicePixelRatio||1,tier===1?1:1.5,Math.sqrt(500000/Math.max(1,w*h))));}
  function still(){
    const at=performance.now();if(needsSize)size();const p=palettes[theme];
    svg.setAttribute('viewBox',`0 0 ${Math.max(1,w)} ${Math.max(1,h)}`);
    // SVG uses the exact same projection, palette, and line sources as live mode.
    let body=`<rect width="${w}" height="${h}" fill="${p.base}"/>`;
    const line: Emit=(a,b,c,alpha,width)=>{body+=`<path d="M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}" stroke="${c}" opacity="${alpha.toFixed(3)}" stroke-width="${width}"/>`;};
    pattern(0,line);segments(0,line);svg.innerHTML=body;
    stats.staticPaints++;stats.staticMs+=performance.now()-at;
  }
  function paint(t: number){
    if(!ctx)return;
    if(needsSize)size();const cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;
    const p=palettes[theme],g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,p.base);g.addColorStop(1,p.end);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const line: Emit=(a,b,c,alpha,width)=>{ctx.strokeStyle=c;ctx.globalAlpha=alpha;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();};
    pattern(t,line);segments(t,line);
    if(theme==='dark'){ctx.globalAlpha=.12;const vignette=ctx.createLinearGradient(0,0,0,h);vignette.addColorStop(0,'#0b111b');vignette.addColorStop(.5,'transparent');vignette.addColorStop(1,'#0b111b');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);}
    ctx.globalAlpha=1;
  }
  function stop(){clearTimeout(timer);cancelAnimationFrame(raf);timer=raf=0;last=0;samples=[];canvas.style.display='none';canvas.width=canvas.height=1;}
  function schedule(){const fps=tier===1?12:mode==='on'?30:20;timer=window.setTimeout(()=>{timer=0;raf=requestAnimationFrame(frame);},Math.max(0,1000/fps-5));}
  function frame(now: number){raf=0;if(dead||blocked()||!motion()){sync();return;}
    const at=performance.now(),dt=last?now-last:0;if(last){clock+=Math.min(dt,100)/1000;stats.intervals.push(dt);if(stats.intervals.length>600)stats.intervals.shift();}last=now;
    const k=Math.min(1,(now-hoverAt)/500),ease=k*k*(3-2*k);
    weights=from.map((v,i)=>v+((!hover?1:KEYS[i]===hover?1.45:.34)-v)*ease);
    paint(clock);canvas.style.display='block';
    const cost=performance.now()-at;stats.frames++;stats.cpuMs+=cost;stats.lastCpuMs=cost;stats.maxCpuMs=Math.max(stats.maxCpuMs,cost);stats.cpuSamples.push(cost);if(stats.cpuSamples.length>600)stats.cpuSamples.shift();
    const target=1000/(tier===1?12:mode==='on'?30:20);
    samples.push(Math.max(cost/8,dt/(target*1.8)));if(samples.length===60){samples.sort((a,b)=>a-b);bad=samples[54]>1?bad+1:0;samples=[];if(bad>=2){tier=Math.max(0,tier-1);stats.tier=tier;bad=0;needsSize=true;if(!tier){still();sync();return;}}}
    schedule();
  }
  function sync(){if(dead)return;
    if(probing&&(blocked()||mode==='off'||reduced.matches||forced.matches)){cancelProbe?.();cancelProbe=null;probing=false;probed=false;}
    if(!probed&&mode!=='off'&&!reduced.matches&&!forced.matches&&!blocked()){probed=probing=true;const at=performance.now();cancelProbe=capability(result=>{if(dead)return;probing=false;cancelProbe=null;cap=result;stats.renderer=cap.renderer;stats.probeWallMs=performance.now()-at;sync();});}
    const running=motion()&&!blocked();
    if(running){if(!raf&&!timer){last=0;raf=requestAnimationFrame(frame);}}
    else {stop();}
    const state={visible:inView&&!document.hidden,running,static:!running,reasons:[...reasons,...(document.hidden?['document-hidden']:[]),...(!inView?['outside-viewport']:[]),...(!motion()?['static-preference-or-capability']:[])]};
    const next=JSON.stringify(state);if(next!==signature){signature=next;onVisibilityChange?.(state);}
  }
  const visibility=()=>sync(),pref=()=>{still();sync();},viewer=(e: Event)=>{(e as CustomEvent<{active?: boolean}>).detail?.active?api.pause('viewer'):api.resume('viewer');};
  const pointer=(e: PointerEvent)=>{if(mode!=='on'||blocked())return;const r=element.getBoundingClientRect();px=(e.clientX-r.left)/Math.max(1,w)-.5;py=(e.clientY-r.top)/Math.max(1,h)-.5;};
  const leave=()=>{px=py=0;};
  const lost=(e: Event)=>{e.preventDefault();reasons.add('context');still();sync();};
  const restored=()=>{reasons.delete('context');probed=false;sync();};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('mega:viewer-active',viewer);
  reduced.addEventListener('change',pref);forced.addEventListener('change',pref);
  element.addEventListener('pointermove',pointer,{passive:true});element.addEventListener('pointerleave',leave);
  canvas.addEventListener('contextlost',lost);canvas.addEventListener('contextrestored',restored);
  canvas.addEventListener('webglcontextlost',lost);canvas.addEventListener('webglcontextrestored',restored);
  const ro=new ResizeObserver(()=>{needsSize=true;still();sync();});ro.observe(element);
  const io=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:0});io.observe(element);
  const api={
    setTheme(t: Theme){if(dead)return;if(!palettes[t])throw new TypeError('Unknown theme');theme=t;still();},
    setMode(m: Mode){if(dead)return;if(!['auto','on','off'].includes(m))throw new TypeError('Unknown mode');mode=m;still();sync();},
    setHover(key: ModelKey | null){if(dead)return;if(key!==null&&!KEYS.includes(key))throw new TypeError('Unknown module');from=[...weights];hover=key;hoverAt=performance.now();if(!motion()||blocked()){weights=KEYS.map(k=>!key?1:k===key?1.45:.34);still();}},
    pause(reason='manual'){if(dead)return;reasons.add(reason);still();sync();},
    resume(reason='manual'){if(dead)return;reasons.delete(reason);sync();},
    getStats(){return {...stats,cpuSamples:[...stats.cpuSamples],intervals:[...stats.intervals],running:!!(raf||timer),mode,theme,hover,backingBytes:canvas.width*canvas.height*4,reasons:[...reasons],capability:cap};},
    destroy(){if(dead)return;dead=true;cancelProbe?.();stop();ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('mega:viewer-active',viewer);reduced.removeEventListener('change',pref);forced.removeEventListener('change',pref);element.removeEventListener('pointermove',pointer);element.removeEventListener('pointerleave',leave);canvas.removeEventListener('contextlost',lost);canvas.removeEventListener('contextrestored',restored);canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restored);root.remove();}
  };
  still();stats.startupMs=performance.now()-started;return api;
}


export function CommandCenterAmbient() {
 const host=useRef<HTMLDivElement & {ambientStats?: () => ReturnType<ReturnType<typeof mount>['getStats']>}>(null), controller=useRef<ReturnType<typeof mount> | null>(null);
 const {theme}=useTheme(); const bus=useAmbientBus();
 useEffect(()=>{if(!host.current)return;const api=mount(host.current);controller.current=api;
 // Read-only diagnostic surface for real-GPU cost measurements.
 host.current.ambientStats=()=>api.getStats();
 return ()=>{api.destroy();controller.current=null;};},[]);
 useEffect(()=>{controller.current?.setTheme(theme);},[theme]);
 useEffect(()=>{controller.current?.setMode(bus.reducedMotion||bus.contrastMore?'off':bus.motionPref);},[bus.motionPref,bus.reducedMotion,bus.contrastMore]);
 useEffect(()=>{const key=bus.highlight==='ShopTank'?'shop':bus.highlight==='SiteTank'?'site':bus.highlight?'hx':null;controller.current?.setHover(key);},[bus.highlight]);
 useEffect(()=>{const suspended=bus.reasons.some(r=>r!=='page'); suspended?controller.current?.pause('shared-viewer-or-overlay'):controller.current?.resume('shared-viewer-or-overlay');},[bus.reasons]);
 return <div ref={host} className="app-cc-ambient" aria-hidden="true"/>;
}
