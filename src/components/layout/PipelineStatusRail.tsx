import { FreshnessChip, rosterSummary, isRealMode } from './PresentationStatus';
import { useState } from "react";
import type { JobSummary } from "../../types/engineering";
import type { PairedAgentInfo } from "../../api";
import { provenance as provenanceView, type DataProvenance } from "../../data/view";

interface PipelineStatusRailProps { agentsReported?: boolean; jobs: JobSummary[]; agents: PairedAgentInfo[]; apiOk: boolean; provenance?: DataProvenance; }
export function PipelineStatusRail({ jobs, agents, apiOk, provenance, agentsReported = true }: PipelineStatusRailProps) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const online = agentsReported ? rosterSummary(agents).online : undefined;
  const observation = provenance ?? provenanceView({ hasData: jobs.length > 0 });
  const nodes = [
    { label: "API", value: !isRealMode() ? "sample data" : observation.source === "live" && apiOk ? "last refresh succeeded" : observation.error ? "last refresh failed" : "not confirmed", detail: "This is the jobs refresh result. A successful response can include session data and does not by itself establish a live API connection." },
    { label: "Workstation", value: online === undefined ? "Not reported" : `${online} online`, detail: online === undefined ? `Online status was not reported for the ${agents.length} known Local Agents. Connectivity does not establish CAD readiness.` : `${online} of ${agents.length} known Local Agents report online. Connectivity does not establish CAD readiness.` },
    { label: "CAD", value: "not reported", detail: "No CAD health probe is available. CAD installation, licence and readiness are not reported by agent connectivity." },
  ];
  return <div className="pipeline-rail" aria-label="Pipeline observations">
    {nodes.map(n => <div className="app-pipeline-observation" key={n.label}>
      <button className="app-pipeline-button" aria-expanded={expanded === n.label} aria-controls={`app-pipeline-${n.label}`} onClick={() => setExpanded(expanded === n.label ? null : n.label)} onKeyDown={e => { if (e.key === "Escape") setExpanded(null); }}>
        {n.label}: <span>{n.value}</span><span aria-hidden="true"> ⓘ</span>
      </button>
      {expanded === n.label && <div className="app-pipeline-popover" id={`app-pipeline-${n.label}`} role="region" aria-label={`${n.label} explanation`}>{n.detail}</div>}
    </div>)}
    <div className="app-pipeline-freshness"><FreshnessChip provenance={observation}/></div>
  </div>;
}
