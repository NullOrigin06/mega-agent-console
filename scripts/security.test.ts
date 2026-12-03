import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
function sources(dir: string): string[] { return readdirSync(dir, {withFileTypes:true}).flatMap(e => e.isDirectory() ? sources(join(dir,e.name)) : /\.(tsx?|js)$/.test(e.name) && !e.name.includes(".test.") ? [readFileSync(join(dir,e.name),"utf8")] : []); }
describe("auth source boundary", () => {
 it("has no HTML insertion sinks", () => { for (const source of sources("src/components/auth")) expect(source).not.toMatch(/dangerouslySetInnerHTML|innerHTML|outerHTML|cloneNode/); });
 it("never references a build-time API key", () => { expect(readFileSync("src/api/realApi.ts","utf8")).not.toContain("import.meta.env.VITE_API_KEY"); });
});

describe("release headers",()=>{
 it("enforces matching security headers on both hosts",()=>{
 const config=JSON.parse(readFileSync("vercel.json","utf8"));
 const headers=Object.fromEntries(config.headers[0].headers.map((h: {key:string;value:string})=>[h.key,h.value])) as Record<string,string>;
 for(const key of ["X-Frame-Options","X-Content-Type-Options","Referrer-Policy","Permissions-Policy","Strict-Transport-Security","Content-Security-Policy"]) {expect(headers[key]).toBeTruthy();expect(readFileSync("public/_headers","utf8")).toContain(`${key}: ${headers[key]}`);}
 for(const directive of ["default-src 'self'","script-src 'self'","frame-ancestors 'none'","object-src 'none'","base-uri 'self'","form-action 'self'"]) expect(headers["Content-Security-Policy"]).toContain(directive);
 expect(headers["Content-Security-Policy"]).not.toContain("'unsafe-eval'");
 expect(config.redirects).toHaveLength(3);
 });
});
import {createHash} from 'node:crypto';
it('scopes the preview inline script hash and data fonts without relaxing global scripts',()=>{
 const config=JSON.parse(readFileSync('vercel.json','utf8'));
 const global=config.headers[0].headers.find((h:{key:string})=>h.key==='Content-Security-Policy').value;
 expect(global.match(/script-src[^;]+/)[0]).not.toContain('unsafe-inline');
 const inline=readFileSync('public/auth-preview/index.html','utf8').replace(/\r\n/g,'\n').match(/<script>([\s\S]*?)<\/script>/)![1];
 const hash=createHash('sha256').update(inline).digest('base64');
 const preview=config.headers.find((h:{source:string})=>h.source==='/auth-preview/:path*');
 expect(preview).toBeDefined();
 const policy=preview.headers.find((h:{key:string})=>h.key==='Content-Security-Policy').value;
 expect(policy).toContain(`'sha256-${hash}'`);expect(policy).toContain("font-src 'self' data:");
 expect(readFileSync('public/_headers','utf8').replace(/\r\n/g,'\n')).toContain(`/auth-preview/*\n  Content-Security-Policy: ${policy}`);
});

it('keeps the signed-in document policy enforced with explicit frame protection',()=>{
 const config=JSON.parse(readFileSync('vercel.json','utf8'));
 const headers=Object.fromEntries(config.headers[0].headers.map((h:{key:string;value:string})=>[h.key,h.value]));
 expect(headers['X-Frame-Options']).toBe('DENY');
 expect(headers['Content-Security-Policy']).toContain("worker-src 'self' blob:");
 expect(headers['Content-Security-Policy']).toContain("script-src 'self' 'wasm-unsafe-eval'");
 expect(headers['Content-Security-Policy']).toContain("img-src 'self' data: blob:");
 expect(headers['Content-Security-Policy-Report-Only']).toBeUndefined();
 for(const rule of config.headers) for(const h of rule.headers) expect(readFileSync('public/_headers','utf8')).toContain(`${h.key}: ${h.value}`);
});
