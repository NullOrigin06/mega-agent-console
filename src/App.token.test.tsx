import {render,screen,cleanup} from "@testing-library/react";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
import {afterEach,it,expect,vi} from "vitest";
import {App} from "./App";
import {captureUrlToken} from "./utils/urlToken";
import {setAuthSession} from "./utils/authSession";
vi.mock("./api",()=>({verifyEmail:vi.fn(async()=>({message:"ok"})),listJobs:vi.fn(async()=>[]),listAgents:vi.fn(async()=>[]),getMe:vi.fn(async()=>({})),deleteJob:vi.fn()}));
afterEach(()=>{cleanup();localStorage.clear();history.replaceState({},"","/");});
it.each(["resetToken","verifyToken"])("keeps signed-in %s flow mounted after immediate scrub and rerender",async param=>{
 setAuthSession({userId:"test",apiKey:"test",email:"test@example.test"});history.replaceState({},"",`/?${param}=test-token`);
 const token=captureUrlToken();const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
 const view=()=> <QueryClientProvider client={client}><App initialToken={token}/></QueryClientProvider>;
 const mounted=render(view());expect(location.search).toBe("");mounted.rerender(view());
 expect(await screen.findByRole("heading",{name:param==="resetToken"?"New password":"Email verified"})).toBeInTheDocument();
});
