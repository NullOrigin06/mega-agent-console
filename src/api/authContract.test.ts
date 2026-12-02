import { describe,it,expect } from "vitest";
import { AuthHttpError,adaptAuthError,type AuthOperation } from "./authContract";
describe("v1 auth compatibility",()=>{
  it.each([
    ["login",401,"Invalid credentials","invalid_credentials"],
    ["login",403,"waiting for administrator approval","approval_pending"],
    ["login",403,"Email not verified","email_unverified"],
    ["signup",403,"Account created. Waiting for approval","approval_pending"],
    ["login",403,"Account revoked","approval_pending"],
    ["login",403,"Account restricted","approval_pending"],
    ["login",429,"","rate_limited"],
    ["verify",400,"Bad token","artifact_invalid"],
    ["reset",410,"Expired token","artifact_invalid"],
    ["signup",409,"Email already exists","invalid_request"],
    ["signup",422,"Password policy","invalid_request"],
    ["forgot",500,"Internal details","service_unavailable"],
    ["resend",503,"Unavailable","service_unavailable"],
  ])("maps %s %s %s",(op,status,text,code)=>{expect(adaptAuthError(new AuthHttpError(Number(status),String(text)),op as AuthOperation).code).toBe(code);});
  it("handles network errors and empty 429 conservatively",()=>{
    expect(adaptAuthError(new TypeError("network"),"login").code).toBe("service_unavailable");
    expect(adaptAuthError(new AuthHttpError(429,""),"login").retrySeconds).toBe(60);
    expect(adaptAuthError(new AuthHttpError(429,"","12"),"login").retrySeconds).toBe(12);
  });
  it("switches structured v2 codes without trusting unknown codes",()=>{
    expect(adaptAuthError(new AuthHttpError(403,"","", "account_quarantined"),"login","v2").code).toBe("account_revoked");
    expect(adaptAuthError(new AuthHttpError(403,"","", "future"),"login","v2").code).toBe("service_unavailable");
  });
});
