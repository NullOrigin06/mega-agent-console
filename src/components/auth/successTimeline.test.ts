import {expect,it} from 'vitest';
import {successFrame,successProgress} from './successTimeline';
it('uses the locked stamp lead-in and full motion duration',()=>{
 expect(successProgress(120)).toBe(0);expect(successProgress(595)).toBe(.5);expect(successProgress(1070)).toBe(1);
});
it('coordinates plate, annotations and dissolve at normalized reference times',()=>{
 const smooth=(a:number,b:number,u:number)=>{const t=Math.min(1,Math.max(0,(u-a)/(b-a)));return t*t*(3-2*t);};
 for(const u of [.1,.3,.5,.7,.9]){
 const f=successFrame(u);expect(f.y).toBeCloseTo(-6*smooth(0,.12,u)+6*smooth(.12,.25,u));expect(f.scale).toBeCloseTo(1+.22*smooth(.25,.8,u));expect(f.plate).toBeCloseTo(1-smooth(.30,.62,u));expect(f.annotations).toBeCloseTo(1-smooth(0,.3,u));expect(f.scene).toBeCloseTo(1-smooth(.55,.95,u));
 }
});
