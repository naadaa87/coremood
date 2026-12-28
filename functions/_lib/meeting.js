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
