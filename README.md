# 코어무드 CORE MOOD — 공식 홈페이지

상업공간 브랜딩 · 인테리어 스튜디오 **코어무드**의 홈페이지입니다. https://coremood.kr

빌드 도구 없이 동작하는 정적 사이트이고, 저장소에 올라간 파일이 그대로 배포됩니다(Cloudflare Pages).
글·업종 페이지·시공 사례는 원고(`content/`, `data/`)에서 만들어지며, 만들어진 HTML도 함께 저장소에 들어 있습니다.
상담 문의만 공개 저장소가 아닌 **Cloudflare D1**(데이터베이스)에 저장됩니다.

---

## 관리자 화면 — https://coremood.kr/admin

관리자 **비밀번호** 하나로 로그인합니다. 깃허브 키나 토큰은 쓰지 않습니다.

- 비밀번호: Cloudflare → Workers & Pages → **coremood** → Settings → **Variables and secrets** → `ADMIN_PASSWORD` (Type: Secret, 10자 이상). 바꾼 뒤에는 Deployments → 최신 배포 → **Retry deployment**. 바꾸면 모든 기기의 로그인이 풀립니다.
- 로그인 유지: 서명된 쿠키(HttpOnly · Secure · SameSite=Strict), ‘로그인 유지’ 30일 / 아니면 12시간. 같은 곳에서 15분 안에 5번 틀리면 15분 동안 막힙니다.
- 저장과 반영: 관리자에서 저장하면 바뀐 파일(글 원고·사례·설정·이미지)이 D1 `cm_pending` 에 보관됩니다. 저장소의 GitHub Actions **관리자 저장분 반영**(`.github/workflows/apply-admin-changes.yml`)이 10분마다 `/api/pending-changes` 를 읽어 반영·빌드·커밋하고(깃허브가 Actions 에 주는 기본 권한 사용), Cloudflare Pages 가 다시 배포합니다. 보통 10~30분이 걸립니다. 반영한 번호는 `data/applied.json` 에 남고, 반영이 끝난 보관분은 자동으로 지워집니다.
- 대시보드의 ‘홈페이지 반영 대기’에서 아직 반영되지 않은 저장분을 볼 수 있습니다. 급하면 저장소 → Actions → 관리자 저장분 반영 → **Run workflow**.

| 메뉴 | 하는 일 |
|---|---|
| **운영 · 대시보드** | 새 문의·오늘 연락할 문의, 문의 흐름(상태별), 유입 경로 상위, 최근 변경 기록(자동 발행 포함) |
| **운영 · KPI 지표** | 기간(오늘·어제·7일·30일·90일·이번 달·직접 선택)별 방문자, 페이지뷰, 방문 수, 평균 체류 시간, 이탈률, 방문당 페이지, 상담 연결 클릭(전화·카카오톡·상담 버튼), 상담 문의, 문의 전환율, 계약, 신규·활동 회원. 모두 바로 앞 같은 기간과 비교. 일별 추이, 페이지별 방문, 인기 정보(저널·사례·레퍼런스·업종·버튼), 유입 경로·첫 방문 페이지·캠페인, 기기·지역, 시간대·요일, CSV |
| **운영 · 회원** | /join 에서 가입한 소식 받기 회원(비밀번호 없음)과 직접 등록한 회원 관리, 수신 동의·탈퇴 처리, 같은 연락처의 상담 문의 이력, 검색, CSV |
| **운영 · 상담 문의** | 상태 관리(새 문의 → 연락 완료 → 미팅·실측 → 견적 발송 → 계약/보류/종료), 다음 연락일, 견적 메모, 상담 기록 타임라인, 유입 경로, 전화·카카오톡 문의 직접 등록, 검색, CSV |
| **콘텐츠 · 저널 글** | 작성·수정·예약 발행·임시저장, 실제 화면 미리보기, 자동 점검(금지 표현·분량·링크), 공유 이미지 생성 |
| **콘텐츠 · 발행 계획** | 매일 10시 자동 발행 주제 대기열, 순서 변경, 일시중지, 방향 메모 |
| **콘텐츠 · 시공 사례** | 전후 사진·현장 이야기·공정 범위 입력 → `/projects/<주소>` 페이지 생성, 대표 사례는 홈·프로젝트 슬라이더에 표시 |
| **콘텐츠 · 업종 페이지** | 업종별 랜딩 페이지 10종 문구·대표 이미지·연결 사례 수정 |
| **톤앤매너 아카이브** | `data/archive.json` 을 고친 뒤 빌드하면 프로젝트 페이지(`/portfolio#archive`)와 홈의 사진 모자이크에 반영됩니다. 업체·브랜드 이름은 넣지 않고 지역만 필요할 때 적습니다. `home: true` 로 홈에 보일 12건을 고릅니다. |
| **사이트 · 페이지 SEO** | 기본 페이지 검색 제목·설명 |
| **사이트 · 이미지** | 대표 이미지 라이브러리, 사진 설명(alt)·태그, 새 이미지 업로드(WebP 자동 변환) |
| **사이트 · 사이트 설정** | 상단 공지, 빠른 상담 버튼, 카카오톡 채널 버튼, 네이버·구글 애널리틱스, 스팸 방지 키, 소유확인 태그, IndexNow |
| **도움말 · 설정 점검** | D1 연결·알림·스팸 방지 상태를 실제 서버에서 확인, 시험 알림 발송, Cloudflare 설정 순서 |

---

## 상담 문의 접수 구조

```
방문자 ──(상담 신청 폼 / 빠른 상담 / 견적 계산 후 문의)──▶ /api/inquiry  (Pages Functions)
                                                         ├─ 스팸 검사: 숨김 칸, 같은 곳 10분 5건 제한, Turnstile(선택)
                                                         ├─ 저장: Cloudflare D1 전용 DB coremood-db (바인딩 DB, cm_ 표 자동 생성)
                                                         └─ 알림: 이메일(Resend) · 텔레그램 · 슬랙/디스코드 웹후크 (선택)
관리자 ──▶ /api/admin/inquiries (비밀번호 로그인 쿠키 확인 후 조회·수정·등록·삭제)
```

D1이 연결되기 전에는 문의가 방문자의 메일 앱으로 넘어갑니다(대체 경로).

## 방문 통계 · 회원

```
방문자 브라우저 ──(main.js: 페이지 조회 · 체류 시간 · 스크롤 · 클릭)──▶ /api/track ──▶ D1 cm_events
회원 가입 폼(/join) ─────────────────────────────────────────────▶ /api/join  ──▶ D1 cm_members
관리자 ──▶ /api/admin/kpi (기간별 집계) · /api/admin/members (조회·수정·등록·삭제)
```

- 별도 분석 서비스 없이 coremood-db에 직접 모읍니다. IP 주소나 이름은 저장하지 않고, 브라우저마다 만든 임의 번호(localStorage `cm_vid`)로 방문자를, 30분 기준 방문 번호(`cm_ses`)로 방문 수를 셉니다.
- 검색엔진 로봇과 관리자 화면은 빠지고, 관리자로 로그인한 브라우저는 `cm_notrack` 으로 자동 제외됩니다(KPI 지표 화면 아래에서 바꿀 수 있음).
- 체류 시간은 화면을 보고 있던 시간만 더하며, 10초·30초·1분 뒤부터 1분마다 중간값을 남기고 한 페이지 최대 30분으로 셉니다.
- 1년(400일) 넘은 방문 기록은 자동으로 정리됩니다.

### Cloudflare에서 한 번 해 둘 설정

| 순서 | 위치 | 값 |
|---|---|---|
| 1. D1 연결 | Compute → Workers & Pages → coremood → Settings → Bindings (Production·Preview) | 변수 `DB` → 전용 DB `coremood-db` |
| 2. 알림(선택) | Settings → Variables and Secrets → Add (Encrypt) | `RESEND_API_KEY` 또는 `TELEGRAM_BOT_TOKEN`+`TELEGRAM_CHAT_ID` 또는 `NOTIFY_WEBHOOK` |
| 3. 스팸 방지(선택) | Turnstile → Add widget (coremood.kr, Managed) | Secret → 변수 `TURNSTILE_SECRET`, Site Key → 관리자 사이트 설정 |
| 4. 재배포 | Deployments → 최신 배포 → Retry deployment | 바인딩·변수는 재배포 후 적용 |
| 5. 방문 분석(선택) | Workers & Pages → coremood → Metrics → Web Analytics → Enable | |
| 6. 관리자 잠금(선택) | Zero Trust → Access → Applications → Self-hosted | `coremood.kr/admin`, 대표 메일만 허용 |

`coremood-db`는 코어무드 전용 D1 데이터베이스입니다(ID df58fe1f-cbfd-4727-909c-4e076c8b225f, Asia Pacific, 2026-11 생성). 2026년 10~11월에는 공용 DB `total-db`를 연결해 두었으나 코어무드 표가 만들어지기 전이었으므로 옮길 데이터는 없었습니다. 표 이름은 `cm_inquiries`, `cm_inquiry_notes`, `cm_auth_cache`입니다.

선택 변수: `NOTIFY_EMAIL`(받는 주소, 기본 spaceblank0100@gmail.com), `NOTIFY_FROM`(보내는 주소, Resend 도메인 인증 후).

---

## 폴더 구조

```
/
├── index.html about.html services.html portfolio.html     기본 페이지(직접 작성한 HTML, 표시 구간만 자동 갱신)
├── process.html estimate.html contact.html 404.html
├── faq.html                     ← content/pages/faq.md
├── glossary.html  search.html   ← 용어 사전 · 사이트 검색 (생성)
├── journal/                     ← 저널 글·목록·분류 (생성)
│   └── topic/                   ← 주제별 글 모음(주제 허브, 생성)
├── industries/                  ← 업종별 페이지 (생성)
├── projects/                    ← 시공 사례 페이지 (생성)
├── sitemap.xml  feed.xml        ← 생성 (사이트맵은 이미지 포함, RSS는 최근 20편 본문 전체)
├── robots.txt  llms.txt  llms-full.txt   ← 생성 (검색엔진·AI 검색 서비스 안내)
├── content/
│   ├── posts/*.md               저널 원고
│   ├── industries/*.md          업종 페이지 원고
│   ├── pages/faq.md             자주 묻는 질문
│   ├── queue.json               자동 발행 대기열
│   ├── STYLE.md · AUTOPILOT.md  문체 규칙 · 자동 발행 절차
│   └── index.json               전체 글 목록(관리자용, 생성)
├── data/
│   ├── cases.json               시공 사례 원본
│   ├── archive.json             톤앤매너 아카이브 원본(레퍼런스 45건, 사진은 assets/img/archive)
│   ├── site.json                공지·버튼·분석·스팸 방지·소유확인 설정
│   ├── pages.json               기본 페이지 검색 제목·설명
│   ├── images.json              이미지 라이브러리
│   ├── topics.json              주제 허브 원본 (주제 이름·설명·묶는 단어)
│   ├── glossary.json            용어 사전 원본
│   ├── posts.json               공개 글 목록(생성)
│   ├── search.json              사이트 검색 색인(생성)
│   ├── lastmod.json             사이트맵 수정일 기록(생성 — 내용이 바뀐 날만 갱신)
│   └── dims.json                이미지 크기(생성)
├── admin/                       관리자 화면
├── functions/                   Cloudflare Pages Functions (문의 접수·관리, 알림, 방문 통계, IndexNow 자동 알림)
├── scripts/                     build.js · check.js · og.py
└── assets/                      css · js(main.js, cm-render.js 공용 렌더러) · fonts · img
```

`content/` 와 `scripts/` 는 웹에서 열리지 않도록 막아 두었습니다.

---

## 직접 빌드할 때

```
node scripts/check.js     # 원고 점검
node scripts/build.js     # 페이지·사이트맵·RSS·목록 갱신 (Python Pillow가 있으면 공유 이미지도 생성)
```

CSS나 JS를 고쳤다면 `assets/js/cm-render.js` 의 `ASSET_V` 값을 바꿔 브라우저 캐시를 새로 받게 합니다.
관리자 화면이 읽는 `cm-render.js` 의 버전은 `admin/index.html` 에서 따로 올립니다.

---

## 검색 · AI 검색 노출 (SEO · AEO · GEO)

검색엔진(네이버·구글·빙·다음)과 AI 검색(ChatGPT, Perplexity, Gemini 등)이 사이트 내용을 정확히 읽고 인용하도록 아래 구조를 갖췄습니다. 모두 `node scripts/build.js` 가 자동으로 만들고 갱신합니다.

| 구분 | 내용 |
|---|---|
| 글 구조 | 모든 저널 글 맨 위에 **핵심 요약**(`:::summary`), 본문에 **자주 묻는 질문**(`:::faq`). 요약은 구조화 데이터(abstract · speakable)와 `llms.txt` 에도 들어갑니다 |
| 주제 허브 | `/journal/topic/<slug>` — 업종·주제별 글 모음. 글의 키워드와 앞쪽 태그 두 개가 `data/topics.json` 의 `match` 단어로 시작하면 묶입니다. 글이 3편 이상인 주제만 페이지가 생깁니다 |
| 용어 사전 | `/glossary` — `data/glossary.json` 원본, 용어마다 고유 주소(`/glossary#id`)와 DefinedTerm 구조화 데이터 |
| 사이트 검색 | `/search?q=` — 글, 업종 페이지, 시공 사례, FAQ 문답, 용어, 톤앤매너 레퍼런스를 한 번에 검색(`data/search.json`). 방문자가 찾은 말은 관리자 KPI에 모입니다 |
| 구조화 데이터 | 홈(ProfessionalService · WebSite 검색창), 브랜드(AboutPage), 서비스(Service 목록), 진행 절차(HowTo), 견적 안내(평당 기준 Offer), 프로젝트(사례 목록), 글(BlogPosting · FAQPage), 주제·분류(CollectionPage · ItemList), 용어 사전(DefinedTermSet) |
| 사이트맵 · RSS | 사이트맵에 이미지 포함, 수정일은 내용이 실제로 바뀐 날만 갱신(`data/lastmod.json`). RSS는 최근 20편 본문 전체 |
| AI 서비스 안내 | `robots.txt`(검색·AI 수집 허용, 관리자·원본 폴더 제외), `llms.txt`(사이트 요약), `llms-full.txt`(FAQ 전문·용어·글별 핵심 요약) |
| 자동 알림 | 관리자에서 저장할 때, 그리고 매일 자동 발행 뒤에도 사이트맵에서 바뀐 주소를 찾아 IndexNow(네이버·빙)로 보냅니다 (`functions/_lib/indexnow.js`, 20분에 한 번 확인) |

| 지역 페이지 | `/area/` 와 `/area/gangnam` · `/area/seoul` · `/area/gyeonggi-incheon` — 원본 `content/areas/*.md`. 지역별 진행 방식, 그 지역의 실제 시공 사례(`data/cases.json` 의 region 앞부분이 front matter `regions` 와 맞는 것), 평당 기준, FAQ. 구조화 데이터 Service(areaServed) + ItemList + FAQPage |
| 서비스 상세 페이지 | `/services/concept` · `/services/branding` · `/services/space-design` · `/services/construction` · `/services/styling` · `/services/opening-marketing` — 원본 `content/services/*.md`(관리자 화면에서는 고칠 수 없고 파일을 직접 수정). 서비스별 범위·산출물·기간, 관련 시공 사례(front matter `cases`), FAQ. 구조화 데이터 Service + BreadcrumbList + FAQPage. `/services` 와 홈의 서비스 목록이 이 페이지로 연결됩니다 |
| 홈 자동 블록 | 홈의 **비용 기준**(`<!--@home-cost-->`), **진행 절차 요약**(`<!--@home-process-->`), **자주 묻는 질문**(`<!--@home-faq-->`)은 빌드할 때 견적 기준 · 진행 절차 · `content/pages/faq.md` 에서 만들어 넣습니다. 홈 FAQ에 올릴 질문은 `assets/js/cm-render.js` 의 `HOME_FAQ` 에서 고르고, 홈에도 FAQPage 구조화 데이터가 들어갑니다 |
| 외부 채널 | 관리자 저널 글 편집 화면의 **블로그용 원고 복사 · 인스타그램 캡션 복사**(전문 대신 요약·소제목별 첫 문단·FAQ·원문 링크로 줄인 원고), 상담 문의 ‘계약·종료’ 건의 **후기 요청 문구**, 설정 점검 ‘4-1. 외부 채널 · AI 검색 노출’ 체크리스트 |
| 상담 전환 | 모든 페이지 하단 버튼과 지역 페이지에서 **무료 공간 진단**(`/contact?type=diagnosis`) — 상담 문의 유형 ‘무료 공간 진단’으로 접수 |

| 톤앤매너별 페이지 | `/style/` 와 7개 페이지 — 글은 `data/styles.json`, 사진·설명은 `data/archive.json`(family 가 같은 것). 사진 전체에 설명(alt)과 ImageGallery 구조화 데이터 |
| 비용 표 | `/estimate` 의 업종별·면적별 표와 업종 페이지의 평수별 표는 `cm-render.js` 의 `EST_GRADES`·`EST_BIZ` 로 만듭니다. 계산기(`main.js`)와 값이 다르면 점검에서 오류 |
| 주소 규칙 | 조건은 `?` 대신 `#` 로 붙입니다(`/estimate#biz=cafe`, `/contact#type=diagnosis`, `/search#q=조명`). 예전 `?` 주소도 동작합니다 |
| 글꼴 · 사진 | `scripts/fonts.py` 가 글꼴을 네 조각으로 나눔(`assets/fonts/Pretendard-1~4.woff2`). 폭 900px 넘는 사진은 `이름-720.webp` 를 함께 두면 휴대폰에서 작은 것을 받음 |

원본을 고치는 곳

- 주제 허브: `data/topics.json` (주제 추가·이름·설명·묶는 단어)
- 용어 사전: `data/glossary.json`
- 운영 채널 주소(블로그·인스타그램 등, 구조화 데이터 sameAs와 푸터): 관리자 → 사이트 설정
- 수집 허용 범위와 `llms.txt` 문구: `assets/js/cm-render.js` 의 `renderRobots` · `llmsHead`
- 견적 평당 기준을 바꿀 때는 `assets/js/main.js` 의 `GRADE` 와 `cm-render.js` 의 `EST_GRADES` 를 함께 고칩니다(`check.js` 가 비교합니다)

### 검색엔진 등록 (직접 한 번씩)

- 네이버 서치어드바이저: 소유확인 태그 적용 완료 → 요청 → 사이트맵 제출에 `https://coremood.kr/sitemap.xml`, RSS 제출에 `https://coremood.kr/feed.xml`
- 구글 서치 콘솔: HTML 태그 방식으로 받은 값을 관리자 → 사이트 설정에 저장 후 확인, `sitemap.xml` 제출
- 빙 웹마스터 도구(bing.com/webmasters): ‘구글 서치 콘솔에서 가져오기’로 등록 → ChatGPT 검색·코파일럿 노출에 도움이 됩니다
- 다음 검색 등록(register.search.daum.net): 사이트 주소 등록
- Cloudflare 대시보드에서 ‘AI 봇 차단’ 기능이 켜져 있으면 AI 검색이 사이트를 읽지 못합니다. AI 검색 노출을 원하면 꺼 둡니다.

© 코어무드 CORE MOOD · (주)블랭크
