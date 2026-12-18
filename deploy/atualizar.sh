#!/usr/bin/env bash
# Baixa a versão nova do GitHub e reinicia. O banco é atualizado sozinho ao subir.
#   sudo bash deploy/atualizar.sh
set -euo pipefail
cd "$(dirname "$0")/.."
echo "== Backup antes de atualizar"
docker compose exec -T backup sh /backup.sh agora
echo "== Baixando a versão nova"
git pull --ff-only
echo "== Montando e reiniciando"
docker compose up -d --build
docker image prune -f >/dev/null
echo "Atualizado."
