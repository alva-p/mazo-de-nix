# El juego es una página estática (se juega contra el bot en el navegador): se compila y se sirve con nginx.
#   docker build -t mazo-de-nix . && docker run -d --name mazo-de-nix -p 8080:80 --restart unless-stopped mazo-de-nix
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
COPY packages ./packages
COPY assets ./assets
RUN npm ci && npm run build -w @te/client

FROM nginx:alpine
COPY --from=build /app/packages/client/dist /usr/share/nginx/html
