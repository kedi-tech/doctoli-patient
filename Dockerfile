# DÔCTÔLI patient app, web version (Expo, single-page). EXPO_PUBLIC_API_URL is inlined at build time.
FROM node:22-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages ./packages
COPY apps/patient/package.json ./apps/patient/package.json
RUN npm ci --no-audit --no-fund
COPY apps/patient ./apps/patient
ARG EXPO_PUBLIC_API_URL
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL
RUN cd apps/patient && npx expo export --platform web --output-dir /out

FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /out /usr/share/nginx/html
EXPOSE 80
