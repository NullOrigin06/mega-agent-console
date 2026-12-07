import {afterEach,it,expect,vi} from 'vitest';
import * as api from '../api/realApi';
import {canGenerateSelected,normalizeSelection,toggleDrawing} from '../utils/drawingSelection';
const base={id:'p4-invariant',module:'TubeSheet',shellId:700,status:'completed',createdAt:'2026-01-01T00:00:00Z'};
const strip=(value:unknown):unknown=>Array.isArray(value)?value.map(strip):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([k])=>!k.endsWith('Reported')).map(([k,v])=>[k,strip(v)])):value;
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals()});
it('preserves detail defaults and byte-identical raw list fields with absent vs explicit status',async()=>{
 api.applyRuntimeApiBaseUrl('https://p4.invalid');const results=[];
 for(const reported of [false,true]){const raw={...base,...(reported?{drawingStatus:'not_generated',gaDrawingStatus:'not_generated'}:{}),extraDrawings:{ts:reported?{status:'not_generated'}:{}}};const f=vi.fn().mockResolvedValue(new Response(JSON.stringify(raw)));vi.stubGlobal('fetch',f);const detail=await api.getJob(base.id);f.mockResolvedValue(new Response(JSON.stringify([raw])));expect(JSON.stringify(strip(await api.listJobs()))).toBe(JSON.stringify([raw]));results.push(JSON.stringify(strip(detail)))}expect(results[0]).toBe(results[1]);
});
for(const reported of [false,true])it(`preserves selection, eligibility, retry request, submission and agent/download endpoints with evidence ${reported}`,async()=>{
 api.applyRuntimeApiBaseUrl('https://p4.invalid');const raw={...base,...(reported?{drawingStatus:'not_generated',gaDrawingStatus:'not_generated'}:{})};const f=vi.fn().mockResolvedValue(new Response(JSON.stringify(raw)));vi.stubGlobal('fetch',f);const job=await api.getJob(base.id);if(!job)throw new Error("Expected adapted job");
 expect(canGenerateSelected({hasAgent:true,isTriggering:false,selected:['ga'],statuses:[job.gaDrawingStatus!]})).toBe(true);expect(canGenerateSelected({hasAgent:true,isTriggering:false,selected:['ga'],statuses:['generating']})).toBe(false);expect(normalizeSelection(['bf','ga','bf'])).toEqual(['ga','bf']);expect(toggleDrawing(['bf'],'ga')).toEqual(['ga','bf']);
 f.mockClear();f.mockImplementation(async()=>new Response('{}'));for(let i=0;i<2;i++)await api.generateDrawing(job.id,'synthetic-agent',['ga','ts','ga']);expect(f.mock.calls.map(c=>c[1].body)).toEqual(['{"agentId":"synthetic-agent","drawings":["ga","ts"]}','{"agentId":"synthetic-agent","drawings":["ga","ts"]}']);
 const request={module:'TubeSheet' as const,hta:50,tubeOD:25,tubeLength:3000,noOfPass:2};f.mockClear();f.mockImplementation(async()=>new Response(JSON.stringify(raw)));await api.submitJob(request);expect(f.mock.calls[0][1].body).toBe(JSON.stringify(request));
 f.mockClear();f.mockImplementation(async()=>new Response('{"agentId":"a","isOnline":true}'));await api.pairAgent(' ABC ');expect(f.mock.calls[0][0]).toContain('/agents/by-code/ABC');expect(api.drawingDownloadUrl(job.id,'ga')).toContain('/p4-invariant/drawing?kind=ga');
 f.mockClear();f.mockImplementation(async()=>new Response('no',{status:403}));await expect(api.downloadDrawing(job.id,'ga')).rejects.toThrow('403');expect(f).toHaveBeenCalledTimes(1);
});

for(const online of [undefined,false,true])it(`agent evidence retains normalized values for online=${online}`,async()=>{
 api.applyRuntimeApiBaseUrl('https://p4.invalid');
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify([{agentId:'a',pairedAt:'2026-01-01',...(online===undefined?{}:{online})}]))));
 const [agent]=await api.listAgents();
 expect(agent.online).toBe(online??false);
 expect(agent.onlineReported).toBe(online!==undefined);
 const {presentationAgentView}=await import('../data/presentation');
 expect(presentationAgentView(agent).connectivity).toBe(online===undefined?'unknown':online?'online':'offline');
 expect(agent.pairedAt).toBe('2026-01-01');
});

it('keeps workflow HTTP sequence identical with and without raw drawing/agent evidence',async()=>{
 api.applyRuntimeApiBaseUrl('https://p4.invalid');
 const traces=[];
 for(const reported of [false,true]){
  const raw={...base,...(reported?{drawingStatus:'not_generated',gaDrawingStatus:'not_generated'}:{})};
  const trace:unknown[]=[];
  vi.stubGlobal('fetch',vi.fn(async(url,options)=>{
   trace.push([String(url),options]);
   return new Response(JSON.stringify(String(url).endsWith('/agents')?[{agentId:'a',pairedAt:'2026-01-01',...(reported?{online:false}:{})}]:String(url).endsWith('/jobs')&&options?.method!=='POST'?[raw]:raw));
  }));
  // List -> roster -> detail poll -> submission -> detail poll -> generation/retry -> download -> pairing.
  await api.listJobs(); await api.listAgents(); await api.getJob(base.id);
  await api.submitJob({module:'TubeSheet',hta:50,tubeOD:25,tubeLength:3000,noOfPass:2});
  await api.getJob(base.id);
  await api.generateDrawing(base.id,'a',['ga','ts']); await api.generateDrawing(base.id,'a',['ga','ts']);
  // An HTTP failure avoids DOM download effects while exercising the authenticated request.
  vi.stubGlobal('fetch',vi.fn(async(url,options)=>{trace.push([String(url),options]);return new Response('blocked',{status:403})}));
  await expect(api.downloadDrawing(base.id,'ga')).rejects.toThrow('403');
  vi.stubGlobal('fetch',vi.fn(async(url,options)=>{trace.push([String(url),options]);return new Response('{"agentId":"a","isOnline":true}')}));
  await api.pairAgent(' ABC ');
  expect(trace).toHaveLength(9);traces.push(JSON.stringify(trace));
 }
 expect(traces[0]).toBe(traces[1]);
});

it('does not report null connectivity or synthesized pairing dates as raw facts',async()=>{
 api.applyRuntimeApiBaseUrl('https://p4.invalid');
 vi.stubGlobal('fetch',vi.fn(async()=>new Response('[{"agentId":"a","online":null,"pairedAt":null}]')));
 const [agent]=await api.listAgents();
 const {presentationAgentView}=await import('../data/presentation');
 expect(agent.online).toBe(false);
 expect(presentationAgentView(agent)).toMatchObject({connectivity:'unknown',pairedAt:undefined});
});
