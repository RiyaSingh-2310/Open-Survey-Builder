FROM node:20-slim AS builder

RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma.config.ts ./
COPY prisma ./prisma
RUN npx prisma generate

COPY . .
RUN npm run build

FROM node:20-slim AS runtime

RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system appgroup \
  && useradd --system --gid appgroup --create-home appuser

WORKDIR /app

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/dist ./dist

ENV NODE_ENV=production
ENV UPLOADS_DIR=/data/uploads

# Keep root for Railway volume mounts under /data/uploads (empty volumes are
# root-owned at attach time). Create upload dirs before start.
RUN mkdir -p /data/uploads/avatars /data/uploads/recordings \
  && chown -R appuser:appgroup /data/uploads

EXPOSE 3001

CMD ["sh", "-c", "mkdir -p \"${UPLOADS_DIR:-/data/uploads}/avatars\" \"${UPLOADS_DIR:-/data/uploads}/recordings\" && npx prisma migrate deploy && npm start"]
