/** Presentation only. Never use these models to construct a generation request. */
import type { JobSummary, JobDetail } from '../../types/engineering';
export type CalculationStatus = 'queued' | 'running' | 'completed' | 'failed';
export type DrawingStatus = 'not_generated' | 'generating' | 'generated' | 'failed' | 'unknown';
export type ErrorKind = 'network' | 'http' | 'auth' | 'forbidden' | 'server' | 'unknown';
export interface DataProvenance {
    source: 'live' | 'cached' | 'stale' | 'offline' | 'unknown';
    observedAt?: Date;
    error?: {
        kind: ErrorKind;
        status?: number;
    };
    completeness: 'complete' | 'partial' | 'unknown';
}
export type DrawingAvailability = {
    available: false;
} | {
    available: true;
    url: string;
};
export type AgentConnectivity = 'online' | 'offline' | 'unknown';
export type CadReadiness = 'ready' | 'not_ready' | 'not_reported';
export function validDate(value: unknown): Date | undefined {
    if (typeof value !== 'string')
        return;
    const parts = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
    if (!parts)
        return;
    const [, year, month, day] = parts;
    const maxDays = new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
    if (Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > maxDays)
        return;
    const n = Date.parse(value);
    return Number.isFinite(n) ? new Date(n) : undefined;
}
/** Pass the raw object BEFORE adapter defaults. Undefined means raw evidence unavailable. */
export function rawField(raw: Record<string, unknown> | undefined, key: string): {
    present: boolean;
    value: unknown;
} | undefined { return raw ? { present: Object.hasOwn(raw, key) && raw[key] != null, value: raw[key] } : undefined; }
export function drawingStatus(value: unknown, evidence?: ReturnType<typeof rawField>): DrawingStatus { const v = evidence ? (evidence.present ? evidence.value : undefined) : value; return v === 'not_generated' || v === 'generating' || v === 'generated' || v === 'failed' ? v : 'unknown'; }
/** A reported path is evidence of a file, not necessarily a browser URL. No fabricated download endpoint. */
export function drawingAvailability(value: unknown): DrawingAvailability { return typeof value === 'string' && value.trim() ? { available: true, url: value } : { available: false }; }
export interface DrawingViewModel { status: DrawingStatus; availability: DrawingAvailability; }
export interface JobViewModel {
 id:string; calculation:CalculationStatus; drawing:DrawingStatus; gaDrawing:DrawingStatus;
 availability:DrawingAvailability; gaAvailability:DrawingAvailability;
 extraDrawings:Record<'ts'|'bf',DrawingViewModel>;
 submittedAt?:Date; completedAt?:Date;
}
export function jobView(job: JobSummary | JobDetail, raw?: Record<string, unknown>):JobViewModel { const detail = job as JobDetail; return { id: job.id, calculation: job.status as CalculationStatus, drawing: drawingStatus(job.drawingStatus, rawField(raw, 'drawingStatus')), gaDrawing: drawingStatus(job.gaDrawingStatus, rawField(raw, 'gaDrawingStatus')), availability: drawingAvailability(detail.drawingUrl), gaAvailability: drawingAvailability(detail.gaDrawingUrl), extraDrawings: Object.fromEntries((['ts', 'bf'] as const).map(kind => { const value = detail.extraDrawings?.[kind]; const extra = raw?.extraDrawings as Record<string, Record<string, unknown>> | undefined; return [kind, { status: drawingStatus(value?.status, raw ? rawField(extra?.[kind] ?? {}, 'status') : undefined), availability: drawingAvailability(value?.url) }]; })) as Record<'ts'|'bf',DrawingViewModel>, submittedAt: validDate(job.createdAt), completedAt: validDate(job.completedAt) }; }
export function classifyError(error: unknown): NonNullable<DataProvenance['error']> {
    const e = error as {
        status?: unknown;
        message?: unknown;
    } | null;
    const status = typeof e?.status === 'number' ? e.status : Number(/(?:\(|error:\s*)(\d{3})/i.exec(String(e?.message))?.[1]) || undefined;
    return { kind: status === 401 ? 'auth' : status === 403 ? 'forbidden' : status && status >= 500 ? 'server' : status ? 'http' : error instanceof TypeError ? 'network' : 'unknown', ...(status ? { status } : {}) };
}
export interface QueryEvidence {
    hasData: boolean;
    isPending?: boolean;
    isError?: boolean;
    error?: unknown;
    dataUpdatedAt?: number;
    fetchStatus?: 'fetching' | 'paused' | 'idle';
    offline?: boolean; /** Only supply when observed outside realApi; success alone is insufficient. */
    confirmedNetwork?: boolean;
    sessionFallback?: boolean;
}
export function provenance(q: QueryEvidence): DataProvenance { const observedAt = q.dataUpdatedAt && Number.isFinite(q.dataUpdatedAt) ? new Date(q.dataUpdatedAt) : undefined; const error = q.error ? classifyError(q.error) : undefined; return { source: q.offline || q.fetchStatus === 'paused' ? 'offline' : q.hasData && q.isError ? 'stale' : q.sessionFallback ? 'cached' : q.confirmedNetwork ? 'live' : 'unknown', observedAt, error, completeness: q.sessionFallback ? 'partial' : 'unknown' }; }
export type ListState = 'initialLoading' | 'emptySuccess' | 'filteredEmpty' | 'staleAfterFailedRefresh' | 'error' | 'offline' | 'ready';
export function listState(q: QueryEvidence, loaded: number, visible: number): {
    state: ListState;
    error?: ReturnType<typeof classifyError>;
} { const state = q.offline || q.fetchStatus === 'paused' ? 'offline' : q.isPending && !q.hasData ? 'initialLoading' : q.isError ? (q.hasData ? 'staleAfterFailedRefresh' : 'error') : loaded === 0 ? 'emptySuccess' : visible === 0 ? 'filteredEmpty' : 'ready'; return { state, ...(q.error ? { error: classifyError(q.error) } : {}) }; }
/** Adapted false/pairedAt cannot establish raw facts. Supply raw boundary evidence to report them. */
export function agentView(_agent: unknown, raw?: Record<string, unknown>): {
    connectivity: AgentConnectivity;
    cadReadiness: CadReadiness;
    pairedAt?: Date;
} { const online = raw?.online ?? raw?.isOnline; const cad = raw?.cadReady; return { connectivity: online === true ? 'online' : online === false ? 'offline' : 'unknown', cadReadiness: cad === true ? 'ready' : cad === false ? 'not_ready' : 'not_reported', pairedAt: validDate(raw?.pairedAt ?? raw?.registeredAt) }; }
export function duration(job: JobSummary): number | undefined {
    if (job.status !== 'completed')
        return;
    const start = validDate(job.createdAt), end = validDate(job.completedAt);
    return start && end && end >= start ? end.getTime() - start.getTime() : undefined;
}
export function elapsedSinceSubmission(job: JobSummary, now: Date): number | undefined { const start = validDate(job.createdAt); return job.status === 'running' && start && Number.isFinite(now.getTime()) && now >= start ? now.getTime() - start.getTime() : undefined; }
export function statistics(jobs: readonly JobSummary[]) {
    const calculation: Record<CalculationStatus, number> = { queued: 0, running: 0, completed: 0, failed: 0 };
    const drawing: Record<DrawingStatus, number> = { not_generated: 0, generating: 0, generated: 0, failed: 0, unknown: 0 };
    const modules: Record<string, number> = {};
    const durations: number[] = [];
    let lastCompletedAt: Date | undefined;
    for (const j of jobs) {
        calculation[j.status]++;
        drawing[drawingStatus(j.drawingStatus)]++;
        modules[j.module] = (modules[j.module] ?? 0) + 1;
        const d = duration(j);
        if (d !== undefined)
            durations.push(d);
        const date = j.status === 'completed' ? validDate(j.completedAt) : undefined;
        if (date && (!lastCompletedAt || date > lastCompletedAt))
            lastCompletedAt = date;
    }
    return { scope: 'loaded_dataset' as const, total: jobs.length, calculation, drawing, modules, lastCompletedAt, durations, validity: { lastCompletedAt: lastCompletedAt ? 'valid' : 'not_reported', durationSamples: durations.length, excludedDurationRows: jobs.length - durations.length } };
}
export function resumeTarget(jobs: readonly JobSummary[]): string | undefined { return [...jobs].filter(j => (j.status === 'queued' || j.status === 'running') && validDate(j.createdAt)).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id))[0]?.id; }
