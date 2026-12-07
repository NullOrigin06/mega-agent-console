import type { JobSummary, JobDetail } from '../types/engineering';
import type { PairedAgentInfo } from '../types/auth';
import { jobView, agentView } from './view';
/** Bridge additive presence flags into the frozen P0 raw-evidence input. */
export function presentationJobView(job: JobSummary | JobDetail) {
  const detail = job as JobDetail;
  const raw: Record<string, unknown> = {};
  for (const key of ['drawingStatus', 'gaDrawingStatus'] as const) {
    if (job[`${key}Reported`] !== false) raw[key] = job[key];
  }
  raw.extraDrawings = Object.fromEntries(Object.entries(detail.extraDrawings ?? {}).map(([kind,value]) => [kind, value?.statusReported === false ? {} : {status:value?.status}]));
  return jobView(job, raw);
}

export function presentationAgentView(agent: PairedAgentInfo) {
  return agentView(agent, {
    ...(agent.onlineReported !== false ? { online: agent.online } : {}),
    ...(agent.pairedAtReported !== false ? { pairedAt: agent.pairedAt } : {}),
  });
}
