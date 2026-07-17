// Cloudflare Pages Function: превращает вход Supabase в доступ к /app.
// Гейт присылает access_token. Проверяем токен в Supabase, сверяем email со списком
// оплативших и, если всё ок, ставим подписанную HttpOnly-cookie доступа.

import { signSession } from '../_shared.js';

export async function onRequestPost(context) {
  const { request, env } = context;

  let body;
  try { body = await request.json(); } catch (e) { return json({ ok: false, error: 'bad_request' }, 400); }
  const accessToken = body && body.access_token;
  if (!accessToken) return json({ ok: false, error: 'no_token' }, 400);

  // 1) Проверяем токен через Supabase и получаем email пользователя.
  const userRes = await fetch(env.SUPABASE_URL + '/auth/v1/user', {
    headers: { Authorization: 'Bearer ' + accessToken, apikey: env.SUPABASE_ANON_KEY },
  });
  if (!userRes.ok) return json({ ok: false, error: 'invalid_token' }, 401);
  const user = await userRes.json();
  const email = String((user && user.email) || '').trim().toLowerCase();
  if (!email) return json({ ok: false, error: 'no_email' }, 401);

  // 2) Есть ли этот email среди оплативших? (service_role, RLS не мешает)
  const subRes = await fetch(
    env.SUPABASE_URL + '/rest/v1/subscribers?select=email&email=eq.' + encodeURIComponent(email),
    { headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY } }
  );
  const rows = subRes.ok ? await subRes.json() : [];
  if (!Array.isArray(rows) || rows.length === 0) {
    return json({ ok: false, error: 'not_subscriber' }, 403);
  }

  // 3) Ставим подписанную cookie доступа к /app.
  const value = await signSession(email, env.COOKIE_SIGNING_SECRET);
  const cookie = [
    'vp_sub=' + encodeURIComponent(value),
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=Lax',
    'Max-Age=' + (60 * 60 * 24 * 30),
  ].join('; ');

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie },
  });
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json' } });
}
