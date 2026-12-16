# Survey Builder Backend

Local Node.js/Express API with Prisma and MySQL.

## Prerequisites
- Node.js 18+
- MySQL 8 instance

## Setup
1.  **Install dependencies**:
    ```bash
    cd server
    npm install
    ```
2.  **Environment Variables**:
    Create a `.env` file in the `server/` root:
    ```env
    PORT=3001
    DATABASE_URL="mysql://user:pass@localhost:3306/dbname"
    JWT_SECRET="your-strong-secret-key"
    FRONTEND_URL="http://localhost:8080"
    ```
3.  **Prisma Setup**:
    ```bash
    npx prisma generate
    npx prisma migrate deploy
    ```

## Running
- **Development**: `npm run dev` (uses `tsx watch`)
- **Production**: `npm run build` then `npm start`

## Demo Data
- Sync the local schema first if needed: `npx prisma migrate deploy`
- Seed one published demo survey with five submitted responses: `npm run seed:mock-survey`
- Seed output includes:
  - owner login credentials
  - the survey id
  - the public survey path

## MySQL restore
```bash
MYSQL_HOST=... MYSQL_USER=... MYSQL_PASSWORD=... MYSQL_DATABASE=... \
  ./scripts/restore-mysql.sh /path/to/dump.sql
```
