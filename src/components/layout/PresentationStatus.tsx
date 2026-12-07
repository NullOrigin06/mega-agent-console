import type { DataProvenance } from '../../data/view';
export const isRealMode = () => import.meta.env.VITE_API_MODE?.toLowerCase() === 'real';
export function observedTime(date?: Date) {
  return date && Number.isFinite(date.getTime()) ? date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : undefined;
}
export function freshnessText(p: DataProvenance, real = isRealMode()) {
  if (!real) return 'Sample data' + (p.completeness === 'partial' ? ' · Partial dataset' : '');
  const labels = { live: 'Live · updated', cached: 'Cached · updated', stale: 'Stale · last refresh failed', offline: 'Offline · last data', unknown: 'Not confirmed · observed' };
  const time = observedTime(p.observedAt);
  return `${time ? labels[p.source] + ' ' + time : labels[p.source].split(' · ')[0]}${p.completeness === 'partial' ? ' · Partial dataset' : ''}`;
}
export function FreshnessChip({provenance}: {provenance: DataProvenance}) {
  return <span className="p0-ui p0-chip">{freshnessText(provenance)}</span>;
}
export function rosterSummary(agents: readonly {online?: boolean}[]) {
  return { online: agents.every(a => typeof a.online === 'boolean') ? agents.filter(a => a.online).length : undefined, total: agents.length };
}
