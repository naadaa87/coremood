// /api/admin/changes — 관리자 화면 저장
// POST { files: [{ path, b64 | content, delete }], message }: 바뀐 파일을 보관 → GitHub Actions 가 10분마다 저장소에 반영
// GET: 아직 반영되지 않은 보관분 목록 · DELETE ?path=: 그 파일의 보관분 취소
import { json, requireAdmin } from "../../_lib/util.js";
import { ensure, cleanup, latest, allowedPath, MAX_FILE } from "../../_lib/pending.js";
import { kst } from "../../_lib/db.js";

export async function onRequestGet(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.res;
  const db = context.env.DB;
  if (!db) return json({ ok: false, error: "no-db" }, 503);
  await ensure(db);
  const upto = await cleanup(context.env);
  const items = await latest(db, 0, false);
  return json({ ok: true, upto, items });
}

export async function onRequestPost(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.res;
  const db = context.env.DB;
  if (!db) return json({ ok: false, error: "no-db", message: "Cloudflare D1(DB) 연결이 필요합니다." }, 503);
  let b;
  try { b = await context.request.json(); } catch (e) { return json({ ok: false, error: "bad-json" }, 400); }
  const files = Array.isArray(b.files) ? b.files : [];
  const msg = String(b.message || "관리자 화면에서 저장").slice(0, 200);
  const at = new Date().toISOString();
  await ensure(db);
  const stmts = [], skipped = [];
  for (const f of files) {
    const path = String((f && f.path) || "");
    if (!allowedPath(path)) { skipped.push(path); continue; }
    if (f.delete) { stmts.push(db.prepare("INSERT INTO cm_pending (path, b64, del, msg, at, size) VALUES (?, NULL, 1, ?, ?, 0)").bind(path, msg, at)); continue; }
    let b64 = typeof f.b64 === "string" ? f.b64 : null;
    if (b64 === null && typeof f.content === "string") {
      const bytes = new TextEncoder().encode(f.content);
      let s = "";
      for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      b64 = btoa(s);
    }
    if (b64 === null || !/^[A-Za-z0-9+/=\s]*$/.test(b64)) return json({ ok: false, error: "bad-file", message: path + " 내용을 읽지 못했습니다." }, 400);
    b64 = b64.replace(/\s/g, "");
    const size = Math.floor(b64.length * 3 / 4);
    if (size > MAX_FILE) return json({ ok: false, error: "too-big", message: path + " 파일이 너무 큽니다 (1.4MB 이하)." }, 413);
    stmts.push(db.prepare("INSERT INTO cm_pending (path, b64, del, msg, at, size) VALUES (?, ?, 0, ?, ?, ?)").bind(path, b64, msg, at, size));
  }
  if (stmts.length) await db.batch(stmts);
  return json({ ok: true, saved: stmts.length, skipped: skipped.length, at, day: kst(new Date()).day });
}

export async function onRequestDelete(context) {
  const auth = await requireAdmin(context);
  if (!auth.ok) return auth.res;
  const db = context.env.DB;
  if (!db) return json({ ok: false, error: "no-db" }, 503);
  const path = new URL(context.request.url).searchParams.get("path") || "";
  if (!allowedPath(path)) return json({ ok: false, error: "bad-path" }, 400);
  await ensure(db);
  const r = await db.prepare("DELETE FROM cm_pending WHERE path = ?").bind(path).run();
  return json({ ok: true, removed: (r.meta && r.meta.changes) || 0 });
}
