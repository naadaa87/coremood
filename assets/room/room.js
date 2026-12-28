'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=(name,cls='')=>`<svg class="icon ${cls}" aria-hidden="true"><use href="#${name}"/></svg>`;
const gate=$('#gate'), room=$('#room'), form=$('#entryForm'), pin=$('#pin'), message=$('#msg'),
      archive=$('#archive'), view=$('#viewer'), zoom=$('#zoomed');
const api='/api/meeting/';
const src=(item,small=false)=>api+'asset/'+(small?'sm-':'')+encodeURIComponent(item.id);
const kinds={all:'설계안',brief:'설계안',exterior:'건물 외관',room:'객실',common:'공용공간',interior:'인테리어',plan:'평면도',iso:'조감도',design:'디자인 · 소재',brand:'브랜딩'};
function kindName(k){
  if(k==='all'&&isCollection())return '프로젝트';
  if(k==='interior'&&isStudio())return '공간 이미지';
  if(k==='common'&&isBuilding())return '내부 공간';
  return kinds[k];
}
const groups=['전체 규모','50평 기본형','다양한 단층','다층 매장'];
const english={study:'Study Café',stay:'Stay',building:'Buildings',rental:'Space Rental',salon:'Beauty',cafe:'Food & Beverage',retail:'Retail',office:'Office'};
const drawing=item=>['plan','iso','design','brand','brief'].includes(item.kind);
const group=p=>!p.code?0:p.levels?3:p.code<='F'?1:2;
const pick=(p,k)=>p.media.find(a=>a.kind===k)||p.media[0];
const apiCall=(name,data)=>fetch(api+name,{cache:'no-store',credentials:'same-origin',...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
let data,category,kind='all',shape=0,selection=[],active,chosen,pairKind='plan',comparing=false,quickPair=false,toastTimer,expiry,requestId=0;
const isFeatured=p=>['expand','rental','beauty','food'].includes(p.volume);
const projects=()=>data.projects.filter(p=>p.category===category)
  .sort((a,b)=>Number(isFeatured(b))-Number(isFeatured(a)));
const isBuilding=()=>category==='building';
const isBeauty=()=>category==='salon';
const isFood=()=>category==='cafe';
const isStudio=()=>Object.hasOwn(studios,category);
const isCollection=()=>category==='stay'||isBuilding()||isStudio();
const schemes=()=>projects().filter(p=>p.code);
const segments=['호텔','호스텔','캡슐호텔','모텔'];
const orders=[['','기본 순서'],['small','면적 작은 순'],['large','면적 큰 순'],['floors','낮은 층수 순'],['capacity','정원 많은 순']];
// Rental areas describe the designed rooms, not the building's gross floor area.
const rentalBands=[
  ['','전체 면적',()=>true],
  ['xs','20평 미만',n=>n<20],
  ['s','20~40평 미만',n=>n>=20&&n<40],
  ['m','40~70평 미만',n=>n>=40&&n<70],
  ['l','70~150평 미만',n=>n>=70&&n<150],
  ['xl','150평 이상',n=>n>=150]
];
const beautyBands=[
  ['','전체 면적',()=>true],
  ['xs','15평 미만',n=>n<15],
  ['s','15~25평 미만',n=>n>=15&&n<25],
  ['m','25~40평 미만',n=>n>=25&&n<40],
  ['l','40~60평 미만',n=>n>=40&&n<60],
  ['xl','60평 이상',n=>n>=60]
];
const foodBands=[
  ['','전체 면적',()=>true],
  ['xs','15평 미만',n=>n<15],
  ['s','15~30평 미만',n=>n>=15&&n<30],
  ['m','30~50평 미만',n=>n>=30&&n<50],
  ['l','50~100평 미만',n=>n>=50&&n<100],
  ['xl','100평 이상',n=>n>=100]
];
const seatBands=[
  ['','전체 좌석',()=>true],
  ['takeout','포장 전용',n=>n===0],
  ['xs','1~15석',n=>n>0&&n<=15],
  ['s','16~39석',n=>n>=16&&n<40],
  ['m','40~79석',n=>n>=40&&n<80],
  ['l','80석 이상',n=>n>=80]
];
const studios={
  rental:{name:'공간대여',pdf:'rental',bands:rentalBands,sort:'인원 많은 순'},
  salon:{name:'미용실·뷰티',pdf:'beauty',bands:beautyBands,sort:'시술 자리 많은 순'},
  cafe:{name:'카페·식음료',pdf:'food',bands:foodBands,sort:'좌석 많은 순'}
};
let segment='',order='',band='',seatBand='',pairIndices=[0,0];
const inBand=(p,id=band)=>!id||studios[category].bands.find(([v])=>id===v)?.[2](p.py);
const inSeatBand=(p,id=seatBand)=>!id||seatBands.find(([v])=>id===v)?.[2](p.capacity);
const inSegment=p=>!segment||segment===(isBuilding()?p.key:p.segment);
function resetFilters(){
  selection=[];shape=0;kind='all';segment='';order='';band='';seatBand='';quickPair=false;comparing=false;
}
function filtered(){
  if(!isCollection())return projects().filter(p=>!shape||group(p)===shape);
  const list=projects().filter(p=>inSegment(p)&&(!isStudio()||inBand(p))&&(!isFood()||inSeatBand(p)));
  if(!order)return list;
  return list.sort((a,b)=>{
    if(!a.code||!b.code)return Number(!!b.code)-Number(!!a.code);
    if(order==='capacity')return b.capacity-a.capacity;
    if(order==='floors')return a.floors-b.floors;
    return order==='small'?a.py-b.py:b.py-a.py;
  });
}
const number=n=>Number(n).toLocaleString('ko-KR',{maximumFractionDigits:1});
const area=p=>number(p.py)+'평';
const capacity=p=>`${number(p.rooms)}실 · 정원 ${number(p.capacity)}명`;
const capsule=p=>p.segment==='캡슐호텔';
const squareMetres=n=>Number(n).toLocaleString('ko-KR',{maximumFractionDigits:2})+'㎡';
const rentalCrew=p=>p.segment==='렌탈스튜디오'?'촬영 인원':'배치 인원';
const foodSeats=p=>p.capacity===0?'포장 전용':number(p.capacity)+'석';
const specsLine=p=>{
  if(isFood())return [p.segment,area(p),foodSeats(p)].join(' · ');
  if(isBeauty())return [p.segment,area(p),'시술 '+number(p.capacity)+'자리'].join(' · ');
  if(category==='rental')return [p.segment,area(p),rentalCrew(p)+' '+number(p.capacity)+'명'].join(' · ');
  const lines=isBuilding()?[area(p),floorCount(p)]:[p.segment,area(p),floorCount(p)];
  if(!isBuilding())lines.push(capsule(p)?'정원 '+number(p.capacity)+'명':number(p.rooms)+'실');
  return lines.join('　·　');
};
function floorCount(p){
  if(p.floorsLabel)return p.floorsLabel;
  const base=p.levels?.filter(l=>/^B\d/.test(l.id)).length;
  return (base?`지하 ${base}층 · 지상 `:'')+number(p.floors)+'층';
}
const collectionIntro=list=>{
  const range=field=>{const values=list.map(p=>p[field]),lo=Math.min(...values),hi=Math.max(...values);return lo===hi?number(lo):number(lo)+'~'+number(hi)};
  if(isStudio())return `실내 ${range('py')}평　·　${new Set(list.map(p=>p.segment)).size}개 유형　·　설계안 ${list.length}개`;
  return `연면적 ${range('py')}평　·　${range('floors')}층　·　설계안 ${list.length}개`;
};
// Only show collections present in this session's catalog.
function switcher(cats,current){
  const featured=cats.filter(([k])=>['study','stay','building','rental','salon','cafe'].includes(k));
  if(featured.length<2)return '';
  return `<nav class="shelves" aria-label="포트폴리오">
    <div>${featured.map(([id,name])=>`<button data-jump="${id}" aria-pressed="${id===current}">${esc(id==='salon'?'뷰티':name)}</button>`).join('')}</div>
    <label class="category"><span>업종</span><select id="cat" aria-label="업종 선택">${opts(cats,current)}</select></label>
  </nav>`;
}
function switchTo(value){
  if(value!==category&&data.cats.some(([k])=>k===value)){
    category=value;resetFilters();
    history.replaceState(null,'',category==='study'?'/meeting':'/meeting?category='+encodeURIComponent(category));
    render();
    window.scrollTo(0,0);
    ($('.shelves [aria-pressed=true]')||$('#cat'))?.focus({preventScroll:true});
  }
}
function studioControls(list){
  const studio=studios[category];
  const segments=[...new Set(list.map(p=>p.segment))];
  const group=list.filter(inSegment);
  const sizes=studio.bands.filter(([id])=>group.some(p=>inBand(p,id)));
  const seats=isFood()?seatBands.filter(([id])=>group.some(p=>inBand(p)&&inSeatBand(p,id))):[];
  const sorting=orders.map(([k,t])=>[k,k==='capacity'?studio.sort:t]);
  return `<div class="stay-controls rental-controls">
    <div class="stay-segments" role="group" aria-label="${studio.name} 유형">
      ${['',...segments].map(s=>`<button data-segment="${esc(s)}" aria-pressed="${s===segment}">${esc(s)||'전체'} <small>${s?list.filter(p=>p.segment===s).length:list.length}</small></button>`).join('')}
    </div>
    <div class="rental-tools">
      <select id="band" aria-label="실내 면적 선택">${opts(sizes,band)}</select>
      ${isFood()?`<select id="seatBand" aria-label="실내 좌석 수 선택">${opts(seats,seatBand)}</select>`:''}
      <select id="order" aria-label="설계안 정렬">${opts(sorting,order)}</select>
    </div>
  </div>`;
}
function collectionControls(){
  const list=schemes();
  if(isStudio())return studioControls(list);
  if(isBuilding())return `<div class="stay-controls full-projects">
    <div class="stay-segments" role="group" aria-label="건물 선택">
      ${[{key:'',title:'전체'},...list].map(p=>`<button data-segment="${esc(p.key)}" aria-pressed="${p.key===segment}">${esc(p.title)}</button>`).join('')}
    </div>
    <select id="order" aria-label="설계안 정렬">${opts(orders.filter(([id])=>id!=='capacity'),order)}</select></div>`;
  const filters=segments.filter(k=>list.some(p=>p.segment===k));
  return `<div class="stay-controls">
    <div class="stay-segments" role="group" aria-label="숙박 유형">
      ${['',...filters].map(s=>`<button data-segment="${esc(s)}" aria-pressed="${s===segment}">${esc(s)||'전체'} <small>${s?list.filter(p=>p.segment===s).length:list.length}</small></button>`).join('')}
    </div>
    <select id="order" aria-label="설계안 정렬">${opts(orders,order)}</select></div>`;
}
const project=key=>[...projects(),...extras()].find(p=>p.key===key);
const extras=()=>category==='study'?data.extra.map(m=>({title:m.caption,key:m.id,summary:m.detail,media:[m],page:m.page,extra:true})):[];
const opts=(items,current)=>items.map(([v,t])=>`<option value="${esc(v)}" ${current===v?'selected':''}>${esc(t)}</option>`).join('');
function toast(text){
  clearTimeout(toastTimer);$('#toast').textContent=text;$('#toast').hidden=false;
  toastTimer=setTimeout(()=>$('#toast').hidden=true,2800);
}
function digits(){
  pin.value=pin.value.replace(/\D/g,'').slice(0,4);
  all('.digits span').forEach((s,i)=>{
    s.classList.toggle('filled',i<pin.value.length);
    s.classList.toggle('current',i===Math.min(3,pin.value.length));
  });
}
pin.addEventListener('input',()=>{message.textContent='';digits()});
pin.addEventListener('click',()=>pin.setSelectionRange(pin.value.length,pin.value.length));
digits();
function clearRoom(text=''){
  requestId++;clearTimeout(expiry);
  for(const d of [zoom,view]){if(d.open)d.close();d.replaceChildren()}
  room.hidden=true;archive.replaceChildren();
  data=chosen=active=null;resetFilters();
  gate.hidden=false;message.textContent=text;pin.value='';digits();
  $('#toast').hidden=true;window.scrollTo(0,0);
}
const channel=window.BroadcastChannel?new BroadcastChannel('cm-meeting'):null;
if(channel)channel.onmessage=()=>clearRoom('다른 창에서 미팅을 종료했습니다.');
async function load(){
  const id=++requestId;
  const res=await apiCall('catalog');
  if(id!==requestId)return;
  if(!res.ok){if(res.status===401&&!data&&pin.value)return;clearRoom(res.status===401?'':'자료를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');return}
  const result=await res.json();if(id!==requestId)return;
  // The design sheets and material studies share a storage type.
  // Give the project briefs their own gallery and comparison tab.
  for(const p of result.projects){
    if(!isFeatured(p))continue;
    for(const media of p.media){
      if(media.kind==='design'&&media.id.endsWith('-brief'))media.kind='brief';
    }
  }
  data=result;resetFilters();
  const query=new URLSearchParams(location.search);
  const key=query.get('plan');
  const dest=data.projects.find(p=>p.key===key)?.category||query.get('category');
  category=data.cats.some(([id])=>id===dest)?dest:data.cats[0][0];
  if(isStudio()&&!key&&query.get('group')){
    const group=query.get('group').toLowerCase();
    segment=schemes().find(p=>p.code.charAt(0).toLowerCase()===group)?.segment||'';
  }
  clearTimeout(expiry);
  const left=data.expires-Date.parse(res.headers.get('date')||new Date().toUTCString());
  expiry=setTimeout(()=>clearRoom('열람 시간이 끝났습니다. 다시 입장해 주세요.'),Math.max(1000,Math.min(7200000,left)));
  room.hidden=false;gate.hidden=true;pin.value='';digits();render();
  if(key&&project(key))detail(project(key));
  else if(isFood()&&!key&&!query.has('group')&&query.has('pair')){
    const pair=query.get('pair').split('-');
    if(pair.length===2&&pair[0]!==pair[1]&&pair.every(id=>schemes().some(p=>p.key===id&&p.volume==='food'))){
      selection=pair;
      quickPair=true;
      pairKind='plan';
      tray();compare();
    }
  }
}
async function validate(){
  if(!data)return;
  const id=requestId;
  try{
    const r=await apiCall('session');
    if(id!==requestId)return;
    if(!r.ok||data.expires!==(await r.json()).expires)clearRoom('다시 입장해 주세요.');
  }catch{if(id===requestId)clearRoom('연결을 확인하고 다시 입장해 주세요.')}
}
form.addEventListener('submit',async e=>{
  e.preventDefault();requestId++;$('#enter').disabled=true;message.textContent='확인 중입니다.';
  try{
    const result=await apiCall('enter',{pin:pin.value});
    pin.value='';digits();
    if(result.ok)await load();
    else{
      message.textContent=({401:'번호가 일치하지 않거나 만료되었습니다.',429:'시도 횟수를 초과했습니다. 15분 후 다시 시도해 주세요.',400:'숫자 네 자리를 입력해 주세요.'})[result.status]||'입장할 수 없습니다. 잠시 후 다시 시도해 주세요.';
      pin.focus();
    }
  }catch{message.textContent='네트워크 연결을 확인하고 다시 시도해 주세요.'}
  finally{$('#enter').disabled=false}
});
$('#leave').onclick=async()=>{
  clearRoom('미팅을 종료하고 있습니다.');$('#enter').disabled=true;
  history.replaceState(null,'','/meeting');
  channel?.postMessage('lock');
  try{
    if(!(await apiCall('lock',{})).ok)throw Error();
    message.textContent='미팅을 종료했습니다.';
  }catch{message.textContent='종료 확인에 실패했습니다. 인터넷 연결 후 새로고침하고 다시 종료해 주세요.'}
  finally{$('#enter').disabled=false}
};
window.addEventListener('pagehide',()=>clearRoom());
window.addEventListener('pageshow',e=>{if(e.persisted)load().catch(()=>clearRoom())});
setInterval(()=>{if(!document.hidden)validate()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)validate()});
$('#top').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
function items(tab){
  const subset=filtered();
  if(tab==='all')return subset.map(p=>[p,p.media[0]]);
  return [...subset,...(shape?[]:extras())].flatMap(p=>p.media.filter(m=>m.kind===tab).map(m=>[p,m]));
}
function card(p,m){
  const title=kind==='all'||p.extra?p.title:m.caption;
  let label;
  if(p.extra)label=p.summary;
  else if(!p.code)label=kind==='all'?kinds[m.kind]:p.title;
  else if(isCollection())label=kind==='all'?specsLine(p):`${p.title}　·　${p.segment}　·　${area(p)}`;
  else label=kind==='all'?`${p.type}　·　${p.py.toFixed(1)}평　·　${p.seats}`:`${p.title}　·　${p.py.toFixed(1)}평`;
  return `<article class="tile"><button class="art ${drawing(m)?'drawing':''}" data-open="${esc(m.id)}" aria-label="${esc(p.title+' '+m.caption)} 크게 보기">
    <img src="${src(m,true)}" loading="lazy" decoding="async" alt="${esc(m.caption)}">
    ${p.code?`<span class="index">${esc(p.code)}</span>`:''}</button>
    <div class="caption"><button data-open="${esc(m.id)}">${esc(title)}${isCollection()&&kind==='all'&&p.code?`<small>${esc(p.type)}</small>`:''}</button>
    ${p.code?`<button class="pick" aria-label="${esc(p.title)} 비교에 추가" data-pick="${esc(p.key)}" aria-pressed="${selection.includes(p.key)}">비교</button>`:''}</div>
    <p>${esc(label)}</p>${(isBuilding()||isBeauty()||isFood())&&kind==='all'&&p.layout?`<p>${esc(p.layout)}</p>`:''}</article>`;
}
// Document paths come from the selected project, not from the URL.
function volume(p){
  if(Object.hasOwn(studios,p.category))return studios[p.category].pdf;
  if(p.category==='building')return 'building';
  if(p.volume==='expand')return 'lodging';
  return p.category==='stay'?'stay':'book';
}
const pdfLink=(id,label,cls='line-btn',page=0)=>`<a class="${cls}" href="${api}${id}.pdf${page?'#page='+Number(page):''}" target="_blank" rel="noopener">${esc(label)} ${svg('out')}</a>`;
function books(plans){
  if(category==='study')return pdfLink('book','PDF 48쪽');
  if(!isCollection())return '';
  if(isStudio()){
    const studio=studios[category];
    return plans.some(p=>p.page)?pdfLink(studio.pdf,studio.name+' PDF'):'';
  }
  const parts=plans.filter(p=>p.page).map(volume);
  return [...new Set(parts)].map(id=>{
    const n=parts.filter(v=>v===id).length;
    let label=id==='building'?'건물 전체 PDF':'숙박 PDF';
    if(parts.includes('lodging'))label=(id==='lodging'?'신규 ':'기존 ')+n+'선 PDF';
    return pdfLink(id,label);
  }).join('');
}
const original=p=>data.goyoro===true&&p.category==='stay'&&p.key==='c1'
  ?`<a class="original" href="${api}goyoro.pdf" target="_blank" rel="noopener">${svg('lock')}<span>내부용 사업계획서 원본 <small>수익자료 포함 · PDF</small></span>${svg('out')}</a>`:'';
function levelLinks(p,m){
  if(!p.levels?.length)return '';
  const rows=p.levels.map(l=>{
    const media=p.media.filter(a=>a.level===l.id||(!a.level&&a.caption.startsWith(l.label+' ')));
    const buttons=['plan','iso'].map(k=>{
      const a=media.find(img=>img.kind===k);
      if(!a)return '';
      return `<button data-media="${esc(a.id)}" aria-pressed="${m===a}" aria-label="${esc(l.label+' '+l.title+' '+kinds[k])}">${kindName(k)}</button>`;
    }).join('');
    const size=isStudio()&&l.area&&p.levels.length>1?' · '+squareMetres(l.area):'';
    return `<li><b>${esc(l.label)}</b><span>${esc(l.title+size)}</span>${buttons}</li>`;
  });
  return `<section class="levels"><h3>층별 구성</h3><ul>${rows.join('')}</ul></section>`;
}
// Public project pages stay separate from the client design collection.
function builtProjects(){
  const links=isFood()?[
    ['incheon-cafe','cafe','인천 카페'],
    ['chungmuro-restaurant','dining','충무로 음식점']
  ]:isBeauty()?[
    ['sinchon-hair-salon','salon','신촌 미용실']
  ]:[
    ['gyeongju-party-room','party-gyeongju','경주 파티룸'],
    ['hongdae-party-room','party-hongdae','홍대 파티룸'],
    ['gangnam-studio','studio','강남 스튜디오']
  ];
  return `<section class="built-work" aria-labelledby="built-title">
    <header><h2 id="built-title">코어무드 시공 전후</h2><em lang="en">Before &amp; After</em></header>
    ${links.map(([page,photo,title])=>`<a href="/projects/${page}" target="_blank" rel="noopener noreferrer" aria-label="${title} 시공 전후 보기 (새 창)">
      <span>${['before','after'].map(s=>`<img loading="lazy" decoding="async" alt="" src="/assets/img/ba-${photo}-${s}.webp">`).join('')}</span>
      ${title} ${svg('out')}
    </a>`).join('')}
  </section>`;
}
function render(){
  const study=category==='study',cats=data.cats,name=cats.find(([v])=>v===category)[1];
  const list=projects(),plans=schemes(),num=plans.length,collection=isCollection()&&num>0;
  const nav=switcher(cats,category);
  const visible=items(kind),tabs=Object.keys(kinds).filter(k=>items(k).length);
  const more=(study||collection)&&list.length>num?` · 추가 자료 ${list.length-num}건`:'';
  const intro=study?`18평부터 150평까지　·　설계안 ${num}개`:collection?collectionIntro(plans):list.length?'프로젝트 '+list.length+'개':'';
  archive.classList.toggle('lodging',collection);
  archive.classList.toggle('rental',isStudio());
  archive.classList.toggle('beauty',isBeauty());
  archive.classList.toggle('food',isFood());
  archive.classList.toggle('whole',isBuilding());
  archive.innerHTML=`${nav}<div class="heading"><div>
    <span class="eyebrow">Project archive　/　${String(cats.findIndex(c=>c[0]===category)+1).padStart(2,'0')}</span>
    <h1>${esc(name)}${Object.hasOwn(english,category)?`<em>${english[category]}</em>`:''}</h1>
    <p>${intro}${more}</p>
    </div><div class="row">
    ${books(plans)}
    ${num>1?`<button class="solid" data-compare>${svg('compare')} 두 안 비교</button>`:''}
    ${!nav&&cats.length>1?`<label class="category"><span>업종</span><select id="cat" aria-label="업종 선택">${opts(cats,category)}</select></label>`:''}
    </div></div>
    ${collection?collectionControls():''}
    ${list.length?`<div class="toolbar"><div class="filters ${collection&&tabs.length===5?'five':collection&&tabs.length===9?'nine':isStudio()&&tabs.length===7?'seven':''}">${tabs.map(k=>`<button data-kind="${k}" aria-pressed="${k===kind}">${k==='all'&&!study&&!collection?'프로젝트':kindName(k)}<sup>${items(k).length}</sup></button>`).join('')}</div>
    ${study?`<select id="shape" aria-label="평수와 공간 구조" ${['design','brand'].includes(kind)&&!shape?'hidden':''}>${opts(groups.map((t,i)=>[i,t]),shape)}</select>`:''}</div>
    <section class="gallery" aria-label="${kindName(kind)}">${visible.map(([p,m])=>card(p,m)).join('')}</section>`:`<div class="empty"><h2>아직 등록된 자료가 없습니다.</h2><p>${cats.length>1?'상단에서 다른 업종을 선택해 주세요.':'미팅 담당자에게 자료 등록을 요청해 주세요.'}</p></div>`}
    ${isStudio()&&num?builtProjects():''}
    <div class="tray" hidden></div>`;
  const chosenTab=$('.filters [aria-pressed=true]');
  if(chosenTab&&$('.filters').scrollWidth>$('.filters').clientWidth)$('.filters').scrollLeft=Math.max(0,chosenTab.offsetLeft-$('.filters').offsetLeft-90);
  tray();
}
function tray(){
  all('[data-pick]').forEach(btn=>btn.setAttribute('aria-pressed',selection.includes(btn.dataset.pick)));
  const el=$('.tray');el.hidden=!selection.length;
  if(!selection.length){el.textContent='';return}
  el.innerHTML=`<span>${selection.map(k=>esc(project(k).title)).join(' / ')}${selection.length===1?' · 비교할 안을 하나 더 선택하세요':''}</span>
    ${selection.length===2?'<button class="solid" data-compare>비교하기</button>':''}
    <button data-reset aria-label="선택 해제">${svg('close')}</button>`;
}
archive.onchange=e=>{
  const {id,value}=e.target;
  if(id==='cat')return switchTo(value);
  if(id==='shape'){shape=+value;if(!items(kind).length)kind='all'}
  if(id==='band'){
    band=value;
    if(seatBand&&!filtered().length){
      seatBand='';
      toast('이 면적에는 해당 좌석 수의 설계안이 없어 전체 좌석을 표시합니다.');
    }
    if(!items(kind).length)kind='all';
  }
  if(id==='seatBand'){seatBand=value;if(!items(kind).length)kind='all'}
  if(id==='order')order=value;
  render();
  if(['order','band','seatBand'].includes(id))$('#'+id)?.focus({preventScroll:true});
};
archive.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.jump)return switchTo(d.jump);
  if('segment' in d){
    segment=d.segment;
    if(isStudio()){
      band='';seatBand='';
      const group=schemes().find(p=>p.segment===segment)?.code.charAt(0).toLowerCase();
      history.replaceState(null,'','/meeting?category='+encodeURIComponent(category)+(group?'&group='+encodeURIComponent(group):''));
    }
    if(!items(kind).length)kind='all';
    render();
    $('.stay-segments [aria-pressed=true]').focus({preventScroll:true});
  }
  if(d.kind){kind=d.kind;render();$('.filters [aria-pressed=true]').focus({preventScroll:true})}
  if(d.open){
    const [p,m]=items(kind).find(([,m])=>m.id===d.open);detail(p,m);
  }
  if(d.pick){
    if(selection.includes(d.pick))selection=selection.filter(v=>v!==d.pick);
    else if(selection.length<2)selection.push(d.pick);
    else return toast('이미 두 안을 골랐습니다. 한 안을 해제한 뒤 다시 선택해 주세요.');
    tray()
  }
  if('reset' in d){selection=[];tray()}
  if('compare' in d){
    quickPair=!selection.length;
    const pref=filtered().filter(p=>p.code&&(kind==='all'||p.media.some(m=>m.kind===kind))).map(p=>p.key);
    if(!isCollection()&&!shape&&pref.includes('blue'))pref.splice(1,0,'blue');
    selection=Array.from(new Set([...selection,...pref,...schemes().map(p=>p.key)])).slice(0,2);
    pairKind=pairTabs().includes(kind)?kind:'plan';
    tray();compare();
  }
};
function header(title,buttons=''){
  return `<div class="viewer-head"><span class="v-title">${title}</span><div class="row">${buttons}
    ${document.fullscreenEnabled?`<button data-screen title="전체 화면 전환" aria-label="전체 화면 전환">${svg('expand')}</button>`:''}
    <button data-close aria-label="닫기">${svg('close')}</button></div></div>`;
}
function openView(){
  if(!view.open)view.showModal();
  else view.querySelector('[data-close]').focus({preventScroll:true});
  view.scrollTop=0;
}
function specifications(p){
  if(!p.code)return [];
  if(!isCollection())return [['계획 면적',p.py.toFixed(1)+'평 · '+p.area+'㎡'],['개별 이용석',p.seats],['별도 예약실',p.rooms],['좌석 구성',p.layout],['마감',p.materials]];
  if(isStudio())return [
    ['유형',p.segment+' · '+p.type],
    ['실내 면적',area(p)+' · '+squareMetres(p.area)],
    ...(p.terraceArea?[['별도 테라스',squareMetres(p.terraceArea)]]:[]),
    ['사용 층',floorCount(p)],
    isFood()?['실내 좌석',foodSeats(p)]:isBeauty()?['시술 자리',number(p.capacity)+'자리']:[rentalCrew(p),number(p.capacity)+'명 기준'],
    ['공간 구성',p.layout],
    ['마감',p.materials]
  ];
  const info=[
    ['유형',p.segment+' · '+p.type],
    ['계획 연면적',area(p)+' · '+number(p.area)+'㎡'],
    ['층수',floorCount(p)],
  ];
  if(p.floorArea)info.push([p.volume==='expand'?'기준층 면적':'층당 면적',number(p.floorArea)+'㎡']);
  if(!isBuilding())info.push(capsule(p)?['정원',number(p.capacity)+'명']:['객실과 정원',capacity(p)]);
  if(p.layout)info.push([isBuilding()?'주요 공간':capsule(p)?'캡슐 구성':'객실 구성',p.layout]);
  info.push(['마감',p.materials]);
  return info;
}
function shortCaption(p,m){
  const label=m.level&&p.levels?.find(l=>l.id===m.level)?.label;
  return label?label+' '+kindName(m.kind):m.caption;
}
function drawingLinks(p,m){
  if(!isFeatured(p))return '';
  if(isStudio()){
    const links=[
      ['brief','설계안'],['interior','공간 이미지'],['iso','전층 조감도'],['design','디자인 · 소재'],['brand','브랜딩']
    ].map(([k,t])=>{
      const options=p.media.filter(img=>img.kind===k);
      const a=k==='iso'?options.find(img=>!img.level&&p.levels?.length>1):
        k==='brand'?options.find(img=>img.id.endsWith('-sign'))||options[0]:options[0];
      return a?`<button data-media="${esc(a.id)}" aria-pressed="${a===m}">${t} ${svg('out')}</button>`:'';
    });
    return `<div class="drawing-links">${links.join('')}</div>`;
  }
  const shortcuts=[['brief','설계안'],['stack','전층 조감도'],['mat','디자인 · 소재'],['sign','브랜딩']];
  const links=shortcuts.map(([suffix,label])=>{
    const a=p.media.find(img=>img.id.endsWith('-'+suffix));
    return a?`<button data-media="${esc(a.id)}" aria-pressed="${a===m}">${label} ${svg('out')}</button>`:'';
  });
  return `<div class="drawing-links">${links.join('')}</div>`;
}
function detail(p,m=p.media[0]){
  const scroll=view.open&&!comparing&&active===p&&window.matchMedia('(min-width:951px) and (min-height:645px)').matches?view.scrollTop:0;
  comparing=false;active=p;chosen=m;
  const title=esc(p.title);
  const sequence=kind!=='all'&&kind===m.kind?items(kind).map(([,item])=>item):p.media;
  const position=sequence.findIndex(item=>item.id===m.id)+1;
  const info=specifications(p);
  const levels=isCollection()?levelLinks(p,m):p.levels?.map(l=>`<button class="floor" data-media="${esc(p.media.find(a=>a.kind==='plan'&&a.caption.startsWith(l.floor))?.id)}"><b>${esc(l.floor)}</b> ${esc(l.title)} · ${esc(l.seats)}석 ${svg('out')}</button>`).join('')||'';
  const list=filtered();
  view.innerHTML=header(`${p.code?'<span class="plan-word">PLAN </span>'+esc(p.code)+'<span class="plan-slash">/</span>':''}${title}`,p.page?pdfLink(volume(p),'PDF '+Number(p.page)+'쪽','inline',p.page):'')+`<div class="single">
    <div class="stage"><button class="main-pic" data-zoom="${esc(m.id)}" aria-label="이미지 확대"><img src="${src(m)}" alt="${esc(m.caption)}"><span>${svg('zoom')}</span></button>
    <div class="pic-controls">
      <button aria-label="이전 이미지" data-step="-1">${svg('arrow','back')}</button>
      <span>${esc(p.code||p.extra?m.caption:kinds[m.kind])} <small>${position} / ${sequence.length}</small></span>
      <button aria-label="다음 이미지" data-step="1">${svg('arrow')}</button>
    </div>
    <div class="strip">${p.media.map(a=>`<button data-media="${esc(a.id)}" title="${esc(a.caption)}" aria-label="${esc(a.caption)}" aria-pressed="${a===m}"><img src="${src(a,true)}" alt=""><span>${esc(shortCaption(p,a))}</span></button>`).join('')}</div></div>
    <aside>${p.eng?`<div class="eng">${esc(p.eng)}</div>`:''}<h2>${title}</h2>${p.tagline?`<p class="tagline">${esc(p.tagline)}</p>`:''}<p class="copy">${esc(p.code||p.extra?p.summary:m.caption===p.title?'':m.caption)}</p>
      ${drawingLinks(p,m)}
      <dl class="facts">${info.map(([n,t])=>`<div><dt>${n}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
      ${levels}
      ${[['운영 포인트',p.operation],['브랜딩과 사인',p.wayfinding],['현장 검토 사항',p.review]]
        .filter(([,text])=>typeof text==='string'&&text)
        .map(([label,text])=>`<div class="operations"><strong>${label}</strong><p>${esc(text)}</p></div>`).join('')}
      ${original(p)}
      ${!p.extra&&list.length>1?`<div class="other"><button data-move="-1">${svg('arrow','back')} 이전 안</button><button data-move="1">다음 안 ${svg('arrow')}</button></div>`:''}
    </aside></div>`;
  openView();
  if(scroll)view.scrollTop=scroll;
  const thumb=$('.strip [aria-pressed=true]');$('.strip').scrollLeft=thumb.offsetLeft-$('.strip').clientWidth/2+thumb.clientWidth/2;
}
function step(delta){
  const list=items(kind);
  if(kind!=='all'&&chosen.kind===kind&&list.length>1){
    const i=list.findIndex(([,m])=>m.id===chosen.id);
    if(i>=0)return detail(...list[(i+delta+list.length)%list.length]);
  }
  const a=active.media,i=a.indexOf(chosen)+delta;
  if(!a[i])return move(delta,true);
  detail(active,a[i]);
}
function move(delta,useEnd=false){
  const list=active.extra?extras():filtered();
  const v=list[(list.findIndex(q=>q.key===active.key)+delta+list.length)%list.length];
  detail(v,useEnd?v.media[delta>0?0:v.media.length-1]:pick(v,chosen.kind));
}
function pairTabs(){
  const pair=selection.map(project);
  return Object.keys(kinds).filter(k=>pair.every(p=>p.media.some(m=>m.kind===k)));
}
function pairFrame(p,i){
  const matches=p.media.filter(a=>a.kind===pairKind);
  const m=matches[pairIndices[i]]||p.media[0];
  const multiple=matches.length>1;
  return `<button class="main-pic" data-zoom="${esc(m.id)}" aria-label="${esc(p.title)} 이미지 확대"><img src="${src(m)}" alt="${esc(p.title+' '+m.caption)}"><span>${svg('zoom')}</span></button>
    ${isCollection()||multiple?`<div class="pair-caption">${multiple?`<button aria-label="${i+1}번째 안 이전 이미지" data-browse="${i}" data-delta="-1">${svg('arrow','back')}</button>`:''}
      <span>${esc(m.caption)}${multiple?` <small>${pairIndices[i]+1} / ${matches.length}</small>`:''}</span>
      ${multiple?`<button aria-label="${i+1}번째 안 다음 이미지" data-browse="${i}" data-delta="1">${svg('arrow')}</button>`:''}
    </div>`:''}`;
}
function comparisonNote(){
  if(isFood())return '좌석 수는 실내 테이블과 바에 배치한 의자를 기준으로 합니다. 대기석과 야외 좌석은 제외했습니다.';
  if(isBeauty())return '시술 자리는 한 번에 관리받을 수 있는 고객 수입니다. 미용실 샴푸대와 헤드스파 마무리석은 제외했습니다.';
  if(category==='rental')return '인원은 제안한 좌석 배치 또는 촬영팀 구성 기준입니다.';
  return isCollection()?'':'개별 이용석 수에 예약실 정원은 포함하지 않았습니다.';
}
function compare(){
  comparing=true;
  pairIndices=[0,0];
  const list=schemes().map(p=>[p.key,p.code+'　'+p.title+(isCollection()?' · '+p.segment:'')]);
  const options=pairTabs();
  const note=comparisonNote();
  if(!options.includes(pairKind))pairKind=options.includes('plan')?'plan':options[0];
  const tabs=options.map(k=>`<button data-pair="${k}" aria-pressed="${pairKind===k}">${kindName(k)}</button>`).join('');
  view.innerHTML=header('두 안 비교')+`<div class="pair ${isCollection()?'stay-pair':''}${isStudio()?' rental-pair':''}"><div class="compare-actions">${tabs}</div>
    <div class="duo">${selection.map((key,i)=>{
      const p=project(key);
      return `<section><select aria-label="${i+1}번째 설계안" data-select="${i}">${opts(list,key)}</select>
        <div data-frame="${i}">${pairFrame(p,i)}</div>
        <div class="pair-info">${isCollection()?`<h3>${esc(specsLine(p))}${!isStudio()&&p.capacity&&!capsule(p)?'　·　'+number(p.capacity)+'명':''}</h3><p>${esc([p.type,p.layout].filter(Boolean).join(' · '))}</p>`:
          `<h3>${p.py.toFixed(1)}평　·　${esc(p.seats)}　·　예약실 ${esc(p.rooms)}</h3><p>${esc(p.layout)}</p>`}
          <p>${esc(p.materials)}</p></div></section>`;
    }).join('')}</div>${note?`<p class="note">${esc(note)}</p>`:''}</div>`;
  openView();
}
view.onchange=e=>{
  const i=Number(e.target.dataset.select);if(i!==0&&i!==1)return;
  if(selection[1-i]===e.target.value)selection[1-i]=selection[i];
  selection[i]=e.target.value;tray();compare();
  $('[data-select="'+i+'"]').focus({preventScroll:true});
};
view.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('close' in d)view.close();
  if('screen' in d){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{b.hidden=true}
  }
  if(d.step)step(+d.step);
  if(d.move)move(+d.move);
  if(d.media)detail(active,active.media.find(q=>q.id===d.media));
  if(d.pair){pairKind=d.pair;compare()}
  if('browse' in d){
    const i=Number(d.browse),p=project(selection[i]),count=p.media.filter(a=>a.kind===pairKind).length;
    pairIndices[i]=(pairIndices[i]+Number(d.delta)+count)%count;
    const frame=b.closest('[data-frame]');
    frame.innerHTML=pairFrame(p,i);
    frame.querySelector(`[data-delta="${d.delta}"]`).focus({preventScroll:true});
  }
  if(d.zoom){
    const pic=b.querySelector('img');
    zoom.innerHTML=`<div class="zoom-bar"><span>${esc(pic.alt)}</span><button data-size>두 배 확대</button><button data-detail>네 배 확대</button><button data-close aria-label="확대 닫기">${svg('close')}</button></div><div class="zoom-area"><img draggable="false" src="${pic.src}" alt="${esc(pic.alt)}"></div>`;
    zoom.showModal();
  }
};
// Give desktop users the same way to inspect a floor plan as dragging it on a tablet.
let pan=null,ignoreClick=false;
zoom.onpointerdown=e=>{
  ignoreClick=false;
  const el=e.target.closest('.zoom-area.large');
  if(!el||e.pointerType!=='mouse'||e.button!==0)return;
  pan={el,id:e.pointerId,x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};
  el.setPointerCapture(e.pointerId);
};
zoom.onpointermove=e=>{
  if(!pan||pan.id!==e.pointerId)return;
  const dx=pan.x-e.clientX,dy=pan.y-e.clientY;
  if(!ignoreClick&&Math.hypot(dx,dy)<4)return;
  ignoreClick=true;
  pan.el.scrollTo(pan.left+dx,pan.top+dy);
};
zoom.onpointerup=zoom.onpointercancel=()=>{pan=null};
zoom.onclick=e=>{
  if(ignoreClick&&e.detail>0&&e.target.closest('.zoom-area')){ignoreClick=false;return}
  if(e.target.closest('[data-close]')){zoom.close();return}
  if(!e.target.closest('[data-size],[data-detail],.zoom-area'))return;
  const area=$('.zoom-area');
  const previous=area.classList.contains('closer')?4:area.classList.contains('large')?2:1;
  const factor=e.target.closest('[data-detail]')?4:2;
  const scale=factor===previous?1:factor;
  const rect=area.getBoundingClientRect();
  const clicked=e.target.closest('.zoom-area')&&e.detail>0;
  const x=clicked?e.clientX-rect.left:rect.width/2;
  const y=clicked?e.clientY-rect.top:rect.height/2;
  const left=(area.scrollLeft+x)*scale/previous-rect.width/2;
  const top=(area.scrollTop+y)*scale/previous-rect.height/2;
  area.classList.toggle('large',scale>=2);
  area.classList.toggle('closer',scale===4);
  $('[data-size]').textContent=scale===2?'화면 맞춤':'두 배 확대';
  $('[data-detail]').textContent=scale===4?'화면 맞춤':'네 배 확대';
  area.scrollTo(left,top);
};
view.addEventListener('close',()=>{
  view.replaceChildren();
  if(comparing&&quickPair&&data){selection=[];quickPair=false;tray()}
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
});
zoom.addEventListener('close',()=>{pan=null;ignoreClick=false;zoom.replaceChildren()});
document.onkeydown=e=>{
  if(!view.open||zoom.open)return;
  if(e.target.tagName!=='SELECT'&&['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();
    const n=e.key==='ArrowRight'?1:-1;
    if(!comparing)step(n);
    else{const keys=pairTabs();pairKind=keys[(keys.indexOf(pairKind)+n+keys.length)%keys.length];compare()}
  }
};
let start;
view.addEventListener('touchstart',e=>{
  start=!comparing&&e.touches.length===1&&e.target.closest('.main-pic')?e.touches[0]:null
},{passive:true});
view.addEventListener('touchend',e=>{
  if(!start||e.touches.length)return;
  const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;start=null;
  if(Math.abs(x)>55&&Math.abs(y)<Math.abs(x)*.7)step(x<0?1:-1);
},{passive:true});
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&data)validate()},true);
load().catch(()=>clearRoom('네트워크 연결을 확인해 주세요.'));
