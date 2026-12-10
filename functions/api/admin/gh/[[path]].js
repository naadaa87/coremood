// /api/admin/gh/* — 관리자 화면이 저장소 파일을 읽는 통로 (깃허브 키 없이 동작)
// · 파일 읽기: 관리자가 저장해 두고 아직 반영되지 않은 내용(cm_pending)이 있으면 그것을, 없으면 공개 저장소 원본을 돌려줍니다.
// · 최근 변경 기록: 저장소의 공개 커밋 피드를 읽습니다.
// 저장(쓰기)은 /api/admin/changes 가 맡습니다.
import { json, requireAdmin } from "../../../_lib/util.js";
import { ensure, cleanup, latest, readRepo, repoOf, toB64 } from "../../../_lib/pending.js";

export async function onRequestGet(context) {
  const { env, params, request } = context;
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.res;
  let segs;
  try { segs = [].concat(params.path || []).map((x) => decodeURIComponent(x)); } catch (e) { return json({ message: "Not Found" }, 404); }
  if (segs.some((x) => !x || x === "." || x === ".." || /[\/\\]/.test(x))) return json({ message: "Not Found" }, 404);
  const repo = repoOf(env), base = "repos/" + repo;
  const path = segs.join("/");
  if (path === base) return json({ full_name: repo, permissions: { push: true } });

  if (path === base + "/commits") {
    // 공개 커밋 피드(Atom) — API 호출 횟수 제한이 없습니다
    try {
      const r = await fetch("https://github.com/" + repo + "/commits/main.atom", { headers: { "user-agent": "coremood-admin" } });
      const xml = await r.text();
      const n = Math.min(20, Number(new URL(request.url).searchParams.get("per_page")) || 8);
      const out = [];
      const re = /<entry>[\s\S]*?<updated>([^<]+)<\/updated>[\s\S]*?<title>([\s\S]*?)<\/title>/g;
      let m;
      while ((m = re.exec(xml)) && out.length < n) {
        const msg = m[2].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
        out.push({ commit: { message: msg, author: { date: m[1] } } });
      }
      return json(out);
    } catch (e) { return json({ message: "변경 기록을 불러오지 못했습니다." }, 502); }
  }

  if (path === base + "/contents" || path.startsWith(base + "/contents/")) {
    const file = path.slice((base + "/contents/").length);
    if (!file) {
      // 저장소 맨 위 파일 목록 (소유확인 파일 확인용) — 공개 API, 실패하면 빈 목록
      try {
        const r = await fetch("https://api.github.com/repos/" + repo + "/contents/", { headers: { "user-agent": "coremood-admin", accept: "application/vnd.github+json" } });
        return json(r.ok ? await r.json() : []);
      } catch (e) { return json([]); }
    }
    const db = env.DB;
    if (db) {
      await ensure(db);
      await cleanup(env);
      const p = await db.prepare("SELECT id, b64, del, size FROM cm_pending WHERE path = ? ORDER BY id DESC LIMIT 1").bind(file).first();
      if (p) {
        if (p.del) return json({ message: "Not Found" }, 404);
        return json({ type: "file", path: file, name: file.split("/").pop(), content: p.b64, encoding: "base64", sha: "pending-" + p.id, size: p.size, pending: true });
      }
    }
    try {
      const bytes = await readRepo(env, file);
      if (!bytes) return json({ message: "Not Found" }, 404);
      return json({ type: "file", path: file, name: file.split("/").pop(), content: toB64(bytes), encoding: "base64", sha: "repo", size: bytes.length });
    } catch (e) { return json({ message: "저장소 파일을 읽지 못했습니다 (" + e.message + ")" }, 502); }
  }
  return json({ message: "Not Found" }, 404);
}
