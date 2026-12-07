import { presentationJobView } from '../../data/presentation';
import { useState, useMemo, useRef, useEffect, useLayoutEffect, useCallback, type KeyboardEvent } from 'react';
import * as D from '@radix-ui/react-dialog';
import type { JobSummary } from '../../types/engineering';
import type { PairedAgentInfo } from '../../api';
import { moduleGroup } from '../../utils/moduleGroup';
import { getAuthSession } from '../../utils/authSession';
import { useJobsRegisterState, writeStored, storageKey, type RegisterState } from '../../persistence';
import { listState, provenance,  type QueryEvidence } from '../../data/view';
import { Skeleton, EmptyState, CornerTicks } from '../ui';
import { useAmbientSuspend } from '../ambient/useAmbientBus';
import { RunningJobPanel } from './RunningJobPanel';
import { JobFilters } from './JobFilters';
import { JobsStatistics } from './JobsStatistics';
import { JobRow } from './JobRow';
import '../../styles/app/jobs-dashboard.css';

interface JobListProps {
  jobs: JobSummary[]; agents?: PairedAgentInfo[]; selectedJobId?: string | null;
  onSelectJob: (id: string) => void; onGoToModules: () => void; onDeleteJob: (id: string) => Promise<void>;
  /** P4 supplies evidence from the existing jobs query; success alone never proves live connectivity. */
  queryEvidence?: QueryEvidence; accountId?: string; onRetry?: () => void;
}
const errorMessages = { network: 'API unreachable', auth: 'Sign in required', forbidden: 'Access denied', server: 'The jobs server encountered an error', http: 'The jobs request failed', unknown: 'Unable to load jobs' };
export function JobList({ jobs, agents = [], selectedJobId, onSelectJob, onGoToModules, onDeleteJob, queryEvidence, accountId, onRetry }: JobListProps) {
  const account = accountId || getAuthSession()?.userId || 'anonymous';
  const [state, setState] = useJobsRegisterState(account);
  const current = useRef(state);
  useLayoutEffect(() => { current.current = state; }, [state]);
  const scroll = useRef<HTMLDivElement>(null), search = useRef<HTMLInputElement>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<string | null>(null), [deleting, setDeleting] = useState(false), [deleteError, setDeleteError] = useState('');
  const returnFocus = useRef<HTMLElement | null>(null);
  const [offline, setOffline] = useState(() => !navigator.onLine);
  useAmbientSuspend('page', true);
  useEffect(() => { const update = () => setOffline(!navigator.onLine); window.addEventListener('online', update); window.addEventListener('offline', update); return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); }; }, []);
  const update = (patch: Partial<RegisterState>) => setState(() => ({ ...current.current, ...patch, scrollTop: patch.scrollTop ?? scroll.current?.scrollTop ?? current.current.scrollTop }));
  const reset = () => { if (scroll.current) { scroll.current.scrollTop = 0; scroll.current.scrollLeft = 0; } update({ filters: {}, sort: 'submitted-desc', density: 'comfortable', scrollTop: 0 }); };
  const f = state.filters, reversed = !!(f.from && f.to && f.from > f.to);
  const filtered = useMemo(() => {
    const result = jobs.filter(j => {
      const day = new Date(j.createdAt); const date = Number.isFinite(day.getTime()) ? `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}` : '';
      return (!f.module || f.module === 'All' || moduleGroup(j.module) === f.module) && (!f.status || f.status === 'All' || j.status === f.status) && (!f.drawing || f.drawing === 'All' || presentationJobView(j).drawing === f.drawing) && (!f.q?.trim() || `${j.id} ${j.shellId} ${j.module} ${j.errorMessage || ''}`.toLowerCase().includes(f.q.toLowerCase().trim())) && (reversed || ((!f.from || date >= f.from) && (!f.to || date <= f.to)));
    });
    const [key, dir] = state.sort.split('-');
    const value = (j: JobSummary) => key === 'submitted' ? Date.parse(j.createdAt) || 0 : key === 'drawing' ? presentationJobView(j).drawing : key === 'shell' ? j.shellId : key === 'status' ? j.status : key === 'module' ? j.module : j.id;
    return result.sort((a,b) => { const x = value(a), y = value(b); return (typeof x === 'number' && typeof y === 'number' ? x-y : String(x).localeCompare(String(y))) * (dir === 'desc' ? -1 : 1) || a.id.localeCompare(b.id); });
  }, [jobs, f, state.sort, reversed]);
  const evidence = { hasData: true, ...queryEvidence, offline: offline || queryEvidence?.offline };
  const status = listState(evidence, jobs.length, filtered.length), source = provenance(evidence);
  const paginated = filtered.length > 200;
  const page = paginated ? Math.max(0, Math.min(Math.ceil(filtered.length / 100) - 1, Number(f._page) || 0)) : 0;
  const visible = paginated ? filtered.slice(page * 100, (page + 1) * 100) : filtered;
  const initialLoading = status.state === 'initialLoading', loadError = status.state === 'error';
  const toggle = useCallback((id: string) => setExpanded(prev => { const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next; }), []);
  useLayoutEffect(() => { if (scroll.current) { scroll.current.scrollTop = current.current.scrollTop; scroll.current.scrollLeft = Number(current.current.filters._scrollLeft) || 0; } const y = Number(current.current.filters._windowY); if (y > 0) window.scrollTo(0, y); }, [account, initialLoading, loadError, page]);
  useEffect(() => { const saveWindow = () => { const next = { ...current.current, filters: { ...current.current.filters, _windowY: String(window.scrollY) } }; current.current = next; writeStored('session', storageKey(account, 'jobs-register'), next); }; window.addEventListener('scroll', saveWindow, { passive: true }); return () => window.removeEventListener('scroll', saveWindow); }, [account]);
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      const editing = e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]');
      if (e.key === '/' && !editing && !confirm && !e.ctrlKey && !e.metaKey) { e.preventDefault(); search.current?.focus(); }
      if (e.key === 'Escape' && !confirm) { setExpanded(new Set()); document.querySelectorAll<HTMLDetailsElement>('.app-jobs-toolbar details[open]').forEach(d => { d.open = false; d.querySelector('summary')?.focus(); }); }
    }; document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [confirm]);
  const navigate = useCallback((e: KeyboardEvent<HTMLTableRowElement>) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); const rows = [...(scroll.current?.querySelectorAll<HTMLTableRowElement>('[data-job-row]') || [])]; const i = rows.indexOf(e.currentTarget); rows[Math.max(0, Math.min(rows.length-1, i + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus(); }, []);
  const deleteJob = async (id: string) => { if (deleting) return; setDeleting(true); setDeleteError(''); try { await onDeleteJob(id); setConfirm(null); } catch (e) { setDeleteError(e instanceof Error ? e.message : 'Unable to delete job. Try again.'); } finally { setDeleting(false); } };
  const requestDelete = (id: string) => { if (confirm === id) { void deleteJob(id); return; } returnFocus.current = [...(scroll.current?.querySelectorAll<HTMLButtonElement>('button[title]') || [])].find(b => b.title === `Delete ${id}`) || document.activeElement as HTMLElement; setDeleteError(''); setConfirm(id); };
  const terminal = status.state === 'initialLoading' || (status.state === 'error') || (status.state === 'offline' && (!evidence.hasData || jobs.length === 0));
  const running = useMemo(() => jobs.filter(j => j.status === 'running').sort((a,b) => b.createdAt.localeCompare(a.createdAt)), [jobs]);
  return <div className="app-jobs" data-ambient-quiet>
    <header className="app-jobs-heading"><div><span className="app-jobs-caption">OPERATIONS / JOB REGISTER</span><h1>Every run, accounted for.</h1><p>Calculation and drawing records, independently reported.</p></div><button className="app-jobs-primary" onClick={onGoToModules}>New job ↗</button></header>
    {['staleAfterFailedRefresh','offline'].includes(status.state) && <div role="status" className="app-jobs-notice">{status.state === 'offline' ? 'Offline · Showing available records.' : 'Refresh failed · Showing stale records.'} {source.error && errorMessages[source.error.kind]} {onRetry && <button onClick={onRetry}>Retry</button>}</div>}
    {terminal ? status.state === 'initialLoading' ? <section aria-label="Loading jobs" className="app-jobs-loading">{Array.from({length:6}, (_,i) => <Skeleton key={i} label={i === 0 ? 'Loading jobs register' : 'Loading record'}/>)}</section> : <div role="alert"><EmptyState title={status.state === 'offline' ? 'Offline' : errorMessages[status.error?.kind || 'unknown']} description={status.state === 'offline' ? 'Connect to a network to load jobs.' : 'Your jobs could not be loaded. Try again when the service is available.'} action={onRetry && <button onClick={onRetry}>Retry</button>}/></div> : <>
      <JobsStatistics jobs={jobs} provenance={source}/>
      {running.length > 0 && <section className="app-jobs-active" aria-label="Active calculations"><div className="app-jobs-active-label"><span className="app-jobs-caption">ACTIVE CALCULATIONS</span><p>Elapsed since submission</p></div>{running.map(job => <RunningJobPanel key={job.id} job={job} agents={agents} onView={onSelectJob}/>)}</section>}
      <JobFilters state={state} update={update} reset={reset} searchRef={search}/>
      <section className="app-jobs-register"><CornerTicks/><div className="app-jobs-table-caption"><span role="status">{filtered.length} of {jobs.length} loaded jobs</span><span>Calculation and drawing reported separately</span></div>
      {paginated && <nav className="app-jobs-pagination" aria-label="Register pages"><button disabled={page === 0} onClick={() => update({filters:{...f,_page:String(page-1)},scrollTop:0})}>Previous</button><span>Page {page+1} of {Math.ceil(filtered.length/100)}  /  100 rows per page</span><button disabled={(page+1)*100 >= filtered.length} onClick={() => update({filters:{...f,_page:String(page+1)},scrollTop:0})}>Next</button></nav>}
      <div className="app-jobs-scroll" ref={scroll} onScroll={e => { const next = { ...current.current, scrollTop: e.currentTarget.scrollTop, filters: { ...current.current.filters, _scrollLeft: String(e.currentTarget.scrollLeft) } }; current.current = next; writeStored('session', storageKey(account, 'jobs-register'), next); }}>
        <table aria-label="Engineering Jobs Table" data-density={state.density}><thead><tr>{[['id','Job identifier'],['module','Module / workflow'],['shell','Shell ID mm'],['status','Calculation'],['drawing','Drawing'],['submitted','Submitted']].map(([key,label]) => <th key={key} scope="col" aria-sort={state.sort.startsWith(`${key}-`) ? state.sort.endsWith('-desc') ? 'descending' : 'ascending' : 'none'}><button onClick={() => update({sort:`${key}-${state.sort === `${key}-asc` ? 'desc' : 'asc'}`})}>{label}{state.sort.startsWith(`${key}-`) ? state.sort.endsWith('-desc') ? ' ↓' : ' ↑' : ''}</button></th>)}<th scope="col">Actions</th></tr></thead><tbody>
        {visible.map(job => <JobRow key={job.id} job={job} expanded={expanded.has(job.id)} selected={selectedJobId === job.id} onView={onSelectJob} onExpand={toggle} onDelete={requestDelete} onNavigate={navigate}/>)}
        {filtered.length === 0 && <tr className="app-jobs-empty"><td colSpan={7}><EmptyState title={jobs.length ? 'No matching jobs' : 'Your first run starts here'} description={jobs.length ? 'Try another search, module, status or date range.' : 'Submit an engineering job to begin your register.'} action={<button onClick={jobs.length ? reset : onGoToModules}>{jobs.length ? 'Reset filters' : 'New job'}</button>}/></td></tr>}
        </tbody></table></div><footer className="app-jobs-table-caption"><span>↑ ↓ Navigate rows · Enter expand · Esc close · / Search</span><span>MEGA / ENGINEERING REGISTER</span></footer></section>
    </>}
    <D.Root open={confirm !== null} onOpenChange={open => { if (!open && !deleting) setConfirm(null); }}><D.Portal container={document.querySelector('.app-jobs')}><D.Overlay className="app-jobs-dialog-overlay"/><D.Content className="app-jobs-dialog" onCloseAutoFocus={e => { e.preventDefault(); returnFocus.current?.focus(); }}><D.Title>Delete {confirm}?</D.Title><D.Description>This will permanently delete the job shown below.</D.Description><p className="app-jobs-full-id">{confirm}</p>{deleteError && <p role="alert">{deleteError}</p>}<div><D.Close asChild><button disabled={deleting}>Keep job</button></D.Close><button className="app-jobs-danger" disabled={deleting} onClick={() => confirm && void deleteJob(confirm)}>{deleting ? 'Deleting…' : 'Delete job'}</button></div></D.Content></D.Portal></D.Root>
  </div>;
}
