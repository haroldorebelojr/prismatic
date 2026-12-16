#!/usr/bin/env bash
# Define por qual endereço o sistema é acessado e reinicia.
#   sudo bash deploy/ligar-dominio.sh sistema.suaempresa.com.br   -> passa a usar o domínio com HTTPS
#   sudo bash deploy/ligar-dominio.sh ""                          -> acesso provisório pelo IP (http, porta 8080)
#   sudo bash deploy/ligar-dominio.sh --mostrar                   -> mostra o endereço atual
# Antes de ligar o domínio, crie no DNS um registro A apontando para o IP da VPS.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] || { echo "Rode primeiro: sudo bash deploy/instalar.sh"; exit 1; }
porta_ocupada() { ss -ltnH "( sport = :$1 )" | grep -q .; }
valor() { grep "^$1=" .env | tail -1 | cut -d= -f2-; }
ip_publico() { curl -fsS -4 --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}'; }

mostrar() {
  url=$(valor PUBLIC_URL)
  echo "Pronto. Endereço do sistema: $url"
  if [ "$(valor APP_BIND)" = "0.0.0.0" ]; then
    echo "  (acesso provisório sem cadeado; quando tiver o domínio: sudo bash deploy/ligar-dominio.sh seu.dominio)"
  elif ! grep -q '^COMPOSE_PROFILES=caddy' .env; then
    echo "  Falta ligar o domínio no Nginx desta VPS para 127.0.0.1:$(valor APP_PORT): veja deploy/nginx-exemplo.conf"
  else
    echo "  (o certificado HTTPS pode levar 1 minuto na primeira vez)"
  fi
}
[ "${1:-}" = "--mostrar" ] && { mostrar; exit 0; }

# Aceita o que for digitado ("https://site.com.br/", "http://1.2.3.4:8080"...) e fica só com o nome.
DOMAIN=$(printf '%s' "${1:-}" | tr -d '[:space:]' | sed -E 's#^[a-zA-Z]+://##; s#/.*$##; s#:[0-9]+$##' | tr 'A-Z' 'a-z')
# Um IP não é domínio: usa o acesso provisório pelo IP.
if printf '%s' "$DOMAIN" | grep -Eq '^[0-9]+(\.[0-9]+){3}$'; then DOMAIN=""; fi
# remove o bloco de endereço antigo e escreve o novo no fim do .env
sed -i '/^# --- endereço ---/,$d' .env
if [ -z "$DOMAIN" ]; then
  # sem a porta antiga em uso por nós, procura uma livre a partir de 8080
  APP_PORT=8080
  docker compose ps -q app 2>/dev/null | grep -q . && docker compose stop app >/dev/null 2>&1 || true
  while porta_ocupada $APP_PORT; do APP_PORT=$((APP_PORT+1)); done
  IP=$(ip_publico)
  cat >> .env <<ENV
# --- endereço ---
DOMAIN=
APP_BIND=0.0.0.0
APP_PORT=$APP_PORT
PUBLIC_URL=http://$IP:$APP_PORT
COOKIE_SECURE=false
ENV
  # se o firewall ufw estiver ligado, libera a porta
  if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow "$APP_PORT/tcp" >/dev/null; fi
else
  APP_PORT=3100
  docker compose ps -q app 2>/dev/null | grep -q . && docker compose stop app caddy >/dev/null 2>&1 || true
  while porta_ocupada $APP_PORT; do APP_PORT=$((APP_PORT+1)); done
  if porta_ocupada 80 || porta_ocupada 443; then
    PERFIL="# COMPOSE_PROFILES=caddy  (desligado: o servidor web que já existe na VPS cuida do HTTPS)"
  else
    PERFIL="COMPOSE_PROFILES=caddy"
  fi
  cat >> .env <<ENV
# --- endereço ---
$PERFIL
DOMAIN=$DOMAIN
APP_BIND=127.0.0.1
APP_PORT=$APP_PORT
PUBLIC_URL=https://$DOMAIN
COOKIE_SECURE=true
ENV
fi

if [ "${2:-}" != "--sem-subir" ]; then
  docker compose up -d --remove-orphans
  mostrar
fi
