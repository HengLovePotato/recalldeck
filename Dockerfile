# syntax=docker/dockerfile:1

# ---- deps: install all dependencies once (cached on package-lock changes) ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- build: compile the SvelteKit app with adapter-node, then drop dev deps ----
FROM deps AS build
COPY . .
RUN npm run build && npm prune --omit=dev

# ---- tools: migrations and seed (needs tsx + drizzle sources) ----
FROM deps AS tools
COPY . .
ENV NODE_ENV=development
CMD ["sh", "-c", "npm run db:migrate && npm run db:seed"]

# ---- runtime: small image with only the build output and production deps ----
FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    BODY_SIZE_LIMIT=3M
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=5 \
  CMD wget -qO- http://127.0.0.1:3000/api/v1/health >/dev/null || exit 1
CMD ["node", "build"]
