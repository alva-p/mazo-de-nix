# Servidor del 1 contra 1. Se construye desde la raíz del repo: docker compose -f packages/server/compose.yml up -d --build
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/engine ./packages/engine
COPY packages/server ./packages/server
RUN npm ci --omit=dev --workspace @te/server --include-workspace-root=false && npm cache clean --force
USER node
ENV NODE_ENV=production PUERTO=8787
CMD ["node_modules/.bin/tsx", "packages/server/src/server.ts"]
