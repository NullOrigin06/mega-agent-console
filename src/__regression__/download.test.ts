import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { downloadDrawing, applyRuntimeApiBaseUrl } from '../api/realApi';
let click: ReturnType<typeof vi.spyOn>;
beforeEach(() => { vi.useFakeTimers(); applyRuntimeApiBaseUrl('https://p0.invalid'); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); });
it('downloads authenticated drawing once, honors filename and revokes object URL', async () => { const revoked = vi.fn(), created = vi.fn(() => 'blob:p0'); const OriginalURL = URL; vi.stubGlobal('URL', class extends OriginalURL {
    static createObjectURL = created;
    static revokeObjectURL = revoked;
}); const fetch = vi.fn(async () => new Response('synthetic-file', { headers: { 'Content-Disposition': 'attachment; filename="review.dwg"' } })); vi.stubGlobal('fetch', fetch); const links: Array<{
    href: string;
    download: string;
}> = []; click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { links.push({ href: this.href, download: this.download }); }); await downloadDrawing('job/a', 'ga'); expect(fetch).toHaveBeenCalledTimes(1); expect(fetch.mock.calls[0]).toBeDefined(); expect(click).toHaveBeenCalledTimes(1); expect(links).toEqual([{ href: 'blob:p0', download: 'review.dwg' }]); expect(document.querySelector('a[download]')).toBeNull(); await vi.advanceTimersByTimeAsync(1000); expect(revoked).toHaveBeenCalledExactlyOnceWith('blob:p0'); });
