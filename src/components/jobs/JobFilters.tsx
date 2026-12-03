import type { RefObject } from 'react';
import { VISIBLE_MODULE_OPTIONS } from '../../constants/modules';
import { MODULE_SHORT_NAMES } from '../../constants/moduleColors';
import type { RegisterState } from '../../persistence';
export function JobFilters({ state, update, reset, searchRef }: { state: RegisterState; update: (patch: Partial<RegisterState>) => void; reset: () => void; searchRef: RefObject<HTMLInputElement | null> }) {
  const f = state.filters;
  const filter = (key: string, value: string) => update({ filters: { ...f, _page: '0', [key]: value } });
  const preset = (value: string) => {
    const end = new Date(), start = new Date();
    if (value === 'week') start.setDate(start.getDate() - 6);
    const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    update({ filters: { ...f, _page: '0', date: value, from: value === 'all' || value === 'custom' ? '' : localDate(start), to: value === 'all' || value === 'custom' ? '' : localDate(end) } });
  };
  const reversed = !!(f.from && f.to && f.from > f.to);
  return <section className="app-jobs-toolbar" aria-label="Filter jobs">
    <input ref={searchRef} aria-label="Search jobs" type="search" placeholder="Search Shell ID, Job ID, or errors..." value={f.q ?? ''} onChange={e => filter('q', e.target.value)}/>
    <label>Module<select value={f.module || 'All'} onChange={e => filter('module', e.target.value)}><option>All</option>{VISIBLE_MODULE_OPTIONS.map(m => <option key={m.kind} value={m.kind}>{MODULE_SHORT_NAMES[m.kind]}</option>)}</select></label>
    <label>Calculation<select value={f.status || 'All'} onChange={e => filter('status', e.target.value)}>{['All','queued','running','completed','failed'].map(s => <option key={s}>{s}</option>)}</select></label>
    <label>Drawing<select value={f.drawing || 'All'} onChange={e => filter('drawing', e.target.value)}>{['All','unknown','not_generated','generating','generated','failed'].map(s => <option key={s} value={s}>{s === 'unknown' ? 'Unknown / Not reported' : s.replace('_',' ')}</option>)}</select></label>
    <details className="app-jobs-date"><summary>Date range</summary><div><label>Preset<select value={f.date || 'all'} onChange={e => preset(e.target.value)}><option value="all">All dates</option><option value="today">Today</option><option value="week">Last 7 days</option><option value="custom">Custom range</option></select></label>{['from','to'].map(k => <label key={k}>{k === 'from' ? 'From' : 'To'}<input aria-invalid={reversed} type="date" value={f[k] || ''} onChange={e => update({ filters: { ...f, _page: '0', date: 'custom', [k]: e.target.value } })}/></label>)}{reversed && <p role="alert">End date must be on or after start date. Date filters are paused until corrected.</p>}</div></details>
    <label className="app-jobs-density">Density<select value={state.density} onChange={e => update({ density: e.target.value as RegisterState['density'] })}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
    <button onClick={reset}>Reset</button>
  </section>;
}
