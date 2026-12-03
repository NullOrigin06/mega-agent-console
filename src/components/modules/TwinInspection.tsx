import {Suspense, lazy, useState, useEffect, useRef} from 'react';
import type {JobSummary,ModuleKind} from '../../types/engineering';
import {moduleGroup} from '../../utils/moduleGroup';
import {useTwinVesselSpec} from '../cad/useTwinVesselSpec';
import {useTankTwinSpec} from '../cad/useTankTwinSpec';
import {useGaTwinSpec} from '../cad/useGaTwinSpec';
import {useAmbientSuspend} from '../ambient/useAmbientBus';
const VesselViewport3D = lazy(() =>
  import("../cad/VesselViewport3D").then((m) => ({ default: m.VesselViewport3D }))
);
const HeatExchangerGlbViewport3D = lazy(() =>
  import("../cad/HeatExchangerGlbViewport3D").then((m) => ({ default: m.HeatExchangerGlbViewport3D }))
);
const TankViewport3D = lazy(() => import("../cad/TankViewport3D").then((m) => ({ default: m.TankViewport3D })));
const GeneralArrangementViewport3D = lazy(() =>
  import("../cad/GeneralArrangementViewport3D").then((m) => ({ default: m.GeneralArrangementViewport3D }))
);

type TwinKind = "HeatExchangerFab" | "HeatExchangerDetailed" | "GeneralArrangement" | "ShopTank" | "SiteTank";
const TWINS: Array<{ kind: TwinKind; label: string }> = [
  { kind: "HeatExchangerFab", label: "Heat Exchanger" },
  { kind: "HeatExchangerDetailed", label: "Heat Exchanger (detailed)" },
  { kind: "GeneralArrangement", label: "General Arrangement" },
  { kind: "ShopTank", label: "Shop Tank" },
  { kind: "SiteTank", label: "Site Tank" },
];


export function TwinInspection({jobs,onSelectModule}:{jobs:JobSummary[];onSelectModule:(m:ModuleKind)=>void}) {
 const [showVessel,setShowVessel]=useState(false),[twin,setTwin]=useState<TwinKind>('HeatExchangerFab');
 const trigger=useRef<HTMLButtonElement>(null);
 const vesselSpec=useTwinVesselSpec(jobs),shopSpec=useTankTwinSpec(jobs,'ShopTank',showVessel),siteSpec=useTankTwinSpec(jobs,'SiteTank',showVessel),gaSpec=useGaTwinSpec(jobs,showVessel);
 useAmbientSuspend('twin3d',showVessel);
 useEffect(()=>{window.dispatchEvent(new CustomEvent('mega:viewer-active',{detail:{active:showVessel}}));return ()=>{window.dispatchEvent(new CustomEvent('mega:viewer-active',{detail:{active:false}}));};},[showVessel]);
 const jobId=twin==='HeatExchangerDetailed'?null:twin==='HeatExchangerFab'?vesselSpec.jobId:twin==='GeneralArrangement'?gaSpec.jobId:twin==='ShopTank'?shopSpec.jobId:siteSpec.jobId;
 function close(){setShowVessel(false);trigger.current?.focus();}
 return <section className="app-cc-twin">
 <button ref={trigger} type="button" className="app-cc-twin-trigger" aria-expanded={showVessel} aria-controls="app-cc-inspection" onClick={()=>setShowVessel(v=>!v)}><span>Digital-twin inspection <small>Five views · orbit, inspect and explore</small></span><span>{showVessel?'Collapse -':'Expand +'}</span></button>
 {showVessel&&<div id="app-cc-inspection"><p className="app-cc-model-source">{jobId?`Job model · ${jobId}`:'Reference model · illustrative equipment, independent of job output'}</p><Suspense fallback={<p role="status">Loading 3D viewport…</p>}>            <div className="twin-switcher" role="tablist" aria-label="Digital twin">
              {TWINS.map((t) => (
                <button key={t.kind} type="button" role="tab" aria-selected={twin === t.kind} tabIndex={twin===t.kind?0:-1}
                  onKeyDown={e=>{const i=TWINS.findIndex(v=>v.kind===twin);const next=e.key==='ArrowRight'?(i+1)%TWINS.length:e.key==='ArrowLeft'?(i+TWINS.length-1)%TWINS.length:e.key==='Home'?0:e.key==='End'?TWINS.length-1:-1;if(next>=0){e.preventDefault();setTwin(TWINS[next].kind);(e.currentTarget.parentElement?.children[next] as HTMLButtonElement)?.focus();}}}
                  className={twin === t.kind ? "active" : ""} onClick={() => setTwin(t.kind)}>
                  {t.label}
                </button>
              ))}
            </div>
            {twin === "HeatExchangerFab" ? (
              <VesselViewport3D spec={vesselSpec} onSelectModule={(m) => onSelectModule(moduleGroup(m))} onClose={close} />
            ) : twin === "HeatExchangerDetailed" ? (
              <HeatExchangerGlbViewport3D key={twin} onClose={close} />
            ) : twin === "GeneralArrangement" ? (
              <GeneralArrangementViewport3D key={twin} spec={gaSpec} onClose={close} />
            ) : (
              <TankViewport3D key={twin} spec={twin === "ShopTank" ? shopSpec : siteSpec} onClose={close} />
            )}
</Suspense></div>}
 </section>;
}
