// POST /api/admin/sso — choisijun.com 통합 관리자 로그인. 표가 맞으면 비밀번호 없이 12시간 로그인합니다
import { configured, makeSession } from "../../_lib/auth.js";
import { ssoTicketOk, ssoGo } from "../../_lib/family-sso.js";

export async function onRequestPost({ request, env }) {
  const ok = configured(env).password && await ssoTicketOk(request, "coremood");
  return ssoGo("/admin/", ok ? [await makeSession(env, false)] : []);
}
