import { render, screen, fireEvent, cleanup, act, within, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JobList } from './JobList';
import type { JobDetail, JobSummary } from '../../types/engineering';
import { downloadDrawing } from '../../api';
vi.mock('../../api', () => ({ downloadDrawing: vi.fn(async () => {}) }));
const base: JobSummary = { id: 'job-001', module: 'TubeSheet', shellId: 700, status: 'completed', createdAt: '2026-12-01T10:00:00Z', completedAt: '2026-12-01T10:01:00Z', drawingStatus: 'not_generated' };
const unknown = { ...base, id: 'job-unknown', drawingStatus: undefined } as unknown as JobSummary;
const props = { onSelectJob: vi.fn(), onGoToModules: vi.fn(), onDeleteJob: vi.fn(async () => {}), accountId: 'test' };
const setup = (jobs = [base], extra: Partial<React.ComponentProps<typeof JobList>> = {}) => render(<div className="mega-app" data-theme="dark"><JobList jobs={jobs} {...props} {...extra}/></div>);
beforeEach(() => { sessionStorage.clear(); vi.clearAllMocks(); });
afterEach(cleanup);
describe('Engineering jobs register', () => {
  it('keeps calculation and drawing independent, including unknown and confirmed downloads', async () => {
    setup([unknown, { ...base, id:'file', drawingUrl:'C:/output.dwg' } as JobDetail]);
    expect(screen.getAllByLabelText('calculation: Completed')).toHaveLength(2);
    expect(screen.getByLabelText('drawing: Not reported')).toHaveTextContent('Not reported');
    fireEvent.click(within(screen.getByRole('row', {name:'Job job-unknown'})).getByText('Expand'));
    expect(screen.queryByRole('button', {name:/Download/})).toBeNull();
    fireEvent.click(within(screen.getByRole('row', {name:'Job file'})).getByText('Expand'));
    fireEvent.click(screen.getByRole('button', {name:'Download Primary'}));
    await act(async () => {});
    expect(downloadDrawing).toHaveBeenCalledExactlyOnceWith('file', undefined);
    expect(screen.getAllByText('Submit-to-completion duration')).toHaveLength(2);
  });
  it('searches failure messages, filters calculation/drawing/module and validates open-ended dates', () => {
    setup([base, { ...unknown, module:'ShopTank', status:'failed', errorMessage:'unique failure' }]);
    fireEvent.change(screen.getByLabelText('Search jobs'), {target:{value:'unique failure'}});
    expect(screen.queryByRole('row',{name:'Job job-001'})).toBeNull();
    fireEvent.click(screen.getByText('Reset'));
    fireEvent.change(screen.getByLabelText('Drawing'),{target:{value:'unknown'}});
    expect(screen.queryByRole('row',{name:'Job job-001'})).toBeNull();
    fireEvent.change(screen.getByLabelText('Module'),{target:{value:'ShopTank'}});
    fireEvent.change(screen.getByLabelText('Calculation'),{target:{value:'failed'}});
    expect(screen.getByRole('row',{name:'Job job-unknown'})).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('From'),{target:{value:'2026-12-02'}});
    expect(screen.getByText('No matching jobs')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('To'),{target:{value:'2026-12-01'}});
    expect(screen.getByRole('alert')).toHaveTextContent('End date');
  });
  it('sorts and restores account-scoped filters, density and scroll across navigation', () => {
    let view = setup([base,unknown]);
    fireEvent.change(screen.getByLabelText('Density'),{target:{value:'compact'}});
    fireEvent.click(screen.getByRole('button',{name:'Job identifier'}));
    expect(screen.getByRole('columnheader',{name:/Job identifier/})).toHaveAttribute('aria-sort','ascending');
    fireEvent.change(screen.getByLabelText('Search jobs'),{target:{value:'job-unknown'}});
    const scroll = view.container.querySelector('.app-jobs-scroll')!;
    fireEvent.scroll(scroll,{target:{scrollTop:128,scrollLeft:47}});
    view.unmount(); view = setup([base,unknown]);
    expect(screen.getByLabelText('Search jobs')).toHaveValue('job-unknown');
    expect(screen.getByLabelText('Density')).toHaveValue('compact');
    expect(view.container.querySelector('.app-jobs-scroll')?.scrollTop).toBe(128); expect(view.container.querySelector('.app-jobs-scroll')?.scrollLeft).toBe(47);
    view.unmount(); setup([base],{accountId:'different'});
    expect(screen.getByLabelText('Search jobs')).toHaveValue('');
  });
  it('supports row arrows, Enter expansion, Escape and slash search', () => {
    setup([base,unknown]); const first = screen.getByRole('row',{name:'Job job-001'}), second = screen.getByRole('row',{name:'Job job-unknown'});
    first.focus(); fireEvent.keyDown(first,{key:'ArrowDown'}); expect(second).toHaveFocus();
    fireEvent.keyDown(second,{key:'Enter'}); expect(screen.getByText('Calculation summary')).toBeInTheDocument();
    fireEvent.keyDown(document,{key:'Escape'}); expect(screen.queryByText('Calculation summary')).toBeNull();
    fireEvent.keyDown(document,{key:'/'}); expect(screen.getByLabelText('Search jobs')).toHaveFocus();
  });
  it('names delete confirmation and calls the existing callback once, preserving navigation', async () => {
    setup(); fireEvent.click(screen.getByRole('button',{name:'View'})); expect(props.onSelectJob).toHaveBeenCalledWith(base.id);
    fireEvent.click(screen.getByRole('button',{name:/New job/})); expect(props.onGoToModules).toHaveBeenCalledOnce();
    const trigger=screen.getByRole('button',{name:'Delete job-001'}); fireEvent.click(trigger);
    expect(screen.getByRole('dialog',{name:'Delete job-001?'})).toBeInTheDocument(); expect(props.onDeleteJob).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Keep job'})); await waitFor(() => expect(trigger).toHaveFocus());
    fireEvent.click(trigger); fireEvent.click(screen.getByRole('button',{name:'Delete job'})); await act(async () => {});
    expect(props.onDeleteJob).toHaveBeenCalledExactlyOnceWith(base.id);
  });
  it('retains delete errors and lets the user retry', async () => {
    setup([base],{onDeleteJob:vi.fn().mockRejectedValue(new Error('Delete unavailable'))});
    fireEvent.click(screen.getByRole('button',{name:'Delete job-001'})); fireEvent.click(screen.getByRole('button',{name:'Delete job'})); await act(async () => {});
    expect(screen.getByRole('alert')).toHaveTextContent('Delete unavailable'); expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
  it('distinguishes loading, first-run empty, filtered empty, stale and offline', () => {
    let v=setup([],{queryEvidence:{hasData:false,isPending:true}}); expect(screen.getByLabelText('Loading jobs')).toBeInTheDocument(); v.unmount();
    v=setup([]); expect(screen.getByText('Your first run starts here')).toBeInTheDocument(); v.unmount();
    v=setup([base],{queryEvidence:{hasData:true,isError:true,error:new TypeError('failed')}}); expect(screen.getByText(/Refresh failed/)).toHaveTextContent('API unreachable'); expect(screen.getByRole('row',{name:'Job job-001'})).toBeInTheDocument(); expect(screen.getByText('Sample data')).toBeInTheDocument(); v.unmount();
    v=setup([],{queryEvidence:{hasData:false,offline:true}}); expect(screen.getByRole('heading',{name:'Offline'})).toBeInTheDocument();
  });
  it.each([[401,'Sign in required'],[403,'Access denied'],[500,'The jobs server encountered an error'],[400,'The jobs request failed']])('classifies HTTP %s', (status,message) => {
    setup([],{queryEvidence:{hasData:false,isError:true,error:{status}},onRetry:props.onGoToModules}); expect(screen.getByRole('alert')).toHaveTextContent(message); fireEvent.click(screen.getByText('Retry')); expect(props.onGoToModules).toHaveBeenCalledOnce(); expect(screen.queryByText('Your first run starts here')).toBeNull();
  });
  it('shows a true network failure as API unreachable', () => { setup([],{queryEvidence:{hasData:false,isError:true,error:new TypeError('Failed to fetch')}}); expect(screen.getByRole('alert')).toHaveTextContent('API unreachable'); });
  it('shows each active job without progress, ETA or CAD readiness inference', () => {
    setup([{...base,status:'running'},{...unknown,status:'running'}]);
    expect(screen.getAllByText('Submitted')).toHaveLength(2); expect(screen.getAllByText('Now')).toHaveLength(2);
    expect(screen.queryByRole('progressbar')).toBeNull(); expect(screen.queryByText(/GstarCAD ready/)).toBeNull();
  });
  it('keeps long identifiers intact and paginates 1000 records after performance measurement', () => {
    const id='job-'+ 'ENGINEERING-REGISTER-'.repeat(12); const jobs=Array.from({length:1000},(_,i)=>({...base,id:i ? `job-${i}` : id,createdAt:i ? base.createdAt : '2026-12-02T10:00:00Z'}));
    const start=performance.now(); const v=setup(jobs); console.log(`P3 1000-row jsdom render: ${(performance.now()-start).toFixed(1)}ms`);
    expect(v.container.querySelectorAll('[data-job-row]')).toHaveLength(100); expect(screen.getByTitle(id)).toHaveTextContent(id);
    fireEvent.click(within(screen.getByRole('row',{name:`Job ${id}`})).getByText('Expand')); expect(screen.getByText('Full job identifier')).toBeInTheDocument(); fireEvent.click(screen.getByText('Next')); expect(screen.getByText(/Page 2 of 10/)).toBeInTheDocument();
  });
});
