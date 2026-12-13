# News Admin

Админ-панель новостного сайта на **React**, **Vite**, **Redux Toolkit (RTK)**, **Ant Design**, **Tailwind CSS** и **TipTap**.

## Стек

- React 19 + TypeScript + Vite 8
- Redux Toolkit + React Redux
- React Router 7
- Ant Design 6 (локаль `ru_RU`)
- Tailwind CSS 4 (`@tailwindcss/vite`)
- TipTap (редактор в формате JSON, как в API aina)

## Запуск

```bash
cd ~/Desktop/news-admin
nvm use 20   # рекомендуется Node 20+
npm install
npm run dev
```

Откройте адрес из консоли (обычно `http://localhost:5173`).

**Бэкенд:** [news-service](~/Desktop/news-service) (Quarkus), порт **8080**.

```bash
cd ~/Desktop/news-service
./mvnw quarkus:dev
# или docker compose up
```

**Вход:** учётка из `BOOTSTRAP_ADMIN_*` в `.env` news-service (`POST /api/auth/login`).

В dev запросы `/api/*` проксируются на `http://localhost:8080` (`vite.config.ts`). Мок без бэкенда: `VITE_MOCK_AUTH=true`.

## Структура

```
src/
  app/          — store, typed hooks
  components/   — RichTextEditor (TipTap)
  api/          — RTK Query (aina API)
  features/     — auth slice (JWT)
  layouts/      — AdminLayout
  pages/        — Login, Dashboard, News, Categories
  router/       — маршруты и защита
```

## API

Интеграция с **aina API** (категории, новости, публикация, auth). Типы и эндпоинты — в `src/api/`.

- Загрузка изображений: `POST /api/files` (multipart, поле `file`) → `{ url: "/api/files/{uuid}.ext" }`
- Обложка и картинки в тексте: сохраняйте этот `url` в `coverImageUrl` или в TipTap
- При создании новости обязателен `language`: `ru` | `kk`

## Следующие шаги

- Загрузка изображений на сервер / S3 (вместо URL обложки)
- Загрузка картинок файлом (сейчас только URL в тексте и обложке)
- Обработка конфликтов (409 slug / название категории)
