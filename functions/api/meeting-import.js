// One-time data migration: only the exact checksummed package is accepted.
// No reads, no arbitrary writes, no secret or private media in the repository.
// Remove this file once the import is confirmed.
import { digest, random, init, pinTag } from '../_lib/meeting.js';
const expected = ["7ccb54d26f979c73bcae69a0f369fd568f2c78a967d1d0a176431167ae626560","39b1e9b4fbf9175549aa8104d911f7a1514fddffcc7d1e233ea19e15318e4ef9","e213beb62d96d659993370d77e5d99125e4daaba01e7266c46718c9d584ccee1","ff2dbb4e34e0b811dba2fa66048e9f10cfb25bd622e9bf8fbcefc2d0991fdc2f","3e0d3e7780018fd63020533384a7301432a997a393ee87bb38d54c8389a0ad86","44d8d6b8cba981a3ad0d05d3d1fa101aeeb8c7ff1862310778ebe2a0245c3a48","a900618195478c1c3d188a1285f827daf27e2436c82bf1cb91714ad938734f4a","c4aa3cf287c9b49684950b488563a588556750a755b429b7280415bba2d847ff","c1e7a2e2e7af86c4eeb1e9f01878504b100b67df895218ec8793243315c59110","d0d219ed5ab8aeceee6a4e1b6aea15835da278077de69c7a383c66ec3e03ad6d","623997eb5600dd2ec87cb39438252619cb3ad7572070a8ea476871deba7dc044","bcf4d9cdecdd169e2e1303595da5803b6878c833229b87094d478b4224a5b641","8c59fda3b2e1d3443c941bfc5c30450c84b7ba48d97f59b31abf59182c9a2785","c0553ddedb87680f7c4cdd80619a2fb0ccc08a4ed5586d37fe8b540e70f857fa","91c3d46e91105aafbca4fd96c3119647110121274dc0fa5ade0d0a9e6b4cbbe1","30d47efeb6a09b992c50c5dcc0ab651e62cf750898700e6800684bd64879ce58","1e779d173f54a9cc0b215619610a8570d4dc14ed3e9c2add972b884641d50e31","fa3f8a86b5d2906354e1952c07640393532e92e51eb3e095d64536b788a5649d","4e10e9a2d4d770118bc0e22c18bbaeafd70613e5aad63197defdda085aeb1397","0a650f72bae567e5a42c783fa58c8ce4d930218e2674f2f0c245d8248783df9d","a10a41614201b17678d7682ff881279b033b2741e4e39c560ca6bc4bf22d3610","c1de67dd87d959ca00f8a274ec31b8113074d245488a6457d3b039115294c231","f93d62e3959afef45a00aec7633e1af807b26a74a441d17db70ceb56c8645f27","f2ae22d05bdf4d25dd2347e9ec92cca35864be0621bafbc7203054baa388a14d","15026ba5df73fc37f57704d082cef107a00547d8cd03b2255c989850d51c73b6","e073610d4f69f64874743b65c47429e67c99856f35f96efaf2b6f3f241fb7550","7f54236291c811d9b658e2a5afa008a71e0939fee2dd0a4b1d1680d0987deea1","c484b5b18fc5a48f4766e01d3cc490d0faf0f252aa98fdfeca4fa6aaee8573ed","ceead9bf4c841bcc45cbc97ced5e088e5d6b4d7123541f3c15e1861264215a26","83a3f277a413b30c01de7df339fe8673c2d24a75eff8c15988ba2350faf547a4","55c11f823ee54064fdca80fc720003754ceceaf1188a44980636a9f4b770ec5e","318507bb740d341f5a6256b0ddd28b76f0e3d49c155a0c0614264deaf3aabaae","35656536ca7c91d114f0df2b409e4f4841164316e77db3f0f273d8f7a4146028","dafca090e6818d9ad7ef6b623ebfe0d970a0e29f3ce71e6bf7a5770730d6e8b3","7f53e7c80e2a14b1a9f94b105be3de1d36b298969830ca89725eae33f020972a","7a788e980dc4a0ea37dff270ec596d2d87c17cb3b2e3e16bf1b46c4cfa5eb36c","3defa5eff36f5034e64d1faaba2222bfa54e030e733894e150f4937299a1072a","ee0691d3f2f607ba644c8369cd18bc367a587f3f945a4a5f3debffdc6a739660","a76e4f48643e2ef4f31ad77c35c3ee21fa163ec7e2d5bb83a1b7f0c2e9f34cf8","aeb9d50e035bc94e574e6cb79657052cc087899f532c54cfcc1c3ef2dc755578","ff2d697c7d90282384bb09dbe52eb7cc75d963d5664eeedb730aeb6f369af3be","741b4c617376c5434b6cb6834f8f91d0ce09fec402fb3c1983fa44debbe9b274","2de1fc704cb94f756c3b6088f4c0e63b327056aa8da9271fe4c9d4473c7a2b67","07beaa797f9bfcba550d27ac0498ba5e04de4bd970b654c043362d2268856d19","14bb91405d24febaeb7d2d7e825de54edf8f2c2a81d1194a04fbbd73b0abc41c"];
export async function onRequest({request,env}) {
  const url=new URL(request.url);
  const status=s=>new Response(null,{status:s,headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
  if(url.hostname!=='coremood.kr'||Date.now()>1798431434000) return status(404);
  if(request.method!=='POST')return status(405);
  const db=env.DB;
  if(!db)return status(503);
  const part=Number(url.searchParams.get('part'));
  if(!Number.isInteger(part)||!expected[part]||!(Number(request.headers.get('Content-Length'))<=1000000))return status(400);
  const buf=await request.arrayBuffer();
  if(await digest(buf)!==expected[part])return status(403);
  if(part===0)await init(db);
  if(await db.prepare("SELECT 1 FROM cm_room_settings WHERE k='loaded'").first())return status(410);
  const body=new TextDecoder().decode(buf);
  if(part!==expected.length-1){
    await db.prepare('INSERT OR IGNORE INTO cm_room_book(part,body) VALUES (?,?)').bind(part,body).run();
    return status(204);
  }
  if(await db.prepare('SELECT count(*) AS n FROM cm_room_book').first('n')!==part)return status(409);
  const pepper=random(),tag=await pinTag(pepper,JSON.parse(body).value);
  await db.batch([
    db.prepare("INSERT INTO cm_room_settings(k,v) VALUES ('pepper',?),('loaded','1')").bind(pepper),
    db.prepare("INSERT INTO cm_room_codes(id,label,tag,scope,expires,created) VALUES (?,?,?,'all',0,?)").bind(crypto.randomUUID(),'코어무드 · 내부 미팅',tag,Date.now())
  ]);
  return status(201);
}
