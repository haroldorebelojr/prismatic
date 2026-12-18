#!/usr/bin/env bash
# Instala o Prismatic numa VPS Ubuntu/Debian. Rode como root, de dentro da pasta do projeto:
#   sudo bash deploy/instalar.sh
# Pode rodar de novo sem problema: não apaga dados nem troca senhas já criadas.
# Sem domínio ainda? Deixe o domínio em branco: o sistema abre em http://IP-DA-VPS:8080
# e depois você liga o domínio com: sudo bash deploy/ligar-dominio.sh sistema.suaempresa.com.br
set -euo pipefail
cd "$(dirname "$0")/.."

if [ "$(id -u)" != "0" ]; then echo "Rode com sudo: sudo bash deploy/instalar.sh"; exit 1; fi
porta_ocupada() { ss -ltnH "( sport = :$1 )" | grep -q .; }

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

echo "== 3/5 Configuração (.env)"
if [ ! -f .env ]; then
  echo "  Sem domínio ainda? Só aperte Enter (o sistema abre pelo IP da VPS, na porta 8080)."
  read -rp "Domínio do sistema (ex.: sistema.suaempresa.com.br): " DOMAIN
  read -rp "E-mail do administrador (seu login): " ADMIN_EMAIL
  ADMIN_PASSWORD=$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)
  cat > .env <<ENV
COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml
# (o endereço, a porta e o HTTPS ficam no bloco do fim; use deploy/ligar-dominio.sh para mudar)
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
  bash deploy/ligar-dominio.sh "${DOMAIN:-}" --sem-subir
  echo
  echo "  Senha inicial do administrador: $ADMIN_PASSWORD"
  echo "  (anote agora; ela também fica no arquivo .env, só legível pelo root)"
  echo
else
  echo "  .env já existe, mantido."
fi
mkdir -p backups

echo "== 4/5 Firewall"
# Só acrescenta regras se o ufw já estiver ligado (não liga sozinho
# para não bloquear outro sistema que rode nesta VPS).
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw allow 80/tcp >/dev/null; ufw allow 443 >/dev/null
  grep -q '^APP_BIND=0.0.0.0' .env && ufw allow "$(grep ^APP_PORT= .env | cut -d= -f2)/tcp" >/dev/null
fi

echo "== 5/5 Subindo o sistema (a primeira vez demora alguns minutos)"
docker compose up -d --build
echo
bash deploy/ligar-dominio.sh --mostrar
