// The previous static gallery used long-lived immutable paths. Intercept these
// requests before Pages can serve a cached object, even for a signed-in client.
const retired=/^(?:blue|cloister|column|corner|garden|hanok|oak|paired|pocket|stepped|studyhouse|walnut|white|window|wings)(?:[23]|-(?:[1-5]f-)?(?:iso|plan))?\.webp$/;
export function onRequest(ctx){
  if(!retired.test(ctx.params.file))return ctx.next();
  return new Response(null,{status:410,headers:{
    'Cache-Control':'private, no-store, max-age=0',
    'CDN-Cache-Control':'no-store',
    'X-Robots-Tag':'noindex, noarchive, noimageindex'
  }});
}
