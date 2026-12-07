import { recordAuthReason } from "../utils/authReason";
import { AuthHttpError, authContractV2 } from "./authContract";
import type { DrawingKind } from "../utils/drawingSelection";
import type {
  JobDetail,
  JobRequest,
  JobSummary,
  EngineeringDataModel,
  EngineeringValues,
  BomRow,
  LoginRequest,
  SignupRequest,
  AuthResponse,
  PairedAgentInfo,
  TankData,
  NozzleItem,
  RecalculateRequest,
  EditEstimatedRequest,
  MeInfo,
  AdminUser,
  AdminUserFilter,
  AdminUserAction,
  AdminSessionInfo,
} from "../types/engineering";
import { ApiFieldError, AdminSessionExpiredError } from "./errors";
import { getAuthSession, clearAuthSession } from "../utils/authSession";

// `let`, not `const`: public/runtime-config.json can replace the build-time
// value at startup (see applyRuntimeApiBaseUrl), so a new API address only
// needs a JSON change - not a Vercel env-var edit plus a forced rebuild.
export let REAL_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5299/api/jobs";

/** Accepts the API's bare origin (e.g. "https://host") as published in runtime-config.json. */
export function applyRuntimeApiBaseUrl(apiOrigin: string): void {
  REAL_API_BASE_URL = `${apiOrigin.replace(/\/+$/, "")}/api/jobs`;
}

function currentApiOrigin(): string {
  return new URL(REAL_API_BASE_URL, window.location.origin).origin;
}

/**
 * Re-reads public/runtime-config.json (the file the Local Agent also reads)
 * and applies its API address. Returns true only if the address changed.
 * Never throws; on any failure the current address stays in effect.
 */
export async function refreshRuntimeApiBaseUrl(timeoutMs = 3000): Promise<boolean> {
  const before = REAL_API_BASE_URL;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`/runtime-config.json?t=${Date.now()}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return false;
    const config = (await res.json()) as { apiBaseUrl?: unknown };
    if (typeof config.apiBaseUrl === "string" && /^https?:\/\//i.test(config.apiBaseUrl.trim())) {
      applyRuntimeApiBaseUrl(config.apiBaseUrl.trim());
    }
  } catch {
    // Missing/invalid file or timeout.
  } finally {
    window.clearTimeout(timer);
  }
  return REAL_API_BASE_URL !== before;
}

// Long enough to ride out a tunnel replacement on the demo host: the
// watchdog notices (~30s), opens a new tunnel (~20s), and Vercel deploys
// the new runtime-config.json (~60s).
export const API_RELOCATION_WINDOW_MS = 150_000;
const RETRY_DELAYS_MS = [2_000, 4_000, 8_000, 10_000];

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * fetch() that survives the API being briefly unreachable or moving to a
 * new tunnel address while this page is open. On a network-level failure
 * it keeps retrying with backoff for API_RELOCATION_WINDOW_MS, re-reading
 * runtime-config.json before each attempt so it switches to a newly
 * published address as soon as one appears. Network-level failures from a
 * dead tunnel never reach the API, so the retried request isn't a repeat.
 */
async function fetchApi(input: string, init?: RequestInit): Promise<Response> {
  const deadline = Date.now() + API_RELOCATION_WINDOW_MS;
  let url = input;
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, init);
    } catch (err) {
      const origin = currentApiOrigin();
      if (init?.signal?.aborted || !url.startsWith(origin) || Date.now() >= deadline) throw err;
      await sleep(RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]);
      await refreshRuntimeApiBaseUrl();
      url = currentApiOrigin() + url.slice(origin.length);
    }
  }
}

export function getApiRootUrl(): string {
  return REAL_API_BASE_URL.replace(/\/jobs\/?$/, "");
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const session = getAuthSession();
  const apiKey = session?.apiKey;
  return {
    ...(apiKey ? { "X-Api-Key": apiKey } : {}),
    ...extra,
  };
}

async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const headers = authHeaders(init?.headers as Record<string, string> | undefined);
  const res = await fetchApi(input, {
    ...init,
    headers,
  });

  if (res.status === 401) {
    recordAuthReason("credential-invalid");
    clearAuthSession();
    throw new Error("Unauthorized: Session expired or invalid credentials.");
  }

  return res;
}


// In-memory cache for jobs submitted in this session (e.g. synthetic failed jobs)
const clientSessionJobs = new Map<string, JobDetail>();

function normalizeEngineeringValues(
  data: Partial<EngineeringDataModel> = {}
): EngineeringValues {
  return {
    shellID: data.shellID ?? 0,
    tubeQty: data.tubeQty ?? 0,
    tubeSheetFinishTHK: data.tubeSheetFinishTHK ?? 25,
    tubeSheetRawTHK: data.tubeSheetRawTHK ?? 28,
    bodyFlangeFinishTHK: data.bodyFlangeFinishTHK ?? 36,
    bodyFlangeRawTHK: data.bodyFlangeRawTHK ?? 39,
    partitionPlateTHK: data.partitionPlateTHK ?? 5,
    baffleTHK: data.baffleTHK ?? 4,
    baffleOD: data.baffleOD ?? 0,
    boltSize: data.boltSize ?? "M20",
    boltLength: data.boltLength ?? 90,
    noOfBolts: data.noOfBolts ?? 28,
    holeDia: data.holeDia ?? 22.5,
    flangeID: data.flangeID ?? 0,
    boltPCD: data.boltPCD ?? 0,
    tubeSheetFinishOD: data.tubeSheetFinishOD ?? 0,
    tubeSheetRawOD: data.tubeSheetRawOD ?? 0,
    linerGasketOD: data.linerGasketOD ?? 0,
    tieRodDia: data.tieRodDia ?? 12,
    tieRodQty: data.tieRodQty ?? 6,
    spacerTube: data.spacerTube ?? 0,
    bonnetShellFSLength: 500,
    bonnetShellRSLength: 500,
    bonnetShellTHK: 5,
    dishendTHK: 5,
    shellMaterial: "SA 240 Gr 304",
    tubeMaterial: "SA 249 TP304",
    tubeSheetMaterial: "SA 240 Gr 304",
    bodyFlangeMaterial: "IS 2062 Gr. B",
  };
}

/** Tank results arrive pre-formatted (contract §2); only guard the shape. */
function normalizeNozzle(raw: unknown): NozzleItem {
  const r = (raw ?? {}) as Record<string, unknown>;
  const text = (v: unknown) => (v == null ? "" : String(v));
  return {
    nozzleNo: text(r.nozzleNo), size: text(r.size), unit: text(r.unit), schedule: text(r.schedule), type: text(r.type),
    rating: text(r.rating), projection: text(r.projection), service: text(r.service), orientation: text(r.orientation),
    remark: text(r.remark), position: text(r.position), location: text(r.location), elevation: text(r.elevation),
  };
}

function normalizeTankData(raw: unknown): TankData | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const r = raw as Partial<TankData>;
  if (r.module !== "ShopTank" && r.module !== "SiteTank") return undefined;
  return {
    module: r.module,
    inputs: (r.inputs ?? {}) as TankData["inputs"],
    overrides: r.overrides ?? {},
    nozzles: Array.isArray(r.nozzles) ? r.nozzles.map(normalizeNozzle) : [],
    parameters: Array.isArray(r.parameters) ? r.parameters.map((p) => ({ ...p, actual: String(p.actual ?? ""), estimated: String(p.estimated ?? p.actual ?? "") })) : [],
    summary: Array.isArray(r.summary) ? r.summary.map((x) => ({ ...x, value: String(x.value ?? "") })) : [],
    warnings: Array.isArray(r.warnings) ? r.warnings.map(String) : [],
  };
}

function normalizeEngineeringData(
  raw?: Record<string, unknown>
): EngineeringDataModel | undefined {
  if (!raw) return undefined;

  const shellID = Number(raw.shellID ?? raw.shellId ?? 0);
  const tubeOD = Number(raw.tubeOD ?? raw.tubeOd ?? 25.4);
  const tubeQty = Number(raw.tubeQty ?? 0);
  const noOfPass = Number(raw.noOfPass ?? 1);
  const hta = Number(raw.hta ?? 0);
  const tubeLength = Number(raw.tubeLength ?? 3000);
  const baffleQty = Number(raw.baffleQty ?? 5);
  const material = String(raw.material ?? "SS304 / Carbon Steel");
  const tubeTHK = Number(raw.tubeTHK ?? raw.tubeThk ?? 1.6);
  const baffleOD = Number(raw.baffleOD ?? raw.baffleOd ?? 0);
  const materialDensity = Number(raw.materialDensity ?? 8.0);

  const baseValues = normalizeEngineeringValues({
    shellID,
    tubeQty,
    baffleQty,
    baffleOD,
  });

  const actual = (raw.actual as EngineeringValues) || { ...baseValues };
  const estimated = (raw.estimated as EngineeringValues) || { ...baseValues };
  const nozzles = Array.isArray(raw.nozzles) ? raw.nozzles : [];

  return {
    tubeOD,
    tubeQty,
    noOfPass,
    hta,
    tubeLength,
    baffleQty,
    material,
    tubeTHK,
    shellID,
    tubeSheetFinishTHK: actual.tubeSheetFinishTHK,
    tubeSheetRawTHK: actual.tubeSheetRawTHK,
    bodyFlangeFinishTHK: actual.bodyFlangeFinishTHK,
    bodyFlangeRawTHK: actual.bodyFlangeRawTHK,
    partitionPlateTHK: actual.partitionPlateTHK,
    baffleTHK: actual.baffleTHK,
    baffleOD: actual.baffleOD,
    boltSize: actual.boltSize,
    boltLength: actual.boltLength,
    noOfBolts: actual.noOfBolts,
    holeDia: actual.holeDia,
    flangeID: actual.flangeID,
    boltPCD: actual.boltPCD,
    tubeSheetFinishOD: actual.tubeSheetFinishOD,
    tubeSheetRawOD: actual.tubeSheetRawOD,
    linerGasketOD: actual.linerGasketOD,
    tieRodDia: actual.tieRodDia,
    tieRodQty: actual.tieRodQty,
    spacerTube: actual.spacerTube,
    materialDensity,
    actual,
    estimated,
    nozzles,
  };
}

function normalizeBomRows(rawRows?: unknown[]): BomRow[] | undefined {
  if (!Array.isArray(rawRows)) return undefined;
  return rawRows.map((r) => {
    const row = r as Record<string, unknown>;
    return {
      itemNo: String(row.itemNo ?? row.ItemNo ?? ""),
      description: String(row.description ?? row.Description ?? ""),
      moc: String(row.moc ?? row.Moc ?? ""),
      dimension: String(row.dimension ?? row.Dimension ?? ""),
      qty: Number(row.qty ?? row.Qty ?? 0),
      weightKg: Number(row.weightKg ?? row.WeightKg ?? 0),
      remark: String(row.remark ?? row.Remark ?? "-"),
    };
  });
}

/**
 * Real API client calling mega-agent-api endpoints:
 * - GET    /api/jobs
 * - GET    /api/jobs/{id}
 * - POST   /api/jobs
 */

export async function listJobs(): Promise<JobSummary[]> {
  try {
    const res = await apiFetch(REAL_API_BASE_URL, {
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      throw new Error(`Real API error: ${res.status} ${res.statusText}`);
    }

    const data = ((await res.json()) as JobSummary[]).map(raw => ({
      ...raw,
      drawingStatusReported: Object.hasOwn(raw, "drawingStatus"),
      gaDrawingStatusReported: Object.hasOwn(raw, "gaDrawingStatus"),
    }));
    // Merge any client-cached session jobs (e.g. locally captured failed jobs) that aren't on the backend
    const apiJobIds = new Set(data.map((j) => j.id));
    const extraJobs: JobSummary[] = [];
    for (const [id, detail] of clientSessionJobs.entries()) {
      if (!apiJobIds.has(id)) {
        extraJobs.push(detail);
      }
    }

    return [...extraJobs, ...data];
  } catch (err) {
    // If backend is unreachable, surface client session jobs or propagate
    console.warn(`[realApi] listJobs fetch error from ${REAL_API_BASE_URL}:`, err);
    if (clientSessionJobs.size > 0) {
      return Array.from(clientSessionJobs.values());
    }
    throw err;
  }
}

export async function getJob(jobId: string): Promise<JobDetail | undefined> {
  // Check client session cache first (e.g. for synthetic not-implemented failed jobs)
  if (clientSessionJobs.has(jobId)) {
    return clientSessionJobs.get(jobId);
  }

  try {
    const url = `${REAL_API_BASE_URL.replace(/\/+$/, "")}/${encodeURIComponent(jobId)}`;
    const res = await apiFetch(url, {
      headers: { Accept: "application/json" },
    });

    if (res.status === 404) {
      return undefined;
    }

    if (!res.ok) {
      throw new Error(`Real API getJob error: ${res.status} ${res.statusText}`);
    }

    const detail = parseJobDetail((await res.json()) as Record<string, unknown>);

    return detail;
  } catch (err) {
    console.warn(`[realApi] getJob error for ${jobId}:`, err);
    return clientSessionJobs.get(jobId);
  }
}

/** The server's JobDetail JSON as the console's JobDetail. */
function parseJobDetail(raw: Record<string, unknown>): JobDetail {
  {
    const detail: JobDetail = {
      id: String(raw.id),
      module: raw.module as JobDetail["module"],
      shellId: Number(raw.shellId),
      status: raw.status as JobDetail["status"],
      createdAt: String(raw.createdAt),
      completedAt: raw.completedAt ? String(raw.completedAt) : undefined,
      errorMessage: raw.errorMessage ? String(raw.errorMessage) : undefined,
      engineeringData: raw.tankData ? undefined : normalizeEngineeringData(
        raw.engineeringData as Record<string, unknown> | undefined
      ),
      tankData: normalizeTankData(raw.tankData),
      bom: normalizeBomRows(raw.bom as unknown[] | undefined),
      drawingUrl: absoluteDrawingUrl(raw.drawingUrl),
      drawingStatusReported: Object.hasOwn(raw, "drawingStatus"),
      drawingStatus: (raw.drawingStatus as JobDetail["drawingStatus"]) ?? "not_generated",
      drawingError: raw.drawingError ? String(raw.drawingError) : undefined,
      gaDrawingUrl: absoluteDrawingUrl(raw.gaDrawingUrl),
      gaDrawingStatusReported: Object.hasOwn(raw, "gaDrawingStatus"),
      gaDrawingStatus: (raw.gaDrawingStatus as JobDetail["drawingStatus"]) ?? "not_generated",
      gaDrawingError: raw.gaDrawingError ? String(raw.gaDrawingError) : undefined,
      drawingChecks:
        Array.isArray(raw.drawingChecks) && raw.drawingChecks.length > 0 ? raw.drawingChecks.map((c: unknown) => String(c)) : undefined,
      extraDrawings: parseExtraDrawings(raw.extraDrawings),
    };

    return detail;
  }
}

/**
 * Tank jobs: change the Estimated values and / or the nozzle schedule of a finished job and calculate it again.
 * Returns the updated job (its drawing, if any, is cleared: it no longer matches). A 400 carries the field messages.
 */
export async function recalculateJob(jobId: string, request: RecalculateRequest): Promise<JobDetail> {
  const url = `${REAL_API_BASE_URL.replace(/\/+$/, "")}/${encodeURIComponent(jobId)}/recalculate`;
  const res = await apiFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(authContractV2() ? { "X-Mega-Auth-Contract": "2" } : {}) },
    body: JSON.stringify(request),
  });
  if (!res.ok) {
    const text = await res.text();
    let body: { error?: string; fieldErrors?: Record<string, string> } = {};
    try {
      body = JSON.parse(text);
    } catch {
      /* plain-text error */
    }
    if (res.status === 400 && body.fieldErrors) {
      throw new ApiFieldError(body.error || "Please correct the highlighted values.", body.fieldErrors);
    }
    throw new Error(body.error || text || `Recalculate failed (${res.status}).`);
  }
  const detail = parseJobDetail((await res.json()) as Record<string, unknown>);
  clientSessionJobs.delete(jobId);
  return detail;
}

/**
 * Heat Exchanger / Tube Sheet / Bonnet Flange: edit ONE Estimated value of a finished job (or reset them). The server cascades
 * the edit exactly as the software's Estimated grid does (a new Shell I.D. loads that size's profile, ...) and returns the job with
 * every connected value, the BOM and the engineering data updated. A 400 carries the reason (and the field).
 */
export async function editEstimated(jobId: string, request: EditEstimatedRequest): Promise<{ job: JobDetail; notice?: string | null }> {
  const url = `${REAL_API_BASE_URL.replace(/\/+$/, "")}/${encodeURIComponent(jobId)}/estimated`;
  const res = await apiFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(authContractV2() ? { "X-Mega-Auth-Contract": "2" } : {}) },
    body: JSON.stringify(request),
  });
  if (!res.ok) {
    const text = await res.text();
    let body: { error?: string; fieldErrors?: Record<string, string> } = {};
    try {
      body = JSON.parse(text);
    } catch {
      /* plain-text error */
    }
    if (res.status === 400 && body.fieldErrors) throw new ApiFieldError(body.error || "That value was not accepted.", body.fieldErrors);
    throw new Error(body.error || text || `Could not change the value (${res.status}).`);
  }
  const raw = (await res.json()) as { job: Record<string, unknown>; notice?: string | null };
  clientSessionJobs.delete(jobId);
  return { job: parseJobDetail(raw.job), notice: raw.notice ?? null };
}

export async function deleteJob(jobId: string): Promise<void> {
  clientSessionJobs.delete(jobId);
  const url = `${REAL_API_BASE_URL.replace(/\/+$/, "")}/${encodeURIComponent(jobId)}`;
  const res = await apiFetch(url, { method: "DELETE" });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Failed to delete job (${res.status}): ${res.statusText}`);
  }
}

export async function submitJob(request: JobRequest): Promise<JobSummary> {
  try {
    const res = await apiFetch(REAL_API_BASE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(request),
    });

    if (!res.ok) {
      const errorText = await res.text();
      if (res.status === 400 && (request.module === "ShopTank" || request.module === "SiteTank")) {
        // Tank validation: surface the field messages on the form instead of a failed job.
        let body: { error?: string; fieldErrors?: Record<string, string> } = {};
        try {
          body = JSON.parse(errorText);
        } catch {
          /* plain-text 400 */
        }
        const fieldErrors = Object.fromEntries(
          Object.entries(body.fieldErrors ?? {}).map(([k, v]) => [k.replace(/^(shopTank|siteTank)\./, ""), v]),
        );
        throw new ApiFieldError(body.error || errorText || "Please correct highlighted input fields.", fieldErrors);
      }
      const failedJob: JobDetail = {
        id: `job-${Math.floor(1000 + Math.random() * 9000)}`,
        module: request.module,
        shellId: request.shellId ?? 0,
        status: "failed",
        createdAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        errorMessage: `API Error (${res.status}): ${errorText || res.statusText}`,
        drawingStatus: "not_generated",
        drawingStatusReported: false,
        gaDrawingStatusReported: false,
      };

      clientSessionJobs.set(failedJob.id, failedJob);
      return failedJob;
    }

    const rawCreated = (await res.json()) as JobSummary;
    const created = { ...rawCreated, drawingStatusReported: Object.hasOwn(rawCreated, "drawingStatus"), gaDrawingStatusReported: Object.hasOwn(rawCreated, "gaDrawingStatus") };

    if (created.status === "failed") {
      const failedDetail: JobDetail = {
        ...created,
      };
      clientSessionJobs.set(created.id, failedDetail);
    }

    return created;
  } catch (err) {
    const failedJob: JobDetail = {
      id: `job-${Math.floor(1000 + Math.random() * 9000)}`,
      module: request.module,
      shellId: request.shellId ?? 0,
      status: "failed",
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      errorMessage: `Connection failed: Could not reach real API at ${REAL_API_BASE_URL} (${err instanceof Error ? err.message : "Network error"}).`,
      drawingStatus: "not_generated",
        drawingStatusReported: false,
        gaDrawingStatusReported: false,
    };

    clientSessionJobs.set(failedJob.id, failedJob);
    return failedJob;
  }
}

function absoluteDrawingUrl(value: unknown): string | undefined {
  if (!value) return undefined;
  const urlStr = String(value);
  if (urlStr.startsWith("http://") || urlStr.startsWith("https://")) {
    return urlStr;
  }
  try {
    const origin = new URL(REAL_API_BASE_URL).origin;
    return `${origin}${urlStr.startsWith("/") ? "" : "/"}${urlStr}`;
  } catch {
    return urlStr;
  }
}

/**
 * Body of POST /api/jobs/{id}/generate-drawing. `drawings` is only sent when
 * non-empty (omitted/empty means ["fab"] on the server, for backwards
 * compatibility); duplicates are removed.
 */
/** The Tube Sheet / Bonnet Flange drawings of a Heat Exchanger job, as the API sends them (kind -> state). */
function parseExtraDrawings(raw: unknown): JobDetail["extraDrawings"] {
  if (!raw || typeof raw !== "object") return undefined;
  const out: NonNullable<JobDetail["extraDrawings"]> = {};
  for (const kind of ["ts", "bf"] as const) {
    const s = (raw as Record<string, unknown>)[kind] as Record<string, unknown> | undefined;
    if (!s) continue;
    out[kind] = {
      statusReported: Object.hasOwn(s, "status"),
      status: String(s.status ?? "not_generated") as JobDetail["drawingStatus"],
      url: absoluteDrawingUrl(s.url),
      error: s.error ? String(s.error) : undefined,
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function buildGenerateDrawingBody(agentId?: string, drawings?: readonly DrawingKind[]): { agentId: string | null; drawings?: DrawingKind[] } {
  const unique = drawings ? [...new Set(drawings)] : [];
  return { agentId: agentId ?? null, ...(unique.length > 0 ? { drawings: unique } : {}) };
}

/** GET /api/jobs/{id}/drawing?kind=fab|ga|ts|bf - the download endpoint of one drawing. */
export function drawingDownloadUrl(jobId: string, kind: DrawingKind = "fab"): string {
  return `${REAL_API_BASE_URL.replace(/\/+$/, "")}/${encodeURIComponent(jobId)}/drawing?kind=${kind}`;
}

/** Downloads one drawing through the authenticated API and hands it to the browser as a file. */
export async function downloadDrawing(jobId: string, kind: DrawingKind = "fab"): Promise<void> {
  const res = await apiFetch(drawingDownloadUrl(jobId, kind));
  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(`Failed to download drawing (${res.status}): ${errorText || res.statusText}`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  saveBlob(blob, match ? decodeURIComponent(match[1]) : `${jobId}-${kind}.dwg`);
}

/** Downloads the job's engineering data, BOM and nozzle schedule as an Excel workbook (GET /api/jobs/{id}/export). */
export async function exportJobData(jobId: string): Promise<void> {
  const url = `${REAL_API_BASE_URL.replace(/\/+$/, "")}/${encodeURIComponent(jobId)}/export`;
  const res = await apiFetch(url);
  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(`Failed to export data (${res.status}): ${errorText || res.statusText}`);
  }
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  saveBlob(blob, match ? decodeURIComponent(match[1]) : `${jobId}.xlsx`);
}

export function saveBlob(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export async function generateDrawing(jobId: string, agentId?: string, drawings?: readonly DrawingKind[]): Promise<void> {
  const url = `${REAL_API_BASE_URL.replace(/\/+$/, "")}/${encodeURIComponent(jobId)}/generate-drawing`;
  const res = await apiFetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildGenerateDrawingBody(agentId, drawings)),
  });

  if (!res.ok) {
    const errorText = await res.text().catch(() => "");
    throw new Error(
      `Failed to start drawing generation (${res.status}): ${errorText || res.statusText}`
    );
  }
}

export async function checkAgentByCode(
  pairingCode: string
): Promise<{ agentId: string; isOnline: boolean }> {
  const base = getApiRootUrl();
  const url = `${base}/agents/by-code/${encodeURIComponent(pairingCode)}`;
  const res = await apiFetch(url, { headers: { Accept: "application/json" } });

  if (!res.ok) {
    if (res.status === 404) {
      throw new Error("No agent is registered with that pairing code.");
    }
    throw new Error(`Failed to look up agent (${res.status}): ${res.statusText}`);
  }

  return res.json();
}

export async function listShellIds(): Promise<number[]> {
  const url = `${getApiRootUrl()}/shell-ids`;
  const res = await apiFetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(
      `Real API listShellIds error: ${res.status} ${res.statusText}`
    );
  }

  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error("Invalid response format for shell-ids: expected array");
  }

  return data.map((n) => Number(n)).filter((n) => !Number.isNaN(n) && n > 0);
}

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const url = `${getApiRootUrl()}/auth/login`;
  const res = await fetchApi(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(authContractV2() ? { "X-Mega-Auth-Contract": "2" } : {}),
    },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    let errorText = "";
    let authCode: string | undefined;
    try {
      const data = await res.clone().json();
      errorText = data.error || data.message || "";
      authCode = typeof data.code === "string" ? data.code : undefined;
    } catch {
      errorText = await res.text().catch(() => "");
    }
    throw new AuthHttpError(res.status, errorText || `Login failed (${res.status} ${res.statusText})`, res.headers.get("Retry-After"), authCode);
  }

  const data = (await res.json()) as AuthResponse;
  return {
    userId: String(data.userId),
    apiKey: String(data.apiKey),
    email: request.email,
  };
}

export async function signup(request: SignupRequest): Promise<AuthResponse> {
  const url = `${getApiRootUrl()}/auth/signup`;
  const res = await fetchApi(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(authContractV2() ? { "X-Mega-Auth-Contract": "2" } : {}),
    },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    let errorText = "";
    let authCode: string | undefined;
    try {
      const data = await res.clone().json();
      errorText = data.error || data.message || "";
      authCode = typeof data.code === "string" ? data.code : undefined;
    } catch {
      errorText = await res.text().catch(() => "");
    }
    throw new AuthHttpError(res.status, errorText || `Signup failed (${res.status} ${res.statusText})`, res.headers.get("Retry-After"), authCode);
  }

  if (authContractV2() && res.status === 202) {
    const acknowledgment = await res.json();
    if (acknowledgment?.code === "signup_pending") throw new AuthHttpError(202, "", null, "signup_pending");
    throw new AuthHttpError(502, "Invalid signup acknowledgment");
  }
  const data = (await res.json()) as AuthResponse;
  return {
    userId: String(data.userId),
    apiKey: String(data.apiKey),
    email: request.email,
  };
}

async function postAuth(path: string, body: unknown): Promise<Response> {
  return fetchApi(`${getApiRootUrl()}/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(authContractV2() ? { "X-Mega-Auth-Contract": "2" } : {}) },
    body: JSON.stringify(body),
  });
}

async function throwIfNotOk(res: Response, fallbackMessage: string): Promise<void> {
  if (res.ok) return;
  let errorText = "";
    let authCode: string | undefined;
  try {
    const data = await res.clone().json();
    errorText = data.error || data.message || "";
      authCode = typeof data.code === "string" ? data.code : undefined;
  } catch {
    errorText = await res.text().catch(() => "");
  }
  throw new AuthHttpError(res.status, errorText || `${fallbackMessage} (${res.status} ${res.statusText})`, res.headers.get("Retry-After"), authCode);
}

export async function forgotPassword(email: string): Promise<{ message: string }> {
  const res = await postAuth("forgot-password", { email });
  await throwIfNotOk(res, "Request failed");
  return res.json();
}

export async function resetPassword(token: string, newPassword: string): Promise<AuthResponse> {
  const res = await postAuth("reset-password", { token, newPassword });
  await throwIfNotOk(res, "Reset failed");
  const data = (await res.json()) as AuthResponse;
  return { userId: String(data.userId), apiKey: String(data.apiKey) };
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  const res = await postAuth("verify-email", { token });
  await throwIfNotOk(res, "Verification failed");
  return res.json();
}

export async function resendVerification(email: string): Promise<{ message: string }> {
  const res = await postAuth("resend-verification", { email });
  await throwIfNotOk(res, "Request failed");
  return res.json();
}

export async function rotateApiKey(email: string, password: string): Promise<AuthResponse> {
  const res = await postAuth("rotate-key", { email, password });
  await throwIfNotOk(res, "Key rotation failed");
  const data = (await res.json()) as AuthResponse;
  return { userId: String(data.userId), apiKey: String(data.apiKey) };
}

export async function listAgents(): Promise<PairedAgentInfo[]> {
  const url = `${getApiRootUrl()}/agents`;
  const res = await apiFetch(url, {
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Failed to list agents (${res.status}): ${res.statusText}`);
  }

  const data = await res.clone().json();
  if (!Array.isArray(data)) {
    return [];
  }

  return data.map((item: Record<string, unknown>) => ({
    agentId: String(item.agentId ?? item.id ?? ""),
    name: item.name ? String(item.name) : undefined,
    online: Boolean(item.online ?? item.isOnline ?? false),
    onlineReported: (Object.hasOwn(item, "online") || Object.hasOwn(item, "isOnline"))
      && typeof (item.online ?? item.isOnline) === "boolean",
    pairedAtReported: (Object.hasOwn(item, "pairedAt") || Object.hasOwn(item, "registeredAt"))
      && (item.pairedAt ?? item.registeredAt) != null,
    pairedAt: String(item.pairedAt ?? item.registeredAt ?? new Date().toISOString()),
    version: item.agentVersion ? String(item.agentVersion) : undefined,
  }));
}

export async function pairAgent(pairingCode: string): Promise<PairedAgentInfo> {
  const trimmed = pairingCode.trim();
  const status = await checkAgentByCode(trimmed);
  return {
    agentId: status.agentId,
    name: `Agent-${trimmed}`,
    online: status.isOnline,
    pairedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Administration (see mega-agent-api AdminEndpoints.cs). An administrator signs in normally, then
// re-enters their password to get a short-lived admin session token. It is kept only in memory by
// the caller, never in localStorage, and sent as X-Admin-Session.
// ---------------------------------------------------------------------------

export async function getMe(): Promise<MeInfo> {
  const res = await apiFetch(`${getApiRootUrl()}/me`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Failed to load account (${res.status})`);
  const data = (await res.json()) as Record<string, unknown>;
  return {
    email: String(data.email ?? ""),
    isAdmin: Boolean(data.isAdmin),
    pendingCount: typeof data.pending === "number" ? data.pending : null,
  };
}

/** Wrong password is a 403 (never 401), so apiFetch does not mistake it for an expired login. */
export async function openAdminSession(password: string): Promise<AdminSessionInfo> {
  const res = await apiFetch(`${getApiRootUrl()}/admin-session`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json", ...(authContractV2() ? { "X-Mega-Auth-Contract": "2" } : {}) },
    body: JSON.stringify({ password }),
  });
  await throwIfNotOk(res, "Could not open admin mode");
  const data = (await res.json()) as Record<string, unknown>;
  return {
    adminToken: String(data.adminToken),
    expiresInSeconds: Number(data.expiresInSeconds ?? 1800),
  };
}

export async function closeAdminSession(adminToken: string): Promise<void> {
  try {
    await fetchApi(`${getApiRootUrl()}/admin-session`, {
      method: "DELETE",
      headers: authHeaders({ "X-Admin-Session": adminToken }),
      keepalive: true,
    });
  } catch {
    // Best effort: the server ends idle admin sessions by itself.
  }
}

async function adminFetch(path: string, adminToken: string, init?: RequestInit): Promise<Response> {
  const res = await fetchApi(`${getApiRootUrl()}/admin${path}`, {
    ...init,
    headers: authHeaders({
      Accept: "application/json",
      "X-Admin-Session": adminToken,
      ...(init?.headers as Record<string, string> | undefined),
    }),
  });
  if (res.status === 401) throw new AdminSessionExpiredError();
  await throwIfNotOk(res, "Admin request failed");
  return res;
}

function toAdminUser(item: Record<string, unknown>): AdminUser {
  return {
    id: String(item.id ?? ""),
    email: String(item.email ?? ""),
    emailVerified: Boolean(item.emailVerified),
    isApproved: Boolean(item.isApproved),
    isAdmin: Boolean(item.isAdmin),
    createdAt: String(item.createdAt ?? ""),
    agentCount: Number(item.agentCount ?? 0),
    jobCount: Number(item.jobCount ?? 0),
  };
}

export async function adminListUsers(adminToken: string, status: AdminUserFilter): Promise<AdminUser[]> {
  const res = await adminFetch(`/users?status=${encodeURIComponent(status)}`, adminToken);
  const data = await res.clone().json();
  return Array.isArray(data) ? data.map((u: Record<string, unknown>) => toAdminUser(u)) : [];
}

export async function adminSetUserApproval(
  adminToken: string,
  userId: string,
  action: AdminUserAction
): Promise<AdminUser> {
  const res = await adminFetch(`/users/${encodeURIComponent(userId)}/${action}`, adminToken, { method: "POST" });
  return toAdminUser(await res.json());
}

export async function adminDeleteUser(adminToken: string, userId: string, email: string): Promise<void> {
  await adminFetch(`/users/${encodeURIComponent(userId)}?confirm=${encodeURIComponent(email)}`, adminToken, {
    method: "DELETE",
  });
}
