// 공통 유틸 — Cloudflare Pages Functions
import { checkSession } from "./auth.js";

export const REPO_DEFAULT = "naadaa87/coremood";

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, extra)
  });
}

export async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function clip(v, n) {
  return String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").slice(0, n);
}

// 관리자 인증: 로그인 쿠키(비밀번호 로그인, functions/_lib/auth.js)를 확인합니다.
// 값을 바꾸는 요청(POST·PATCH·DELETE)은 관리자 화면만 붙이는 x-cm-admin 머리글도 있어야 합니다 (다른 사이트에서 몰래 보내는 요청 차단).
export async function requireAdmin(context) {
  const { request } = context;
  if (!(await checkSession(context))) return { ok: false, res: json({ ok: false, error: "unauthorized" }, 401) };
  if (request.method !== "GET" && request.method !== "HEAD" && request.headers.get("x-cm-admin") !== "1") {
    return { ok: false, res: json({ ok: false, error: "bad-origin" }, 403) };
  }
  return { ok: true, login: "관리자" };
}
