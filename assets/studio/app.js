'use strict';

/* Use real public paths throughout, including after interactive panel changes. */
function pathFor(to) {
 const [section='',key='']=to.split('/');
 switch(section){
  case 'work':{const built=DB.cases.find(v=>v.key===key);return built?'/projects/'+built.slug:'/concepts/'+key}
  case 'projects':return key==='archive'?'/style-archive':'/portfolio'+(key?'?view='+key:'');
  case 'style':return '/references/'+key;
  case 'studio':return '/about';
  case 'services':return key?'/service/'+key:'/services';
  case 'brands':return key?'/brands/'+key:'/branding';
  case 'journal':return '/journal/'+key;
  case 'contact':return '/contact'+(key?'?ref='+encodeURIComponent(key):'')+(key==='estimate'?'&amp;biz='+estimate.biz+'&amp;grade='+encodeURIComponent(grade[estimate.tier][0])+'&amp;area='+estimate.area:'');
  case 'lab':return '/lab'+(key?'?plan='+encodeURIComponent(key):'');
  default:return '/'+to;
 }
}
function currentRoute(){
 const [page='',entry='']=document.body.dataset.route.split('/');
 const hash=location.hash.slice(1), q=new URLSearchParams(location.search);
 if(page==='projects'){
  const legacy={'archive':'archive','cases':'built','before-after':'built','proposals':'concept'};
  const chosen=legacy[hash]||entry||q.get('view');
  return [page,['concept','built','archive'].includes(chosen)?chosen:'',q.get('industry')||''];
 }
 if(page==='lab')return [page,q.get('plan')||''];
 if(page==='contact')return [page,q.get('ref')||''];
 if(page==='estimate'&&!route){
   const data=hash.includes('=')?new URLSearchParams(hash):q;
   if(business.some(([k])=>k===data.get('biz')))estimate.biz=data.get('biz');
   const area=Number(data.get('area')),t=grade.findIndex(g=>g[0]===data.get('grade'));
   if(Number.isInteger(area)&&area>=10&&area<=120)estimate.area=area;
   if(t>=0)estimate.tier=t;
 }
 return [page,entry];
}
function keepDeepLinks(){
 const hash=location.hash.slice(1),kind=document.body.dataset.route;
 if(kind==='projects'){
  if(['director','style','finish','before-after','proposals'].includes(hash))return location.replace('/collection#'+hash);
  const r=new URLSearchParams(hash).get('ref');
  if(r&&DB.archive.items.some(v=>v.key===r))return location.replace('/references/'+r);
 }
 if(kind==='services'&&hash){
  const item={concept:'strategy',brand:'branding',plan:'interior',interior:'construction',content:'marketing',marketing:'marketing',styling:'styling'}[hash];
  if(typeof item==='string')return location.replace('/service/'+item);
 }
}
function pricingGuide(){
 const columns=grade.map(g=>g[0]);
 const table=(headers,fn)=>`<div class="cost-table" tabindex="0"><table><thead><tr><th scope="col">업종</th>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${business.map(([key,n,f])=>`<tr><th scope="row">${n}</th>${fn(f).map(p=>`<td>${p.toLocaleString('ko-KR')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 return `<div id="cost-table" class="subsec">${sectionHead('Price <em>Guide</em>')}<h3>마감 사양별 평당 기준 금액</h3>${table(columns,f=>grade.map(g=>Math.round(f*g[1])))}<h3>스탠다드 마감 기준 면적별 공사비</h3>${table(['10평','20평','30평','40평','50평','80평','100평'],f=>[10,20,30,40,50,80,100].map(a=>Math.round(grade[2][1]*f*a)))}<p>단위는 만 원이며 시그니처는 협의 후 결정됩니다. 부가세, 가구·집기와 인허가 비용은 별도입니다.</p></div>`
}
function journalFor(i){return DB.features[i]||DB.articles[i%DB.articles.length]}
const resources=`<div class="site-links"><a href="/team">전문가 소개</a><a href="/industries/">업종별 안내</a><a href="/area/">지역별 안내</a><a href="/collection">디자인 포트폴리오</a><a href="/style/">스타일 가이드</a><a href="/process">진행 절차</a><a href="/glossary">용어 사전</a><a href="/search">사이트 검색</a><a href="/join">소식 받기</a></div>`;


const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)];
const header=$('#header'),main=$('main'),footer=$('footer'),menu=$('#menu'),light=$('#lightbox'),brief=$('#brief');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=(src,alt='',eager=false,cls='')=>`<img class="${cls}" src="${src}" alt="${esc(alt)}" loading="${eager?'eager':'lazy'}" decoding="async">`;
const art=(key)=>`/assets/img/${key}.webp`, design=(key)=>`/assets/studio/images/${key}.webp`;
const logo=`<a class="logo" href="${pathFor(``)}" aria-label="코어무드 홈">${logoImage}</a>`;
const plus='<i class="plus" aria-hidden="true"></i>';
const arrow=(dir)=>`<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45"><path d="${dir<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7'}"/></svg>`;
const controls=(cmd,what)=>[-1,1].map(n=>`<button class="circle" data-${cmd}="${n}" aria-label="${n<0?'이전':'다음'} ${what}">${arrow(n)}</button>`).join('');
const closeBtn=`<button data-close class="close" aria-label="닫기">${plus}</button>`;
const link=(to,label,cl='textlink')=>`<a class="${cl}" href="${pathFor(`${to}`)}">${label}${plus}</a>`;
const pageHead=(title,txt,kicker='')=>`<div class="page-head">${kicker?`<div class="eyebrow">${kicker}</div>`:''}<h1 class="display">${title}</h1><p>${txt}</p></div>`;
const nav=[['projects','Projects','프로젝트'],['services','Services','서비스'],['brands','Branding','브랜딩 · 마케팅'],['studio','Studio','스튜디오'],['journal','Journal','저널']];
const business=[['cafe','카페 · 베이커리',1],['dining','음식점 · 주점',1.1],['bar','바 · 라운지',1.28],['retail','리테일 · 쇼룸',1.04],['office','오피스 · 사무공간',.86],['study','스터디카페 · 학원',.82],['beauty','미용 · 뷰티',.96],['stay','숙박 · 스테이',1.35],['party','파티룸 · 스튜디오',.9]];
const grade=[['에센셜',70,'기존 시설을 살려 꼭 필요한 부분만 손봅니다.'],['베이직',110,'기존 구조를 유지하고 마감과 조명을 바꿉니다.'],['스탠다드',170,'동선과 조명을 다시 설계하고 주요 마감을 교체합니다.'],['프리미엄',220,'천연 소재와 제작 가구의 비중을 높입니다.'],['시그니처',280,'특수 마감과 맞춤 제작 위주로, 세부 금액은 별도 협의합니다.']];
const studies=[
 ['garden','Garden Library','가든 라이브러리','28석','4인실 2개','가운데에 작은 정원을 두고 원형 테이블과 창가 좌석을 나눴습니다. 책에서 눈을 떼면 맞은편 사람 대신 나무가 보입니다.','#6c753e'],
 ['hanok','Hanok Study','한옥 서재','32석','4인실 1개','한지 너머로 빛이 드는 가운데 서재와 양쪽의 독립 열람실을 구분했습니다. 혼자 공부하다가도 문을 열면 긴 테이블에 자연스럽게 합류할 수 있습니다.','#975339'],
 ['walnut','Walnut Library','월넛 서재','32석','6인실 1개','오래 앉아 공부하는 사람을 위해 시선이 머무는 높이까지 나무 칸막이를 올렸습니다. 큰 테이블과 녹색 독서등이 있는 공용 열람실도 함께 둡니다.','#4f3027'],
 ['oak','Oak Lounge','오크 라운지','44석','4인실 1개','필기하는 방과 키보드를 쓸 수 있는 방을 나눠 소음이 섞이지 않게 했습니다. 오크와 차분한 녹색을 쓰고 책상마다 간접조명을 더했습니다.','#b28e63'],
 ['white','White Focus','화이트 포커스','43석','4인실 1개','양옆 시선이 닿지 않는 1인석을 중심에 배치했습니다. 창가에는 키보드를 쓸 수 있는 별실을 둬 조용한 열람실과 구분했습니다.','#d9d4c9'],
 ['blue','Blue Work Club','블루 워크클럽','28석','4인실 3개','혼자 일하는 자리와 대화가 필요한 프로젝트룸 세 곳을 복도로 나눴습니다. 콘크리트의 회색 면 사이로 짙은 파란색 가구가 길을 안내합니다.','#163d89']
].map(([key,eng,title,seats,rooms,summary,color])=>({key,eng,title,seats,rooms,summary,color,genre:'설계안',biz:'스터디카페',estimateBiz:'study',cover:design(key),gallery:['','2','3','-plan','-iso'].map((p,i)=>({src:design(key+p),alt:title+' '+['공간 투시도','실내 상세','좌석 상세','평면도','조감도'][i]}))}));
const baseline=[{"code": "A", "key": "oak", "area": 165, "py": 49.9, "layout": "정숙실 32석 · 노트북실 12석", "materials": "라이트 오크 · 올리브 패브릭 · 간접조명", "type": "필기와 노트북", "seats": "44석", "rooms": "4인실 1개"}, {"code": "B", "key": "walnut", "area": 165, "py": 49.9, "layout": "몰입석 12석 · 공동 열람실 20석", "materials": "월넛 · 버건디 가죽 · 황동과 녹색 유리", "type": "장기 학습과 독서", "seats": "32석", "rooms": "6인실 1개"}, {"code": "C", "key": "white", "area": 165, "py": 49.9, "layout": "칸막이석 36석 · 창가석 7석", "materials": "자작나무 · 회색 펠트 · 확산형 조명", "type": "개인 수험석", "seats": "43석", "rooms": "4인실 1개"}, {"code": "D", "key": "garden", "area": 165, "py": 49.9, "layout": "창가석 12석 · 원형 열람석 16석", "materials": "내추럴 오크 · 테라코타 · 실내 식재", "type": "정원과 창가", "seats": "28석", "rooms": "4인실 2개"}, {"code": "E", "key": "blue", "area": 165, "py": 49.9, "layout": "공동 작업석 20석 · 창가석 8석", "materials": "브러시드 메탈 · 코발트 블루 · 흡음 패널", "type": "작업과 팀 회의", "seats": "28석", "rooms": "4인실 3개"}, {"code": "F", "key": "hanok", "area": 165, "py": 49.9, "layout": "양쪽 서재 24석 · 가운데 대청 8석", "materials": "짙은 목재 · 한지 질감 · 베이지 직물", "type": "서재와 차 라운지", "seats": "32석", "rooms": "4인실 1개"}];

studies.forEach(v=>Object.assign(v,baseline.find(b=>b.key===v.key)));
for(const v of newStudies){
 const gallery=Array.from({length:v.images},(_,i)=>({src:design(v.key+(i?i+1:'')),alt:v.title+' · '+(v.levels?.[i]?v.levels[i].floor+' '+v.levels[i].title:'실내')+' 투시도'}));
 for(const l of [null,...(v.levels||[])])for(const type of ['plan','iso']){
  gallery.push({src:design(v.key+(l?'-'+l.floor.toLowerCase():'')+'-'+type),alt:v.title+' · '+(l?l.floor+' ':v.levels?'전체 ':'')+(type==='plan'?'평면도':'조감도')});
 }
 studies.push({...v,genre:'설계안',biz:'스터디카페',estimateBiz:'study',cover:design(v.key),gallery});
}
const ordered=[...studies].sort((a,b)=>a.code.localeCompare(b.code));
const labGroups=[['50평 · 기본형','같은 50평, 여섯 가지 서재','165㎡의 스터디카페를 여섯 가지로 설계했습니다. 좌석과 예약실 구성을 살펴보세요.'],['점포 형태별','기둥, 창, 모서리의 쓰임','18평의 좁은 점포부터 92평의 중정형 매장까지, 점포 모양에 맞춰 동선을 바꿨습니다.'],['두 층 이상','층마다 다른 소리의 크기','대화와 집중, 통화가 필요한 자리를 층으로 나눴습니다. 상세 화면에서 층별 평면도를 볼 수 있습니다.']];
let pair=['oak','garden'],pairMode=1;
const modeLabels=['투시도','평면도','조감도'];
const viewIndex=(v,mode)=>mode===0?0:v.gallery.findIndex(p=>p.src===design(v.key+(mode===1?'-plan':'-iso')));
const compareArea=v=>v.area+'㎡ · 약 '+v.py+'평';
const getPlan=k=>ordered.find(v=>v.key===k);
const book=`<a class="textlink" href="/assets/studio/COREMOOD_Study_Cafe.pdf" target="_blank" rel="noopener">설계 포트폴리오 PDF　48p ${plus}</a>`;
function labPanel(full){
 const v=studies[labIndex],group=Math.floor(labIndex/6),n=viewIndex(v,labMode);
 const groupSet=studies.slice(group*6,group*6+6);
 const [label,heading,body]=labGroups[group];
 return `${full?`<div class="tabs group-tabs">${labGroups.map(([text],i)=>`<button data-group="${i}" aria-pressed="${i===group}">${text}</button>`).join('')}</div>`:''}
 <div class="lab-view"><div><h3>${heading}</h3><p>${body}</p></div><div class="options">${groupSet.map((item,i)=>`<button data-lab="${group*6+i}" aria-pressed="${item===v}"><i style="background:${item.color}"></i>${item.title}</button>`).join('')}</div>
 <div class="lab-stats"><div><small>개별 이용석</small><strong>${v.seats}</strong></div><div><small>별도 예약실</small><strong>${v.rooms}</strong></div></div>${link('work/'+v.key,'이 설계안 자세히 보기')}</div>
 <div><button class="lab-pic ${labMode?'drawing':''}" data-zoom="${n}" aria-label="${v.title} ${modeLabels[labMode]} 확대">${img(v.gallery[n].src,v.gallery[n].alt,true)}<span class="expand">${plus}</span></button>
 <div class="lab-cap"><span>${v.eng}</span><div>${modeLabels.map((text,i)=>`<button aria-pressed="${labMode===i}" data-mode="${i}">${text}</button>`).join('')}</div></div>${full?`<p class="lab-desc"><strong>${compareArea(v)}　/　${v.type}</strong>${v.summary}</p>`:''}</div>`;
}
function pairPanel(){
 const list=ordered.map(v=>[v.key,v.code+' · '+v.title]),plans=pair.map(getPlan);
 return `<div class="pair-grid">${plans.map((v,i)=>`<label><span>${i?'두 번째':'첫 번째'} 설계안</span>${selectBox('pair'+i,list,v.key)}</label>`).join('')}
 ${plans.map((v,i)=>`<button data-pairzoom="${i}" class="lab-pic ${pairMode?'drawing':''}">${img(v.gallery[viewIndex(v,pairMode)].src,v.title+' '+modeLabels[pairMode]+' 확대')}<i class="expand">${plus}</i></button>`).join('')}
 ${[['면적',compareArea],['이용석 · 예약실',v=>v.seats+' · '+v.rooms],['공간의 특징',v=>v.type],['세부 구성',v=>v.layout],['소재와 색',v=>v.materials]].map(([n,fn])=>plans.map(v=>`<div class="pair-cell"><small>${n}</small>${fn(v)}</div>`).join('')).join('')}
 ${plans.map(v=>link('work/'+v.key,v.title+' 보기')).join('')}</div>
 <div class="pair-note"><p>이용석 수에는 예약실 좌석이 포함되지 않습니다. 모든 설계안은 가상 점포를 위한 제안이며 실내 이미지는 AI로 제작했습니다.</p>${link('contact/pair-'+pair.join('-'),'두 안을 참고해 문의')}</div>`
}
function labPage(key){
 let p=getPlan(key);
 if(p){labIndex=studies.indexOf(p);if(!pair.includes(key))pair[0]=key}
 return `<div class="wrap page">${pageHead('Design <em>Study</em>','스터디카페 15개 설계안입니다. 가상의 점포를 기준으로 기획한 평면도와 조감도, AI 실내 시안을 비교해 보세요.')}<div class="study-links"><button data-scroll="sidebyside" class="pill filled">두 설계안 비교 ${plus}</button>${book}</div><div class="home-lab">${labPanel(true)}</div>
 <div class="subsec" id="sidebyside">${sectionHead('Side <em>by</em> Side')}${tabs(modeLabels.map((m,i)=>[i,m]),pairMode,'pairmode')}<div class="paired">${pairPanel()}</div></div>
 <div class="subsec">${sectionHead('All <em>Plans</em>')}<div class="grid entries">${ordered.map(v=>card(v)).join('')}</div></div></div>${miniCTA()}`
}
function extraPlans(v){
 return `<p>${v.layout}</p>${v.levels?`<dl class="worklist levels">${v.levels.map(l=>`<div><dt>${l.floor} · ${l.area}㎡</dt><dd>${l.title}<br>${l.layout}${l.rooms?' · 예약실 '+l.rooms+'개':''}</dd></div>`).join('')}</dl>`:''}<small>가상 점포를 바탕으로 제작한 설계 제안입니다. 실내 이미지는 AI 시각화이며 개별 이용석에 예약실 좌석은 포함하지 않았습니다.</small>${link('lab/'+v.key,'이 설계안과 비교하기')}`
}
const scopes=[
 ['계약 전','후보지에 원하는 좌석과 설비가 들어갈지 검토합니다. 주소와 임대 도면이 있으면 좋습니다.',[0,2]],
 ['신규 오픈','이름과 공간을 함께 정한 뒤, 공사가 끝나기 전에 촬영과 예약 채널을 준비합니다.',[0,1,2,3,4,5]],
 ['매장 리뉴얼','그대로 쓸 설비를 먼저 고릅니다. 휴업이 필요한 공정과 영업 중 가능한 작업을 나눕니다.',[2,3,4]],
 ['브랜드 개편','매장 사인과 온라인 채널에서 고객이 서로 다른 안내를 받는 부분부터 살펴봅니다.',[1,5]],
 ['홍보 · 운영','대표 사진과 예약 페이지를 함께 검토하고 문의가 잦은 정보를 보완합니다.',[5]]
];
let stage=1;
function scopePanel(){let [,p,arr]=scopes[stage];return `<div><h3>${p}</h3>${link('contact/plan-'+stage,'선택한 단계로 문의')}</div><div class="scope-items">${arr.map(i=>link('services/'+offerings[i][0],services[i][1])).join('')}</div>`}
function scopeSection(){return `<div class="scope"><h2>지금 어느 단계에 계신가요?</h2>${tabs(scopes.map(([n],i)=>[i,n]),stage,'stage')}<div id="scope" class="launch-content" aria-live="polite">${scopePanel()}</div></div>`}
function inquirySetup(key){
 const sector=sectors.find(v=>key==='industry-'+v[0]);
 if(sector)return {desc:sector[1]+' 상담',items:[0,2],biz:sector[2].length===1?sector[2][0]||'other':''};
 let plans=key?.startsWith('pair-')?key.slice(5).split('-').map(getPlan):[];
 if(plans.length===2&&plans.every(Boolean))return {desc:plans.map(v=>v.title+' ('+v.py+'평)').join(' · '),biz:'study',items:[0,2]};
 let s=scopes.find((v,i)=>key==='plan-'+i);
 if(s)return {desc:s[0]+' 상담',items:s[2]};
 const i=offerings.findIndex(x=>key==='svc-'+x[0]);
 if(i>=0)return {desc:services[i][1],items:[i]};
 const b=brandWork.find(v=>v.key===key);
 if(b)return {desc:b.title+' · '+b.theme,items:[1,5]};
 return {desc:'',items:[]}
}


const directions=[
 ['still','Still Lounge','스틸 라운지','티 라운지','cafe','한낮의 빛이 차를 우리는 손끝에 닿는 곳. 낮게 뜬 종이 조명과 길게 뻗은 호두나무 카운터가 공간의 중심을 잡습니다.','찻잔을 받는 곳은 밝게, 대화가 이어지는 자리는 한 톤 어둡게 잡았습니다. 재료를 바꾸지 않고도 빛의 차이만으로 머무는 시간을 달리 제안할 수 있습니다.','월넛 · 한지 · 석재'],
 ['showroom','Soft Layers','소프트 레이어스','리빙 쇼룸','retail','손님이 제품을 만져 보고, 한발 물러나 전체를 볼 수 있도록 진열대 사이에 여백을 뒀습니다.','수납장에는 빛이 은은하게 번지도록 간접등을 달고, 중앙의 낮은 석재 테이블에는 작은 물건을 모았습니다. 걸음을 옮길 때마다 다음 진열 장면이 열립니다.','트래버틴 · 오크 · 브론즈'],
 ['lounge','Amber Room','앰버 룸','위스키 바','bar','병 너머로 나오는 빛과 벽을 비추는 주홍빛이 마주 보는 바입니다. 어둠 속에서 카운터와 좌석의 깊이가 달라집니다.','직원이 잔을 놓는 바 위는 손이 잘 보이게 하고, 등을 기댈 수 있는 안쪽 소파에서는 시선이 벽의 질감에 머물도록 했습니다.','브론즈 · 다크 우드 · 앰버 조명'],
 ['hotel','Stone Lobby','스톤 로비','호텔 로비','stay','체크인을 기다리는 일행과 객실로 향하는 사람이 서로의 길을 막지 않도록, 긴 프런트 반대편에 앉을 자리를 모았습니다.','밝은 석재 면을 따라 길이 보이고 소파에 앉으면 낮은 조명과 우드 선반이 눈높이에 들어옵니다. 같은 공간을 두 가지 속도로 쓰는 방식입니다.','천연석 · 월넛 · 패브릭'],
 ['roastery','After Roast','애프터 로스트','로스터리','cafe','검은 철과 짙은 목재로 공간의 채도를 낮춰 갓 볶은 원두와 음료에 시선이 가도록 했습니다.','추출대를 정면에 놓고 제품을 살펴보는 길을 옆으로 뺐습니다. 원두를 고르는 손님이 오래 머물러도 주문 줄과 섞이지 않습니다.','흑철 · 원목 · 스폿 조명']
].map(([key,eng,title,biz,estimateBiz,summary,story,material])=>({key,eng,title,biz,estimateBiz,summary,story,material,genre:'콘셉트',cover:key==='still'?design(key):art('p-'+key+'-w')}));

const stillImages=[{src:design('still'),alt:'스틸 라운지의 티 바와 창가 좌석'},{src:design('pack'),alt:'찻잎 패키지와 종이 카드 디자인'},{src:design('tea'),alt:'차를 따르는 장면을 담은 세로형 홍보 시안'}];
const covers=[
 ['Space <em>&amp;</em><br>Branding','상업공간의 기획과 시공부터','브랜딩과 오픈 마케팅까지 함께합니다.','projects','프로젝트 보기'],
 ['Brand<br><em>Identity</em>','공간의 색과 질감을','손님이 가져가는 물건에 담습니다.','brands','브랜딩 사례 보기'],
 ['Interior<br><em>Design</em>','같은 면적에서 달라지는 좌석과 동선.','열다섯 가지 설계안을 비교해 보세요.','lab','설계안 비교하기'],
 ['Launch <em>&amp;</em><br>Content','처음 본 사진 한 장에서','첫 방문으로 이어지는 과정을 설계합니다.','services/marketing','홍보 마케팅 보기']
];
function coverText(){
 const [head,b,c,url,more]=covers[heroIndex];
 return `<h1>${head}</h1><p>${b} <span>${c}</span></p>${link(url,more,'hero-link')}`;
}
function credentials(){return `<section class="wrap cred"><div class="eyebrow">Coremood Studio</div><div><h2>직접 운영해 본 사람들이<br>다음 매장을 설계합니다.</h2><p>최시준 대표는 2015년 홍대에서 첫 공간을 열고 340여 곳의 기획과 오픈, 운영을 경험했습니다. 한국과 중국에서 20년 넘게 상업공간을 디자인해 온 김준형 실장과 함께, 고객이 다시 찾고 운영자가 오래 쓸 수 있는 매장을 만듭니다.</p>${link('studio','팀과 주요 이력')}</div><div class="cred-links">${[['services/interior','인테리어 설계'],['services/construction','시공 · 현장 관리'],['brands','브랜딩 · 홍보 마케팅']].map(t=>link(...t)).join('')}</div></section>`}
function spotlight(){return `<section class="spotlight wrap space"><div class="spot-copy"><div class="eyebrow">Branding &amp; Marketing</div><h2 class="display">Still <em>Lounge</em></h2><h3>매장에서 집으로 가져가는 기억</h3><p>석재 카운터의 결은 패키지에, 차를 내리는 손의 움직임은 첫 홍보 사진에 담았습니다. 티 라운지의 공간과 패키지, 오픈 캠페인을 함께 기획했습니다.</p>${link('work/still','통합 디자인 시안 보기')}</div><a href="${pathFor(`work/still`)}" class="spot-art">${img(design('pack'),'스틸 라운지 패키지') }${img(design('tea'),'찻잔과 차를 따르는 손')}<small>Still Lounge　/　AI 콘셉트 시안</small></a></section>`}
const brandCard=(b,i)=>`<a class="work" href="${pathFor(`brands/${b.key}`)}"><div class="crop">${img(b.cover,b.title,i===0)}<span class="expand">${plus}</span></div><div class="caption"><div><h3>${b.title}</h3><p>${b.theme}</p></div><span>${b.eng}</span></div></a>`;
const phaseData=[
 ['오픈 전','어떤 손님에게, 어떤 장면을 먼저 보여 줄까요?','첫 방문을 결정하는 단서를 모읍니다. 파티룸이라면 테이블에 둘러앉을 수 있는 인원, 휴식 공간이라면 누웠을 때의 시야부터 촬영 목록에 올립니다.','대표 사진과 세로 영상 콘티 · 채널별 소개 글 · 예약 정보 점검','ssople','쏘플파티룸'],
 ['오픈 주간','사진을 본 사람이 바로 예약할 수 있나요?','검색 결과에서 매장 정보를 열고 날짜를 고른 뒤 예약하는 과정을 직접 따라가 봅니다. 위치와 가격, 주차, 이용 방법처럼 문의가 잦은 정보를 예약 전에 보여 줍니다.','지도·예약 페이지 구성 · 오픈 공지 · 자주 묻는 질문','megaspot','메가스팟'],
 ['운영 중','매번 들어오는 같은 문의를 줄일 수 있을까요?','검색어와 문의 기록, 방문 후기를 주제별로 나눕니다. 손님이 망설이는 부분을 찾아 첫 사진을 바꾸거나 안내문을 고치고, 같은 기간의 문의와 예약 흐름을 다시 살핍니다.','문의 유형 정리 · 콘텐츠 개선안 · 다음 촬영 목록','playtion','플레이션']
];
let phase=0;
function launchPanel(){let [,title,p,deliver,key,n]=phaseData[phase];return `<div class="launch-content"><div><h3>${title}</h3><p>${p}</p></div><div><small>이 단계에서 준비할 것</small><p>${deliver}</p>${link('brands/'+key,n+' 사례 살펴보기')}</div></div>`}
function launch(){return `<section class="subsec campaign">${sectionHead('Launch <em>Plan</em>','services/marketing','마케팅 업무 범위')}<div class="tabs">${phaseData.map(([text],i)=>`<button data-phase="${i}" aria-pressed="${phase===i}">${text}</button>`).join('')}</div><div id="launch" aria-live="polite">${launchPanel()}</div></section>`}
function brandsPage(){return `<div class="wrap page">${pageHead('Brand <em>&amp;</em> Marketing','최시준 대표가 직접 기획하고 운영한 네 브랜드입니다. 매장의 첫인상을 어떻게 정하고, 그 인상을 간판과 사진, 예약 화면에 어떻게 담았는지 소개합니다.')}<div class="grid brand-grid">${brandWork.map(brandCard).join('')}</div>${launch()}</div>${spotlight()}${miniCTA()}`}
function brandDetail(b){
 photos=b.gallery;
 const idx=brandWork.indexOf(b),next=brandWork[(idx+1)%brandWork.length];
 const hero=b.gallery.findIndex(g=>g.src===b.cover);
 return `<div class="wrap page detail"><div class="detail-head"><a class="eyebrow" href="${pathFor(`brands`)}">Brand &amp; Marketing</a><h1 class="display">${b.eng}</h1><p>${b.title}　${b.theme}</p></div>
 <section class="brand-intro"><button class="zoom" data-zoom="${hero}">${img(b.cover,b.gallery[hero].alt,true)}<i class="expand">${plus}</i><small>${b.gallery[hero].type}　/　${b.gallery[hero].alt}</small></button><div><h2>${b.headline}</h2><p>${b.summary}</p><div class="credit">${b.role}</div><a class="textlink" href="${b.url}" rel="noopener noreferrer" target="_blank">브랜드 사이트 열기 ${plus}</a></div></section>
 <section class="launch-content brand-story"><h2 class="display">Customer<br><em>Experience</em></h2><p>${b.marketing}</p></section>
 <div class="grid gallery brand-images">${b.gallery.map(({alt,src,type},i)=>i===hero?'':`<button data-zoom="${i}" class="zoom"><span class="crop">${img(src,alt)}<i class="expand">${plus}</i></span><small>${type}　/　${alt}</small></button>`).join('')}</div>
 <div class="end-links">${link('brands','브랜드 사례 전체')}${link('brands/'+next.key,'다음 브랜드 · '+next.title)}</div></div><section class="cta"><div class="eyebrow">Branding</div><div><h2>준비 중인 브랜드가 있으신가요?</h2>${link('contact/'+b.key,'이 사례로 문의','pill')}</div></section>`;
}
function stillStory(){return `<div class="story"><div class="story-row"><button data-zoom="1" class="zoom">${img(design('pack'),stillImages[1].alt)}<i class="expand">${plus}</i></button><div><h2 class="display">Identity</h2><h3>한 잔의 시간을 집으로</h3><p>매장에서 마신 차를 집에서도 같은 농도로 우릴 수 있게 작은 카드를 함께 건넵니다. 종이의 색은 카운터를 닮은 미색으로, 찻잎을 감싸는 상자는 짙은 적갈색으로 정했습니다.</p>${link('services/branding','브랜드 디자인 업무')}</div></div>
 <div class="story-row reverse"><button data-zoom="2" class="zoom">${img(design('tea'),stillImages[2].alt)}<i class="expand">${plus}</i></button><div><h2 class="display">First <em>Visit</em></h2><h3>오후의 첫 잔을 예약하는 법</h3><p>찻물이 잔에 닿는 순간을 세로 화면에 담고, 다음 장에서 혼자 앉을 수 있는 바와 두 사람이 마주 앉는 자리를 보여 줍니다. 마지막 장에서 원하는 좌석과 시간을 고르도록 제안합니다.</p><div class="sample"><small>오픈 캠페인 문구 시안</small><p>“첫 잔은 저희가, 두 번째 잔은 직접 우려 보세요. 오후의 티 바에서 만나요.”</p></div>${link('services/marketing','홍보와 오픈 준비')}</div></div></div>`}
const offerings=[
 ['strategy','아직 계약 전이라면, 도면 위에서 영업하는 하루를 그려 봅니다.','후보지 주소, 희망 업종, 임대 조건과 목표 오픈일','입구와 주변 유동을 살피고, 주요 고객층과 이용 시간을 정합니다.','좌석과 매대, 창고를 배치하고 운영 인원이 소화할 수 있는지 확인합니다.','상권·고객 검토 요약, 공간 콘셉트와 배치 대안, 우선 투자 항목','lab','스터디카페 15개 설계 비교',3,design('wings')],
 ['branding','거리의 간판과 손안의 예약 화면에서 같은 가게로 읽혀야 합니다.','브랜드 이름이나 후보, 주요 고객, 기존 로고와 인쇄물','이름과 소개 문장을 다듬고 색과 서체를 정합니다.','작은 프로필 사진과 큰 간판에 로고를 적용해 거리별 가독성을 확인합니다.','로고와 색상 규정, 사인 시안, 패키지 또는 채널별 응용 디자인','work/still','스틸 라운지 디자인 제안',2,design('pack')],
 ['interior','첫 도면에서 손님과 직원의 동선을 나눠 봅니다.','현장 사진과 도면, 필요한 좌석 수, 유지할 설비 목록','실측 후 기둥과 계단, 급배수 위치를 표시하고 두 가지 이상의 동선을 검토합니다.','가구 높이와 조명 위치를 정하고, 주요 시점에서 공간이 어떻게 보이는지 확인합니다.','평면·입면도, 조명 및 마감 계획, 주요 공간의 3D 시안','work/salon','신촌 미용실 시공 전후',11,art('s-plan')],
 ['construction','공사 중에 결정한 내용이 인수하는 날까지 남도록 관리합니다.','현장 주소, 작업 가능 시간, 건물 공사 규정, 설계 자료','철거 전 보존 범위를 정하고 설비와 마감 공정의 순서를 맞춥니다.','마감 샘플과 제작 가구를 대조하고, 점등·급배수와 문 여닫힘을 현장에서 확인합니다.','공정표와 항목별 견적, 주요 변경 내역, 인수 점검표','work/cafe','인천 카페 시공 전후',6,art('s-interior')],
 ['styling','의자 하나를 바꿀 때도 머무는 시간을 먼저 묻습니다.','보유 가구의 치수와 사진, 주 이용 인원, 가구 예산','조명과 바닥색에 맞는 소재를 고르고, 의자를 뺐을 때 뒤로 지나갈 수 있는지 확인합니다.','가구와 패브릭, 식물을 놓고 출입구와 좌석에서 각각 어색한 곳을 조정합니다.','가구·소품 구매 목록, 배치안, 현장 연출과 관리 안내','work/showroom','리빙 쇼룸 콘셉트',5,art('m-mood')],
 ['marketing','첫 사진을 본 손님이 예약하기까지 무엇이 궁금할지 살핍니다.','예약 채널, 대표 상품과 이용료, 촬영 가능일, 오픈 일정','공간을 찾는 이유별로 장면을 정하고, 검색용 가로 사진과 SNS용 세로 콘텐츠를 기획합니다.','지도와 예약 페이지의 사진·소개 글·가격을 맞춥니다. 오픈 후 들어온 문의와 후기를 바탕으로 안내를 다듬습니다.','촬영 기획과 사진, SNS 게시안, 예약 채널 구성, 응대·운영 안내서','brands','운영 브랜드와 채널별 사례',7,design('tea')]
];
function serviceDetail(i){
 const [eng,title]=services[i],[key,head,prep,a,b,deliver,ref,more,j,pic]=offerings[i];
 const next=(i+1)%services.length;
 return `<div class="wrap page"><div class="detail-head"><a href="${pathFor(`services`)}" class="eyebrow">Services</a><h1 class="display">${eng}</h1><p>${title}</p></div>
 <div class="service-split"><div>${img(pic,title+' 디자인 방향 예시',true)}${['branding','marketing','strategy'].includes(key)?'<small>AI 콘셉트 시안</small>':''}</div><div><h2>${head}</h2>
 <dl class="worklist">${[['상담 전 준비',prep],['진행 방식',a+' '+b],['결과물 예시',deliver]].map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="credit">세부 작업과 납품 항목은 상담 후 견적서에 명시합니다.</p>${link('contact/svc-'+key,'이 서비스 문의','pill filled')}</div></div>
 <div class="subsec related">${sectionHead('In <em>Practice</em>')}<div class="grid"><a href="${pathFor(`${ref}`)}" class="work"><div class="crop">${img(key==='strategy'?design('oak-plan'):key==='branding'?design('still'):key==='marketing'?brandWork[2].cover:key==='styling'?directions[1].cover:DB.cases[i-2]?.cover||pic,more)}</div><div class="caption"><h3>${more}</h3>${plus}</div></a>${journalFor(j)?journalCard(journalFor(j)):''}</div></div>
 <div class="end-links">${link('services','전체 서비스')}${link('services/'+offerings[next][0],'다음 서비스 · '+services[next][1])}</div></div>${miniCTA()}`;
}
const directorPieces=[['hotel','베이징 지식산업센터 레지던스 호텔','브랜딩 · 설계 · 감리'],['wedome','wedome 베이커리','브랜드 매뉴얼 · 매장 리뉴얼 총괄'],['salon','SALON de PARK','베이징 3개 매장 브랜딩 · 인테리어']];
function priorWorks(){
 photos=directorPieces.map(([k,name,role])=>({src:art('director/'+k+'-1'),alt:name+' · '+role}));
 return `<div class="subsec">${sectionHead('Design <em>Experience</em>','collection#director','전체 이력 보기')}<p>김준형 실장이 코어무드 합류 전 중국에서 진행한 디자인 프로젝트입니다.</p><div class="director">${gallery(photos)}</div></div>`
}


const heroItems=[directions[0],{...directions[0],cover:design('pack'),biz:'패키지'},studies[0],{...directions[0],cover:design('tea'),biz:'홍보 콘텐츠'}];

const spaces=[...DB.cases,...studies,...directions];
const services=[
 ['Strategy','공간 기획','문을 열기 전, 누가 어떤 이유로 이곳을 찾을지부터 정합니다. 상권을 걸어 보고 시간대별 손님의 움직임과 매장 운영 방식을 평면에 옮깁니다.','상권 조사 · 고객 여정 · 공간 콘셉트','m-core'],
 ['Branding','브랜드 디자인','간판을 멀리서 봤을 때, 잔을 손에 들었을 때, 예약 화면을 열었을 때. 한 브랜드로 읽히도록 이름과 로고, 색, 서체의 기준을 만듭니다.','네이밍 · 로고와 서체 · 사인과 인쇄물','s-brand'],
 ['Spatial Design','인테리어 설계','손님이 들어오는 길과 직원이 일하는 길을 나란히 그립니다. 창의 위치와 빛의 방향, 설비 경로까지 살핀 뒤 도면과 입체 시안으로 확인합니다.','실측 · 평면과 입면 · 조명 계획 · 3D 시안','s-plan'],
 ['Construction','시공 · 현장 관리','도면에 담은 치수와 실제 현장을 맞춥니다. 공정별로 마감 샘플을 대 보고, 제작 가구와 간판을 설치한 뒤 운영자와 함께 동선을 점검합니다.','공정 계획 · 시공 · 현장 점검과 인수','s-interior'],
 ['Styling','가구 · 스타일링','오래 머무는 자리와 잠깐 쉬는 자리는 의자 높이부터 다릅니다. 조명과 패브릭, 작은 소품까지 실제로 앉았을 때의 눈높이에 맞춥니다.','가구 선정 · 소품과 식재 · 현장 세팅','m-mood'],
 ['Marketing','촬영 · 홍보 마케팅 · 운영','완성한 매장을 어떤 사진으로 처음 보여 줄지 고릅니다. 예약 채널과 오픈 콘텐츠를 준비하고 직원이 일할 때 필요한 매뉴얼도 정리합니다.','공간 촬영 · 채널 세팅 · 운영 교육','s-content']
];
const contactInfo=`<a href="tel:01023849580">010-2384-9580</a><a href="mailto:spaceblank0100@gmail.com">spaceblank0100@gmail.com</a>`;
const sectionHead=(en,go,txt)=>`<div class="section-head"><h2 class="display">${en}</h2>${go?link(go,txt):''}</div>`;
const card=(v,eager=false)=>`<a class="work" href="${pathFor(`work/${v.key}`)}"><div class="crop">${img(v.cover,v.title+' '+v.genre,eager)}<span class="expand">${plus}</span></div><div class="caption"><div><h3>${v.title}</h3><p>${v.seats?v.code+"　/　"+v.py+"평 · "+v.seats:v.eng}</p></div><span>${v.genre}</span></div></a>`;
const journalCard=(a)=>`<a class="entry" href="${pathFor(`journal/${a.slug}`)}"><div class="crop">${img(a.cover,a.coverAlt)}</div><small>${a.category} <span>${a.date}</span></small><h3>${a.title}</h3></a>`;
const miniCTA=()=>`<section class="cta"><div class="eyebrow">Contact</div><div><h2>어떤 공간을 준비하고 계신가요?</h2>${link('contact','프로젝트 문의','pill')}</div></section>`;
let heroIndex=0,labIndex=0,labMode=0,photos=[],photoIndex=0,route='',estimate={area:40,biz:'cafe',tier:2},filter='',postFilter='전체';
header.innerHTML=`${logo}<nav>${nav.map(([url,en,kr])=>`<a href="${pathFor(`${url}`)}" title="${kr}" data-nav="${url}">${en}</a>`).join('')}</nav><div class="top-actions"><a class="inquiry" href="${pathFor(`contact`)}">프로젝트 문의</a><button id="menu-button" aria-label="전체 메뉴 열기" aria-haspopup="dialog"><i></i><i></i></button></div>`;
menu.innerHTML=`<div class="menu-inner"><div class="row">${logo}${closeBtn}</div><div class="menu-cols"><div>${[...nav,['contact','Contact','프로젝트 문의']].map(([url,en,kr])=>`<a href="${pathFor(`${url}`)}" class="menu-item">${en}<small>${kr}</small></a>`).join('')}</div><aside><a href="/search">사이트 검색</a><a href="/team">팀 소개</a><a href="/industries/">업종별 안내</a><a href="/process">진행 절차</a><a href="${pathFor(`projects/archive`)}">스타일 아카이브</a><a href="${pathFor(`lab`)}">스터디카페 설계 비교</a><a href="${pathFor(`estimate`)}">예상 공사비</a><a href="${pathFor(`faq`)}">자주 묻는 질문</a><div>${contactInfo}</div></aside></div></div>`;
footer.innerHTML=`<div class="foot-in"><div>${logo}<p>Space Design & Branding Studio</p></div><div>${contactInfo}<p>서울특별시 강남구 영동대로 602, 6층</p></div><div><a href="${pathFor(`estimate`)}">예상 공사비</a><a href="${pathFor(`faq`)}">자주 묻는 질문</a><a href="${pathFor(`contact`)}">프로젝트 문의</a></div></div>${resources}<div class="foot-end"><span>© COREMOOD</span><button data-top>맨 위로</button></div>`;
const home=()=>`<section class="hero" data-scene="${heroIndex}" aria-label="코어무드 디자인 시안" tabindex="0">
 <div class="hero-bg">${heroItems.map((v,i)=>`<img aria-hidden="${i!==heroIndex}" class="slide ${i===heroIndex?'show':''}" alt="${v.title} 디자인 시안" src="${v.cover}" fetchpriority="${i===heroIndex?'high':'low'}" decoding="async">`).join('')}</div>
 <div class="hero-copy">${coverText()}</div>
 <div class="hero-bottom"><div class="scrub">${controls('slide','디자인')}<div class="meter"><b id="count">0${heroIndex+1}</b><span><i style="--n:${heroIndex}"></i></span><b>04</b></div></div>
 <button class="scroll" data-scroll="selected">Scroll</button>
 <div class="hero-tag" aria-live="polite">${heroTag()}</div></div>
 </section>
 ${credentials()}
 <section id="selected" class="wrap selections">${sectionHead('Selected <em>Works</em>','projects','전체 프로젝트')}<div class="grid works home-grid">${[...new Set([DB.cases.find(v=>v.featured)||DB.cases[0],directions[0],studies[1],...DB.cases.filter(v=>v.featured),...DB.cases,directions[1]].filter(Boolean))].slice(0,4).map(v=>card(v)).join('')}</div></section>
 ${spotlight()}
 <section class="wrap space case-links">${sectionHead('Brand <em>Stories</em>','brands','브랜딩 · 마케팅 전체')}<p>최시준 대표가 직접 기획하고 운영한 브랜드입니다.</p><div class="grid brand-grid">${[brandWork[0],brandWork[2]].map(brandCard).join('')}</div></section>
 <section class="wrap space tinted">${sectionHead('Design <em>Study</em>','lab','설계안 15개 비교')}<div class="home-lab">${labPanel(false)}</div></section>
 <section class="wrap space">${sectionHead('Services','services','서비스와 진행 절차')}${svcPanel()}</section>
 <section class="wrap space tinted">${sectionHead('Journal','journal','저널 전체 보기')}<div class="grid entries">${DB.articles.slice(0,3).map(journalCard).join('')}</div></section>${miniCTA()}`;
function heroTag(){let v=heroItems[heroIndex];return `<a href="${pathFor(`work/${v.key}`)}"><span><strong>${v.eng}</strong><small>${v.biz} · ${v.genre==='설계안'?'설계안':'콘셉트 시안'}</small></span><i class="circle">${plus}</i></a>`}
function slide(n){heroIndex=(heroIndex+n+4)%4;$$('.slide').forEach((im,i)=>{im.classList.toggle('show',i===heroIndex);im.setAttribute('aria-hidden',i!==heroIndex)});$('#count').textContent='0'+(heroIndex+1);$('.meter i').style.setProperty('--n',heroIndex);$('.hero-tag').innerHTML=heroTag();$('.hero').dataset.scene=heroIndex;$('.hero-copy').innerHTML=coverText()}







function svcPanel(){return `<div class="svc"><div class="svc-im">${img(art(services[0][4]),'도면과 마감재')}</div><div>${services.map(([en,title,p,details],i)=>`<details name="service" ${i?'':'open'}><summary data-service="${i}"><span>${title}<small>${en}</small></span>${plus}</summary><p>${p}</p><div>${details}</div>${link("services/"+offerings[i][0],"업무와 결과물 보기")}</details>`).join('')}</div></div>`}


const portfolioMenu=[['','전체'],['built','시공 사례'],['concept','콘셉트 · 설계안'],['archive','스타일 아카이브']];
const mix=[...new Set([DB.cases[0],studies[1],directions[0],DB.cases[1],studies[0],DB.cases[2],DB.cases[4],directions[1],directions[2],DB.cases[7],DB.cases[5],studies[2],studies[3],DB.cases[3],DB.cases[8],directions[4],directions[3],DB.cases[6],studies[4],studies[5],...DB.cases,...studies.slice(6)].filter(Boolean))];
function tabs(arr,val,attr){return `<div class="tabs">${arr.map(([key,name])=>`<button data-${attr}="${key}" aria-pressed="${key===val}">${name}</button>`).join('')}</div>`}

const sectors=[
 ['food','카페 · 식음료',['cafe','bar','dining'],'주문을 기다리는 줄과 음료를 받아 가는 길이 겹치지 않도록 바의 길이와 위치를 정합니다.'],
 ['beauty','헤어 · 뷰티',['beauty'],'거울에 비치는 대기 공간과 샴푸실로 향하는 길을 먼저 확인합니다.'],
 ['stay','호텔 · 숙박',['stay'],'짐을 놓고 객실을 둘러보는 순서에 맞춰 조명과 수납, 휴식 공간을 배치합니다.'],
 ['party','파티룸 · 대관',['party'],'예약 사진에서 보이는 테이블과 스크린의 위치를 실제 이용 인원에 맞춰 정합니다.'],
 ['study','스터디카페',['study'],'대화가 필요한 방과 조용히 머무는 자리를 나누고, 각 구역을 오가는 길에서 소음이 퍼지는지 살핍니다.'],
 ['retail','리테일 · 쇼룸',['retail'],'입구에서 처음 마주치는 제품과 손으로 만져보는 제품을 구분해 진열 높이를 정합니다.'],
 ['leisure','레저 · 당구장',[''],'당구대를 두기 전에 큐를 끝까지 뺄 수 있는 거리와 대기석의 위치를 함께 살핍니다.']
];
function industryList(kind,items,sel){
 const available=sectors.filter(s=>items.some(v=>s[2].includes(v.estimateBiz)));
 const chosen=available.find(v=>v[0]===sel);
 const cases=chosen?items.filter(v=>chosen[2].includes(v.estimateBiz)):items;

 const choose=selectBox('sector',[['','모든 업종'],...available.map(s=>[s[0],s[1]])],chosen?.[0]);
 return `<div class="industry-filter"><label>업종별 보기 ${choose}</label><div class="industry-end"><small>${cases.length}개 프로젝트</small>${(chosen?.[0]==='study'||!chosen&&kind!=='built')?link('lab','스터디카페 15안 비교'):''}</div></div>
 ${chosen?`<div class="sector-head"><p>${chosen[3]}</p>${link('contact/industry-'+chosen[0],'이 업종으로 문의')}</div>`:''}
 <div class="grid works">${cases.map((v,i)=>card(v,i<2)).join('')}</div>`
}

function projects(kind,industry=''){
 if(kind==='all')kind='';

 const showStyles=kind==='archive',list=showStyles?DB.archive.items.filter(v=>!filter||v.family===filter):kind==='built'?DB.cases:kind==='concept'?[...studies,...directions]:mix;
 return `<div class="wrap page">${pageHead('Projects',showStyles?'공간의 분위기를 색과 소재별로 모았습니다.':'시공 현장과 코어무드가 제안하는 공간 디자인을 살펴보세요.')}
 <div class="tabs project-tabs">${portfolioMenu.map(([k,name])=>`<a ${k===kind?'aria-current="page"':''} href="${pathFor(`projects${k?'/'+k:''}`)}">${name}</a>`).join('')}<a href="${pathFor(`brands`)}">브랜딩 · 마케팅</a><a href="/collection">디자인 자료실</a></div>
 ${showStyles?tabs([['','모든 스타일'],...DB.archive.families.map(f=>[f.key,f.name])],filter,'tone')+`<div class="grid entries archive">${list.map((v,i)=>`<a href="${pathFor(`style/${v.key}`)}" class="work acard"><div class="crop">${img(v.thumb,v.tone,i<3)}</div><div class="caption"><div><h3>${v.tone}</h3><p>${v.space}${v.region?' · '+v.region:''}</p></div>${palette(v)}</div></a>`).join('')}</div>`:industryList(kind,list,industry)}
 </div>${miniCTA()}`
}
function palette(v){return `<div class="palette" aria-label="색상 조합">${v.palette.map(c=>`<i style="background:${c}" title="${c}"></i>`).join('')}</div>`}
function gallery(arr,offset=0){return `<div class="grid gallery">${arr.map(({src,alt},i)=>`<button data-zoom="${offset+i}" class="zoom"><span class="crop ${src.includes('-plan.')||src.includes('-iso.')?'drawing':''}">${img(src,alt)}<i class="expand">${plus}</i></span>${alt?`<small>${alt}</small>`:''}</button>`).join('')}</div>`}
function detail(v,isStyle){
 const built=!!v.before&&!isStyle,study=!!v.seats;
 const photoset=isStyle?[...v.photos.map((p,i)=>({...p,alt:v.tone+' · '+v.space+' '+(i+1)})),...(v.before?[{...v.before,alt:v.tone+' · 시공 전'}]:[])]:built?[...v.gallery.filter(g=>g.kind==='after'),...v.gallery.filter(g=>g.kind==='before')]:study?v.gallery:v.key==='still'?stillImages:[{src:v.cover,alt:v.title+' 콘셉트 시안'}];
 photos=photoset;
 const top=`<div class="detail-head"><a class="eyebrow" href="${pathFor(`projects${isStyle?'/archive':''}`)}">${isStyle?'Style Archive':'Projects'}</a><h1 class="display">${isStyle?v.en:v.eng}</h1><div class="row"><p>${v.title} <span>${isStyle?v.space:v.genre==='콘셉트'?'콘셉트 시안':v.genre}</span></p>${isStyle?palette(v):''}</div></div>`;
 const pic=`<button class="wide-shot zoom" data-zoom="0" aria-label="대표 이미지 확대">${img(photoset[0].src,photoset[0].alt,true)}<i class="expand">${plus}</i></button>`;
 const facts=isStyle?[['공간',v.space],['주요 요소',v.items.join(' · ')]]:built?[['위치',v.region],['업종',v.biz],['공정',v.scope.join(' · ')]]:study?[['면적',compareArea(v)],['특징',v.type],['소재',v.materials],['좌석',v.seats],['예약실',v.rooms]]:[['공간',v.biz],['소재와 빛',v.material]];
 const comp=`<div class="comparison" style="--cut:42%">${built?img(v.after,v.title+' 시공 후',true)+img(v.before,v.title+' 시공 전',true,'before'):''}<div class="compare-caption"><span>시공 전</span><span>시공 후</span></div><div class="split"><i>${arrow(-1)}${arrow(1)}</i></div><input type="range" aria-label="시공 전후 비교" min="0" max="100" value="42" id="compare"></div>`;
 const related=isStyle?DB.archive.items:built?DB.cases:study?studies:directions;
 const next=related[(related.indexOf(v)+1)%related.length];
 return `<div class="wrap page detail">${top}${built?comp:pic}
 <div class="intro"><dl>${facts.map(([key,val])=>`<div><dt>${key}</dt><dd>${val}</dd></div>`).join('')}</dl><div><h2>${isStyle?v.note:v.summary}</h2>
 ${built?`<p>${v.story[1].join(' ')}</p>`:study?extraPlans(v):isStyle?'':`<p>${v.story}</p><small>${v.key==='still'?'공간과 패키지, 홍보 콘텐츠를 함께 기획한 가상 브랜드입니다. 세 장의 이미지는 AI로 제작한 디자인 시안입니다.':'공간의 디자인 방향을 보여주는 콘셉트 시안입니다.'}</small>`}</div></div>
 ${built?`<div class="subsec"><h2 class="display">After</h2>${gallery(photoset.filter(g=>g.kind==='after'))}</div><div class="subsec"><h2 class="display">Before</h2><p>${v.story[0].join(' ')}</p>${gallery(photoset.filter(g=>g.kind==='before'),photoset.filter(g=>g.kind==='after').length)}</div>`:v.key==='still'?stillStory():photoset.length>1?gallery(photoset.slice(1),1):''}
 ${isStyle&&v.link?.startsWith('/projects/')?`<div class="subsec"><a class="textlink" href="${esc(v.link)}">관련 시공 사례 ${plus}</a></div>`:''}
 <div class="end-links">${link(isStyle?'projects/archive':'projects',isStyle?'스타일 목록':'전체 프로젝트')}${link((isStyle?'style/':'work/')+next.key,'다음 작업 · '+next.title)}</div></div>
 <section class="cta"><div class="eyebrow">Contact</div><div><h2>이런 공간을 생각하고 계신가요?</h2>${link('contact/'+v.key,'이 사례로 문의','pill')}</div></section>`;
}
const qaList=[
 ['아직 임대차 계약 전인데 상담할 수 있나요?','네. 후보지 주소와 준비 중인 업종을 알려 주세요. 주방 배기나 전기 용량, 급배수처럼 계약 전에 확인하면 좋은 부분부터 함께 살펴봅니다.'],
 ['상담 전에 어떤 자료를 준비하면 좋을까요?','현장 전경과 천장, 바닥이 보이는 사진 서너 장이면 좋습니다. 면적과 희망 개점일, 참고할 만한 매장 사진도 있으면 구체적인 이야기를 나눌 수 있습니다.'],
 ['브랜딩이나 스타일링만 맡길 수 있나요?','네. 기존 공간의 사인만 바꾸거나 가구와 조명, 소품을 다시 고르는 일도 가능합니다. 활용할 수 있는 기존 자료와 새로 필요한 결과물을 구분해 범위를 정합니다.'],
 ['첫 상담과 실측에 비용이 드나요?','첫 상담과 현장 실측은 무료입니다. 방문 전에 주소와 면적을 알려 주시면 일정을 조율합니다. 설계와 시공 범위는 실측 이후 협의합니다.'],
 ['공사비는 어떻게 정해지나요?','같은 면적이라도 철거 범위, 전기 증설, 냉난방과 급배수 조건에 따라 달라집니다. 예상 공사비 화면에서 대략적인 범위를 본 뒤, 실측과 설계 논의를 거쳐 공정별 견적서로 확인하실 수 있습니다.'],
 ['운영 중인 매장도 손볼 수 있나요?','먼저 유지할 설비와 가구, 손볼 부분을 나눕니다. 먼지나 소음이 큰 공정과 영업을 병행할 수 있는 작업을 구분해 필요한 휴점 기간을 함께 검토합니다.'],
 ['오픈을 준비하는 일도 도와주시나요?','공간 촬영과 소개 글, 예약 채널 세팅, 오픈 홍보를 함께 준비할 수 있습니다. 직원 교육이나 매장 운영 매뉴얼이 필요하면 상담 때 알려 주세요.']
];
const disclosure=arr=>`<div class="qa">${arr.map(([q,a])=>`<details><summary>${q}${plus}</summary><p>${a}</p></details>`).join('')}</div>`;
const procedure=[['상담과 현장 방문','준비 중인 업종과 예산, 개점 시기를 듣고 현장의 치수와 설비 조건을 살핍니다.'],['콘셉트와 설계','손님의 움직임을 그린 평면도에 소재와 조명을 입히고, 브랜드가 보이는 지점을 정합니다.'],['견적과 공사 일정','공정별 견적에 들어가는 항목과 빠지는 항목을 확인하고, 발주 일정과 변경 절차를 정합니다.'],['시공과 인수','공정별로 현장을 확인하고 가구와 사인을 배치합니다. 실제로 공간을 사용해 보며 남은 작업을 확인합니다.'],['촬영과 오픈','매장의 대표 장면을 촬영하고 채널에 맞춰 소개합니다. 예약을 받는 과정과 직원의 동선을 마지막으로 점검합니다.']];
const servicesPage=()=>`<div class="wrap page">${pageHead('Services','매장 이름부터 첫 예약까지, 필요한 단계만 선택하거나 전 과정을 함께 진행할 수 있습니다.')}${scopeSection()}<div class="subsec" id="scale">${sectionHead("Services <em>Index</em>")}${svcPanel()}</div><div class="subsec">${sectionHead('Process','process','진행 절차 자세히 보기')}${link('estimate','예상 공사비')}${disclosure(procedure)}</div><div class="subsec">${sectionHead('FAQ','faq','자주 묻는 질문')}${disclosure(qaList.slice(0,3))}</div></div>${miniCTA()}`;
function studio(){
 const members=[
 ['최시준','대표 · 공간 기획과 운영','team/choi-sijun','2015년 홍대에서 모임 공간을 열었습니다. 이후 쏘플파티룸, 플레이션, 메가스팟 등 공간 브랜드를 만들며 340여 곳의 기획과 오픈, 운영을 경험했습니다.','코어무드에서는 후보지를 둘러보는 첫 상담부터 손님을 만나는 예약 채널까지, 공간이 실제로 운영되는 과정을 함께 설계합니다.'],
 ['김준형','공간 · 브랜드 디자인','director/kim-joonhyoung','한국과 중국에서 20년 넘게 브랜드 매장과 호텔, 전시 공간을 디자인했습니다. 더페이스샵 브랜드 리뉴얼과 베이징 지식산업센터 레지던스 호텔 기획·설계 등은 코어무드 합류 전 경력입니다.','프로젝트의 규모와 범위에 따라 디자인을 검토하거나 총괄합니다. 로고가 놓일 벽부터 가구와 조명, 마감재의 질감까지 살핍니다.']];
 return `<div class="wrap page">${pageHead('Studio','코어무드는 직접 매장을 열고 운영한 경험을 바탕으로 브랜드와 상업공간을 디자인합니다.')}
 <div class="studio-banner">${img(art('band-stone'),'벽의 질감과 가지를 비추는 빛',true)}${logoImage}</div>
 <div class="intro"><h2 class="display">Core <em>&</em> Mood</h2><div><h2>같은 카페라도, 아침에 들르는 손님과 오후 내내 머무는 손님에게는 다른 자리가 필요합니다.</h2><p>코어무드가 처음 묻는 건 이곳에 누가, 무엇을 하러 오는가입니다. 손님의 목적과 운영 방식이 공간의 뼈대를 만듭니다. 그 위에 빛과 색, 손에 닿는 재료를 골라 매장의 분위기를 만듭니다.</p><p>이름과 로고, 길에서 보이는 간판, 메뉴판과 예약 페이지도 함께 봅니다. 온라인에서 기대한 모습과 문을 열고 만난 장면이 자연스럽게 이어지도록 합니다.</p></div></div>
 <div id="people">${sectionHead("People","team","팀 소개와 주요 이력")}</div><div class="grid people">${members.map(([name,role,path,p,b])=>`<div class="bio">${img(art(path),name)}<h3>${name}</h3><small>${role}</small><p>${p}</p><p>${b}</p></div>`).join('')}</div>
 ${priorWorks()} <div class="subsec">${sectionHead('Brand <em>Experience</em>','brands','브랜딩 사례')}<p>최시준 대표가 직접 기획하고 운영한 공간 브랜드입니다.</p><div class="grid entries">${[['megaspot','메가스팟','대형 행사장'],['ssople-room','쏘플파티룸','파티룸'],['restel','레스텔','휴식 공간'],['playtion','플레이션','무인 가챠숍'],['mingle','밍글','모임 공간'],['socialfactory','소셜팩토리','공유 오피스']].map(([key,title,desc])=>`<div>${img(art('team/'+key),title)}<div class="caption"><h3>${title}</h3><span>${desc}</span></div></div>`).join('')}</div></div>
 <div class="subsec identity" id="glance">${sectionHead('Identity')}<div class="logo-board"><div>${logoImage}</div><div>${logoImage}</div></div><div class="intro"><div class="swatches">${['#241F1B','#55251E','#D6D2CB','#FCFBF8'].map(c=>`<div><i style="background:${c}"></i>${c}</div>`).join('')}</div><div><h2>두 개의 아치로 이어진 C와 M</h2><p>코어무드의 머리글자 C와 M을 부드러운 곡선으로 이었습니다. 위에서 내려다본 벽의 선과 정면에서 본 아치가 하나의 기호 안에서 만납니다.</p><a class="textlink" href="/assets/studio/coremood.svg" download>로고 내려받기 · SVG ${plus}</a></div></div></div></div>${miniCTA()}`;
}
const selectBox=(name,list,val)=>`<span class="select"><select name="${name}" id="${name}">${list.map(([k,label])=>`<option value="${k}" ${String(val)===String(k)?'selected':''}>${label}</option>`).join('')}</select></span>`;
function calc(){
 const {biz,area,tier}=estimate,b=business.find(v=>v[0]===biz),g=grade[tier],base=g[1]*b[2]*area;
 const billion=base*1.14>=10000;
 const fmt=x=>billion?(Math.round(x/1000)/10).toFixed(1):(Math.round(x/100)*100).toLocaleString('ko-KR');
 return {amount:fmt(base*.86)+' ~ '+fmt(base*1.14)+(billion?'억 원':'만 원'),unit:Math.round(g[1]*b[2]),desc:g[2],text:`${b[1]} · ${area}평 · ${g[0]}${tier===4?' (협의)':''}`};
}
function result(){let r=calc();return `<div class="eyebrow">예상 공사비</div><h2>${r.amount}</h2><strong>${r.text}</strong><p>평당 약 ${r.unit}만 원 기준</p><p>${r.desc}</p><small>부가세 별도. 가구·집기와 인허가 비용은 포함하지 않았습니다. 실제 금액은 현장 실측 후 항목별 견적서로 확인해 주세요.</small>${link('contact/estimate','이 조건으로 문의','pill')}`}
function pricePage(){return `<div class="wrap page">${pageHead('Estimate','업종과 면적, 마감 사양을 선택하면 인테리어 공사비의 대략적인 범위를 확인할 수 있습니다.')}
 <div class="two"><div class="pricing"><label>업종${selectBox('biz',business,estimate.biz)}</label><label>마감 사양${selectBox('tier',grade.map(([n,u],i)=>[i,n+' · 기준 '+u+'만 원/평']),estimate.tier)}</label><label><span class="row">전용면적 <strong id="areaVal">${estimate.area}평 · ${Math.round(estimate.area*3.3058)}㎡</strong></span><input type="range" id="area" aria-label="전용면적 평수" min="10" max="120" value="${estimate.area}"><span class="row"><small>10평</small><small>120평</small></span></label></div><aside id="result" class="result" aria-live="polite">${result()}</aside></div>${pricingGuide()}<div class="subsec">${sectionHead('FAQ','faq','전체 질문')}${disclosure(qaList.slice(3,5))}</div></div>`}

// The existing main.js handles the actual submission, Turnstile, analytics,
// source attribution, email fallback and server messages on [data-form].
function contact(key){
 const qs=new URLSearchParams(location.search||'');
 if(/^#[a-z]+=/.test(location.hash||'')){
  new URLSearchParams(location.hash.slice(1)).forEach((v,k)=>{if(!qs.has(k))qs.set(k,v)});
 }
 key=key||qs.get('ref')||'';
 const setup=inquirySetup(key),ref=[...spaces,...DB.archive.items].find(v=>v.key===key);
 const tier=grade.findIndex(v=>v[0]===qs.get('grade')),area=Number(qs.get('area'));
 const via=key==='estimate'&&business.some(v=>v[0]===qs.get('biz'))&&tier>=0&&Number.isInteger(area)&&area>=10&&area<=120;
 if(via)estimate={biz:qs.get('biz'),tier,area};
 const picked=via?calc().text+' · '+calc().amount:ref?ref.title+' · '+ref.genre:setup.desc;
 const biz=via?estimate.biz:setup.biz||ref?.estimateBiz||'';
 const bizOptions=[...business,['other','기타']].map(([code,name])=>[name,name,code]);
 const opts=labels=>labels.map(l=>[l,l]);
 const consultTypes=[['상담 신청','공간 · 인테리어 상담'],['무료 공간 진단','무료 공간 진단']];
 const budgets=['미정','5천만 원 미만','5천만 ~ 1억 원','1억 ~ 2억 원','2억 ~ 3억 원','3억 원 이상'];
 const stages=['자리를 알아보는 중','임대차 계약 전','임대차 계약 완료','이미 운영 중 (리뉴얼)','기타'];
 const serviceLabels=[...services.slice(0,5).map(v=>v[1]),'촬영 · 콘텐츠 제작','홍보 마케팅 · 운영'];
 const stageValue=key==='plan-0'?stages[1]:key==='plan-2'?stages[3]:'';
 return `<div class="wrap page">${pageHead('Contact','준비하시는 업종과 현장에 대해 알려 주세요. 성함과 연락처 외에는 정해진 내용만 적으셔도 됩니다.')}
 <div class="two contact"><aside><div class="eyebrow">Coremood Studio</div><div class="reach">${contactInfo}</div><p>서울특별시 강남구 영동대로 602, 6층<br>평일 09:00 – 19:00 · 주말 및 공휴일 예약 상담</p>${link('estimate','예상 공사비 계산')}${img(art('ab-shelf'),'자연광 아래 놓인 소재와 조명')}</aside>
 <form id="inquiry" method="post" data-form>
 ${picked?`<p class="picked">참고 내용　${esc(picked)}</p>`:''}
 <label>상담 유형${selectBox('type',consultTypes,qs.get('type')==='diagnosis'?'무료 공간 진단':'상담 신청')}</label>
 <p class="contact-hint" data-diag-note>무료 공간 진단은 후보지 주소와 현장 사진을 바탕으로 업종에 맞는 공간인지, 공사비에 영향을 주는 조건은 무엇인지 살펴봅니다.</p>
 <div class="form-grid">
 <label>성함 또는 회사명 *<input name="name" autocomplete="name" placeholder="이름을 입력해 주세요" maxlength="40" required></label>
 <label>연락처 *<input name="phone" type="tel" autocomplete="tel" placeholder="예) 010-0000-0000" maxlength="40" required pattern="(?:[^0-9]*[0-9]){8,}[^0-9]*" title="전화번호를 숫자 8자리 이상 입력해 주세요."></label>
 <label>이메일<input name="email" type="email" autocomplete="email" placeholder="회신받으실 이메일" maxlength="120"></label>
 <label>업종${selectBox('biz',[['','선택 전'],...bizOptions],bizOptions.find(b=>b[2]===biz)?.[0]||'')}</label>
 <label>현장 위치<input name="region" maxlength="80" placeholder="예) 서울 마포구"></label>
 <label>면적 (평)<input name="area" type="number" inputmode="decimal" min="0.01" step="any" placeholder="미정" value="${via?estimate.area:ref?.py||''}"></label>
 <label>희망 마감 사양${selectBox('grade',opts(['미정',...grade.map(v=>v[0])]),via?grade[estimate.tier][0]:'미정')}</label>
 <label>예산 범위${selectBox('budget',opts(budgets),'미정')}</label>
 <label>진행 상태${selectBox('stage',[['','선택 전'],...opts(stages)],stageValue)}</label>
 <label>희망 오픈 시기<input name="open" maxlength="60" placeholder="예) 내년 봄"></label></div>
 <fieldset><legend>필요한 서비스 · 복수 선택</legend><div class="checks">${serviceLabels.map((s,i)=>`<label><input type="checkbox" name="svc" ${setup.items.includes(Math.min(i,5))?'checked':''} value="${esc(s)}"><span>${esc(s)}</span></label>`).join('')}</div></fieldset>
 <label>문의 내용<textarea rows="5" name="note" maxlength="4000" placeholder="현재 상황과 가장 고민되는 점을 자유롭게 적어 주세요.">${picked?'[참고] '+esc(picked)+'\n\n':''}</textarea></label>
 <p class="contact-hint">현장 사진과 도면은 접수 후 담당자가 연락드릴 때 메일이나 카카오톡으로 보내 주세요.</p>
 <div class="hp" aria-hidden="true"><label>웹사이트<input name="website" type="text" tabindex="-1" autocomplete="off"></label></div>
 <div id="privacy"><label><input type="checkbox" name="agree" value="yes" required><span>상담 회신을 위한 개인정보 수집·이용에 동의합니다. (필수)</span></label>
 <details ${location.hash==='#privacy'?'open':''}><summary>수집 항목과 보관 기간 보기${plus}</summary><p>성함, 연락처, 이메일과 업종·지역·면적 등 상담 내용을 상담 회신과 견적 안내에 사용합니다. 상담 목적을 달성한 뒤 지체 없이 파기하며 요청하시면 즉시 삭제합니다. 동의하지 않으셔도 전화나 메일로 상담을 받으실 수 있습니다.</p></details></div>
 <div class="fsub"><div class="inquiry-actions"><button type="button" class="pill" data-preview-inquiry>문의 내용 확인</button><button type="submit" class="pill filled">상담 신청 보내기 ${plus}</button></div>
 <p role="status" aria-live="polite" data-form-msg></p></div>
 <p class="contact-hint">온라인 접수가 원활하지 않으면 메일 앱이 열립니다. 작성된 내용을 확인한 뒤 메일을 보내 주세요.</p>
 </form></div></div>`
}
function openBrief(form){
 const val=new FormData(form);
 const rows=[['상담 유형',val.get('type')],['이름',val.get('name')],['연락처',val.get('phone')],['이메일',val.get('email')],['업종',val.get('biz')],['현장',val.get('region')],['면적',val.get('area')&&val.get('area')+'평'],['마감 사양',val.get('grade')],['예산',val.get('budget')],['진행 상태',val.get('stage')],['시기',val.get('open')],['서비스',val.getAll('svc').join(', ')],['문의',val.get('note')]];
 const txt=rows.filter(v=>v[1]).map(([l,v])=>l+'　'+v).join('\n');
 brief.innerHTML=`<div class="row"><h2><span class="print-only">COREMOOD　/　</span>문의 내용 확인</h2>${closeBtn}</div><pre>${esc(txt)}</pre><p>아직 접수되지 않았습니다. 내용을 확인하신 뒤 신청서에서 ‘상담 신청 보내기’를 눌러 주세요.</p><div class="row"><button class="pill" data-close>신청서로</button><button class="pill" data-print>인쇄 · PDF</button><button class="pill filled" data-copy>내용 복사</button></div>`;brief.showModal()
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-preview-inquiry]'))openBrief($('#inquiry'));
});
// Keep form contents off the URL and avoid a silent navigation if main.js fails to load.
document.addEventListener('submit',e=>{
 if(e.target.id==='inquiry'&&!e.defaultPrevented){
  e.preventDefault();
  $('[data-form-msg]',e.target).textContent='접수 화면을 불러오지 못했습니다. 새로고침 후 다시 시도하시거나 010-2384-9580으로 연락 주세요.';
 }
});

function openImage(i){
 photoIndex=(i+photos.length)%photos.length;const item=photos[photoIndex];
 light.innerHTML=`<div class="light-surface"><div class="row"><small>${photoIndex+1} / ${photos.length}</small><button class="magnifier" data-magnify aria-pressed="false">더 크게 보기</button>${closeBtn}</div><div class="light-frame">${img(item.src,item.alt,true)}</div><div class="row"><span>${item.alt}</span><div class="scrub">${photos.length>1?controls('photo','이미지'):''}</div></div></div>`;
 if(!light.open)light.showModal();else $('[data-close]',light).focus({preventScroll:true})
}
function theme(){
 header.classList.toggle('glass',!route&&scrollY<40);
 header.classList.toggle('compact',scrollY>=40);document.body.classList.toggle('on-cover',!route&&scrollY<innerHeight*.76)
}
function render(){
 const [page='',key='',segment='']=currentRoute();
 route=page;
 const v=spaces.find(v=>v.key===key),a=DB.articles.find(v=>v.slug===key),st=DB.archive.items.find(v=>v.key===key);
 let output;
 switch(page){
  case 'projects':output=projects(key,segment);break;
  case 'services':{const i=offerings.findIndex(t=>t[0]===key);output=i===-1?servicesPage():serviceDetail(i);break}
  case 'brands':{const b=brandWork.find(v=>v.key===key);output=b?brandDetail(b):brandsPage();break}
  case 'work':output=v?detail(v,false):projects('');break;
  case 'style':output=st?detail(st,true):projects('archive');break;
  case 'studio':output=studio();break;

  case 'lab':output=labPage(key);break;
  case 'estimate':output=pricePage();break;
  case 'contact':output=contact(key);break;
  case 'faq':output=`<div class="wrap page">${pageHead('FAQ','첫 상담부터 오픈 준비까지 자주 묻는 질문을 모았습니다.')}${disclosure(qaList)}<div class="end-links">${link('services','서비스 살펴보기')}${link('estimate','예상 공사비 계산')}</div></div>${miniCTA()}`;break;
  default:route='';if(labIndex>=6){labIndex=0;labMode=0}output=home();
 }
 main.innerHTML=output;
 const active=['work','style','lab'].includes(page)?'projects':page;
 $$('header nav a').forEach(el=>{if(el.dataset.nav===active)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
 theme()
}
const toTop=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
const jumpTo=el=>el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
document.addEventListener('click',async e=>{
 const el=e.target.closest('a,button,summary');if(!el)return;const d=el.dataset;
 if(el.classList.contains('skip')){e.preventDefault();main.focus();return}
 if(el.id==='menu-button'){menu.showModal();return}
 if(el.tagName==='A'&&menu.open)menu.close();
 if('close' in d){el.closest('dialog').close();return}
 if('top' in d)toTop();
 if(d.scroll)jumpTo(document.getElementById(d.scroll));
 if(d.slide)slide(+d.slide);
 if('magnify' in d){
 const box=$('.light-frame'),on=box.classList.toggle('magnified');
 el.textContent=on?'화면에 맞추기':'더 크게 보기';el.setAttribute('aria-pressed',on);
 box.scrollTo((box.scrollWidth-box.clientWidth)*.5,(box.scrollHeight-box.clientHeight)*.5)
 }
 if(d.photo)openImage(photoIndex+Number(d.photo));
 if(d.zoom!==undefined){if(el.closest('.home-lab'))photos=studies[labIndex].gallery;openImage(+d.zoom)}

 if('print' in d){window.print();return}
 if(d.group!==undefined){
   labIndex=Number(d.group)*6;
   const panel=$('.home-lab');panel.innerHTML=labPanel(true);$('[data-group][aria-pressed=true]',panel).focus({preventScroll:true});return;
 }
 if('pairzoom' in d){photos=pair.map(k=>{const v=getPlan(k);return v.gallery[viewIndex(v,pairMode)]});openImage(+d.pairzoom);return}
 for(const key of ['stage','phase','pairmode']){
  if(!(key in d))continue;
  $$('[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',b===el));
  if(key==='stage'){stage=+d[key];$('#scope').innerHTML=scopePanel()}
  if(key==='phase'){phase=+d[key];$('#launch').innerHTML=launchPanel()}
  if(key==='pairmode'){pairMode=+d[key];$('.paired').innerHTML=pairPanel()}
  return;
 }
 if(d.lab!==undefined||d.mode!==undefined){
   if(d.lab!==undefined)labIndex=+d.lab;else labMode=+d.mode;
   const panel=$('.home-lab');panel.innerHTML=labPanel(route==='lab');
   if(d.lab!==undefined&&innerWidth<701&&$('.lab-pic').getBoundingClientRect().bottom>innerHeight-20){$('.options',panel).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'})}
   $(d.lab!==undefined?'[data-lab][aria-pressed=true]':'[data-mode][aria-pressed=true]',panel).focus({preventScroll:true})
 }
 if(d.post||d.tone!==undefined){
   const attr=d.post?'post':'tone';if(d.post)postFilter=d.post;else filter=d.tone;
   const oldY=scrollY;render();window.scrollTo(0,oldY);$('button[data-'+attr+'][aria-pressed=true]').focus({preventScroll:true})
 }
 if(d.service!==undefined){const row=services[+d.service];$('.svc-im').innerHTML=img(art(row[4]),row[1],true)}
 if('copy' in d){try{await navigator.clipboard.writeText($('pre',brief).textContent);el.textContent='복사했습니다'}catch{const rg=document.createRange();rg.selectNodeContents($('pre',brief));const s=getSelection();s.removeAllRanges();s.addRange(rg);el.textContent='선택 내용 복사하기'}}
});

document.addEventListener('change',e=>{
 if(e.target.id==='sector'){
  const kind=currentRoute()[1];
  const url=new URL(location.href);
  url.hash='';
  if(kind)url.searchParams.set('view',kind);
  if(e.target.value)url.searchParams.set('industry',e.target.value);
  else url.searchParams.delete('industry');
  history.replaceState(null,'',url);
  const y=scrollY;render();window.scrollTo(0,y);$('#sector').focus({preventScroll:true});return;
 }
 if(!['pair0','pair1'].includes(e.target.id))return;
 const k=+e.target.id.slice(-1),val=e.target.value;
 if(pair[1-k]===val)pair[1-k]=pair[k];
 pair[k]=val;$('.paired').innerHTML=pairPanel();$('#pair'+k).focus({preventScroll:true});
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.id==='compare')t.parentNode.style.setProperty('--cut',t.value+'%');
 if(t.closest('.pricing')){
  estimate={area:+$('#area').value,biz:$('#biz').value,tier:+$('#tier').value};
  $('#result').innerHTML=result();$('#areaVal').textContent=estimate.area+'평 · '+Math.round(estimate.area*3.3058)+'㎡';
 }
});

document.addEventListener('keydown',e=>{
 if($('.qm:not([hidden])'))return;
 if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
 let n=e.key==='ArrowLeft'?-1:1;
 if(light.open)openImage(photoIndex+n);
 else if(!menu.open&&!brief.open&&!route&&scrollY<innerHeight*.65&&!e.target.matches('input,textarea,select'))slide(n)
});
let touch;
document.addEventListener('touchstart',e=>{
 touch=!$('dialog[open] .magnified')&&e.touches.length===1&&e.target.closest('.hero,#lightbox')?e.touches[0]:null
},{passive:true});
document.addEventListener('touchend',e=>{
 if(!touch)return;const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
 if(Math.abs(dx)>52&&Math.abs(dx)>1.5*Math.abs(dy)){if(light.open)openImage(photoIndex+(dx>0?-1:1));else if(!route)slide(dx>0?-1:1)}
 touch=null
},{passive:true});
window.addEventListener('scroll',theme,{passive:true});
function checkAnchor(){
 keepDeepLinks();
 const hash=location.hash.slice(1);
 if(hash==='privacy'&&$('#privacy details'))$('#privacy details').open=true;
 if(hash&&document.getElementById(hash))document.getElementById(hash).scrollIntoView();
}
window.addEventListener('hashchange',()=>{
 if(route==='projects')render();
 checkAnchor()
});
render();
if(location.hash)checkAnchor();
