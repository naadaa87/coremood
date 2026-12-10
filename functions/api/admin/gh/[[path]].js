// /api/admin/gh/* — 관리자 화면이 저장소(글·사례·설정 파일)를 읽고 쓸 때 거치는 통로
// GitHub 키(GITHUB_TOKEN)는 Cloudflare 비밀 값으로만 서버에 있고, 브라우저에는 전달되지 않습니다.
// 이 저장소(REPO) 주소만 통과시킵니다.
import { json, requireAdmin, REPO_DEFAULT } from "../../../_lib/util.js";

const METHODS = ["GET", "POST", "PATCH"];

export async function onRequest(context) {
  const { request, env, params } = context;
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.res;
  if (!METHODS.includes(request.method)) return json({ ok: false, error: "method" }, 405);
  if (!env.GITHUB_TOKEN) return json({ ok: false, error: "no-github-token", message: "Cloudflare에 GITHUB_TOKEN 이 설정되어 있지 않습니다." }, 503);
  const repo = env.REPO || REPO_DEFAULT;
  let segs;
  try { segs = [].concat(params.path || []).map((x) => decodeURIComponent(x)); } catch (e) { return json({ ok: false, error: "forbidden-path" }, 403); }
  if (segs.some((x) => !x || x === "." || x === ".." || /[\/\\]/.test(x))) return json({ ok: false, error: "forbidden-path" }, 403);
  const path = "/" + segs.join("/");
  if (path !== "/repos/" + repo && !path.startsWith("/repos/" + repo + "/")) return json({ ok: false, error: "forbidden-path" }, 403);
  const url = (env.GITHUB_API || "https://api.github.com") + path.split("/").map(encodeURIComponent).join("/").replace(/%2F/g, "/") + new URL(request.url).search;
  const init = {
    method: request.method,
    headers: {
      authorization: "Bearer " + env.GITHUB_TOKEN,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "coremood-admin"
    }
  };
  if (request.method !== "GET") { init.body = await request.text(); init.headers["content-type"] = "application/json"; }
  const r = await fetch(url, init);
  const text = await r.text();
  // GitHub 키 자체가 틀렸거나 만료된 경우는 관리자 로그인 문제와 구분해 알립니다
  if (r.status === 401) return json({ ok: false, error: "github-token-invalid", message: "Cloudflare의 GITHUB_TOKEN 이 올바르지 않거나 만료되었습니다." }, 502);
  return new Response(text, { status: r.status, headers: { "content-type": r.headers.get("content-type") || "application/json; charset=utf-8", "cache-control": "no-store" } });
}
