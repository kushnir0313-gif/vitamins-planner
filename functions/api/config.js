// Cloudflare Pages Function: отдаёт публичные настройки Supabase на страницу входа.
// Это ПУБЛИЧНЫЕ значения (URL и anon-ключ) — их безопасно показывать в браузере.
// Так вам не нужно править код: всё задаётся переменными окружения в Cloudflare.
export async function onRequestGet(context) {
  const { env } = context;
  return new Response(
    JSON.stringify({ url: env.SUPABASE_URL || '', anonKey: env.SUPABASE_ANON_KEY || '' }),
    { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }
  );
}
