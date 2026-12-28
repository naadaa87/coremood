'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kinds={interior:'인테리어',plan:'평면도',iso:'조감도',design:'디자인 · 소재',brand:'브랜딩'};
const statusText=t=>$('#status').textContent=t;
async function api(data){
  const r=await fetch('/api/meeting/admin',{cache:'no-store',credentials:'same-origin',...(data?{method:'POST',headers:{'Content-Type':'application/json','X-CM-Admin':'1'},body:JSON.stringify(data)}:{})});
  if(r.status===401){
    $('#work').hidden=true;$('#work').replaceChildren();
    $('#notice').innerHTML='관리자 로그인 후 운영 메뉴의 미팅 자료실을 선택해 주세요.　<a href="/admin/">관리자 로그인 ↗</a>';
    throw Error('관리자 인증이 필요합니다.');
  }
  if(!r.ok)throw Error(({400:'입력 내용과 이미지 용량을 확인해 주세요.',409:'이미 사용 중인 번호 또는 업종입니다.'})[r.status]||'저장소 연결을 확인하고 다시 시도해 주세요.');
  return r.json();
}
async function refresh(){
  const result=await api();
  if(!result.ready)throw Error('저장소 준비 중입니다.');
  const cats=result.categories;
  const options=Object.keys(cats).map(k=>`<option value="${esc(k)}">${esc(cats[k])}</option>`).join('');
  const category=$('[name=category]'),old=category.value;
  category.innerHTML=options;
  if(old)category.value=old;
  $('[name=scope]').innerHTML=options+'<option value="all">전체 업종</option>';
  $('#codes').innerHTML=result.codes.map(c=>{
    const when=c.expires?new Date(c.expires).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})+(Date.now()>c.expires?' 만료됨':'까지'):'만료 없음';
    return `<li><div>${esc(c.label)}<small>${esc(cats[c.scope]||'전체 업종')}　·　${when}</small></div><button data-revoke="${esc(c.id)}">해지</button></li>`;
  }).join('')||'<li>활성 번호가 없습니다.</li>';
  $('#list').innerHTML=result.uploads.map(v=>`<li><div>${esc(v.title)}<small>${esc(cats[v.category])} · ${kinds[v.kind]}　${esc(v.details)}</small></div><button data-remove="${esc(v.id)}">삭제</button></li>`).join('')||'<li>추가로 등록한 이미지가 없습니다.</li>';
  $('#notice').textContent='미팅 열람과 홈페이지 관리자 로그인은 별개입니다. 고객별로 업종과 만료 시간을 정해 주세요. 시간은 한국 기준입니다.';
  $('#work').hidden=false;
}
function jpeg(img,edge,max){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  for(let pass=0;pass<5;pass++){
    const scale=Math.min(1,edge/Math.max(img.naturalWidth,img.naturalHeight));
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const encoded=canvas.toDataURL('image/jpeg',.9-pass*.06).split(',')[1];
    if(encoded&&encoded.length<max)return encoded;
    edge*=.84;
  }
  throw Error('이미지 용량이 큽니다. 더 작은 이미지로 시도해 주세요.');
}
async function upload(file,meta){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>30*1024*1024)throw Error('30MB 이하의 JPG, PNG, WebP 이미지만 지원합니다.');
  const img=new Image(),url=URL.createObjectURL(file);
  try{
    img.src=url;
    await img.decode();
    await api({...meta,image:jpeg(img,2400,1400000),thumb:jpeg(img,690,160000)});
  }finally{URL.revokeObjectURL(url)}
}
let busy=false;
async function change(work){
  if(busy)return;
  busy=true;
  document.querySelectorAll('button').forEach(b=>b.disabled=true);
  statusText('저장 중입니다.');
  try{const done=await work();await refresh();statusText(done)}
  catch(e){statusText('처리 결과를 확인해 주세요. '+e.message);if(!$('#work').hidden)await refresh().catch(()=>{})}
  finally{document.querySelectorAll('button').forEach(b=>b.disabled=false);busy=false}
}
document.addEventListener('submit',e=>{
  e.preventDefault();
  const f=e.target,meta={...Object.fromEntries(new FormData(f)),action:f.id};
  if(f.id==='issue')meta.hours=Number(meta.hours);
  change(async()=>{
    if(f.id==='upload'){
      const files=Array.from(f.images.files);
      if(files.length>12)throw Error('한 번에 최대 12장까지 올릴 수 있습니다.');
      delete meta.images;
      let sent=0;
      for(const file of files){
        statusText('이미지 등록 중　'+(sent+1)+' / '+files.length);
        try{await upload(file,meta)}catch(error){throw Error(sent+'장 등록 후 중단되었습니다. '+error.message)}
        sent++;
      }
      f.images.value='';return sent+'장 등록했습니다.';
    }
    await api(meta);f.reset();
    return f.id==='issue'?'번호를 발급했습니다.':'업종을 추가했습니다.';
  });
});
document.addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;
  if(!d?.revoke&&!d?.remove)return;
  if(!confirm(d.revoke?'이 번호를 해지하고 열람 권한을 회수할까요?':'선택한 이미지를 자료실에서 삭제할까요?'))return;
  change(async()=>{await api({action:d.revoke?'revoke':'remove',id:d.revoke||d.remove});return d.revoke?'번호를 해지했습니다.':'자료를 삭제했습니다.'});
});
window.addEventListener('pagehide',()=>{$('#work').hidden=true;$('#issue')?.reset()});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
refresh().catch(e=>statusText(e.message));
