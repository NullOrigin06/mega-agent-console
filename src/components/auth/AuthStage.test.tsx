import {useEffect} from 'react';
import {render,screen} from '@testing-library/react';
import {expect,it,vi} from 'vitest';
import {AuthStage} from './AuthStage';
vi.mock('./AuthBackdrop',()=>({AuthBackdrop:({mood}:{mood:string})=><output aria-label="scene mood">{mood}</output>}));
function Pending(){useEffect(()=>{window.dispatchEvent(new CustomEvent('mega:auth-mood',{detail:'review'}));},[]);return <div>Pending</div>;}
it('receives the first child mood before scene initialization',()=>{
 render(<AuthStage active success={false}><Pending/></AuthStage>);
 expect(screen.getByLabelText('scene mood')).toHaveTextContent('review');
});
