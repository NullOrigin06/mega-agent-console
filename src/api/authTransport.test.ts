import {afterEach,describe,it,expect,vi} from "vitest";
import {login,signup} from "./realApi";
import {AuthHttpError,adaptAuthError} from "./authContract";
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe("contract negotiation",()=>{
 it.each(["v1","v2"])("sends header only for %s",async mode=>{
 vi.stubEnv("VITE_AUTH_CONTRACT",mode);
 const fetcher=vi.fn(async()=>new Response(JSON.stringify({userId:"test",apiKey:"test"}),{status:200}));vi.stubGlobal("fetch",fetcher);
 await login({email:"test@example.test",password:"test"});await signup({email:"test@example.test",password:"test"});
 for(const call of fetcher.mock.calls as unknown as [string,RequestInit][]) expect((call[1].headers as Record<string,string>)["X-Mega-Auth-Contract"]).toBe(mode==="v2"?"2":undefined);
 });
 it.each(["v1","v2"])("handles signup acknowledgment only for %s",async mode=>{
 vi.stubEnv("VITE_AUTH_CONTRACT",mode);vi.stubGlobal("fetch",vi.fn(async()=>new Response(JSON.stringify({code:"signup_pending"}),{status:202})));
 const request=signup({email:"test@example.test",password:"test"});
 if(mode==="v2") {try{await request;throw Error("Expected pending");}catch(e){expect(e).toBeInstanceOf(AuthHttpError);expect(adaptAuthError(e,"signup").code).toBe("approval_pending");}}
 else expect(await request).toMatchObject({apiKey:"undefined"});
 });
 it("ignores v2 distinctions in default legacy mode",()=>{vi.stubEnv("VITE_AUTH_CONTRACT","");expect(adaptAuthError(new AuthHttpError(403,"waiting for administrator approval",null,"account_revoked"),"login").code).toBe("approval_pending");});
});
