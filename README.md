# ORSA
## О проекте

**Object Redshift Simple Analyzer** — это веб-приложение для астрономов-любителей, студентов и всех, кто интересуется астрофизикой. Сервис позволяет достаточно точно определить расстояние до галактики по её фотометрическому красному смещению (photo-z).

### Ключевые возможности

- **Расчёт расстояния** по закону Хаббла
- **Загрузка спектров/изображений** галактик 
- **История измерений** с сохранением в базу данных
- **Полная контейнеризация** — запуск одной командой

## Запуск (Docker, production)

1. Скопируйте переменные окружения:
   ```bash
   cp .env.example .env
   ```
   Задайте `DJANGO_SECRET_KEY` и `POSTGRES_PASSWORD` в `.env`.

2. Запуск всего стека (PostgreSQL, MinIO, API на **Uvicorn ASGI**, фронтенд на nginx):
   ```bash
   docker compose up --build -d
   ```

3. Откройте в браузере:
   - **Приложение:** http://localhost
   - **MinIO консоль:** http://localhost:9001

4. Остановка:
   ```bash
   docker compose down
   ```

Стек: `frontend` (nginx + SPA) → `backend` (Django + Uvicorn) → `db`, `minio`.

Локальная разработка без полного Docker: только MinIO — `docker compose -f docker-compose.minio.yml up -d`, затем backend и `npm run dev` в `frontend/`.
