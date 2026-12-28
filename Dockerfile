FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG ALRIGHTY_URL=https://alrighty.cyou
ENV ALRIGHTY_URL=$ALRIGHTY_URL NEXT_TELEMETRY_DISABLED=1
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 ALRIGHTY_DATA=/data PORT=31738
COPY --from=build /app ./
RUN mkdir /data && chown -R node:node /data .next
USER node
EXPOSE 31738
CMD ["node", "node_modules/next/dist/bin/next", "start"]
