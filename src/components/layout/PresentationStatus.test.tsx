import {describe,it,expect} from 'vitest';
import {freshnessText,observedTime} from './PresentationStatus';
import type {DataProvenance} from '../../data/view';
describe('human freshness',()=>{
 const observedAt=new Date('2026-12-05T14:05:00Z');
 it.each(['live','cached','stale','offline','unknown'] as const)('formats %s in the user locale',source=>{
 const p:DataProvenance={source,observedAt,completeness:'unknown'};
 const text=freshnessText(p,true);
 expect(text).toContain(observedTime(observedAt));expect(text).not.toContain(observedAt.toISOString());
 expect(freshnessText(p,false)).toBe('Sample data');
 });
 it('does not label an unconfirmed observation live',()=>expect(freshnessText({source:'unknown',completeness:'unknown'},true)).toBe('Not confirmed'));
});
