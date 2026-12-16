#!/bin/sh
# Backup do banco (pg_dump) e dos anexos (pasta uploads) em ./backups na VPS.
#   sh /backup.sh agora   -> faz um backup na hora
#   sh /backup.sh loop    -> fica rodando e faz um por dia às BACKUP_HORA
set -e
BACKUP_DIAS="${BACKUP_DIAS:-14}"
BACKUP_HORA="${BACKUP_HORA:-03}"

fazer_backup() {
  quando=$(date +%Y-%m-%d_%H%M)
  pasta="/backups/$quando"
  mkdir -p "$pasta"
  pg_dump --format=custom --no-owner --file="$pasta/banco.dump"
  tar -czf "$pasta/anexos.tar.gz" -C /uploads .
  echo "✓ Backup salvo em backups/$quando ($(du -sh "$pasta" | cut -f1))"
  # apaga backups mais velhos que BACKUP_DIAS dias
  find /backups -mindepth 1 -maxdepth 1 -type d -mtime +"$BACKUP_DIAS" -exec rm -rf {} +
}

if [ "$1" = "loop" ]; then
  echo "Backup automático: todo dia às ${BACKUP_HORA}h, guardando ${BACKUP_DIAS} dias."
  ultimo=""
  while true; do
    hoje=$(date +%Y-%m-%d)
    if [ "$(date +%H)" = "$BACKUP_HORA" ] && [ "$ultimo" != "$hoje" ]; then
      fazer_backup || echo "✗ Backup falhou"
      ultimo="$hoje"
    fi
    sleep 300
  done
else
  fazer_backup
fi
