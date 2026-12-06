# How to deploy with Docker behind HTTPS

This guide assumes a Linux host with Docker Engine + Compose and a domain pointing at it.

## 1. Configure

Copy `docker-compose.yml` and override the `app` environment for production:

```yaml
services:
  db:
    environment:
      POSTGRES_PASSWORD: change-me-to-a-long-random-string
    ports: [] # don't expose PostgreSQL publicly
  migrate:
    environment:
      DATABASE_URL: postgres://recalldeck:change-me-to-a-long-random-string@db:5432/recalldeck
  app:
    environment:
      DATABASE_URL: postgres://recalldeck:change-me-to-a-long-random-string@db:5432/recalldeck
      ORIGIN: https://cards.example.com
      COOKIE_SECURE: 'true'
```

Save it as `docker-compose.prod.yml` and start with
`docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build`.

> The `migrate` service also seeds the **demo accounts**. For a private instance, change its command to
> `npm run db:migrate` only:
> `command: ['npm', 'run', 'db:migrate']`.

## 2. Put TLS in front

Any reverse proxy works. With [Caddy](https://caddyserver.com/), which obtains certificates
automatically:

```caddyfile
cards.example.com {
  reverse_proxy localhost:3000
}
```

`ORIGIN` must match the public URL exactly, otherwise SvelteKit's CSRF protection rejects form posts.

## 3. Verify

```bash
curl -s https://cards.example.com/api/v1/health
# {"status":"ok","database":"up","version":"0.1.0"}
```

## 4. Back up

```bash
docker compose exec db pg_dump -U recalldeck recalldeck | gzip > recalldeck-$(date +%F).sql.gz
```

## Upgrading

Pull the new version and run the same `up -d --build` command; the `migrate` job applies new
migrations before `app` starts.
