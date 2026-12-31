FROM node:26-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --omit=optional --no-audit --no-fund \
 && mkdir /runtime && cp -R node_modules/playwright node_modules/playwright-core /runtime/ \
 && npm prune --omit=dev --omit=optional --ignore-scripts --no-audit --no-fund \
 && cp -R /runtime/* node_modules/

FROM node:26-bookworm-slim AS hyperframes
WORKDIR /opt/hyperframes
COPY prototypes/hyperframes/package*.json ./
RUN npm ci --omit=optional --ignore-scripts --no-audit --no-fund

FROM node:26-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl gnupg ffmpeg espeak-ng fonts-liberation tini \
 && curl -fsSL https://dl.google.com/linux/linux_signing_key.pub -o /tmp/google.asc \
 && gpg --batch --dearmor -o /usr/share/keyrings/chrome.gpg /tmp/google.asc \
 && echo "deb [arch=amd64 signed-by=/usr/share/keyrings/chrome.gpg] https://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/chrome.list \
 && apt-get update && apt-get install -y --no-install-recommends google-chrome-stable \
 && rm -rf /var/lib/apt/lists/* && install -d -m 700 -o node -g node /app/.tools
COPY --from=deps /app/node_modules ./node_modules
COPY --from=hyperframes /opt/hyperframes /opt/hyperframes
COPY package.json ./
COPY prototypes ./prototypes
COPY skills ./skills
COPY tests/dokploy.mjs ./tests/dokploy.mjs
ENV ABVIDEOS_SERVIDOR=1 ABVIDEOS_CONTENEDOR=1 NODE_ENV=production
ENV ABVIDEOS_HYPERFRAMES_CLI=/opt/hyperframes/node_modules/hyperframes/bin/hyperframes.mjs
USER node
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 CMD ["node","-e","fetch('http://127.0.0.1:4173/salud').then(r=>process.exit(r.status===204?0:1)).catch(()=>process.exit(1))"]
ENTRYPOINT ["/usr/bin/tini","--"]
CMD ["node","prototypes/estudio/arranque.mjs"]
