# Wild Griffin landing page + signup capture — Node service.
# In Coolify: Build Pack = Dockerfile, Base Directory = /packages/web, Port = 80.
# Requires env: DATABASE_URL (Coolify Postgres). Optional: PORT, SUPPORTER_BASELINE.
FROM node:20-alpine

WORKDIR /app

# Install only production deps first for better layer caching.
COPY package.json ./
RUN npm install --omit=dev

# App files.
COPY server.js schema.sql index.html ./

ENV PORT=80
EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://localhost:80/healthz || exit 1

CMD ["node", "server.js"]
