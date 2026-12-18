#!/usr/bin/env bash
# Volta o banco e os anexos para um backup da pasta ./backups.
#   sudo bash deploy/restaurar.sh                 -> lista os backups
#   sudo bash deploy/restaurar.sh 2026-12-20_0300 -> restaura esse
# Também serve para levar os dados do computador para a VPS (veja DEPLOY.md).
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -z "${1:-}" ]; then echo "Backups disponíveis:"; ls -1 backups; exit 0; fi
pasta="backups/$1"
[ -f "$pasta/banco.dump" ] || { echo "Não achei $pasta/banco.dump"; exit 1; }

read -rp "Isso SUBSTITUI os dados atuais pelos de $1. Digite RESTAURAR para continuar: " ok
[ "$ok" = "RESTAURAR" ] || { echo "Cancelado."; exit 1; }

echo "== Backup de segurança do estado atual"
docker compose exec -T backup sh /backup.sh agora
docker compose stop app
echo "== Banco"
docker compose exec -T db pg_restore -U prismatic -d prismatic --clean --if-exists --no-owner < "$pasta/banco.dump"
if [ -f "$pasta/anexos.tar.gz" ]; then
  echo "== Anexos"
  docker compose run --rm --no-deps -T --entrypoint sh -v "$PWD/$pasta:/restore:ro" app \
    -c 'rm -rf /app/uploads/* && tar -xzf /restore/anexos.tar.gz -C /app/uploads'
fi
docker compose up -d app
echo "Restaurado."
