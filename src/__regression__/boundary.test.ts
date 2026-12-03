import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import * as api from '../api/realApi';
import { canGenerateSelected, toggleDrawing, normalizeSelection } from '../utils/drawingSelection';
const job = { id: 'p0-test', module: 'TubeSheet', shellId: 700, status: 'completed', createdAt: '2026-01-01T00:00:00Z', drawingStatus: 'not_generated' };
describe('P0 permanent API boundary characterization', () => {
    let fetchMock: ReturnType<typeof vi.fn>;
    beforeEach(() => { api.applyRuntimeApiBaseUrl('https://p0.invalid'); fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(job), { status: 200 })); vi.stubGlobal('fetch', fetchMock); });
    afterEach(() => { vi.unstubAllGlobals(); });
    it('preserves exact submission payload', async () => { const request = { module: 'TubeSheet' as const, hta: 50, tubeOD: 25, tubeLength: 3000, noOfPass: 2, projectInfo: { drawingNo: 'X' } }; await api.submitJob(request); expect(fetchMock).toHaveBeenCalledTimes(1); expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(request); });
    it('sends selected drawings and agent, with duplicates removed', async () => { await api.generateDrawing('a/b', 'agent', ['ga', 'ts', 'ga']); expect(fetchMock).toHaveBeenCalledTimes(1); expect(fetchMock.mock.calls[0][0]).toContain('/a%2Fb/generate-drawing'); expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ agentId: 'agent', drawings: ['ga', 'ts'] }); });
    it('retains default drawing body semantics', () => expect(api.buildGenerateDrawingBody()).toEqual({ agentId: null }));
    it('uses encoded authenticated download endpoints', () => expect(api.drawingDownloadUrl('a/b', 'bf')).toMatch(/a%2Fb\/drawing\?kind=bf$/));
    it('accepts already deleted jobs', async () => { fetchMock.mockResolvedValue(new Response('', { status: 404 })); await api.deleteJob('a/b'); expect(fetchMock).toHaveBeenCalledTimes(1); expect(fetchMock.mock.calls[0][1].method).toBe('DELETE'); });
    it('pairs through code lookup, trimming whitespace', async () => { fetchMock.mockResolvedValue(new Response(JSON.stringify({ agentId: 'a', isOnline: true }))); expect(await api.pairAgent(' ABC ')).toMatchObject({ agentId: 'a', online: true }); expect(fetchMock).toHaveBeenCalledTimes(1); expect(fetchMock.mock.calls[0][0]).toContain('/agents/by-code/ABC'); });
    it('pins erased raw agent defaults', async () => { fetchMock.mockResolvedValue(new Response('[{"id":"a"}]')); expect(await api.listAgents()).toEqual([expect.objectContaining({ online: false, pairedAt: expect.any(String) })]); });
    it('pins drawing eligibility and canonical selection', () => {
        expect(normalizeSelection(['bf', 'ga', 'bf'])).toEqual(['ga', 'bf']);
        expect(toggleDrawing(['bf'], 'ga')).toEqual(['ga', 'bf']);
        for (const hasAgent of [true, false])
            for (const isTriggering of [true, false])
                expect(canGenerateSelected({ hasAgent, isTriggering, selected: ['ga'], statuses: ['generating'] })).toBe(false);
        expect(canGenerateSelected({ hasAgent: true, isTriggering: false, selected: ['ga'], statuses: ['failed'] })).toBe(true);
    });
    it('rejects download HTTP failures without clicking a link', async () => { fetchMock.mockResolvedValue(new Response('no', { status: 403 })); await expect(api.downloadDrawing('a')).rejects.toThrow('403'); expect(fetchMock).toHaveBeenCalledTimes(1); });
});
