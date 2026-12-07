import { afterEach, expect, it, vi } from 'vitest';
import { getJob, listJobs, applyRuntimeApiBaseUrl } from '../api/realApi';
const base = {id:'p4',module:'TubeSheet',shellId:700,status:'completed',createdAt:'2026-01-01T00:00:00Z'};
afterEach(()=>vi.unstubAllGlobals());
for (const reported of [false,true]) {
 it(`adds raw drawing evidence without changing legacy defaults: ${reported}`,async()=>{
  applyRuntimeApiBaseUrl('https://p4.invalid');
  const raw={...base,...(reported?{drawingStatus:'not_generated',gaDrawingStatus:'not_generated'}:{}),extraDrawings:{ts:reported?{status:'not_generated'}:{}}};
  const fetch=vi.fn().mockResolvedValue(new Response(JSON.stringify(raw)));vi.stubGlobal('fetch',fetch);
  const detail=await getJob('p4');
  expect(detail).toMatchObject({drawingStatus:'not_generated',gaDrawingStatus:'not_generated',drawingStatusReported:reported,gaDrawingStatusReported:reported,extraDrawings:{ts:{status:'not_generated',statusReported:reported}}});
  fetch.mockResolvedValue(new Response(JSON.stringify([raw])));
  expect((await listJobs())[0]).toMatchObject({drawingStatusReported:reported,gaDrawingStatusReported:reported});
 });
}
