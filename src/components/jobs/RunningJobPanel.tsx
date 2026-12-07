import { useEffect, useState } from 'react';
import type { JobSummary } from '../../types/engineering';
import type { PairedAgentInfo } from '../../api';
import { elapsedSinceSubmission } from '../../data/view';

export function RunningJobPanel({ job, onView }: { job: JobSummary; agents?: PairedAgentInfo[]; onView: (id: string) => void }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer); }, []);
  const ms = elapsedSinceSubmission(job, now);
  const seconds = ms === undefined ? undefined : Math.floor(ms / 1000);
  const elapsed = seconds === undefined ? 'Not reported' : seconds < 60 ? `${seconds}s` : seconds < 3600 ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : seconds < 86400 ? `${Math.floor(seconds / 3600)}h ${Math.floor(seconds % 3600 / 60)}m` : `${Math.floor(seconds / 86400)}d ${Math.floor(seconds % 86400 / 3600)}h`;
  return <article className="app-jobs-active-run" aria-label={`Active job ${job.id}`}>
    <button className="app-jobs-id" title={job.id} onClick={() => onView(job.id)}>{job.id}</button>
    <div className="app-jobs-ruler"><span>Submitted</span><i aria-hidden="true"/><span>Now</span></div>
    <p>{elapsed} elapsed since submission · {new Date(job.createdAt).toLocaleString()}</p>
  </article>;
}
