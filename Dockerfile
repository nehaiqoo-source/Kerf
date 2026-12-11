FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production
ENV KERF_DATA_DIR=/var/lib/kerf
RUN mkdir -p /var/lib/kerf && chown -R node:node /var/lib/kerf /app
USER node
EXPOSE 3000
CMD ["npm","run","start","--","--hostname","0.0.0.0"]
