// Separate from inquiries and administrator authentication. No phone number is collected.
export const schema = [
  'CREATE TABLE IF NOT EXISTS cm_room_book (part INTEGER PRIMARY KEY, body TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS cm_room_settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS cm_room_codes (id TEXT PRIMARY KEY, label TEXT NOT NULL, tag TEXT UNIQUE NOT NULL, scope TEXT NOT NULL, expires INTEGER NOT NULL, created INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS cm_room_tickets (digest TEXT PRIMARY KEY, code TEXT NOT NULL, expires INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS cm_room_throttle (id TEXT PRIMARY KEY, attempts INTEGER NOT NULL, until_ms INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS cm_room_uploads (id TEXT PRIMARY KEY, category TEXT NOT NULL, title TEXT NOT NULL, kind TEXT NOT NULL, details TEXT NOT NULL, created INTEGER NOT NULL, thumb TEXT NOT NULL, image TEXT NOT NULL)'
];
export const init = db => db.batch(schema.map(sql => db.prepare(sql)));
const encoder = new TextEncoder();
const hex = buffer => Array.from(new Uint8Array(buffer), b => b.toString(16).padStart(2,'0')).join('');
export const digest = async data => hex(await crypto.subtle.digest('SHA-256',typeof data==='string'?encoder.encode(data):data));
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export async function pinTag(pepper,value) {
  const key=await crypto.subtle.importKey('raw',encoder.encode(pepper),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,encoder.encode('room:pin:'+value)));
}

export const headers = {
  'Cache-Control':'private, no-store, max-age=0',
  'CDN-Cache-Control':'no-store',
  'X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex, nofollow, noarchive, noimageindex',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Referrer-Policy':'no-referrer',
  'X-Frame-Options':'SAMEORIGIN'
};
export const json = (data, status=200, extra={}) =>
  Response.json(data, {status,headers:{...headers,...extra}});
export const fail = status => json({ok:false},status);
const cookie = '__Host-cm_meeting';
const ttl = 2*60*60*1000;
const readToken = req => (req.headers.get('cookie')||'').split(/;\s*/).find(c=>c.startsWith(cookie+'='))?.slice(cookie.length+1);
const ticketHeader = (value,seconds) => ({'Set-Cookie':cookie+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+seconds});

export async function ticket(req, db) {
  const value=readToken(req);
  if(!/^[a-f0-9]{64}$/.test(value||''))return null;
  return db.prepare(`SELECT c.scope,t.expires FROM cm_room_tickets t JOIN cm_room_codes c ON c.id=t.code
    WHERE t.digest=?1 AND t.expires>?2 AND (c.expires=0 OR c.expires>?2)`).bind(await digest(value),Date.now()).first();
}
export async function lock(req, db) {
  const value=readToken(req);
  if(value) await db.prepare('DELETE FROM cm_room_tickets WHERE digest=?').bind(await digest(value)).run();
  return json({ok:true},200,ticketHeader('',0));
}
export const setting = (db,k) => db.prepare('SELECT v FROM cm_room_settings WHERE k=?').bind(k).first('v');

// Reserve attempts atomically before testing the code. No plaintext IP, PIN or token in the tables.
export async function enter(req, db) {
  const value=(await req.json().catch(()=>null))?.pin;
  if(typeof value!=='string'||!/^\d{4}$/.test(value))return fail(400);
  const pepper=await setting(db,'pepper');
  if(!pepper)return fail(503);
  const address=req.headers.get('cf-connecting-ip')||'local';
  const bucket=await digest(pepper+'|room|'+address),now=Date.now();
  const reserve = (id,max) => db.prepare(`INSERT INTO cm_room_throttle(id,attempts,until_ms) VALUES (?1,1,?2)
    ON CONFLICT(id) DO UPDATE SET
    attempts=CASE WHEN until_ms<=?3 THEN 1 ELSE attempts+1 END,
    until_ms=CASE WHEN until_ms<=?3 THEN ?2 ELSE until_ms END
    WHERE attempts<?4 OR until_ms<=?3 RETURNING attempts,until_ms`).bind(id,now+900000,now,max).first();
  const limited=()=>json({ok:false},429,{'Retry-After':'900'});
  if(!await reserve(bucket,5)||!await reserve('total',80))return limited();
  const code=await db.prepare('SELECT id,expires FROM cm_room_codes WHERE tag=? AND (expires=0 OR expires>?)')
    .bind(await pinTag(pepper,value),now).first();
  if(!code){await new Promise(resolve=>setTimeout(resolve,300));return fail(401)}
  const token=random(),expires=Math.min(now+ttl,code.expires||Infinity);
  const old=readToken(req);
  await db.batch([
    db.prepare('DELETE FROM cm_room_tickets WHERE expires<=? OR digest=?').bind(now,old?await digest(old):''),
    db.prepare('INSERT INTO cm_room_tickets VALUES(?,?,?)').bind(await digest(token),code.id,expires),
    db.prepare('DELETE FROM cm_room_throttle WHERE until_ms<=? OR id=?').bind(now,bucket),
    db.prepare("UPDATE cm_room_throttle SET attempts=max(attempts-1,0) WHERE id='total'")
  ]);
  return json({ok:true,expires},200,ticketHeader(token,Math.ceil((expires-now)/1000)));
}

export const standard = {study:'스터디카페',stay:'숙박',building:'건물 전체',rental:'공간대여',salon:'미용실·뷰티',cafe:'카페·식음료',retail:'매장 · 쇼룸',office:'오피스'};
export const categories = async db => ({...standard,...Object.fromEntries((await db.prepare("SELECT k,v FROM cm_room_settings WHERE k LIKE 'cat-%' ORDER BY rowid").all()).results.map(r=>[r.k,r.v]))});
export const kinds=['interior','plan','iso','design','brand'];
export const permits = (scope,category) => scope==='all'||scope===category;
export const book = async db => JSON.parse(await db.prepare('SELECT body FROM cm_room_book WHERE part=0').first('body'));
// The second volume is kept in a disjoint numeric range. A single marker
// publishes it only after the entire checksummed transfer has finished.
export const stayOffset=1000;
export const stays=async db=>JSON.parse(await db.prepare('SELECT body FROM cm_room_book WHERE part=? AND EXISTS (SELECT 1 FROM cm_room_settings WHERE k=? AND v=?)').bind(stayOffset,'stay-published','1').first('body')||'null');
export const expandOffset=2000;
export const expansion=async db=>JSON.parse(await db.prepare('SELECT body FROM cm_room_book WHERE part=? AND EXISTS (SELECT 1 FROM cm_room_settings WHERE k=? AND v=?)').bind(expandOffset,'expand-published','1').first('body')||'null');
export const rentalOffset=3000;
export const rentals=async db=>JSON.parse(await db.prepare('SELECT body FROM cm_room_book WHERE part=? AND EXISTS (SELECT 1 FROM cm_room_settings WHERE k=? AND v=?)').bind(rentalOffset,'rental-published','1').first('body')||'null');
export const beautyOffset=4000;
export const beautyVolume=async db=>JSON.parse(await db.prepare('SELECT body FROM cm_room_book WHERE part=? AND EXISTS (SELECT 1 FROM cm_room_settings WHERE k=? AND v=?)').bind(beautyOffset,'beauty-published','1').first('body')||'null');
export const foodOffset=5000;
export const foodVolume=async db=>JSON.parse(await db.prepare('SELECT body FROM cm_room_book WHERE part=? AND EXISTS (SELECT 1 FROM cm_room_settings WHERE k=? AND v=?)').bind(foodOffset,'food-published','1').first('body')||'null');
export async function catalog(db,session,internal=false){
  const {scope,expires}=session;
  const cats=Object.entries(await categories(db)).filter(([id])=>permits(scope,id));
  const study=permits(scope,'study');
  const {projects,extra}=study?await book(db):{projects:[],extra:[]};
  if(permits(scope,'stay')){
    const records=await stays(db);
    if(records)projects.push(...records.projects);
  }
  let goyoro=false;
  if(permits(scope,'stay')||permits(scope,'building')){
    const addition=await expansion(db);
    if(addition){
      projects.unshift(...addition.projects.filter(p=>permits(scope,p.category)));
      goyoro=internal&&permits(scope,'stay')&&Object.hasOwn(addition.files,'ex-goyoro');
    }
  }
  if(permits(scope,'rental')){
    const rental=await rentals(db);
    if(rental)projects.push(...rental.projects.filter(p=>p.category==='rental'));
  }
  if(permits(scope,'salon')){
    const beauty=await beautyVolume(db);
    if(beauty)projects.push(...beauty.projects.filter(p=>p.category==='salon'));
  }
  if(permits(scope,'cafe')){
    const food=await foodVolume(db);
    if(food)projects.push(...food.projects.filter(p=>p.category==='cafe'));
  }
  const items=await db.prepare("SELECT id,title,category,kind,details FROM cm_room_uploads WHERE ?1='all' OR category=?1 ORDER BY created DESC").bind(scope).all();
  const groups=new Map();
  for(const a of items.results){
    const key=a.category+':'+a.title;
    if(!groups.has(key)) groups.set(key,{category:a.category,key:'u-'+a.id,title:a.title,summary:a.details,media:[]});
    groups.get(key).media.push({id:'u-'+a.id,kind:a.kind,caption:a.details||a.title});
  }
  return json({projects:[...projects,...groups.values()],extra,cats,study,goyoro,expires});
}
