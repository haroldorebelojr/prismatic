# Imagem única usada no computador local e na VPS.
FROM node:22-alpine
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
EXPOSE 3000
# Atualiza o banco, garante admin/configurações/catálogo e sobe o sistema.
CMD ["sh", "./docker-entrypoint.sh"]
