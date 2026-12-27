
'use strict';
// Static public documents and the interactive pages use the same render functions.
// Source data comes from the existing admin build. No runtime fetch is needed for initial content.
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {refreshLegacy}=require('./masthead.cjs');
const editorial=require('./studio-content.json');
const root=path.join(__dirname,'..');
const file=f=>path.join(root,f);
const read=f=>fs.readFileSync(file(f),'utf8');
const nameFor=url=>(url==='/'?'index':url.slice(1))+'.html';
const asset='assets/studio/';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const areaPaths=['','journal','journal/topic','journal/category','area','style','industries'];
const safeText=x=>String(x??'').replace(/[<>"']/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function prepareData(ctx,CM) {
 const cases=CM.liveCases(ctx).map(c=>({
   ...c,key:c.key||c.slug,eng:editorial.caseNames[c.key]||c.biz,genre:'시공 사례',
   cover:c.after||c.gallery?.[0]?.src,scope:c.scope||[],
   story:[0,1].map(i=>Array.isArray(c.story?.[i])?c.story[i]:[c.story?.[i]||'']),
   gallery:(c.gallery||[]).filter(p=>p.src)
 }));
 for(const c of cases) {
   if(!c.gallery.some(g=>g.kind==='after'))c.gallery.unshift({src:c.after||c.cover,kind:'after',alt:c.title+' 시공 후'});
   if(!c.gallery.some(g=>g.kind==='before')&&c.before)c.gallery.push({src:c.before,kind:'before',alt:c.title+' 시공 전'});
 }
 const archive={families:ctx.archive.families,items:ctx.archive.items.map(a=>({...a,title:a.tone,genre:'스타일 자료',cover:a.photos[0].src}))};
 const posts=JSON.parse(read('data/posts.json')).posts.map(a=>({
  slug:a.slug,title:a.title,category:CM.CATS[a.category]?.name||a.category,date:a.date.slice(0,10).replace(/-/g,'.'),cover:a.cover,coverAlt:a.coverAlt
 }));
 const features=editorial.storyOrder.map(slug=>posts.find(p=>p.slug===slug)||null);
 const DB={cases,archive,features,articles:posts.slice(0,3)};
 const brands=editorial.brandWork.map(b=>({...b,cover:brandAsset(b.cover),gallery:b.gallery.map(g=>({...g,src:brandAsset(g.src)}))}));
 // Keep imported text literal even in template interpolations. JSON strings never become JS source in the build.
 function brandAsset(src){return src.startsWith("brand/")?'/assets/studio/'+src:'/'+src}
 const protect=(_,v)=>typeof v==='string'?safeText(v):v;
 return 'const DB='+JSON.stringify(DB,protect)+';\nconst logoImage='+JSON.stringify(editorial.logoImage)+';\nconst newStudies='+JSON.stringify(editorial.newStudies)+',brandWork='+JSON.stringify(brands)+';\n'
}
function renderContext(data,app){
 const elements={};
 function get(k){return elements[k]??={innerHTML:'',querySelector:get,classList:{toggle(){}},style:{}}}
 const doc={body:{dataset:{route:''},classList:{toggle(){}}},addEventListener(){},getElementById(){},querySelector:get,querySelectorAll(){return []}};
 const env=vm.createContext({document:doc,window:{addEventListener(){}},location:{search:'',hash:''},URLSearchParams,scrollY:0,innerHeight:900});
 vm.runInContext(data,env);
 vm.runInContext(app,env);
 const manifest=vm.runInContext('({studies,directions,services,offerings,brandWork,archive:DB.archive.items,cases:DB.cases})',env);
 return {manifest,render(route){
  doc.body.dataset.route=route;
  vm.runInContext('render()',env);
  const active=['work','style','lab'].includes(route.split('/')[0])?'projects':route.split('/')[0];
  return {header:get('#header').innerHTML.replace('data-nav="'+active+'"','data-nav="'+active+'" aria-current="page"'),
   main:get('main').innerHTML,footer:get('footer').innerHTML,menu:get('#menu').innerHTML};
 }};
}
module.exports=function buildStudio({ctx,CM,write,hash,pageMeta,today}){
 const data=prepareData(ctx,CM);
 write(asset+'data.js',data);
 const app=read(asset+'app.js');
 const {render,manifest:m}=renderContext(data,app);
 const {studies,directions,brandWork,services,offerings,archive,cases}=m;
 const extras=[],routes=new Map();
 const ver=f=>hash(read(f));
 const version=(name)=>'/'+asset+name+'?v='+ver(asset+name);
 const favicon=html=>html.replace(/(href="\/(?:favicon\.ico|favicon\.svg|assets\/icons\/icon-180\.png|site\.webmanifest))(?:\?v=[^"]+)?"/g,'$1?v=cm2"').replace('name="theme-color" content="#F6F3EE"','name="theme-color" content="#fcfbf8"');
 const legacyStyle='<link rel="stylesheet" href="'+version('legacy.css')+'">';
 const shellStyles=['style.css','studio.css','live.css','contact.css'].map(n=>'<link rel="stylesheet" href="'+version(n)+'">').join('\n');
 const common='<link rel="stylesheet" href="/assets/fonts/studio-pretendard.css?v=cm2">\n'+shellStyles;
 const script=n=>'<script defer src="'+version(n)+'"></script>';
 const scripts=script('data.js')+'\n'+script('app.js')+'\n<script defer src="/assets/js/main.js?v='+ver('assets/js/main.js')+'"></script>';
 const primary={index:'',about:'studio',portfolio:'projects',services:'services',contact:'contact',estimate:'estimate'};
 for(const [k,route] of Object.entries(primary))routes.set(pageMeta[k].file,{route,key:k});
 for(const c of cases)routes.set('projects/'+c.slug+'.html',{route:'work/'+c.key,key:'portfolio'});
 function add(url,route,key,title,description,image){
  const info={url,route,key,title,description,image};
  extras.push(info);
  routes.set(nameFor(url),info)
 }
 add('/branding','brands','branding','브랜딩과 오픈 마케팅','쏘플파티룸, 플레이션, 메가스팟, 레스텔의 브랜딩과 마케팅 사례를 통해 이름과 공간, 예약 채널을 연결하는 방법을 소개합니다.',brandWork[0].cover);
 for(const b of brandWork)add('/brands/'+b.key,'brands/'+b.key,'branding',b.title+' · '+b.theme,b.summary,b.cover);
 add('/lab','lab','portfolio','스터디카페 설계 비교','열다섯 개의 가상 점포 설계안을 둘씩 비교합니다. 전용 면적, 개별 좌석과 예약실 수, 투시도와 평면도, 층별 조감도를 확인하세요.',studies[0].cover);
 add('/style-archive','projects/archive','portfolio','스타일 아카이브','색과 소재, 공간 유형에 따라 분류한 코어무드 인테리어 레퍼런스입니다.',archive[0]?.cover);
 for(const a of archive)add('/references/'+a.key,'style/'+a.key,'portfolio',a.tone+' · '+a.space+' '+a.no,a.note,a.cover);
 for(const c of [...directions,...studies])add('/concepts/'+c.key,'work/'+c.key,'portfolio',c.title+' · '+c.biz+' 디자인 시안',c.summary,c.cover);
 offerings.forEach(([slug,,,,,,,,,image],i)=>add('/service/'+slug,'services/'+slug,'services',services[i][1],services[i][2],image));
 const collection={url:'/collection',title:'디자인 자료실',description:'김준형 실장의 국내외 디자인 경력과 공간 스타일링, 가구, 설계 제안을 소개합니다.'};
 extras.push(collection);
 const collectionHtml=CM.injectPartials(read('collection.html'),'portfolio',{posts:ctx.posts,cases:ctx.cases,archive:ctx.archive,pageMeta:{name:collection.title,title:collection.title+' | 코어무드',description:collection.description,path:collection.url}});
 write('collection.html',collectionHtml);
 for(const dir of areaPaths){
  for(const n of fs.readdirSync(file(dir))){
   const rel=(dir?dir+'/':'')+n;
   if(!n.endsWith('.html')||routes.has(rel))continue;
   const old=read(rel);
   const html=refreshLegacy(old).replace(/<link rel="stylesheet" href="\/assets\/studio\/legacy\.css[^"]*">\n?/g,'').replace('</head>',legacyStyle+'\n</head>');
   write(rel,favicon(html));
  }
 }
 for(const [rel,info] of routes){
  const {route,key,url,title,description,image}=info;
  let head;
  if(url){
   const o={title:title+' | 코어무드 COREMOOD',description,path:url,image};
   o.ld=[{'@context':'https://schema.org','@type':'WebPage',url:'https://coremood.kr'+url,name:o.title,description,'inLanguage':'ko-KR',isPartOf:{'@id':'https://coremood.kr/#site'}}];
   head=CM.headTag(o)
  }else{
   const base=read(rel);
   head=base.slice(0,base.indexOf('</head>')+7);
  }
  head=favicon(head).replace(/<link rel="stylesheet" href="\/assets\/css\/main\.css[^"]*">/,common);
  if(route==='')head=head.replace('</head>','<link rel="preload" as="image" href="/assets/studio/images/still.webp" fetchpriority="high">\n<link rel="preload" as="font" type="font/ttf" href="/assets/studio/fonts/garamond-Regular.ttf" crossorigin>\n</head>');
  const dom=render(route);
  write(rel,head.trim()+`
<body data-page="${key}" data-route="${esc(route)}"${route===''?' class="on-cover"':''}>
<a class="skip" href="#main">본문으로 건너뛰기</a>
<div class="notice" data-notice hidden></div>
<header id="header" class="hdr${route===''?' glass':''}">${dom.header}</header>
<main id="main" tabindex="-1">${dom.main}</main>
<footer class="ftr">${dom.footer}</footer>
<dialog id="menu" class="mnav" aria-label="전체 메뉴">${dom.menu}</dialog>
<dialog id="lightbox" aria-label="이미지 확대"></dialog>
<dialog id="brief" aria-label="상담 내용 확인"></dialog>
${scripts}
</body>
</html>
`);
 }
 const index=JSON.parse(read('data/search.json'));
 for(const x of extras)index.items.push({t:'page',u:x.url,h:x.title,d:x.description,k:x.title+' '+x.description});
 write('data/search.json',JSON.stringify(index)+'\n');
 const urls=extras.map(x=>'  <url><loc>https://coremood.kr'+x.url+'</loc></url>').join('\n');
 write('sitemap.xml',read('sitemap.xml').replace('</urlset>',urls+'\n</urlset>'));
 const output=extras.map(x=>'- ['+x.title+'](https://coremood.kr'+x.url+')').join('\n');
 for(const n of ['llms.txt','llms-full.txt'])write(n,read(n)+'\n## 디자인 · 브랜드 포트폴리오\n\n'+output+'\n');
 console.log('스튜디오 공개 페이지 · '+routes.size+'개 · 추가 경로 '+extras.length+'개');
};

