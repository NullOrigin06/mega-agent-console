import { presentationJobView } from '../../data/presentation';
import { Fragment, memo, type KeyboardEvent } from 'react';
import type { JobSummary } from '../../types/engineering';

import { StatusBadge, ModuleIcon } from '../ui';
import { moduleGroup } from '../../utils/moduleGroup';
import { MODULE_SHORT_NAMES } from '../../constants/moduleColors';
import { JobExpansion, DrawingBadge } from './JobExpansion';
const timestamp = (value: string) => Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Not reported';
export const JobRow = memo(function JobRow({ job, expanded, selected, onView, onExpand, onDelete, onNavigate }: { job: JobSummary; expanded: boolean; selected: boolean; onView: (id: string) => void; onExpand: (id: string) => void; onDelete: (id: string) => void; onNavigate: (e: KeyboardEvent<HTMLTableRowElement>) => void }) {
  const group = moduleGroup(job.module);
  return <Fragment><tr data-job-row={job.id} tabIndex={0} aria-label={`Job ${job.id}`} className={selected ? 'app-jobs-selected' : ''} onClick={() => onView(job.id)} onKeyDown={e => { if (e.target !== e.currentTarget) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onExpand(job.id); } else onNavigate(e); }}>
    <td data-label="Job identifier"><span className="app-jobs-id" title={job.id}>{job.id}</span><small>{job.module}</small></td>
    <td data-label="Module"><span className="app-jobs-module"><ModuleIcon kind={group === 'ShopTank' ? 'shop' : group === 'SiteTank' ? 'site' : 'hx'}/>{MODULE_SHORT_NAMES[group]}</span></td>
    <td data-label="Shell ID mm" className="app-jobs-numeric">{job.shellId.toLocaleString()}</td>
    <td data-label="Calculation"><StatusBadge kind="calculation" status={job.status}/></td>
    <td data-label="Drawing"><DrawingBadge status={presentationJobView(job).drawing}/></td>
    <td data-label="Submitted" className="app-jobs-time">{timestamp(job.createdAt)}</td>
    <td data-label="Actions"><div className="app-jobs-actions" onClick={e => e.stopPropagation()}><button onClick={() => onView(job.id)}>View</button><button aria-expanded={expanded} aria-controls={`detail-${job.id}`} onClick={() => onExpand(job.id)}>{expanded ? 'Collapse' : 'Expand'}</button><button className="app-jobs-danger" title={`Delete ${job.id}`} aria-label={`Delete ${job.id}`} onClick={() => onDelete(job.id)}>Delete</button></div></td>
  </tr>{expanded && <tr className="app-jobs-detail-row"><td colSpan={7}><JobExpansion job={job}/></td></tr>}</Fragment>;
});
