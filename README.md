# NetStream (`video-streaming-platform`)

A full-stack Netflix-style video streaming platform built with **Next.js 16**, **NestJS 11**, **Prisma 6**, **PostgreSQL**, **FFmpeg**, **HLS.js**, and **TMDB**.

---

## Features

- **Authentication & Security:** JWT-based sign-up/login (`bcrypt` password hashing, Joi-validated env config, global `ValidationPipe`), plus `lastLoginAt` tracking and live **Account & Activity** stats (`GET /auth/activity`).
- **Multi-Profile Switcher & Parental Controls:** Up to 5 profiles per account (`/profiles`), Kids Mode (`/kids`), `all` / `teen` (`PG-13`) / `kids` (`PG`) maturity filtering across Home, Movies, TV Shows, Browse, and Search, and a `bcrypt`-hashed 4-digit **Parental Control PIN** (`PinModal`).
- **Profile-Scoped Lists & History:** `MyList` and `WatchHistory` (`Continue Watching`) are isolated per `profileId`.
- **Custom HLS Video Streaming:** Upload MP4/video files via `/upload`, transcode to adaptive HLS (`.m3u8` + `.seg`) with **FFmpeg**, publish to **NetStream Originals**, and stream via **HLS.js** (with TMDB YouTube trailer fallback for catalog titles).
- **TV Season & Episode Picker:** Browse seasons and episodes inside `MovieDetailModal` and launch episode-level playback.
- **Personalized Recommendations:** `"Because you watched..."` row driven by the active profile's watch history and My List.
- **Discovery UI:** `HeroBanner` 4-slide auto-advancing trailer carousel, Prime-style `HoverPreviewCard`, genre preview `GenreCard`s (`/browse`), and live search.

---

## Repository Layout

| Path | Role |
| --- | --- |
| `frontend/` | Next.js 16 (App Router, React 19, Tailwind CSS v4, HLS.js) |
| `backend/` | NestJS 11 REST API, Prisma 6, Swagger (`/api`), static HLS (`/streams`) |
| `backend/prisma/` | PostgreSQL schema & migrations |
| `backend/test/` | Database-backed E2E tests (`app.e2e-spec.ts`) |

---

## Prerequisites

- **Node.js** 18.x or newer
- **PostgreSQL** (`DATABASE_URL`)
- **FFmpeg** installed on `PATH` (for `/upload` MP4 → HLS transcoding)
- **TMDB API key** ([themoviedb.org](https://www.themoviedb.org/settings/api))

---

## Environment Variables

Copy the example files and fill in your values:

- **Backend** ([backend/.env.example](backend/.env.example) → `backend/.env`):
  - `DATABASE_URL` (required)
  - `JWT_SECRET` (required, minimum 32 characters)
  - `CORS_ORIGIN` (optional, comma-separated origins, default `http://localhost:3000`)
  - `PORT` (optional, default `3001`)
  - `UPLOAD_ADMIN_EMAIL`, `MAX_VIDEOS_COUNT`, `MAX_UPLOAD_MB` (optional production upload caps)
- **Frontend** ([frontend/.env.example](frontend/.env.example) → `frontend/.env`):
  - `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:3001`)
  - `NEXT_PUBLIC_TMDB_API_KEY`

---

## Local Development

**Terminal 1 — Backend API**

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run start:dev
```

- API: `http://localhost:3001`
- Swagger UI: `http://localhost:3001/api`

**Terminal 2 — Frontend**

```bash
cd frontend
npm install
npm run dev
```

- Web App: `http://localhost:3000`

---

## Verification & Tests

**Backend (unit tests, PostgreSQL E2E tests, TypeScript check):**

```bash
cd backend
npm test
npm run test:e2e
npx tsc --noEmit
```

**Frontend (ESLint, TypeScript check, production build):**

```bash
cd frontend
npm run lint
npx tsc --noEmit
npm run build
```

---

## Free-Tier ($0/month) Deployment Guide

1. **PostgreSQL (Supabase or Neon — Free Tier):**
   - Create a database and copy the IPv4-compatible **Session Pooler** `DATABASE_URL`.
   - Run `npx prisma migrate deploy` against it.
2. **Backend (Render — Free Web Service):**
   - Root directory: `backend/`
   - Build command: `npm install && npx prisma generate && npm run build`
   - Start command: `npm run start:prod`
   - Set `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (your Vercel URL), and `UPLOAD_ADMIN_EMAIL` / `MAX_VIDEOS_COUNT` / `MAX_UPLOAD_MB` to prevent disk/bandwidth abuse.
3. **Frontend (Vercel — Free Hobby Tier):**
   - Root directory: `frontend/`
   - Set `NEXT_PUBLIC_API_URL` (your Render URL) and `NEXT_PUBLIC_TMDB_API_KEY`.

---

## Architecture

```text
TMDB API ──────────▶ Next.js (catalog, trailers, TV seasons/episodes)
PostgreSQL ◀──────▶ NestJS + Prisma ◀──────▶ Next.js (auth, profiles, PIN, lists, history)
FFmpeg HLS (.m3u8) ─▶ NestJS /streams ──────▶ Next.js HLS.js player
```

---

## License

MIT
