import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {afterEach,expect,it} from 'vitest';
import {JobList} from './JobList';
import type {JobDetail} from '../../types/engineering';
afterEach(()=>{cleanup();sessionStorage.clear()});
for(const reported of [false,true]) it(`register rows, expansion and drawing filter respect reported=${reported}`,()=>{
 const job:JobDetail={id:'evidence',module:'TubeSheet',shellId:700,status:'completed',createdAt:'2026-01-01',drawingStatus:'not_generated',drawingStatusReported:reported,gaDrawingStatus:'not_generated',gaDrawingStatusReported:reported,extraDrawings:{ts:{status:'not_generated',statusReported:reported},bf:{status:'not_generated',statusReported:reported}}};
 render(<JobList jobs={[job]} onSelectJob={()=>{}} onGoToModules={()=>{}} onDeleteJob={async()=>{}}/>);
 expect(within(screen.getByRole('row',{name:'Job evidence'})).getByLabelText(`drawing: ${reported?'Not generated':'Not reported'}`)).toBeVisible();
 fireEvent.click(screen.getByText('Expand'));
 expect(screen.getAllByLabelText(`drawing: ${reported?'Not generated':'Not reported'}`)).toHaveLength(5);
 fireEvent.change(screen.getByLabelText('Drawing'),{target:{value:reported?'not_generated':'unknown'}});
 expect(screen.getByRole('row',{name:'Job evidence'})).toBeVisible();
});
