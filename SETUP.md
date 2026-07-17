# Запуск: Cloudflare Pages + Supabase + Gumroad (без паролей)

Как это работает у покупателя:
1. Оплачивает на Gumroad.
2. Его email автоматически попадает в список оплативших (Supabase).
3. Заходит на сайт, вводит тот же email → получает письмо с одной ссылкой → жмёт → внутри `/app/`.
   Пароль не нужен. Доступ привязан к аккаунту, а не к ссылке — переслать нельзя.

Раздел `/app/` защищён **на сервере**: без входа его содержимое не отдаётся.

---

## Что вы делаете один раз (я подготовил весь код)

Понадобятся три бесплатных аккаунта: **GitHub**, **Supabase**, **Cloudflare**.
Секреты я уже сгенерировал — они ниже, просто вставляйте где сказано.

```
COOKIE_SIGNING_SECRET = XrmRVwvF3Qg74OkmcAtile-puCLEHZo_A2Jgr9IHyRz_pXRSOPE8XHx4DPcgc34T
GUMROAD_WEBHOOK_SECRET = q4HcLHy1cp4T4CjaCDqZXMLTV3Pe4e07RM2rCaCM_ss
```

### Шаг 1. Репозиторий на GitHub
1. Создайте новый репозиторий (github.com → New repository), например `vitamins-planner`.
2. Загрузите в него ВСЁ содержимое этого архива (кнопка **Add file → Upload files**, перетащите папки `app`, `functions`, `supabase` и файлы `index.html`, `_headers`). Структуру папок сохраните.
3. Commit.

### Шаг 2. Supabase (список оплативших + вход)
1. supabase.com → New project. Придумайте имя и пароль БД (пароль БД вам больше не понадобится).
2. Когда проект создан: слева **SQL Editor → New query** → вставьте содержимое `supabase/schema.sql` → **Run**.
3. Слева **Project Settings → API**. Скопируйте и сохраните:
   - **Project URL** (вида `https://xxxx.supabase.co`)
   - **anon public** ключ
   - **service_role** ключ (секретный — никому не показывать)

### Шаг 3. Cloudflare Pages (хостинг)
1. dash.cloudflare.com → **Workers & Pages → Create → Pages → Connect to Git**.
2. Выберите свой репозиторий `vitamins-planner`.
3. Build settings: framework preset — **None**; build command оставьте пустым; **Build output directory = `/`** (корень). Save and Deploy.
4. После деплоя получите адрес вида `https://vitamins-planner.pages.dev` — запишите его.

### Шаг 4. Переменные окружения в Cloudflare
В проекте Pages → **Settings → Environment variables → Production** добавьте:

| Имя | Значение |
|---|---|
| `SUPABASE_URL` | Project URL из шага 2 |
| `SUPABASE_ANON_KEY` | anon public ключ |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role ключ |
| `COOKIE_SIGNING_SECRET` | значение сверху |
| `GUMROAD_WEBHOOK_SECRET` | значение сверху |

(Необязательно: `GUMROAD_PRODUCT_ID` — если хотите пускать только по одному товару.)

Затем **Deployments → Retry deployment** (или сделайте пустой коммит), чтобы переменные подхватились.

### Шаг 5. Настройки входа в Supabase
Supabase → **Authentication → URL Configuration**:
- **Site URL** = ваш адрес Cloudflare (`https://vitamins-planner.pages.dev`).
- **Redirect URLs** → добавьте `https://vitamins-planner.pages.dev/` и `https://vitamins-planner.pages.dev/**`.

Сохраните. (Пока используется встроенная почта Supabase — её достаточно для старта; красивый «from» и свой домен подключим позже через SMTP.)

### Шаг 6. Gumroad
Gumroad → **Settings → Advanced → Ping endpoint**:
```
https://vitamins-planner.pages.dev/api/gumroad-webhook?token=q4HcLHy1cp4T4CjaCDqZXMLTV3Pe4e07RM2rCaCM_ss
```
(замените домен на ваш адрес Cloudflare, если он другой).

---

## Проверка
1. Добавьте себе тестовый доступ: Supabase → **Table Editor → subscribers → Insert row** → впишите свой email. (Или проведите тестовую продажу в Gumroad — email добавится сам.)
2. Откройте сайт `https://vitamins-planner.pages.dev` → введите этот email → нажмите «Email me a login link».
3. В письме нажмите ссылку → вас вернёт на сайт и откроется `/app/`.
4. Проверка защиты: в режиме инкогнито откройте `https://vitamins-planner.pages.dev/app/` напрямую — должно перекинуть на вход (внутрь не пускает).

## Дальше (по желанию, отдельным шагом)
- **Вход через Google** (один клик, без письма): включается в Supabase → Authentication → Providers → Google (нужны Google OAuth ключи). Скажите — помогу настроить и добавлю кнопку.
- **Свой домен** вместо `pages.dev` и **красивые письма** (свой SMTP).
- **Переезд адреса**: когда всё проверите, можно подключить ваш прежний домен.
