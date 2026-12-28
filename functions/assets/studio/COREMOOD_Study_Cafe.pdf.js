// Retire the original public PDF URL at the edge, before static asset lookup.
export function onRequest(){
  return new Response(null,{status:302,headers:{
    'Location':'/meeting',
    'Cache-Control':'private, no-store, max-age=0',
    'CDN-Cache-Control':'no-store',
    'X-Robots-Tag':'noindex, noarchive'
  }});
}
