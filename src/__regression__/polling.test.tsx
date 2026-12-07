import { render, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { afterEach, it, expect, vi } from 'vitest';
import { App } from '../App';
import { setAuthSession } from '../utils/authSession';
import { queryClient } from '../queryClient';
vi.mock('@tanstack/react-query', async (original) => ({ ...await original<typeof import('@tanstack/react-query')>(), useQuery: vi.fn(() => ({ data: [], isLoading: false })) }));
vi.mock('../components/layout/AppShell', () => ({ AppShell: ({ children }: {
        children: React.ReactNode;
    }) => <div>{children}</div> }));
vi.mock('../components/modules/ModulesHome', () => ({ ModulesHome: () => null }));
vi.mock('../components/auth/AuthStage', () => ({ AuthStage: ({ children }: {
        children: React.ReactNode;
    }) => <>{children}</> }));
vi.mock('../api', () => ({ listJobs: vi.fn(), listAgents: vi.fn(), getMe: vi.fn(), deleteJob: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks(); queryClient.clear(); });
it('pins actual App query intervals, visibility, enablement and me retry policy', () => {
    setAuthSession({ userId: 'p0', apiKey: 'synthetic-only', email: 'p0@example.test' });
    render(<QueryClientProvider client={new QueryClient()}><App initialToken={null}/></QueryClientProvider>);
    const configs = vi.mocked(useQuery).mock.calls.map(c => c[0]) as unknown as Array<{
        queryKey: string[];
        enabled: boolean;
        refetchInterval: ((q: unknown) => number) | number;
        refetchIntervalInBackground?: boolean;
        retry?: boolean;
    }>;
    const jobs = configs.find(c => c.queryKey[0] === 'jobs')!;
    expect(jobs.enabled).toBe(true);
    expect(jobs.refetchIntervalInBackground).toBe(false);
    const interval = jobs.refetchInterval as (q: unknown) => number;
    for (const status of ['queued', 'running'])
        expect(interval({ state: { data: [{ status }] } })).toBe(5000);
    for (const status of ['completed', 'failed'])
        expect(interval({ state: { data: [{ status }] } })).toBe(60000);
    expect(interval({ state: {} })).toBe(60000);
    expect(configs.find(c => c.queryKey[0] === 'agents')?.refetchInterval).toBe(15000);
    expect(configs.find(c => c.queryKey[0] === 'me')?.retry).toBe(false);
});
it('retries the current shared query once at its boundary', async () => { const fn = vi.fn().mockRejectedValueOnce(new Error('temporary')).mockResolvedValue([]); expect(queryClient.getDefaultOptions().queries?.retry).toBe(1); await queryClient.fetchQuery({ queryKey: ['p0-retry'], queryFn: fn, retryDelay: 0 }); expect(fn).toHaveBeenCalledTimes(2); });

it('preserves successful list data when passive resource observation throws', async () => {
    setAuthSession({userId:'p0',apiKey:'synthetic-only',email:'p0@example.test'});
    render(<QueryClientProvider client={new QueryClient()}><App initialToken={null}/></QueryClientProvider>);
    const options = vi.mocked(useQuery).mock.calls.find(c=>c[0].queryKey[0]==='jobs')![0];
    const {listJobs} = await import('../api');
    const rows = [{id:'unchanged'}];
    vi.mocked(listJobs).mockResolvedValue(rows as never);
    const original = performance.getEntriesByType;
    Object.defineProperty(performance,'getEntriesByType',{configurable:true,value:()=>{throw Error('observation failed')}});
    try { expect(await (options.queryFn as () => Promise<unknown>)()).toBe(rows); }
    finally { Object.defineProperty(performance,'getEntriesByType',{configurable:true,value:original}); }
});

it('cannot confirm historical network entries if the observation start clock fails', async()=>{
 setAuthSession({userId:'p0',apiKey:'synthetic-only',email:'p0@example.test'});
 render(<QueryClientProvider client={new QueryClient()}><App initialToken={null}/></QueryClientProvider>);
 const options=vi.mocked(useQuery).mock.calls.find(c=>c[0].queryKey[0]==='jobs')![0];
 const {listJobs}=await import('../api');const rows:never[]=[];vi.mocked(listJobs).mockResolvedValue(rows);
 const spy=vi.spyOn(performance,'now').mockImplementation(()=>{throw Error('clock unavailable')});
 const original=performance.getEntriesByType;const observe=vi.fn(()=>[]);
 Object.defineProperty(performance,'getEntriesByType',{configurable:true,value:observe});
 try{expect(await (options.queryFn as ()=>Promise<unknown>)()).toBe(rows);expect(observe).not.toHaveBeenCalled();}finally{spy.mockRestore();Object.defineProperty(performance,'getEntriesByType',{configurable:true,value:original})}
});
