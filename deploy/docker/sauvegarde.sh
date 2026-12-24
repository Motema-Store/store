#!/bin/sh
# Sauvegarde de la base et des paquets, avec rétention de sept jours.
# À mettre en cron quotidien et à copier hors du serveur : une sauvegarde qui
# vit sur le disque qu'elle protège ne protège rien.
set -e
ICI=$(cd "$(dirname "$0")" && pwd)
DEST=${1:-/var/backups/motema}
PROJET=${COMPOSE_PROJECT_NAME:-$(basename "$ICI")}
HORODATAGE=$(date +%Y%m%d-%H%M)
mkdir -p "$DEST"

cd "$ICI"
docker compose exec -T base pg_dump -U motema motema_store | gzip > "$DEST/base-$HORODATAGE.sql.gz"
docker run --rm -v "${PROJET}_storage":/data -v "$DEST":/out alpine \
  tar czf "/out/paquets-$HORODATAGE.tar.gz" -C /data .

find "$DEST" -type f -mtime +7 -delete
echo "sauvegarde écrite dans $DEST"
