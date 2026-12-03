export function successProgress(elapsed: number, reduced = false) { return Math.min(1, Math.max(0, (elapsed - 120) / (reduced ? 320 : 950))); }
export function successFrame(u: number, reduced = false) {
 const s = (a:number,b:number) => { const t=Math.min(1,Math.max(0,(u-a)/(b-a)));return t*t*(3-2*t); };
 if(reduced) return {y:0,scale:1,plate:1,annotations:1-s(0,1),scene:1-s(0,1)};
 return {y:-6*s(0,.12)+6*s(.12,.25),scale:1+.22*s(.25,.8),plate:1-s(.3,.62),annotations:1-s(0,.3),scene:1-s(.55,.95)};
}
