import {foodOffset,foodVolume,beautyOffset,beautyVolume,rentalOffset,rentals,expandOffset,expansion,stayOffset,stays,book,fail,headers,permits} from './meeting.js';
function decode(s) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s);
  const str=atob(s),arr=new Uint8Array(str.length);
  for(let i=0;i<arr.length;i++)arr[i]=str.charCodeAt(i);
  return arr;
}
// Each part is base64 on a 3-byte boundary. Read only the selected segment.
async function portion(db,part,a,b) {
  const start=Math.floor(a/3)*4, length=Math.ceil(b/3)*4-start;
  const data=await db.prepare('SELECT substr(body,?,?) AS s FROM cm_room_book WHERE part=?').bind(start+1,length,part+1).first('s');
  if(!data)throw new Error('Missing part');
  return decode(data).subarray(a%3,a%3+b-a);
}
function byteRange(header,n){
  if(!header)return [0,n-1];
  const m=/^bytes=(\d*)-(\d*)$/.exec(header);
  if(!m||(!m[1]&&!m[2]))return null;
  const start=m[1]?+m[1]:Math.max(0,n-(+m[2]));
  const end=m[1]&&m[2]?Math.min(n-1,+m[2]):n-1;
  return start<=end&&start<n?[start,end]:null;
}
export async function media(req,db,scope,id,internal=false){
  if(!/^[a-z0-9-]{1,54}$/.test(id))return fail(404);
  const head=req.method==='HEAD';
  if(/^(sm-)?u-/.test(id)){
    const small=id.startsWith('sm-'),key=id.replace(/^(sm-)?u-/,'');
    const row=await db.prepare('SELECT '+(small?'thumb':'image')+" AS img FROM cm_room_uploads WHERE id=? AND (?2='all' OR category=?2)").bind(key,scope).first();
    if(!row)return fail(404);
    return new Response(head?null:decode(row.img),{headers:{...headers,'Content-Type':'image/jpeg'}});
  }
  const lodging=/^(?:sm-)?st-/.test(id);
  const more=/^(?:sm-)?ex-/.test(id);
  const rent=/^(?:sm-)?rt-/.test(id);
  const cafe=/^(?:sm-)?fd-/.test(id);
  const salon=/^(?:sm-)?bt-/.test(id);
  const [load,basePart,allowed,filename]=cafe?[foodVolume,foodOffset,['cafe'],'Food-and-Beverage']
    :salon?[beautyVolume,beautyOffset,['salon'],'Beauty']
    :rent?[rentals,rentalOffset,['rental'],'Rental']
    :more?[expansion,expandOffset,['stay','building'],id.slice(3)]
    :lodging?[stays,stayOffset,['stay'],'Stay']
    :[book,0,['study'],'Study-Cafe'];
  if(!allowed.some(category=>permits(scope,category)))return fail(404);
  if(id==='ex-goyoro'&&!internal)return fail(404);
  const volume=await load(db);
  if(!volume)return fail(404);
  const {files,chunk}=volume;
  if(!Object.hasOwn(files,id))return fail(404);
  const [offset,n,ext,category]=files[id],pdf=ext==='pdf';
  if((cafe||salon||rent||more)&&(!allowed.includes(category)||!permits(scope,category)))return fail(404);
  const range=pdf&&req.headers.get('range');
  const bounds=byteRange(range,n);
  if(!bounds)return new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+n}});
  const [from,to]=bounds;
  const out={...headers,'Content-Type':pdf?'application/pdf':'image/'+ext,'Content-Length':String(to-from+1)};
  if(pdf){
    out['Content-Disposition']='inline; filename="COREMOOD-'+filename+'.pdf"';
    out['Accept-Ranges']='bytes';
    if(range)out['Content-Range']='bytes '+from+'-'+to+'/'+n;
  }
  const opts={headers:out,status:range?206:200};
  if(head)return new Response(null,opts);
  let cursor=offset+from;
  const stop=offset+to+1;
  const stream=new ReadableStream({
    async pull(controller){
      const i=Math.floor(cursor/chunk),end=Math.min(stop,(i+1)*chunk);
      const bytes=await portion(db,i+basePart,cursor-i*chunk,end-i*chunk);
      controller.enqueue(bytes);
      cursor=end;
      if(cursor===stop)controller.close();
    }
  });
  return new Response(stream,opts);
}
