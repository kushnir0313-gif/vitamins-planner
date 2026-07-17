// Cloudflare Pages Function: Gumroad Ping -> добавляет оплатившего в Supabase.
// URL:  https://ВАШ-САЙТ/api/gumroad-webhook?token=GUMROAD_WEBHOOK_SECRET
// Политика: только добавляем доступ (grant-only). Возвраты игнорируются.

export async function onRequestPost(context) {
  const { request, env } = context;

  // 1) Проверка секрета в URL.
  const url = new URL(request.url);
  const token = url.searchParams.get('token') || '';
  if (!env.GUMROAD_WEBHOOK_SECRET || token !== env.GUMROAD_WEBHOOK_SECRET) {
    return new Response('Unauthorized', { status: 401 });
  }

  // 2) Разбор тела Gumroad (form-urlencoded).
  const form = await request.formData();
  const email = String(form.get('email') || '').trim().toLowerCase();
  const refunded = String(form.get('refunded') || '') === 'true';
  const productId = String(form.get('product_id') || '');

  if (env.GUMROAD_PRODUCT_ID && productId && productId !== env.GUMROAD_PRODUCT_ID) {
    return new Response('Ignored: other product', { status: 200 });
  }
  if (refunded) return new Response('Refund ignored (grant-only)', { status: 200 });
  if (!email) return new Response('No email', { status: 400 });

  // 3) upsert в таблицу subscribers через service_role ключ.
  const resp = await fetch(env.SUPABASE_URL + '/rest/v1/subscribers', {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify([{ email, source: 'gumroad' }]),
  });

  if (!resp.ok) {
    const t = await resp.text();
    console.error('Supabase upsert failed', resp.status, t);
    return new Response('Store error', { status: 500 });
  }
  return new Response('OK: subscriber added ' + email, { status: 200 });
}

// Gumroad иногда шлёт GET для проверки — отвечаем 405, чтобы было видно, что функция жива.
export async function onRequestGet() {
  return new Response('Method Not Allowed', { status: 405 });
}
