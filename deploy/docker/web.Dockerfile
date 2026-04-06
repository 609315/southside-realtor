FROM node:20-bookworm-slim AS build

WORKDIR /app

COPY apps/web_dashboard ./

RUN npm install && npm run build

FROM nginx:alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY deploy/docker/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
