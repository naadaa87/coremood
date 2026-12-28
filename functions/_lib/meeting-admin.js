import {categories,fail,json,kinds,pinTag,setting} from './meeting.js';
import {requireAdmin,clip} from './util.js';

async function dashboard(db){
  const codes=(await db.prepare('SELECT id,label,scope,expires,created FROM cm_room_codes ORDER BY created DESC').all()).results;
  const uploads=(await db.prepare('SELECT id,title,kind,details,category FROM cm_room_uploads ORDER BY created DESC').all()).results;
  return json({codes,uploads,categories:await categories(db),ready:!!await setting(db,'loaded')});
}
const jpg=(s,max)=>typeof s==='string'&&s.length<=max&&s.startsWith('/9j/')&&s.length%4===0&&!/[^a-zA-Z0-9+/=]/.test(s)&&atob(s.slice(-8)).endsWith('\xff\xd9');
export async function manage(ctx){
  const admin=await requireAdmin(ctx);
  if(!admin.ok)return fail(401);
  const db=ctx.env.DB,req=ctx.request;
  if(req.method==='GET')return dashboard(db);
  if(req.method!=='POST')return fail(405);
  const b=await req.json().catch(()=>null);
  if(!b||typeof b.action!=='string')return fail(400);
  const cats=await categories(db);
  const has=id=>typeof id==='string'&&Object.hasOwn(cats,id);
  const label=clip(b.label,50).trim();
  switch(b.action){
    case 'issue': {
      if(!label||typeof b.pin!=='string'||!/^\d{4}$/.test(b.pin)||(!has(b.scope)&&b.scope!=='all')||![0,1,6,24,72,168,720].includes(b.hours))return fail(400);
      const secret=await setting(db,'pepper');
      if(!secret)return fail(503);
      const tag=await pinTag(secret,b.pin),now=Date.now();
      await db.prepare('DELETE FROM cm_room_codes WHERE expires>0 AND expires<=?').bind(now).run();
      const result=await db.prepare('INSERT OR IGNORE INTO cm_room_codes VALUES (?,?,?,?,?,?)')
        .bind(crypto.randomUUID(),label,tag,b.scope,b.hours?now+b.hours*3600000:0,now).run();
      if(!result.meta.changes)return fail(409);
      break;
    }
    case 'revoke':
      if(typeof b.id!=='string')return fail(400);
      await db.batch([db.prepare('DELETE FROM cm_room_codes WHERE id=?').bind(b.id),db.prepare('DELETE FROM cm_room_tickets WHERE code=?').bind(b.id)]);
      break;
    case 'category':
      if(!label||label.length>22)return fail(400);
      if(Object.values(cats).includes(label))return fail(409);
      await db.prepare('INSERT INTO cm_room_settings VALUES (?,?)').bind('cat-'+crypto.randomUUID(),label).run();
      break;
    case 'upload': {
      if(!has(b.category)||!label||!kinds.includes(b.kind)||!jpg(b.image,1410000)||!jpg(b.thumb,170000))return fail(400);
      await db.prepare('INSERT INTO cm_room_uploads VALUES (?,?,?,?,?,?,?,?)')
        .bind(crypto.randomUUID(),b.category,label,b.kind,clip(b.details,220),Date.now(),b.thumb,b.image).run();
      break;
    }
    case 'remove':
      if(typeof b.id!=='string')return fail(400);
      await db.prepare('DELETE FROM cm_room_uploads WHERE id=?').bind(b.id).run();
      break;
    default:return fail(400);
  }
  return json({ok:true});
}
