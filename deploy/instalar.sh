#!/usr/bin/env bash
# Instala o Prismatic numa VPS Ubuntu/Debian nova. Rode como root, de dentro da pasta do projeto:
#   sudo bash deploy/instalar.sh
# Pode rodar de novo sem problema: não apaga dados nem troca senhas já criadas.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "$(id -u)" != "0" ]; then echo "Rode com sudo: sudo bash deploy/instalar.sh"; exit 1; fi

echo "== 1/5 Docker"
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

echo "== 2/5 Memória extra (swap), para a montagem não travar em VPS pequena"
if [ "$(swapon --show | wc -l)" = "0" ] && [ "$(free -m | awk '/Mem:/{print $2}')" -lt 3500 ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== 3/5 Portas e firewall"
# Se outro site já usa as portas 80/443 (Nginx, painel da hospedagem...), não mexemos nele:
# o sistema fica em 127.0.0.1:APP_PORT e o Nginx existente repassa o domínio para lá.
if ss -ltnH '( sport = :80 or sport = :443 )' | grep -q .; then
  PROXY=existente
  echo "  As portas 80/443 já estão em uso por outro programa: vou usar o servidor web que já existe."
else
  PROXY=caddy
fi
# Firewall: só acrescenta as regras se o ufw já estiver ligado (não liga sozinho
# para não bloquear o outro sistema que roda nesta VPS).
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp >/dev/null; ufw allow 443 >/dev/null
fi

echo "== 4/5 Configuração (.env)"
if [ ! -f .env ]; then
  read -rp "Domínio do sistema (ex.: sistema.suaempresa.com.br): " DOMAIN
  read -rp "E-mail do administrador (seu login): " ADMIN_EMAIL
  APP_PORT=3100
  while ss -ltnH "( sport = :$APP_PORT )" | grep -q .; do APP_PORT=$((APP_PORT+1)); done
  if [ "$PROXY" = "caddy" ]; then PERFIS="COMPOSE_PROFILES=caddy"; else PERFIS="# COMPOSE_PROFILES=caddy  (desligado: o Nginx da VPS cuida do HTTPS)"; fi
  ADMIN_PASSWORD=$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)
  cat > .env <<ENV
COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml
$PERFIS
# porta interna (só 127.0.0.1) onde o sistema atende
APP_PORT=$APP_PORT
DOMAIN=$DOMAIN
ADMIN_EMAIL=$ADMIN_EMAIL
ADMIN_PASSWORD=$ADMIN_PASSWORD
AUTH_SECRET=$(openssl rand -hex 32)
DB_PASSWORD=$(openssl rand -hex 24)
TZ=America/Sao_Paulo
# true = cria clientes e orçamentos de simulação na primeira vez
SEED_DEMO=false
# Backup diário: hora (00-23) e quantos dias guardar
BACKUP_HORA=03
BACKUP_DIAS=14

# Opcionais (veja o README): IA e e-mail de saída
ANTHROPIC_API_KEY=
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
ENV
  chmod 600 .env
  echo
  echo "  Senha inicial do administrador: $ADMIN_PASSWORD"
  echo "  (anote agora; ela também fica no arquivo .env, só legível pelo root)"
  echo
else
  echo "  .env já existe, mantido."
fi
mkdir -p backups

echo "== 5/5 Subindo o sistema (a primeira vez demora alguns minutos)"
docker compose up -d --build
echo
DOMINIO=$(grep ^DOMAIN= .env | cut -d= -f2)
if grep -q '^COMPOSE_PROFILES=caddy' .env; then
  echo "Pronto. Abra https://$DOMINIO (o certificado HTTPS pode levar 1 minuto)."
else
  PORTA=$(grep ^APP_PORT= .env | cut -d= -f2)
  echo "Sistema rodando em 127.0.0.1:$PORTA."
  echo "Falta ligar o domínio $DOMINIO no Nginx desta VPS: veja deploy/nginx-exemplo.conf"
fi
