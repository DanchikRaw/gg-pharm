# Passport Fill MVP

React Native (Expo) + Node BFF. Поток: шаблон → фото паспорта → проверка полей → PDF.

## Что внутри

| Путь | Назначение |
|------|------------|
| `api/` | BFF: шаблоны, upload, mock OCR, опционально Factify, PDF |
| `mobile/` | Expo-приложение |

Без `FACTIFY_API_KEY` API работает в **mock-режиме**: после загрузки фото подставляются демо-данные паспорта.

## Быстрый старт

### 1. API

```bash
cd apps/api
cp .env.example .env
npm install
npm run dev
```

Проверка: `curl http://localhost:8787/health`

### 2. Mobile

```bash
cd apps/mobile
npm install
npx expo start
```

Для устройства в той же сети задайте:

```bash
EXPO_PUBLIC_API_URL=http://<IP-вашего-компьютера>:8787 npx expo start
```

## API

- `GET /templates` — список шаблонов заявлений
- `POST /cases` — `multipart`: `templateId` + `passport` (фото)
- `GET /cases/:id` — статус и поля
- `PATCH /cases/:id/fields` — правка полей
- `POST /cases/:id/finalize` — PDF (+ Factify lock в live-режиме)
- `GET /cases/:id/pdf` — скачать PDF

## Factify (live)

В `apps/api/.env`:

```env
FACTIFY_API_KEY=ffy_...
FACTIFY_WORKFLOW_FOREIGN_PASSPORT=wfl_...
FACTIFY_WORKFLOW_RESIDENCE=wfl_...
FACTIFY_WORKFLOW_BANK=wfl_...
```

При finalize BFF открывает plan, биндит поля в claim slots и делает lock.  
Распознавание фото в MVP пока mock — замените `processExtraction` на Factify submission, когда upload images будет доступен в вашей org.

## Тесты API

```bash
cd apps/api
npm test
```
