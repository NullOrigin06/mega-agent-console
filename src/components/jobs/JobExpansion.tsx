import { presentationJobView } from '../../data/presentation';
import { useState } from 'react';
import type { JobSummary } from '../../types/engineering';
import {  duration, type DrawingStatus } from '../../data/view';
import { StatusBadge } from '../ui';
import { downloadDrawing } from '../../api';
import type { DrawingKind } from '../../utils/drawingSelection';
export function DrawingBadge({ status }: { status: DrawingStatus }) {
  return status === 'unknown' ? <span className="p0-ui p0-badge" data-status="unknown" aria-label="drawing: Not reported">Not reported</span> : <StatusBadge kind="drawing" status={status}/>;
}
const timestamp = (value?: string) => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not reported';
export function JobExpansion({ job }: { job: JobSummary }) {
  const view = presentationJobView(job), ms = duration(job);
  const [pending, setPending] = useState<string | null>(null), [error, setError] = useState('');
  const drawings = [ { label: 'Primary', kind: undefined, status: view.drawing, availability: view.availability }, { label: 'General arrangement', kind: 'ga' as const, status: view.gaDrawing, availability: view.gaAvailability }, ...(['ts','bf'] as const).map(kind => ({ label: kind === 'ts' ? 'Tube sheet' : 'Bonnet flange', kind, ...view.extraDrawings[kind] })) ];
  const download = async (kind?: DrawingKind) => { setError(''); setPending(kind || 'primary'); try { await downloadDrawing(job.id, kind); } catch (e) { setError(e instanceof Error ? e.message : 'Download failed.'); } finally { setPending(null); } };
  return <div className="app-jobs-expansion" id={`detail-${job.id}`}>
    <section><h3>Calculation summary</h3><StatusBadge kind="calculation" status={job.status}/><dl><dt>Workflow</dt><dd>{job.module}</dd><dt>Shell ID</dt><dd>{job.shellId.toLocaleString()} mm</dd></dl><span className="app-jobs-caption">Failure reason</span><p>{job.errorMessage || 'Not reported'}</p></section>
    <section><h3>Drawing set</h3>{drawings.map(d => <div className="app-jobs-drawing" key={d.label}><span>{d.label}</span><DrawingBadge status={d.status}/>{d.availability.available && <button disabled={pending !== null} onClick={() => void download(d.kind)}>{pending === (d.kind || 'primary') ? 'Downloading…' : `Download ${d.label}`}</button>}</div>)}{error && <p role="alert">{error}</p>}</section>
    <section><h3>Run record</h3><dl><dt>Submitted</dt><dd>{timestamp(job.createdAt)}</dd><dt>Completed</dt><dd>{timestamp(job.completedAt)}</dd><dt>Submit-to-completion duration</dt><dd>{ms === undefined ? 'Not reported' : `${(ms / 1000).toLocaleString()} s`}</dd><dt>Agent</dt><dd>Not reported</dd></dl><details><summary>Full job identifier</summary><p className="app-jobs-full-id">{job.id}</p></details></section>
  </div>;
}
