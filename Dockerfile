FROM node:24-slim AS build

ARG PNPM_VERSION=12.26.0

WORKDIR /ca-web-app

ENV CYPRESS_INSTALL_BINARY=0

COPY package*.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install -g pnpm@${PNPM_VERSION}
RUN pnpm install --frozen-lockfile

COPY src/ ./src/
COPY angular.json ./angular.json
COPY tsconfig*.json ./
RUN pnpm run build:prod

FROM nginx:1.31-alpine-slim AS runtime
COPY ./conf/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 ./conf/40-generate-env-js.sh /docker-entrypoint.d/

COPY --from=build /ca-web-app/dist/browser/ /usr/share/nginx/html/

RUN --mount=type=cache,target=/var/cache/apk,sharing=locked \
    apk upgrade --cache-packages

RUN find /usr/share/nginx/html -type f \
        \( -name '*.js' -o -name '*.mjs' -o -name '*.css' -o -name '*.svg' \
        -o -name '*.html' -o -name '*.json' -o -name '*.ttf' \) \
        ! -name 'env.js' ! -name 'env.template.js' -size +1k \
        -exec gzip -9 -k {} +

ENV ENVIRONMENT_TYPE=""
ENV CLIMATE_ACTION_API_URL=""
ENV GEOCODE_URL=""
ENV GEOCODE_API_KEY=""
ENV HEIGIT_MAPS_URL=""
ENV VALID_COMPUTATIONS_TILES_URL=""
ENV APPWRITE_PROJECT_ID=""
ENV APPWRITE_ENDPOINT=""
ENV APPWRITE_WEBSITE_URL=""
ENV CACHET_URL=""
ENV CACHET_WATCHED_COMPONENTS=""
ENV SCHEDULE_LOOKAHEAD_DAYS=""
ENV FALLBACK_SCHEDULES_URL=""
ENV SUPPORT_EMAIL=""

EXPOSE 80
