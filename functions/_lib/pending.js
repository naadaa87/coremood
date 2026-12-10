// 관리자 화면 저장분 — 깃허브 키 없이 홈페이지에 반영하는 구조
// 1) 관리자 화면에서 저장하면 바뀐 파일을 D1(cm_pending)에 보관합니다.
// 2) 저장소의 GitHub Actions(.github/workflows/apply-admin-changes.yml)가 10분마다 /api/pending-changes 를 읽어
//    저장소에 반영하고, 반영한 번호를 data/applied.json 에 남깁니다. (Actions 는 깃허브가 주는 자체 권한으로 저장)
// 3) 여기서는 data/applied.json 을 보고 반영이 끝난 보관분을 지웁니다.
import { REPO_DEFAULT } from "./util.js";

const TABLE = "CREATE TABLE IF NOT EXISTS cm_pending (id INTEGER PRIMARY KEY AUTOINCREMENT, path TEXT NOT NULL, b64 TEXT, del INTEGER DEFAULT 0, msg TEXT, at TEXT, size INTEGER DEFAULT 0)";
export const MAX_FILE = 1400000; // 원본 기준 약 1.4MB (D1 한 줄 한도 안)

// 관리자 화면이 바꿀 수 있는 파일만 받습니다. 페이지 HTML·사이트맵 등은 반영 때 빌드가 다시 만듭니다.
export function allowedPath(p) {
  p = String(p || "");
  if (!p || p.length > 200 || p.startsWith("/") || p.includes("\\") || p.split("/").some((s) => !s || s === "." || s === "..")) return false;
  if (/^(content|data)\/[\w\-./]+\.(md|json)$/.test(p)) return true;
  if (/^assets\/img\/[\w\-./]+\.(webp|jpe?g|png|svg|gif)$/i.test(p)) return true;
  if (/^(naver[0-9a-f]+\.html|google[0-9a-f]+\.html|BingSiteAuth\.xml|[0-9a-f]{32}\.txt)$/.test(p)) return true;
  return false;
}

export const repoOf = (env) => env.REPO || REPO_DEFAULT;
const rawUrl = (env, path) => "https://raw.githubusercontent.com/" + repoOf(env) + "/main/" + path.split("/").map(encodeURIComponent).join("/");

export async function ensure(db) { await db.prepare(TABLE).run(); }

export async function readRepo(env, path) {
  const r = await fetch(rawUrl(env, path) + "?t=" + Math.floor(Date.now() / 30000), { headers: { "user-agent": "coremood-admin" } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("repo-" + r.status);
  return new Uint8Array(await r.arrayBuffer());
}

// 저장소에 반영이 끝난 보관분 정리
export async function cleanup(env) {
  const db = env.DB;
  let upto = 0;
  try {
    const b = await readRepo(env, "data/applied.json");
    if (b) upto = Number(JSON.parse(new TextDecoder().decode(b)).upto) || 0;
  } catch (e) { /* 읽지 못하면 이번에는 정리하지 않음 */ }
  if (upto > 0) await db.prepare("DELETE FROM cm_pending WHERE id <= ?").bind(upto).run();
  return upto;
}

// 경로별 가장 최근 저장분
export async function latest(db, after = 0, withBody = true) {
  const cols = withBody ? "p.id, p.path, p.b64, p.del, p.msg, p.at, p.size" : "p.id, p.path, p.del, p.msg, p.at, p.size";
  const r = await db.prepare(
    `SELECT ${cols} FROM cm_pending p JOIN (SELECT path, MAX(id) AS m FROM cm_pending WHERE id > ? GROUP BY path) x ON p.id = x.m ORDER BY p.id`
  ).bind(after).all();
  return r.results || [];
}

export function toB64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
