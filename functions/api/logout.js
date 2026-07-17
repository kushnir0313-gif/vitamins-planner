// Cloudflare Pages Function: выход — стираем cookie доступа.
export async function onRequestPost() {
  const cookie = 'vp_sub=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json', 'Set-Cookie': cookie },
  });
}
