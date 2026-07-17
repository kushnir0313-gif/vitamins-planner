// Cloudflare Pages Function (middleware) — серверная защита /app/*.
// Пускает дальше только при валидной подписанной cookie доступа (её ставит /api/set-session
// после успешного входа оплатившего). Иначе — редирект на страницу входа.
// Это настоящая серверная защита: без cookie сам файл /app/ не отдаётся.

import { verifySession, getCookie } from '../_shared.js';

export async function onRequest(context) {
  const { request, env, next } = context;

  const value = getCookie(request, 'vp_sub');
  const email = value ? await verifySession(value, env.COOKIE_SIGNING_SECRET) : null;

  if (!email) {
    // Нет доступа: отправляем на страницу входа.
    return new Response(null, { status: 302, headers: { Location: '/', 'Cache-Control': 'no-store' } });
  }

  // Доступ есть — отдаём запрошенный файл приложения.
  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set('Cache-Control', 'private, no-store');
  out.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return out;
}
