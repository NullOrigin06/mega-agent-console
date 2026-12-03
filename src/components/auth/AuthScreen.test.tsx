import {setAuthSession,getAuthSession} from "../../utils/authSession";
import { StrictMode } from "react";
import {beforeEach,describe,it,expect,vi} from "vitest";
import {render,screen,fireEvent,waitFor,cleanup,act} from "@testing-library/react";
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
  fill("Work email","a@example.test");fill("Create password","long-password");fill("Confirm password","other");send("Create account");
  expect(screen.getByText("The two passwords do not match.")).toBeInTheDocument();expect(api.signup).not.toHaveBeenCalled();
 });
 it.each([[403,"waiting for administrator approval","Pending approval"],[403,"Email not verified","Sign in"],[403,"Account revoked","Pending approval"],[429,"","Sign in"]])("renders mapped state %s %s",async(status,text,title)=>{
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
  vi.mocked(api.forgotPassword).mockResolvedValue({message:"User exists"});render(<AuthScreen onLoginSuccess={vi.fn()}/>);send("Forgot password?");fill("Email","a@example.test");send("Send reset link");
  await screen.findByText(/If an account exists/);expect(screen.queryByText("User exists")).toBeNull();expect(screen.getByRole("button",{name:"Send again"})).toBeDisabled();
 });
 it("reset consumes URL token and never installs or signs in a session",async()=>{
  history.replaceState({},"","/?resetToken=reset-secret");vi.mocked(api.resetPassword).mockResolvedValue({userId:"x",apiKey:"ignored"});const done=vi.fn();render(<AuthScreen onLoginSuccess={done}/>);
  fill("New password","new-password");fill("Confirm new password","new-password");send("Update password");
  await screen.findByRole("heading",{name:"Password updated"});expect(api.resetPassword).toHaveBeenCalledWith("reset-secret","new-password");expect(done).not.toHaveBeenCalled();expect(localStorage.length).toBe(0);expect(location.search).toBe("?signin=reset");
 });
 it.each([true,false])("verification token succeeds=%s once in StrictMode",async(ok)=>{
  history.replaceState({},"","/?verifyToken=verify-secret");if(ok)vi.mocked(api.verifyEmail).mockResolvedValue({message:"ok"});else vi.mocked(api.verifyEmail).mockRejectedValue(new AuthHttpError(400,"expired"));
  render(<StrictMode><AuthScreen onLoginSuccess={vi.fn()}/></StrictMode>);await screen.findByRole("heading",{name:ok?"Email verified":"Link expired"});expect(api.verifyEmail).toHaveBeenCalledTimes(1);
 });
 it("verification rate limits show a countdown and disable resend",async()=>{
  history.replaceState({},"","/?verifyToken=limited-token");vi.mocked(api.verifyEmail).mockRejectedValue(new AuthHttpError(429,"","10"));
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);await screen.findByText(/Try again in/);expect(screen.getByRole("button",{name:"Send a new link"})).toBeDisabled();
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

 it("keeps resend off the locked sign-in screen",()=>{
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);
  expect(screen.queryByRole("button",{name:/resend/i})).toBeNull();
 });
 it("offers resend inside an unverified login error and completes resend",async()=>{
  vi.mocked(api.login).mockRejectedValue(new AuthHttpError(403,"Email not verified"));
  vi.mocked(api.resendVerification).mockResolvedValue({message:"ok"});
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);
  fill("Email","a@example.test");fill("Password","password");send("Sign in");
  const resend=await screen.findByRole("button",{name:"Resend verification"});
  expect(resend.closest('[role="alert"]')).not.toBeNull();send("Resend verification");
  await waitFor(()=>expect(api.resendVerification).toHaveBeenCalledWith("a@example.test"));
  await screen.findByRole("heading",{name:"Check your email"});
 });
 it("can resend after a failed verification link",async()=>{
  history.replaceState({},"","/?verifyToken=expired");
  vi.mocked(api.verifyEmail).mockRejectedValue(new AuthHttpError(410,"expired"));
  vi.mocked(api.resendVerification).mockResolvedValue({message:"ok"});
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);
  await screen.findByRole("heading",{name:"Link expired"});
  fill("Email","a@example.test");send("Send a new link");
  await waitFor(()=>expect(api.resendVerification).toHaveBeenCalledWith("a@example.test"));
 });

 it("enforces Retry-After for resend inside an unverified login error",async()=>{
  vi.mocked(api.login).mockRejectedValue(new AuthHttpError(403,"Email not verified"));
  vi.mocked(api.resendVerification).mockRejectedValue(new AuthHttpError(429,"Wait","30"));
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);fill("Email","a@example.test");fill("Password","password");send("Sign in");
  await screen.findByRole("button",{name:"Resend verification"});send("Resend verification");
  await waitFor(()=>expect(screen.getByRole("button",{name:"Resend verification"})).toBeDisabled());
  send("Resend verification");expect(api.resendVerification).toHaveBeenCalledTimes(1);
 });
 it("offers recovery when a reset token is rejected",async()=>{
  history.replaceState({},"","/?resetToken=expired");vi.mocked(api.resetPassword).mockRejectedValue(new AuthHttpError(410,"expired"));
  render(<AuthScreen onLoginSuccess={vi.fn()}/>);fill("New password","new-password");fill("Confirm new password","new-password");send("Update password");
  await screen.findByRole("button",{name:"Request a new reset link"});send("Request a new reset link");
  expect(screen.getByRole("heading",{name:"Reset password"})).toBeInTheDocument();
 });

 it("shows a new error after a rate-limit cooldown expires",async()=>{
  vi.useFakeTimers();
  try {
   vi.mocked(api.login).mockRejectedValueOnce(new AuthHttpError(429,"Wait","1")).mockRejectedValueOnce(new AuthHttpError(401,"Invalid credentials"));
   render(<AuthScreen onLoginSuccess={vi.fn()}/>);fill("Email","a@example.test");fill("Password","password");
   await act(async()=>{send("Sign in");});
   await act(async()=>{vi.advanceTimersByTime(1100);});
   await act(async()=>{send("Sign in");});
   expect(screen.getByRole("alert")).toHaveTextContent("That email and password did not match");
  } finally {vi.useRealTimers();}
 });
it('keeps verify failure decoration instead of credential rejection',async()=>{
 history.replaceState({},'', '/?verifyToken=expired');vi.mocked(api.verifyEmail).mockRejectedValue(new AuthHttpError(410,'expired'));
 const {container}=render(<AuthScreen onLoginSuccess={vi.fn()}/>);await screen.findByRole('heading',{name:'Link expired'});
 expect(container.querySelector('[data-state]')).toHaveAttribute('data-state','verify-failed');
});
it('consumes logout reason and clears its presentation on switching screens',()=>{
 sessionStorage.setItem('mega:auth-reason','signed-out');render(<AuthScreen onLoginSuccess={vi.fn()}/>);send('Create an account');
 expect(screen.getByText('Join your workspace')).toBeInTheDocument();expect(sessionStorage.getItem('mega:auth-reason')).toBeNull();
});
it('shows a recoverable reset state after token-free reload',()=>{
 history.replaceState({},'', '/?signin=reset');render(<AuthScreen onLoginSuccess={vi.fn()}/>);
 expect(screen.getByText('This reset link was already used or expired. Request a new one')).toBeInTheDocument();send('Request a new reset link');expect(screen.getByRole('heading',{name:'Reset password'})).toBeInTheDocument();
});
it('reaches maximum displayed password strength',()=>{
 history.replaceState({},'', '/?signin=signup');render(<AuthScreen onLoginSuccess={vi.fn()}/>);fill('Create password','a long and memorable passphrase');expect(screen.getByText(/4\/4/)).toBeInTheDocument();
});

it('clears the old signed-in key after a successful reset',async()=>{
 setAuthSession({userId:'u',apiKey:'old',email:'a@example.test'});history.replaceState({},'', '/?resetToken=reset');vi.mocked(api.resetPassword).mockResolvedValue({userId:'u',apiKey:'new'});
 render(<AuthScreen onLoginSuccess={vi.fn()}/>);fill('New password','new-password');fill('Confirm new password','new-password');send('Update password');await screen.findByRole('heading',{name:'Password updated'});expect(getAuthSession()).toBeNull();
});
it('keeps service failures on the login presentation without credential blame',async()=>{
 vi.mocked(api.login).mockRejectedValue(new AuthHttpError(503,'unavailable'));const {container}=render(<AuthScreen onLoginSuccess={vi.fn()}/>);fill('Email','a@example.test');fill('Password','password');send('Sign in');await screen.findByText(/Unable to complete the request/);expect(container.querySelector('[data-state]')).toHaveAttribute('data-state','signin');expect(screen.queryByText('Check email or password.')).toBeNull();
});
it('reset confirmation uses the backend one-hour lifetime',async()=>{
 vi.mocked(api.forgotPassword).mockResolvedValue({message:'ok'});render(<AuthScreen onLoginSuccess={vi.fn()}/>);send('Forgot password?');fill('Email','a@example.test');send('Send reset link');await screen.findByText(/expires in one hour/);
});
