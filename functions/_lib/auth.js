// 관리자 로그인 — Cloudflare 비밀 값(ADMIN_PASSWORD)으로 비밀번호를 확인하고, 서명한 쿠키로 로그인 상태를 유지합니다.
// · 비밀번호는 Cloudflare Pages → Settings → Variables and Secrets 의 ADMIN_PASSWORD(Secret)에만 있습니다. 저장소에는 없습니다.
// · 쿠키는 HttpOnly · Secure · SameSite=Strict 이고, 비밀번호를 바꾸면 기존 로그인은 모두 풀립니다.
// · 같은 곳에서 15분 안에 5번 틀리면 15분 동안 로그인을 막습니다.
const COOKIE = "cm_admin";
const KEEP_MS = 30 * 86400000;   // ‘로그인 유지’ 30일
const SHORT_MS = 12 * 3600000;   // 유지하지 않으면 12시간
const FAIL_MAX = 5, FAIL_WIN = 15 * 60000;
export const MIN_LEN = 10;

const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}
function signKey(env) { return "coremood-admin|" + String(env.ADMIN_PASSWORD || "") + "|" + String(env.SESSION_SECRET || ""); }

// 길이가 달라도 시간이 새지 않게 두 값의 HMAC 을 비교합니다
export async function samePassword(env, input) {
  const k = "cmp|" + String(env.SESSION_SECRET || "");
  const [a, b] = await Promise.all([hmac(k, String(input || "")), hmac(k, String(env.ADMIN_PASSWORD || ""))]);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export function configured(env) {
  const p = String(env.ADMIN_PASSWORD || "");
  return { password: p.length >= MIN_LEN, passwordShort: p.length > 0 && p.length < MIN_LEN, github: !!env.GITHUB_TOKEN };
}

export async function makeSession(env, keep) {
  const exp = Date.now() + (keep ? KEEP_MS : SHORT_MS);
  const nonce = b64u(crypto.getRandomValues(new Uint8Array(12)));
  const body = exp + "." + nonce;
  const value = body + "." + (await hmac(signKey(env), body));
  const attrs = ["Path=/", "HttpOnly", "Secure", "SameSite=Strict"];
  if (keep) attrs.push("Max-Age=" + Math.floor(KEEP_MS / 1000));
  return COOKIE + "=" + value + "; " + attrs.join("; ");
}
export function clearSession() {
  return COOKIE + "=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";
}

function readCookie(request) {
  const raw = request.headers.get("cookie") || "";
  const m = raw.split(/;\s*/).find((c) => c.startsWith(COOKIE + "="));
  return m ? m.slice(COOKIE.length + 1) : "";
}
export async function checkSession(context) {
  const { request, env } = context;
  if (!configured(env).password) return false;
  const v = readCookie(request);
  const parts = v.split(".");
  if (parts.length !== 3) return false;
  const [exp, nonce, sig] = parts;
  if (!(Number(exp) > Date.now())) return false;
  const want = await hmac(signKey(env), exp + "." + nonce);
  if (want.length !== sig.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ sig.charCodeAt(i);
  return d === 0;
}

// 로그인 실패 횟수 (D1 cm_auth_fail). IP 는 그대로 저장하지 않고 해시만 남깁니다
async function ipKey(request) {
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "local";
  const buf = await crypto.subtle.digest("SHA-256", enc.encode("cm-login|" + ip));
  return b64u(buf).slice(0, 24);
}
const FAIL_TABLE = "CREATE TABLE IF NOT EXISTS cm_auth_fail (k TEXT PRIMARY KEY, n INTEGER, since INTEGER)";
export async function blocked(context) {
  const db = context.env.DB;
  if (!db) return false;
  try {
    await db.prepare(FAIL_TABLE).run();
    const r = await db.prepare("SELECT n, since FROM cm_auth_fail WHERE k = ?").bind(await ipKey(context.request)).first();
    return !!(r && r.n >= FAIL_MAX && Date.now() - r.since < FAIL_WIN);
  } catch (e) { return false; }
}
export async function noteFail(context) {
  const db = context.env.DB;
  if (!db) return;
  try {
    const k = await ipKey(context.request), now = Date.now();
    const r = await db.prepare("SELECT n, since FROM cm_auth_fail WHERE k = ?").bind(k).first();
    if (!r || now - r.since >= FAIL_WIN) await db.prepare("INSERT OR REPLACE INTO cm_auth_fail (k, n, since) VALUES (?, 1, ?)").bind(k, now).run();
    else await db.prepare("UPDATE cm_auth_fail SET n = n + 1 WHERE k = ?").bind(k).run();
    await db.prepare("DELETE FROM cm_auth_fail WHERE since < ?").bind(now - 86400000).run();
  } catch (e) { /* 기록 실패는 무시 */ }
}
export async function clearFail(context) {
  const db = context.env.DB;
  if (!db) return;
  try { await db.prepare("DELETE FROM cm_auth_fail WHERE k = ?").bind(await ipKey(context.request)).run(); } catch (e) {}
}
