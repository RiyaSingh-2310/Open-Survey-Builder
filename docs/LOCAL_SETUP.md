# Local Development Setup

## Prerequisites

- Node.js 18+
- MySQL 8.0+ (local install or Docker)
- npm

## 1. Clone / open this working copy

Work only in this local clone. Do not push migration changes to the upstream GitHub repo unless you intentionally maintain a fork.

## 2. Environment

```bash
cp .env.example .env
```

Minimum values:

```env
JWT_SECRET=dev-secret-at-least-32-characters-long
DATABASE_URL=mysql://survey:survey@localhost:3306/open_survey
FRONTEND_URL=http://localhost:8080
```

Copy the same `DATABASE_URL` / `JWT_SECRET` into `server/.env` if you run the API with cwd `server/`.

## 3. Database

### Option A — Docker Compose MySQL only

```bash
docker compose up db -d
```

### Option B — existing MySQL

Create database/user matching `DATABASE_URL`, then:

```bash
cd server
npm install
npx prisma migrate deploy
```

## 4. Install & generate

```bash
npm install
npm --prefix server install
npm --prefix server run prisma:generate
```

## 5. Run

Terminal 1 — API:

```bash
npm --prefix server run dev
```

Terminal 2 — frontend (Vite on port 8080):

```bash
npm run dev
```

Set frontend API base if needed:

```env
VITE_API_URL=http://localhost:3001/api
```

## 6. Optional seed

```bash
npm --prefix server run seed:mock-survey
```

## 7. Tests

```bash
npm test
npm --prefix server test
```

Backend unit tests mock Prisma and do not require a live MySQL instance. End-to-end MySQL verification needs a real `DATABASE_URL`.
