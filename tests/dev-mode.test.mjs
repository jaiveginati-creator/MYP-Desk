import test from "node:test";
import assert from "node:assert/strict";
import { createDevSession, verifyDevSession } from "../api/dev-auth.js";

const original=process.env.DEV_MODE_PASSWORD;
test("owner session requires a configured long secret and validates signed expiry",()=>{
 process.env.DEV_MODE_PASSWORD="test-owner-secret-that-is-long-enough-123";
 const login=createDevSession(process.env.DEV_MODE_PASSWORD,1000);
 assert.equal(login.ok,true);assert.equal(verifyDevSession(login.token,1001),true);
 assert.equal(verifyDevSession(login.token,login.expiresAt+1),false);
 assert.equal(verifyDevSession(login.token+"x",1001),false);
 const wrong=createDevSession("wrong-password",1001);assert.equal(wrong.status,401);
 if(original===undefined)delete process.env.DEV_MODE_PASSWORD;else process.env.DEV_MODE_PASSWORD=original;
});
test("owner login fails closed when not configured",()=>{
 delete process.env.DEV_MODE_PASSWORD;
 assert.equal(createDevSession("anything").status,503);
 if(original!==undefined)process.env.DEV_MODE_PASSWORD=original;
});
