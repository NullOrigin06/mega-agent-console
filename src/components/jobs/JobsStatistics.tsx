import { FreshnessChip } from '../layout/PresentationStatus';
import { useMemo } from 'react';
import type { JobSummary } from '../../types/engineering';
import { statistics, validDate, type DataProvenance } from '../../data/view';
import { Sparkline } from '../ui';
export function JobsStatistics({ jobs, provenance }: { jobs: JobSummary[]; provenance: DataProvenance }) {
  const stats = useMemo(() => statistics(jobs), [jobs]);
  const dates = useMemo(() => [...new Set(jobs.map(j => validDate(j.createdAt)?.toISOString().slice(0, 10)).filter((d): d is string => !!d))].sort().slice(-7), [jobs]);
  return <section aria-label="Loaded dataset statistics" className="app-jobs-statistics">
    <div className="app-jobs-provenance"><span>LOADED DATASET</span><FreshnessChip provenance={provenance}/></div>
    <div className="app-jobs-stats">{(['total', 'running', 'queued', 'completed', 'failed'] as const).map(key => <div className="app-jobs-stat" key={key}>
      <span>{key === 'total' ? 'Loaded jobs' : key}</span><strong>{key === 'total' ? stats.total : stats.calculation[key]}</strong>
      <Sparkline label={`${key}: submissions by day in loaded dataset, ${dates.join(', ')}`} values={dates.map(d => jobs.filter(j => j.createdAt.slice(0, 10) === d && (key === 'total' || j.status === key)).length)}/>
    </div>)}</div>
  </section>;
}
