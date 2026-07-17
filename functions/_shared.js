// Общие помощники: подпись cookie доступа (HMAC-SHA256) через Web Crypto.
// Cookie не хранит пароль — только email и срок действия, подписанные секретом.

const enc = new TextEncoder();

function b64url(bytes) {
  let s = btoa(String.fromCharCode(...new Uint8Array(bytes)));
  return s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlToBytes(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const bin = atob(str);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

// Создаёт значение cookie: base64url(payload).base64url(signature)
export async function signSession(email, secret, ttlSeconds = 60 * 60 * 24 * 30) {
  const payload = JSON.stringify({ email: email.toLowerCase(), exp: Math.floor(Date.now() / 1000) + ttlSeconds });
  const p = b64url(enc.encode(payload));
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(p));
  return p + '.' + b64url(sig);
}

// Проверяет cookie. Возвращает email или null.
export async function verifySession(value, secret) {
  if (!value || value.indexOf('.') === -1) return null;
  const [p, sig] = value.split('.');
  try {
    const key = await hmacKey(secret);
    const ok = await crypto.subtle.verify('HMAC', key, b64urlToBytes(sig), enc.encode(p));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(b64urlToBytes(p)));
    if (!data.exp || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data.email || null;
  } catch (e) {
    return null;
  }
}

export function getCookie(request, name) {
  const c = request.headers.get('Cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}
