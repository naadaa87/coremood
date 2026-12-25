# 코어무드 저널 자동 발행 매뉴얼

매일 오전 10시(한국 시간) 무렵 예약 작업이 이 문서를 따라 저널 글 한 편을 발행합니다.
글의 문체와 규칙은 `content/STYLE.md` 가 기준입니다. 두 문서를 모두 읽고 시작합니다.

## 0. 준비

- 저장소 최신 상태에서 시작합니다: `git pull --rebase origin main`
- 오늘 날짜(한국 시간)를 확인합니다: `TZ=Asia/Seoul date +%F`
- 발행 시각은 항상 **오늘 10:00 (+09:00)** 입니다. 예: `2026-10-27T10:00:00+09:00`

## 1. 오늘 발행할지 판단

- `content/queue.json` 의 `paused` 가 `true` 면 아무것도 바꾸지 말고 "자동 발행이 일시중지 상태"라고 보고하고 끝냅니다.
- `content/posts/` 에 오늘 날짜 09:00 이후로 `date` 가 잡힌 글이 이미 있으면 중복 발행하지 않고 끝냅니다.

## 2. 주제 정하기

1. `content/queue.json` 의 `items` 중 `status` 가 `pending` 인 **첫 번째** 항목을 씁니다. `title`(제목안), `category`, `keyword`, `angle`(방향 메모)을 따르되, 제목은 STYLE.md 기준(25~40자, 키워드 앞쪽)에 맞게 다듬어도 됩니다.
2. 대기 항목이 없으면 직접 정합니다.
   - 분류는 `branding → interior → marketing → startup → business` 순서로 돌아갑니다. `data/posts.json` 에서 가장 최근 글의 분류 다음 순서를 고릅니다.
   - `queue.json` 의 `notes`(이번 시기 방향 메모)를 참고합니다.
   - 사람들이 실제로 검색하는 키워드 하나를 정하고, `data/posts.json` 의 기존 제목·키워드와 겹치지 않게 합니다. 같은 키워드라도 다른 판단 지점을 다루면 괜찮습니다.
   - 글이 적은 주제 허브(`data/topics.json`, `/journal/topic/...`)를 먼저 채웁니다. 숙박, 사무실, 스터디카페, 리테일, 비용·견적처럼 글 수가 적은 주제를 우선합니다.
   - 업종(카페, 음식점, 바, 미용실, 파티룸, 스터디카페, 숙박, 오피스, 리테일, 스튜디오)이 한쪽으로 쏠리지 않게 최근 10편을 보고 고릅니다.

## 3. 쓰기

- 파일: `content/posts/<slug>.md` (slug는 영문 소문자·숫자·하이픈, 내용이 드러나게 3~6단어)
- `date`: 오늘 10:00 (+09:00), `draft: false`
- `cover`: `data/images.json` 의 이미지 중 내용과 맞는 것. 최근 5편에서 쓴 이미지는 피합니다. `coverAlt` 는 이미지에 보이는 것을 씁니다.
- 본문: STYLE.md 의 구조·분량(3,000~5,000자)·문체·브랜드 규칙을 지킵니다.
  - 수치·통계·고객 사례를 지어내지 않습니다. 금액은 견적 안내 기준만, 기간은 조건을 붙인 일반 범위만.
  - 인허가·소방·전기 용량 등은 "별도 확인" 항목으로 안내합니다.
  - 최신 정보가 필요한 주제(플랫폼 기능, 제도 변화 등)는 웹 검색으로 확인하되 문장을 옮겨 쓰지 않고, 확실하지 않으면 일반 원칙으로 씁니다.
- **핵심 요약과 FAQ는 필수입니다.** 본문 맨 위에 `:::summary`(2~4줄, 첫 줄은 제목이 묻는 것에 대한 직접적인 답), 마무리 앞에 `## 자주 묻는 질문` + `:::faq`(2~4문항)를 넣습니다. 쓰는 법은 STYLE.md 4장과 5장의 "검색 결과와 AI 답변에 인용되기 쉬운 글"을 따릅니다.
- **태그는 주제 허브에 맞춥니다.** `keyword` 와 앞쪽 태그 두 개에 `data/topics.json` 의 `match` 단어가 들어가야 합니다. 점검에서 "주제 허브에 묶이지 않는 글"이라고 나오면 태그를 고칩니다.
- 내부 링크 3~5개. **이미 존재하는** 경로만 씁니다: `/industries/<slug>`, `/journal/<slug>`(data/posts.json 에 있는 글), `/journal/topic/<slug>`(journal/topic/ 폴더에 페이지가 있는 주제), `/area/<slug>`(content/areas 의 지역 페이지: gangnam, seoul, gyeonggi-incheon), `/style/<slug>`(data/styles.json 의 톤앤매너 페이지, 특정 공간은 `/style/<slug>#r01` 처럼), `/team`, `/projects/<slug>`(data/cases.json 의 시공 사례), `/services`, `/services/<slug>`(content/services 의 서비스 상세 페이지: concept, branding, space-design, construction, styling, opening-marketing), `/estimate`, `/process`, `/portfolio`, `/faq`, `/glossary`, `/contact`.
- **현장 근거가 하나 이상 있어야 합니다.** 구글은 누구나 쓸 수 있는 일반론을 모아 놓은 글보다 직접 겪은 내용이 담긴 글을 높게 봅니다. 쓰기 전에 `data/cases.json`(시공 사례), `data/archive.json`(직접 완성한 공간 45곳), 견적 안내 기준 가운데 이 글의 뼈대가 될 것을 먼저 고르고, 그 현장에서 어떤 조건 때문에 무엇을 정했는지를 본문에 한 단락 이상 씁니다. 자료에 없는 현장 이야기를 지어내지 않습니다. 맞는 자료가 없으면 주제를 바꿉니다.
- **말만 바꾼 비슷한 글을 쓰지 않습니다.** 이미 있는 글과 답이 같은 주제라면 그 항목은 `"status": "done"` 으로 닫고(메모: 기존 글과 중복) 다음 항목으로 넘어갑니다(검색어마다 페이지를 하나씩 만드는 방식은 검색엔진 정책 위반이 될 수 있습니다).
- 업종이 맞는 실제 시공 사례가 있으면 본문에서 한 번 자연스럽게 연결합니다(예: 미용실 글 → `/projects/sinchon-hair-salon`). 사례에 적힌 사실(업종·지역·공정 범위) 외의 내용은 지어내지 않습니다.

## 3-1. 기존 글 보강 (하루 한 편)

새 글을 쓴 뒤, 예전 글 한 편에 FAQ를 보탭니다. 검색과 AI 답변에 잡히는 질문을 늘리기 위한 작업입니다.

1. `node scripts/check.js` 맨 아래에 "FAQ 블록이 없는 예전 글 N편"이 나오면 대상이 있는 것입니다. 없으면 이 단계는 건너뜁니다.
2. `content/posts/` 에서 `:::faq` 가 없는 글 가운데 `date` 가 가장 오래된 글 **한 편**을 고릅니다.
3. 그 글을 처음부터 끝까지 읽고, 마무리 소제목 바로 앞에 `## 자주 묻는 질문` 과 `:::faq` 2~3문항을 넣습니다.
   - 질문은 그 글을 읽은 사람이 이어서 물을 법한 것, 답은 **그 글 본문에 이미 있는 내용**으로만 씁니다. 새 수치나 사례를 만들지 않습니다.
   - 본문의 다른 문장은 고치지 않습니다. 오탈자가 눈에 띄면 그것만 고칩니다.
4. 머리말에 `updated: <오늘>T10:00:00+09:00` 을 넣거나 고칩니다.
5. 이 작업은 새 글과 같은 커밋에 넣습니다. 보고에 "보강한 글: <제목>"을 한 줄 덧붙입니다.

## 4. 점검과 빌드

```
node scripts/check.js content/posts/<slug>.md     # ✗ 오류가 0개가 될 때까지 고칩니다
node scripts/build.js --now=<오늘>T10:00:00+09:00   # 지금이 10시 전이어도 오늘 글이 공개되도록
node scripts/check.js                             # 전체 점검
```

- 빌드는 글 페이지, 저널 목록, 분류 페이지, 주제별 글 모음(`journal/topic/`), 홈 최신 글, 업종 페이지의 관련 글, 사이트맵, RSS, 공유 이미지(OG 카드)를 함께 갱신합니다.
- 검색·AI 대응 파일도 이 빌드가 만듭니다: `data/search.json`(사이트 검색 색인), `llms.txt` · `llms-full.txt`(AI 서비스용 안내문), `robots.txt`, `data/lastmod.json`(사이트맵 수정일 기록), `data/dims.json`(이미지 크기). 직접 고치지 않습니다.
- 새 글 주소를 검색엔진에 알리는 일(IndexNow)은 배포 뒤 사이트가 사이트맵 변화를 보고 자동으로 합니다. 따로 할 일은 없습니다.
- 예약 글(관리자에서 미래 시각으로 저장한 글) 중 시간이 지난 글도 이 빌드에서 함께 공개됩니다.
- 세 번 고쳐도 점검을 통과하지 못하면 발행하지 말고, 커밋하지 않은 채 이유를 보고합니다.

## 5. 대기열 갱신

대기열 항목을 썼다면 그 항목을 고칩니다.

```json
{ "status": "done", "publishedSlug": "<slug>", "publishedAt": "<오늘>T10:00:00+09:00" }
```

## 6. 반영

```
git add -A
git commit -m "journal: <제목> (자동 발행)"
git pull --rebase origin main   # 그사이 관리자 화면에서 바뀐 내용이 있으면 합칩니다
node scripts/build.js --now=<오늘>T10:00:00+09:00 && git add -A && git commit -m "build" || true   # 합친 뒤 다시 빌드(변경 없으면 생략)
git push origin main
```

- 충돌이 나면 `content/` 의 원고와 `content/queue.json` 을 기준으로 정리하고, 나머지 생성 파일은 빌드를 다시 돌려 만듭니다.
- 푸시 후 Cloudflare Pages 가 1~2분 안에 사이트를 다시 배포합니다.

## 7. 보고

발행한 글의 제목, 주소(`https://coremood.kr/journal/<slug>`), 분류, 핵심 키워드, 대기열에서 가져온 주제인지 직접 정한 주제인지를 짧게 남깁니다.
