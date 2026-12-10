// /api/admin/session — 관리자 비밀번호 로그인
// GET: 로그인 상태와 설정 여부 · POST { password, keep }: 로그인 · DELETE: 로그아웃
import { json } from "../../_lib/util.js";
import { configured, checkSession, samePassword, makeSession, clearSession, blocked, noteFail, clearFail, MIN_LEN } from "../../_lib/auth.js";

export async function onRequestGet(context) {
  return json({ ok: true, authed: await checkSession(context), configured: configured(context.env), minLength: MIN_LEN });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ ok: false, error: "bad-origin" }, 403);
  const cfg = configured(env);
  if (!cfg.password) return json({ ok: false, error: cfg.passwordShort ? "password-too-short" : "not-configured" }, 503);
  if (await blocked(context)) return json({ ok: false, error: "too-many" }, 429);
  let b = {};
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: "bad-json" }, 400); }
  const pw = String(b.password || "");
  if (!pw || pw.length > 200 || !(await samePassword(env, pw))) {
    await noteFail(context);
    await new Promise((r) => setTimeout(r, 400));
    return json({ ok: false, error: "wrong-password" }, 401);
  }
  await clearFail(context);
  return json({ ok: true, configured: cfg }, 200, { "set-cookie": await makeSession(env, !!b.keep) });
}

export async function onRequestDelete() {
  return json({ ok: true }, 200, { "set-cookie": clearSession() });
}
