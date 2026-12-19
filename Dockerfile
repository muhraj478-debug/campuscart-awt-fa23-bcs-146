FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY apps/angular-lab/package.json apps/angular-lab/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN npm ci
COPY . .
ARG API_INTERNAL_URL=http://api:4100
ENV API_INTERNAL_URL=$API_INTERNAL_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app /app
RUN mkdir -p /app/.data && chown node:node /app/.data
USER node

FROM runtime AS api
EXPOSE 4100
CMD ["node","apps/api/dist/apps/api/src/server.js"]

FROM runtime AS web
EXPOSE 3100
CMD ["node","node_modules/next/dist/bin/next","start","apps/web","--port","3100","--hostname","0.0.0.0"]
