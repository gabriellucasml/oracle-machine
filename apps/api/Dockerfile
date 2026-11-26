FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/oracle-engine/package.json packages/oracle-engine/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci
COPY packages/oracle-engine packages/oracle-engine
COPY apps/api apps/api
RUN npm run build -w @oracle/engine && npm run build -w @oracle/api
RUN npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app /app
EXPOSE 8080
CMD ["node", "apps/api/dist/index.js"]
