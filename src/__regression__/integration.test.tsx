import {expect,it} from 'vitest';
import {presentationJobView,queryEvidence} from '../App';
import {provenance,listState} from '../data/view';
import type {JobDetail} from '../types/engineering';
const job:JobDetail={id:'p4',module:'TubeSheet',shellId:700,status:'completed',createdAt:'2026-01-01T00:00:00Z',drawingStatus:'not_generated',gaDrawingStatus:'not_generated'};
it('bridges absent, explicit and unavailable drawing evidence into frozen P0 models',()=>{
 for(const reported of [false,true,undefined]){
  const view=presentationJobView({...job,drawingStatusReported:reported,gaDrawingStatusReported:reported,extraDrawings:{ts:{status:'not_generated',statusReported:reported}}});
  const expected=reported===false?'unknown':'not_generated';expect(view.drawing).toBe(expected);expect(view.gaDrawing).toBe(expected);expect(view.extraDrawings.ts.status).toBe(expected);
 }
});
it('does not infer live jobs from a resolved query or cache writes',()=>{
 expect(provenance(queryEvidence({data:[],isSuccess:true,dataUpdatedAt:1000},false)).source).toBe('unknown');
 expect(provenance(queryEvidence({data:[],isSuccess:true},true)).source).toBe('unknown');
 expect(provenance(queryEvidence({data:[],isSuccess:true,dataUpdatedAt:1000},true)).source).toBe('live');
});
for(const [status,kind] of [[401,'auth'],[403,'forbidden'],[500,'server'],[422,'http']] as const)it(`preserves ${status} error taxonomy and stale cached records`,()=>{
 const q=queryEvidence({data:[],isError:true,error:new Error(`Real API error: ${status} failed`),dataUpdatedAt:1000,errorUpdatedAt:2000},false);
 expect(provenance(q)).toMatchObject({source:'stale',error:{kind,status},observedAt:new Date(1000)});
 expect(listState(q,1,1).state).toBe('staleAfterFailedRefresh');
});
it('exposes retry failure before final query error and network offline separately from HTTP',()=>{
 expect(provenance(queryEvidence({data:[],isFetching:true,failureReason:new TypeError('Failed to fetch')},false)).source).toBe('offline');
 expect(listState(queryEvidence({isPending:true},false),0,0).state).toBe('initialLoading');
});
