import {enter,lock,ticket,catalog,json,fail} from '../../_lib/meeting.js';
import {media} from '../../_lib/meeting-media.js';
import {checkSession} from '../../_lib/auth.js';
import {manage} from '../../_lib/meeting-admin.js';

export async function onRequest(ctx){
  const {request:req,env:{DB:db}}=ctx;
  const url=new URL(req.url);
  // Never share a production archive with preview/branch hostnames.
  if(!['coremood.kr','www.coremood.kr','localhost','127.0.0.1'].includes(url.hostname))return fail(404);
  const path=url.pathname.slice('/api/meeting/'.length);
  const origin=req.headers.get('Origin');
  if(origin&&origin!==url.origin)return fail(403);
  if(req.headers.get('Sec-Fetch-Site')==='cross-site')return fail(403);
  if(!db)return fail(503);
  const post=req.method==='POST';
  if(post&&(origin!==url.origin||req.headers.get('content-type')?.split(';')[0]!=='application/json'))return fail(403);
  if(post&&Number(req.headers.get('content-length'))>(path==='admin'?1620000:256))return fail(413);
  try{
    if(path==='admin')return await manage(ctx);
    if(path==='enter'&&post)return await enter(req,db);
    if(path==='lock'&&post)return await lock(req,db);
    if(!['GET','HEAD'].includes(req.method))return fail(405);
    const session=await ticket(req,db);
    if(!session)return fail(401);
    if(path==='session')return json({expires:session.expires});
    if(path==='catalog')return await catalog(db,session,await checkSession(ctx));
    if(path==='lodging.pdf'||path==='building.pdf')return await media(req,db,session.scope,'ex-'+path.slice(0,-4));
    if(path==='goyoro.pdf')return await media(req,db,session.scope,'ex-goyoro',await checkSession(ctx));
    if(path==='food.pdf')return await media(req,db,session.scope,'fd-book');
    if(path==='beauty.pdf')return await media(req,db,session.scope,'bt-book');
    if(path==='rental.pdf')return await media(req,db,session.scope,'rt-book');
    if(path==='book.pdf')return await media(req,db,session.scope,'book');
    if(path==='stay.pdf')return await media(req,db,session.scope,'st-book');
    if(path.startsWith('asset/')&&!['book','st-book','rt-book','bt-book','fd-book','ex-lodging','ex-building','ex-goyoro'].includes(path.slice(6)))return await media(req,db,session.scope,path.slice(6));
    return fail(404);
  }catch{
    return fail(503);
  }
}
