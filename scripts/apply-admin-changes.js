#!/usr/bin/env node
/* 관리자 화면 저장분을 저장소 파일에 적용합니다 (GitHub Actions 에서 실행)
   https://coremood.kr/api/pending-changes 에서 아직 반영하지 않은 파일을 받아 쓰고,
   반영한 마지막 번호를 data/applied.json 에 남깁니다. 바뀐 것이 없으면 아무것도 하지 않습니다.
   종료 코드: 0 (출력 마지막 줄 applied=<건수>) */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const SITE = process.env.SITE_URL || "https://coremood.kr";

// functions/_lib/pending.js 의 allowedPath 와 같은 규칙
function allowedPath(p) {
  p = String(p || "");
  if (!p || p.length > 200 || p.startsWith("/") || p.includes("\\") || p.split("/").some((s) => !s || s === "." || s === "..")) return false;
  if (/^(content|data)\/[\w\-./]+\.(md|json)$/.test(p)) return true;
  if (/^assets\/img\/[\w\-./]+\.(webp|jpe?g|png|svg|gif)$/i.test(p)) return true;
  if (/^(naver[0-9a-f]+\.html|google[0-9a-f]+\.html|BingSiteAuth\.xml|[0-9a-f]{32}\.txt)$/.test(p)) return true;
  return false;
}

(async () => {
  const appliedFile = path.join(ROOT, "data/applied.json");
  let upto = 0;
  try { upto = Number(JSON.parse(fs.readFileSync(appliedFile, "utf8")).upto) || 0; } catch (e) { /* 처음 */ }
  const r = await fetch(SITE + "/api/pending-changes?after=" + upto, { headers: { "user-agent": "coremood-apply" } });
  if (!r.ok) { console.log("저장분을 읽지 못했습니다: HTTP " + r.status); console.log("applied=0"); return; }
  const j = await r.json();
  const items = (j.items || []).filter((x) => x.id > upto);
  if (!items.length) { console.log("반영할 관리자 저장분이 없습니다."); console.log("applied=0"); return; }
  let n = 0, max = upto;
  for (const x of items) {
    max = Math.max(max, x.id);
    if (!allowedPath(x.path)) { console.log("건너뜀(허용되지 않은 경로): " + x.path); continue; }
    const file = path.join(ROOT, x.path);
    if (!file.startsWith(ROOT + path.sep)) continue;
    if (x.del) { if (fs.existsSync(file)) fs.unlinkSync(file); console.log("삭제: " + x.path); }
    else { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(x.b64 || "", "base64")); console.log("반영: " + x.path); }
    n++;
  }
  fs.writeFileSync(appliedFile, JSON.stringify({ _note: "관리자 화면 저장분 반영 기록 (scripts/apply-admin-changes.js 가 자동으로 고칩니다)", upto: max, at: new Date().toISOString() }, null, 1) + "\n");
  const msgs = [...new Set(items.map((x) => x.msg).filter(Boolean))].slice(0, 5);
  fs.writeFileSync(path.join(ROOT, ".apply-msg"), msgs.join(" · ").slice(0, 150));
  console.log("applied=" + n);
})().catch((e) => { console.error(e); process.exit(1); });
