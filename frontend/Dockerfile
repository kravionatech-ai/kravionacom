FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/
RUN npm --prefix backend ci --no-audit --no-fund && npm --prefix frontend ci --no-audit --no-fund

FROM dependencies AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY frontend ./frontend
COPY backend ./backend
RUN npm --prefix frontend run build

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 NODE_OPTIONS=--max-old-space-size=512
COPY --from=build --chown=node:node /app/frontend/.next/standalone ./
COPY --from=build --chown=node:node /app/backend/uploads ./backend/uploads
USER node
EXPOSE 3000
CMD ["node", "frontend/server.js"]
