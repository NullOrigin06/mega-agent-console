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
 for(const key of ["X-Content-Type-Options","Referrer-Policy","Permissions-Policy","Strict-Transport-Security","Content-Security-Policy"]) {expect(headers[key]).toBeTruthy();expect(readFileSync("public/_headers","utf8")).toContain(`${key}: ${headers[key]}`);}
 for(const directive of ["default-src 'self'","script-src 'self'","frame-ancestors 'none'","object-src 'none'","base-uri 'self'","form-action 'self'"]) expect(headers["Content-Security-Policy"]).toContain(directive);
 expect(headers["Content-Security-Policy"]).not.toContain("'unsafe-eval'");
 expect(config.redirects).toHaveLength(3);
 });
});
