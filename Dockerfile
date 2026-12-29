FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS base

ENV NODE_ENV=production
ENV NEXT_OUTPUT_STANDALONE=true
COPY . /src
WORKDIR /src

ARG COGNITO_APP_CLIENT_ID
ARG COGNITO_USER_POOL_ID

ARG INDEX_SITE="false"
ENV INDEX_SITE=$INDEX_SITE

ARG NEXT_DEPLOYMENT_ID
ENV NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID

ARG HCAPTCHA_SITE_KEY
ENV NEXT_PUBLIC_HCAPTCHA_SITE_KEY=$HCAPTCHA_SITE_KEY

ARG ZITADEL_URL
ENV NEXT_PUBLIC_ZITADEL_URL=$ZITADEL_URL

ARG ZITADEL_PROJECT_ID
ENV NEXT_PUBLIC_ZITADEL_PROJECT_ID=$ZITADEL_PROJECT_ID

ARG API_URL
ENV NEXT_PUBLIC_API_URL=$API_URL

# Disable Prisma usage data collection (see https://www.prisma.io/docs/orm/v6/tools/prisma-cli#telemetry)
ENV CHECKPOINT_DISABLE=1

RUN npm install --global corepack@0.36.0 && corepack enable && pnpm install --frozen-lockfile
RUN pnpm build

FROM node:26-alpine AS final
LABEL maintainer="-"

ENV PORT=3000
ENV NODE_ENV=production

ARG COGNITO_APP_CLIENT_ID
ENV COGNITO_APP_CLIENT_ID=$COGNITO_APP_CLIENT_ID

ARG COGNITO_USER_POOL_ID
ENV COGNITO_USER_POOL_ID=$COGNITO_USER_POOL_ID

ARG INDEX_SITE="false"
ENV INDEX_SITE=$INDEX_SITE

WORKDIR /src

COPY --from=base /src/public ./public
COPY --from=base /src/package.json ./package.json
COPY --from=base /src/.next/standalone ./
COPY --from=base /src/.next/static ./.next/static

EXPOSE 3000

CMD ["node", "server.js"]