-- Таблица оплативших подписчиков. Запускается один раз в Supabase → SQL Editor.

create table if not exists public.subscribers (
  email       text primary key,
  source      text,                       -- откуда (например, 'gumroad')
  created_at  timestamptz not null default now()
);

-- Включаем RLS и НЕ добавляем публичных политик:
-- к таблице обращаются только серверные функции с service_role ключом (RLS их не ограничивает).
-- Клиент (браузер) к таблице напрямую доступа не имеет.
alter table public.subscribers enable row level security;
