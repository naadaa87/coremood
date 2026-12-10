// GET /api/pending-changes?after=N — 저장소의 GitHub Actions 가 읽어 가는 ‘관리자 저장분’ 목록
// 관리자 화면에서 저장한 홈페이지 파일(글 원고·사례·설정·이미지)만 들어 있습니다. 문의·회원 같은 개인 정보는 없습니다.
// 저장소가 공개되어 있어 반영 뒤에는 어차피 공개되는 내용입니다.
import { json } from "../_lib/util.js";
import { ensure, cleanup, latest } from "../_lib/pending.js";

export async function onRequestGet(context) {
  const db = context.env.DB;
  if (!db) return json({ ok: true, items: [] });
  await ensure(db);
  const upto = await cleanup(context.env);
  const after = Math.max(upto, Number(new URL(context.request.url).searchParams.get("after")) || 0);
  const items = await latest(db, after, true);
  return json({ ok: true, upto, items: items.map((x) => ({ id: x.id, path: x.path, del: !!x.del, b64: x.del ? null : x.b64, msg: x.msg, at: x.at })) });
}
