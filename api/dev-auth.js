import { createHmac, timingSafeEqual } from "node:crypto";

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;
const secret = () => process.env.DEV_MODE_PASSWORD || "";
function signature(value) { return createHmac("sha256", secret()).update(value).digest("base64url"); }
export function createDevSession(password, now = Date.now()) {
  const configured = secret();
  if (configured.length < 24) return { ok:false, status:503, error:"Dev Mode is not configured. Add DEV_MODE_PASSWORD in Render." };
  const supplied = Buffer.from(String(password || ""));
  const expected = Buffer.from(configured);
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return { ok:false, status:401, error:"That Dev Mode password is incorrect." };
  const payload = Buffer.from(JSON.stringify({ exp:now+TOKEN_TTL_MS, scope:"mypdesk-dev" })).toString("base64url");
  return { ok:true, token:payload+"."+signature(payload), expiresAt:now+TOKEN_TTL_MS };
}
export function verifyDevSession(token, now = Date.now()) {
  if (!secret() || typeof token !== "string" || token.length>2048) return false;
  const [payload,sig,extra]=token.split(".");
  if(!payload||!sig||extra)return false;
  const expected=Buffer.from(signature(payload)),actual=Buffer.from(sig);
  if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return false;
  try {const data=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));return data.scope==="mypdesk-dev"&&Number.isFinite(data.exp)&&data.exp>now;}catch{return false;}
}
