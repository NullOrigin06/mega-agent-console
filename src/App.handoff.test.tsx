vi.mock('./components/modules/ModulesHome',()=>({ModulesHome:()=>null}));
import {render,cleanup} from '@testing-library/react';
import {QueryClient,QueryClientProvider} from '@tanstack/react-query';
import {afterEach,it,expect,vi} from 'vitest';
import {App} from './App';
import {setAuthSession} from './utils/authSession';
vi.mock('./api',()=>({API_MODE:'mock',listJobs:vi.fn(async()=>[]),listAgents:vi.fn(async()=>[]),getMe:vi.fn(async()=>({})),deleteJob:vi.fn()}));
afterEach(()=>{cleanup();localStorage.clear();sessionStorage.clear();history.replaceState({},'', '/');});
it.each(['/?signin=1','/landing-next/'])( 'signed-in entry consumes overlay and frame: %s', path=>{
 setAuthSession({userId:'test',apiKey:'test',email:'test@example.test'});
 history.replaceState({},'',path); if(path.includes('landing-next')) history.replaceState({},'', '/?signin=1');
 sessionStorage.setItem('mega:landing-handoff',JSON.stringify({v:1,t:Date.now(),w:640,h:400,jpeg:'data:image/jpeg;base64,YQ=='}));
 const image=document.createElement('img');image.id='handoff-bootstrap';document.body.append(image);
 render(<QueryClientProvider client={new QueryClient()}><App initialToken={null}/></QueryClientProvider>);
 expect(document.getElementById('handoff-bootstrap')).toBeNull();expect(sessionStorage.getItem('mega:landing-handoff')).toBeNull();
});

import bootstrap from '../public/handoff-bootstrap.js?raw';
it('bootstrap removes its frame and storage after four seconds without app claim',()=>{
 vi.useFakeTimers();history.replaceState({},'', '/?signin=1');sessionStorage.setItem('mega:landing-handoff',JSON.stringify({v:1,t:Date.now(),w:640,h:400,jpeg:'data:image/jpeg;base64,YQ=='}));
 window.eval(bootstrap);
 expect(document.getElementById('handoff-bootstrap')).not.toBeNull();vi.advanceTimersByTime(4000);expect(document.getElementById('handoff-bootstrap')).toBeNull();expect(sessionStorage.getItem('mega:landing-handoff')).toBeNull();vi.useRealTimers();
});

