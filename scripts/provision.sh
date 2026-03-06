#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# VPS Provisioning Script — Ubuntu 22.04 LTS
# Run as root: bash provision.sh
# ─────────────────────────────────────────────────────────────
set -euo pipefail

REPO="https://github.com/rnd-southerniot/hw-dashboard"
APP_DIR="/opt/hw-dashboard"
DOMAIN="${DOMAIN:-dashboard.yourdomain.com}"

echo "==> [1/7] System update"
apt-get update -qq && apt-get upgrade -y -qq

echo "==> [2/7] Install dependencies"
apt-get install -y -qq \
  curl git ufw fail2ban \
  docker.io docker-compose-plugin \
  nginx certbot python3-certbot-nginx

echo "==> [3/7] Configure firewall"
ufw --force reset
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp    # SSH
ufw allow 80/tcp    # HTTP
ufw allow 443/tcp   # HTTPS
ufw --force enable

echo "==> [4/7] Docker setup"
systemctl enable docker
systemctl start  docker
usermod -aG docker ubuntu 2>/dev/null || true

echo "==> [5/7] Clone repository"
mkdir -p "$APP_DIR"
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR" && git pull
else
  git clone "$REPO" "$APP_DIR"
fi

echo "==> [6/7] Configure environment"
if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/.env.example" "$APP_DIR/.env"
  echo ""
  echo "  ⚠️  IMPORTANT: Edit $APP_DIR/.env before starting!"
  echo "  Required values:"
  echo "    GITHUB_TOKEN        (PAT with repo scope)"
  echo "    GITHUB_CLIENT_ID    (from github.com/settings/developers)"
  echo "    GITHUB_CLIENT_SECRET"
  echo "    CHIRPSTACK_GRPC_ADDR"
  echo "    CHIRPSTACK_TOKEN"
  echo "    DB_PASS             (strong password)"
  echo "    SESSION_SECRET      (random 32+ chars)"
  echo "    GITHUB_WEBHOOK_SECRET (random 32+ chars)"
  echo ""
fi

echo "==> [7/7] SSL certificate"
echo "  Run this after filling in .env and pointing DNS:"
echo "  certbot --nginx -d $DOMAIN"
echo ""
echo "  Then start the stack:"
echo "  cd $APP_DIR && docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d"
echo ""
echo "✓ Provisioning complete. Next: edit .env → certbot → docker compose up"
