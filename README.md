# HW Dashboard

Centralised hardware project management dashboard for [rnd-southerniot](https://github.com/rnd-southerniot).

## Features

- **Hardware Inventory** — track controllers, sensors, actuators, displays, gateway nodes
- **Gate Status Tracking** — automatic extraction from repo READMEs
- **GitHub Auto-Sync** — webhook + 6h cron keeps inventory in sync
- **ChirpStack Live Status** — real-time LoRaWAN device uplink status
- **Agent/Team Assignment** — GitHub OAuth login, per-project team assignment
- **Upcoming Inventory** — kanban tracker (wishlist → deployed)

## Stack

| Layer | Tech |
|-------|------|
| Backend | Node.js 20 + Express |
| Frontend | React 18 + Vite + Tailwind CSS |
| Database | PostgreSQL 15 |
| Cache | Redis 7 |
| Auth | GitHub OAuth 2.0 |
| Deploy | Docker Compose + Nginx |

## Quick Start (Development)

```bash
cp .env.example .env
# Edit .env — set DB_PASS, GITHUB_TOKEN, GITHUB_CLIENT_ID/SECRET at minimum

docker compose up -d postgres redis
cd backend && npm ci && node src/migrate.js && cd ..
docker compose up -d
```

Frontend: http://localhost:5173  
API: http://localhost:3001

## Production Deployment

```bash
# On VPS (Ubuntu 22.04)
git clone https://github.com/rnd-southerniot/hw-dashboard /opt/hw-dashboard
cd /opt/hw-dashboard
cp .env.example .env  # fill all vars
certbot --nginx -d dashboard.yourdomain.com
docker compose -f docker-compose.prod.yml up -d
```

## GitHub Webhook Setup

1. Go to `github.com/organizations/rnd-southerniot/settings/hooks`
2. Add webhook: `https://dashboard.yourdomain.com/api/webhook/github`
3. Content-type: `application/json`
4. Secret: same value as `GITHUB_WEBHOOK_SECRET` in `.env`
5. Events: `push`

## Gate Status Parsing

The sync service extracts gate status from README.md files using the pattern:
```
Gate N: PASS   →  gate_status.status = 'pass'
Gate N: FAIL   →  gate_status.status = 'fail'
```

## Secrets Required (GitHub Actions)

| Secret | Value |
|--------|-------|
| `VPS_HOST` | VPS IP or hostname |
| `VPS_USER` | SSH username |
| `VPS_SSH_KEY` | Private SSH key (no passphrase) |
