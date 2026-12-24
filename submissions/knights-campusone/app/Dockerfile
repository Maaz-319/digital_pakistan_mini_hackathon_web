FROM node:24-bookworm-slim AS webdev
WORKDIR /web
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY next.config.mjs tsconfig.json next-env.d.ts ./
COPY app app
COPY public public
CMD ["npm","run","dev","--","--hostname","0.0.0.0","--port","3000"]

FROM webdev AS frontend
RUN npm run build

FROM python:3.12-slim AS runtime
WORKDIR /srv/campus
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd --create-home campus
COPY api api
COPY --from=frontend /web/out out
USER campus
EXPOSE 8000
CMD ["python","-m","uvicorn","api.main:app","--host","0.0.0.0","--port","8000","--no-proxy-headers"]
