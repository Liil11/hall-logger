# ---- Stage 1: Build Frontend ----
FROM node:22-alpine AS frontend-builder
WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./
# Build against the same origin (window.location.origin) so the SPA works
# seamlessly when served directly by PocketBase without CORS issues.
RUN rm -f .env .env.* && VITE_API_URL="" npm run build

# ---- Stage 2: PocketBase Runtime ----
FROM alpine:3.21

ARG PB_VERSION=0.41.1
ARG TARGETARCH

RUN apk add --no-cache \
    ca-certificates \
    curl \
    tzdata \
    unzip \
    && ARCH="${TARGETARCH:-amd64}" \
    && curl -fsSL "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${ARCH}.zip" -o /tmp/pb.zip \
    && unzip /tmp/pb.zip -d /pb/ \
    && rm -f /tmp/pb.zip \
    && chmod +x /pb/pocketbase

WORKDIR /pb

COPY backend/pb_migrations /pb/pb_migrations
COPY backend/pb_hooks /pb/pb_hooks
COPY --from=frontend-builder /app/dist /pb/pb_public
COPY docker-entrypoint.sh /pb/entrypoint.sh

RUN sed -i 's/\r$//' /pb/entrypoint.sh && chmod +x /pb/entrypoint.sh

VOLUME ["/pb/pb_data"]

EXPOSE 80 443

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD sh -c 'if [ -n "$APP_DOMAIN" ]; then curl -sS -o /dev/null -w "%{http_code}" http://127.0.0.1:80/api/health | grep -Eq "^(200|301|302|307|308)$"; else curl -fsS "http://127.0.0.1:${PORT:-80}/api/health" >/dev/null; fi'

ENTRYPOINT ["/pb/entrypoint.sh"]
