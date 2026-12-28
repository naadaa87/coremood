'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg=(name,cls='')=>`<svg class="icon ${cls}" aria-hidden="true"><use href="#${name}"/></svg>`;
const gate=$('#gate'), room=$('#room'), form=$('#entryForm'), pin=$('#pin'), message=$('#msg'),
      archive=$('#archive'), view=$('#viewer'), zoom=$('#zoomed');
const api='/api/meeting/';
const src=(item,small=false)=>api+'asset/'+(small?'sm-':'')+encodeURIComponent(item.id);
const kinds={all:'설계안',room:'객실',common:'공용공간',interior:'인테리어',plan:'평면도',iso:'조감도',design:'디자인 · 소재',brand:'브랜딩'};
const groups=['전체 규모','50평 기본형','다양한 단층','다층 매장'];
const english={study:'Study Café',stay:'Stay',rental:'Space Rental',salon:'Hair Salon',cafe:'Food & Beverage',retail:'Retail',office:'Office'};
const drawing=item=>['plan','iso'].includes(item.kind);
const group=p=>!p.code?0:p.levels?3:p.code<='F'?1:2;
const pick=(p,k)=>p.media.find(a=>a.kind===k)||p.media[0];
const paper=page=>`<a class="inline" href="${api}${isStay()?'stay':'book'}.pdf#page=${Number(page)}" target="_blank" rel="noopener">PDF ${Number(page)}쪽 ${svg('out')}</a>`;
const apiCall=(name,data)=>fetch(api+name,{cache:'no-store',credentials:'same-origin',...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})});
let data,category,kind='all',shape=0,selection=[],active,chosen,pairKind='plan',comparing=false,quickPair=false,toastTimer,expiry,requestId=0;
const projects=()=>data.projects.filter(p=>p.category===category);
const isStay=()=>category==='stay';
const schemes=()=>projects().filter(p=>p.code);
const segments=['호텔','모텔','호스텔'];
const orders=[['','기본 순서'],['small','면적 작은 순'],['large','면적 큰 순'],['floors','낮은 층수 순'],['capacity','정원 많은 순']];
let segment='',order='',pairIndices=[0,0];
function resetFilters(){
  selection=[];shape=0;kind='all';segment='';order='';quickPair=false;comparing=false;
}
function filtered(){
  if(!isStay())return projects().filter(p=>!shape||group(p)===shape);
  const list=projects().filter(p=>!segment||segment===p.segment);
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
const building=p=>`${p.segment}　·　${area(p)}　·　${number(p.floors)}층　·　${number(p.rooms)}실`;
const stayIntro=list=>{
  const range=field=>{const values=list.map(p=>p[field]),lo=Math.min(...values),hi=Math.max(...values);return lo===hi?number(lo):number(lo)+'~'+number(hi)};
  return `연면적 ${range('py')}평　·　${range('floors')}층　·　설계안 ${list.length}개`;
};
function stayControls(){
  const list=schemes();
  return `<div class="stay-controls">
    <div class="stay-segments" role="group" aria-label="숙박 유형">
      ${['',...segments].map(s=>`<button data-segment="${s}" aria-pressed="${s===segment}">${s||'전체'} <small>${s?list.filter(p=>p.segment===s).length:list.length}</small></button>`).join('')}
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
  data=result;resetFilters();
  const query=new URLSearchParams(location.search);
  const key=query.get('plan');
  const dest=data.projects.find(p=>p.key===key)?.category||query.get('category');
  category=data.cats.some(([id])=>id===dest)?dest:data.cats[0][0];
  clearTimeout(expiry);
  const left=data.expires-Date.parse(res.headers.get('date')||new Date().toUTCString());
  expiry=setTimeout(()=>clearRoom('열람 시간이 끝났습니다. 다시 입장해 주세요.'),Math.max(1000,Math.min(7200000,left)));
  room.hidden=false;gate.hidden=true;pin.value='';digits();render();
  if(key&&project(key))detail(project(key));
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
  else if(isStay())label=kind==='all'?building(p):`${p.title}　·　${p.segment}　·　${area(p)}`;
  else label=kind==='all'?`${p.type}　·　${p.py.toFixed(1)}평　·　${p.seats}`:`${p.title}　·　${p.py.toFixed(1)}평`;
  return `<article class="tile"><button class="art ${drawing(m)?'drawing':''}" data-open="${esc(m.id)}" aria-label="${esc(p.title+' '+m.caption)} 크게 보기">
    <img src="${src(m,true)}" loading="lazy" decoding="async" alt="${esc(m.caption)}">
    ${p.code?`<span class="index">${esc(p.code)}</span>`:''}</button>
    <div class="caption"><button data-open="${esc(m.id)}">${esc(title)}${isStay()&&kind==='all'&&p.code?`<small>${esc(p.type)}</small>`:''}</button>
    ${p.code?`<button class="pick" aria-label="${esc(p.title)} 비교에 추가" data-pick="${esc(p.key)}" aria-pressed="${selection.includes(p.key)}">비교</button>`:''}</div>
    <p>${esc(label)}</p></article>`;
}
function render(){
  const study=category==='study',cats=data.cats,name=cats.find(([v])=>v===category)[1];
  const list=projects(),plans=schemes(),num=plans.length,stay=isStay()&&num>0;
  const withBook=study||(stay&&plans.some(p=>p.page));
  const visible=items(kind),tabs=Object.keys(kinds).filter(k=>items(k).length);
  const more=(study||stay)&&list.length>num?` · 추가 자료 ${list.length-num}건`:'';
  const intro=study?`18평부터 150평까지　·　설계안 ${num}개`:stay?stayIntro(plans):list.length?'프로젝트 '+list.length+'개':'';
  archive.classList.toggle('lodging',stay);
  archive.innerHTML=`<div class="heading"><div>
    <span class="eyebrow">Project archive　/　${String(cats.findIndex(c=>c[0]===category)+1).padStart(2,'0')}</span>
    <h1>${esc(name)}${Object.hasOwn(english,category)?`<em>${english[category]}</em>`:''}</h1>
    <p>${intro}${more}</p>
    </div><div class="row">
    ${withBook?`<a class="line-btn" href="${api}${stay?'stay':'book'}.pdf" target="_blank" rel="noopener">${stay?'숙박 PDF':'PDF 48쪽'} ${svg('out')}</a>`:''}
    ${num>1?`<button class="solid" data-compare>${svg('compare')} 두 안 비교</button>`:''}
    ${cats.length>1?`<label class="category"><span>업종</span><select id="cat" aria-label="업종 선택">${opts(cats,category)}</select></label>`:''}
    </div></div>
    ${stay?stayControls():''}
    ${list.length?`<div class="toolbar"><div class="filters ${stay&&tabs.length===5?'five':''}">${tabs.map(k=>`<button data-kind="${k}" aria-pressed="${k===kind}">${k==='all'&&!study&&!stay?'프로젝트':kinds[k]}<sup>${items(k).length}</sup></button>`).join('')}</div>
    ${study?`<select id="shape" aria-label="평수와 공간 구조" ${['design','brand'].includes(kind)&&!shape?'hidden':''}>${opts(groups.map((t,i)=>[i,t]),shape)}</select>`:''}</div>
    <section class="gallery" aria-label="${kinds[kind]}">${visible.map(([p,m])=>card(p,m)).join('')}</section>`:`<div class="empty"><h2>아직 등록된 자료가 없습니다.</h2><p>${cats.length>1?'상단에서 다른 업종을 선택해 주세요.':'미팅 담당자에게 자료 등록을 요청해 주세요.'}</p></div>`}
    <div class="tray" hidden></div>`;
  const chosenTab=$('.filters [aria-pressed=true]');
  if(chosenTab)$('.filters').scrollLeft=Math.max(0,chosenTab.offsetLeft-$('.filters').offsetLeft-90);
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
  if(id==='cat'){
    category=value;resetFilters();
    history.replaceState(null,'',category==='stay'?'/meeting?category=stay':'/meeting');
  }
  if(id==='shape'){shape=+value;if(!items(kind).length)kind='all'}
  if(id==='order')order=value;
  render();
  if(id==='order')$('#order')?.focus({preventScroll:true});
};
archive.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if('segment' in d){
    segment=d.segment;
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
    const pref=filtered().filter(p=>p.code).map(p=>p.key);
    if(!isStay()&&!shape&&pref.includes('blue'))pref.splice(1,0,'blue');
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
  if(!isStay())return [['계획 면적',p.py.toFixed(1)+'평 · '+p.area+'㎡'],['개별 이용석',p.seats],['별도 예약실',p.rooms],['좌석 구성',p.layout],['마감',p.materials]];
  return [
    ['유형',p.segment+' · '+p.type],
    ['계획 연면적',area(p)+' · '+number(p.area)+'㎡'],
    ['층수와 층당 면적',number(p.floors)+'층 · 층당 '+number(p.floorArea)+'㎡'],
    ['객실과 정원',capacity(p)],
    ['객실 구성',p.layout],
    ['마감',p.materials],
  ];
}
function detail(p,m=p.media[0]){
  comparing=false;active=p;chosen=m;
  const title=esc(p.title);
  const sequence=kind!=='all'&&kind===m.kind?items(kind).map(([,item])=>item):p.media;
  const position=sequence.findIndex(item=>item.id===m.id)+1;
  const info=specifications(p);
  const levels=isStay()?'':p.levels?.map(l=>`<button class="floor" data-media="${esc(p.media.find(a=>a.kind==='plan'&&a.caption.startsWith(l.floor))?.id)}"><b>${esc(l.floor)}</b> ${esc(l.title)} · ${esc(l.seats)}석 ${svg('out')}</button>`).join('')||'';
  const list=filtered();
  view.innerHTML=header(`${p.code?'PLAN '+esc(p.code)+'　 /　':''}${title}`,p.page?paper(p.page):'')+`<div class="single">
    <div class="stage"><button class="main-pic" data-zoom="${esc(m.id)}" aria-label="이미지 확대"><img src="${src(m)}" alt="${esc(m.caption)}"><span>${svg('zoom')}</span></button>
    <div class="pic-controls">
      <button aria-label="이전 이미지" data-step="-1">${svg('arrow','back')}</button>
      <span>${esc(p.code||p.extra?m.caption:kinds[m.kind])} <small>${position} / ${sequence.length}</small></span>
      <button aria-label="다음 이미지" data-step="1">${svg('arrow')}</button>
    </div>
    <div class="strip">${p.media.map(a=>`<button data-media="${esc(a.id)}" aria-pressed="${a===m}"><img src="${src(a,true)}" alt=""><span>${esc(a.caption)}</span></button>`).join('')}</div></div>
    <aside>${p.eng?`<div class="eng">${esc(p.eng)}</div>`:''}<h2>${title}</h2><p class="copy">${esc(p.code||p.extra?p.summary:m.caption===p.title?'':m.caption)}</p>
      <dl class="facts">${info.map(([n,t])=>`<div><dt>${n}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>
      ${levels}
      ${p.operation?`<div class="operations"><strong>운영 포인트</strong><p>${esc(p.operation)}</p></div>`:''}
      ${!p.extra&&list.length>1?`<div class="other"><button data-move="-1">${svg('arrow','back')} 이전 안</button><button data-move="1">다음 안 ${svg('arrow')}</button></div>`:''}
    </aside></div>`;
  openView();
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
const pairTabs=()=>isStay()?['room','common','plan','iso']:['interior','plan','iso'];
function pairFrame(p,i){
  const matches=p.media.filter(a=>a.kind===pairKind);
  const m=matches[pairIndices[i]]||p.media[0];
  const multiple=isStay()&&matches.length>1;
  return `<button class="main-pic" data-zoom="${esc(m.id)}" aria-label="${esc(p.title)} 이미지 확대"><img src="${src(m)}" alt="${esc(p.title+' '+m.caption)}"><span>${svg('zoom')}</span></button>
    ${isStay()?`<div class="pair-caption">${multiple?`<button aria-label="${i+1}번째 안 이전 이미지" data-browse="${i}" data-delta="-1">${svg('arrow','back')}</button>`:''}
      <span>${esc(m.caption)}${multiple?` <small>${pairIndices[i]+1} / ${matches.length}</small>`:''}</span>
      ${multiple?`<button aria-label="${i+1}번째 안 다음 이미지" data-browse="${i}" data-delta="1">${svg('arrow')}</button>`:''}
    </div>`:''}`;
}
function compare(){
  comparing=true;
  pairIndices=[0,0];
  const list=schemes().map(p=>[p.key,p.code+'　'+p.title+(isStay()?' · '+p.segment:'')]);
  const tabs=pairTabs().map(k=>`<button data-pair="${k}" aria-pressed="${pairKind===k}">${kinds[k]}</button>`).join('');
  view.innerHTML=header('두 안 비교')+`<div class="pair ${isStay()?'stay-pair':''}"><div class="compare-actions">${tabs}</div>
    <div class="duo">${selection.map((key,i)=>{
      const p=project(key);
      return `<section><select aria-label="${i+1}번째 설계안" data-select="${i}">${opts(list,key)}</select>
        <div data-frame="${i}">${pairFrame(p,i)}</div>
        <div class="pair-info">${isStay()?`<h3>${esc(building(p))}　·　${number(p.capacity)}명</h3><p>${esc(p.type)} · ${esc(p.layout)}</p>`:
          `<h3>${p.py.toFixed(1)}평　·　${esc(p.seats)}　·　예약실 ${esc(p.rooms)}</h3><p>${esc(p.layout)}</p>`}
          <p>${esc(p.materials)}</p></div></section>`;
    }).join('')}</div>${isStay()?'':`<p class="note">개별 이용석 수에 예약실 정원은 포함하지 않았습니다.</p>`}</div>`;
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
