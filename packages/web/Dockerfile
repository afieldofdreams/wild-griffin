# Wild Griffin landing page — static site served by nginx.
# Mirrors the crox-hello validation container from the flight-deck playbook.
# In Coolify: Build Pack = Dockerfile, Base Directory = /packages/web, Port = 80.
FROM nginx:alpine

# Single self-contained static page; no build step.
COPY index.html /usr/share/nginx/html/index.html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://localhost/ || exit 1
