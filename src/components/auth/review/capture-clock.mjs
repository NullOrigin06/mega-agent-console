// Browser instrumentation only. Drive the unmodified requestAnimationFrame timeline.
export const freezeClock = `(()=>{const nativeTimeout=window.setTimeout;window.setTimeout=(cb,ms,...args)=>ms===1100?0:nativeTimeout(cb,ms,...args);window.__captureClock={now:10000,seq:1000000,queue:new Map()};performance.now=()=>__captureClock.now;window.requestAnimationFrame=cb=>{const id=++__captureClock.seq;__captureClock.queue.set(id,cb);return id;};const nativeCancel=window.cancelAnimationFrame;window.cancelAnimationFrame=id=>id>1000000?__captureClock.queue.delete(id):nativeCancel(id);})()`;
export const advanceClock = elapsed => `(()=>{__captureClock.now=10000+${elapsed};const jobs=[...__captureClock.queue.values()];__captureClock.queue.clear();jobs.forEach(cb=>cb(__captureClock.now));})()`;

