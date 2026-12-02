import { StrictMode } from "react";
import {beforeEach,describe,it,expect,vi} from "vitest";
import {render,screen,fireEvent,waitFor,cleanup} from "@testing-library/react";
import {AuthScreen} from "./AuthScreen";
import {readHandoff} from "./AuthBackdrop";
import {AuthHttpError} from "../../api/authContract";
import * as api from "../../api";
vi.mock("../../api",()=>({login:vi.fn(),signup:vi.fn(),forgotPassword:vi.fn(),resetPassword:vi.fn(),verifyEmail:vi.fn(),resendVerification:vi.fn()}));
const fill=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label,{exact:true}),{target:{value}});
const send=(name:string)=>fireEvent.click(screen.getByRole("button",{name}));
beforeEach(()=>{cleanup();vi.resetAllMocks();localStorage.clear();sessionStorage.clear();history.replaceState({},"","/?signin");});
describe("instrument plate",()=>{
 it("renders a DOM form with password manager tokens and validates",()=>{
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);
  expect(screen.getByLabelText("Email")).toHaveAttribute("autocomplete","username");
  expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete","current-password");
  send("Sign in");expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid","true");expect(api.login).not.toHaveBeenCalled();
 });
 it("signup URL opens confirm and strength, blocks mismatch",()=>{
  history.replaceState({},"","/?signin=signup");render(<AuthScreen onLoginSuccess={vi.fn()}/>);
  fill("Email","a@example.test");fill("New password","long-password");fill("Confirm password","other");send("Create account");
  expect(screen.getByText("The two passwords do not match.")).toBeInTheDocument();expect(api.signup).not.toHaveBeenCalled();
 });
 it.each([[403,"waiting for administrator approval","Account not active"],[403,"Email not verified","Check your email"],[403,"Account revoked","Account not active"],[429,"","Sign in"]])("renders mapped state %s %s",async(status,text,title)=>{
  vi.mocked(api.login).mockRejectedValue(new AuthHttpError(status,text));render(<AuthScreen onLoginSuccess={vi.fn()}/>);
  fill("Email","a@example.test");fill("Password","password");send("Sign in");
  await waitFor(()=>expect(screen.getByRole("heading",{name:title})).toBeInTheDocument());
  if(status===429) await screen.findByText(/Try again in/);
 });
 it("never displays account enumeration errors",async()=>{
  vi.mocked(api.login).mockRejectedValue(new AuthHttpError(401,"No user found"));render(<AuthScreen onLoginSuccess={vi.fn()}/>);
  fill("Email","missing@example.test");fill("Password","password");send("Sign in");
  await screen.findByText(/That email and password did not match/);expect(screen.queryByText(/No user found/)).toBeNull();
 });
 it("forgot uses generic confirmation with cooldown",async()=>{
  vi.mocked(api.forgotPassword).mockResolvedValue({message:"User exists"});render(<AuthScreen onLoginSuccess={vi.fn()}/>);send("Forgot password?");fill("Email address","a@example.test");send("Send reset link");
  await screen.findByText(/If an account exists/);expect(screen.queryByText("User exists")).toBeNull();expect(screen.getByRole("button",{name:"Send again"})).toBeDisabled();
 });
 it("reset consumes URL token and never installs or signs in a session",async()=>{
  history.replaceState({},"","/?resetToken=reset-secret");vi.mocked(api.resetPassword).mockResolvedValue({userId:"x",apiKey:"ignored"});const done=vi.fn();render(<AuthScreen onLoginSuccess={done}/>);
  fill("New password","new-password");fill("Confirm password","new-password");send("Update password");
  await screen.findByRole("heading",{name:"Password updated"});expect(api.resetPassword).toHaveBeenCalledWith("reset-secret","new-password");expect(done).not.toHaveBeenCalled();expect(localStorage.length).toBe(0);expect(location.search).toBe("");
 });
 it.each([true,false])("verification token succeeds=%s once in StrictMode",async(ok)=>{
  history.replaceState({},"","/?verifyToken=verify-secret");if(ok)vi.mocked(api.verifyEmail).mockResolvedValue({message:"ok"});else vi.mocked(api.verifyEmail).mockRejectedValue(new AuthHttpError(400,"expired"));
  render(<StrictMode><AuthScreen onLoginSuccess={vi.fn()}/></StrictMode>);await screen.findByRole("heading",{name:ok?"Email verified":"Link did not work"});expect(api.verifyEmail).toHaveBeenCalledTimes(1);
 });
 it("verification rate limits show a countdown and disable resend",async()=>{
  history.replaceState({},"","/?verifyToken=limited-token");vi.mocked(api.verifyEmail).mockRejectedValue(new AuthHttpError(429,"","10"));
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);await screen.findByText(/Try again in/);expect(screen.getByRole("button",{name:"Resend email"})).toBeDisabled();
 });
 it("honours reduced motion before allocating WebGL",()=>{
  vi.stubGlobal("matchMedia",vi.fn(()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()})));
  const {container}=render(<AuthScreen onLoginSuccess={vi.fn()}/>);expect(container.firstChild).toHaveAttribute("data-motion","calm");expect(screen.getByRole("button",{name:"Reduce effects"})).toHaveAttribute("aria-pressed","true");vi.unstubAllGlobals();
 });
 it("validates the synchronous handoff, including age and malformed storage",()=>{
  const f={v:1,t:1000,jpeg:"data:image/jpeg;base64,YQ==",w:960,h:600};sessionStorage.setItem("mega:landing-handoff",JSON.stringify(f));expect(readHandoff(1001)).toBe(f.jpeg);expect(readHandoff(122000)).toBeNull();expect(readHandoff(999)).toBeNull();sessionStorage.setItem("mega:landing-handoff","bad");expect(readHandoff()).toBeNull();
 });
});

describe("handoff consumption",()=>{
 const key="mega:landing-handoff";
 const frame={v:1,t:1000,jpeg:"data:image/jpeg;base64,YQ==",w:640,h:400};
 it("consumes valid frames once",()=>{sessionStorage.setItem(key,JSON.stringify(frame));expect(readHandoff(1001)).toBe(frame.jpeg);expect(readHandoff(1001)).toBeNull();});
 it.each([{jpeg:"data:image/png;base64,YQ=="},{jpeg:"data:image/jpeg;base64,"+"A".repeat(210000)},{t:-130000},{w:"640"},{w:9999},{t:200000},null])("rejects invalid frames %s",patch=>{sessionStorage.setItem(key,JSON.stringify(patch===null?null:{...frame,...patch}));expect(readHandoff(1001)).toBeNull();expect(sessionStorage.getItem(key)).toBeNull();});
 it("tolerates unavailable storage",()=>{const spy=vi.spyOn(Storage.prototype,"getItem").mockImplementation(()=>{throw Error("blocked");});expect(readHandoff()).toBeNull();spy.mockRestore();});
});

 it("keeps verification on its own footer row without punctuation",()=>{
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);
  expect(screen.getByRole("button",{name:"Resend verification"}).parentElement).toHaveClass("verification-link");
  expect(screen.getByRole("button",{name:"Create an account"}).parentElement?.textContent).not.toContain("·");
 });
