import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { it, expect, vi, afterEach } from 'vitest';
import { ModuleWorkspace } from '../components/modules/ModuleWorkspace';
import { submitJob } from '../api';
vi.mock('../api', () => ({ submitJob: vi.fn(async () => ({ id: 'submitted', module: 'TubeSheet', shellId: 700, status: 'queued', createdAt: '2026-01-01T00:00:00Z', drawingStatus: 'not_generated' })) }));
vi.mock('../components/jobs/JobDetailView', () => ({ JobDetailView: () => null }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it('constructs the default workspace payload and passes it once to the API boundary', async () => { const submitted = vi.fn(); const v = render(<ModuleWorkspace module="TubeSheet" jobs={[]} onBackToModules={() => { }} onGoToAllJobs={() => { }} onJobSubmitted={submitted} onRefreshList={() => { }} onDeleteJob={vi.fn()}/>); expect(screen.getByPlaceholderText('HTA')).toHaveValue(100); fireEvent.submit(v.container.querySelector('form')!); await act(async () => { }); expect(submitJob).toHaveBeenCalledTimes(1); expect(vi.mocked(submitJob).mock.calls[0][0]).toMatchObject({ module: 'TubeSheet', hta: 100, tubeOD: 25.4, tubeLength: 3000, tubeThk: 1.6, noOfPass: 4, baffleQty: 5 }); expect(vi.mocked(submitJob).mock.calls[0][0]).not.toHaveProperty('shellId'); expect(submitted).toHaveBeenCalledTimes(1); });
