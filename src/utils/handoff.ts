export function readHandoff(now = Date.now()): string | null {
  try {
    const raw = sessionStorage.getItem("mega:landing-handoff");
    sessionStorage.removeItem("mega:landing-handoff");
    if (!raw || raw.length > 200_000) return null;
    const f = JSON.parse(raw);
    return f !== null && typeof f === "object" && !Array.isArray(f) && f.v === 1 && Number.isFinite(f.t) && now >= f.t && now - f.t <= 120000 && Number.isInteger(f.w) && Number.isInteger(f.h) && f.w > 0 && f.h > 0 && f.w <= 2048 && f.h <= 2048 && typeof f.jpeg === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.jpeg) ? f.jpeg : null;
  } catch { return null; }
}

/** Root owns both early presentation and one-shot storage, even when auth never mounts. */
export function claimHandoff(): string | null {
  document.querySelectorAll('#handoff-bootstrap').forEach(image => image.remove());
  return readHandoff();
}
