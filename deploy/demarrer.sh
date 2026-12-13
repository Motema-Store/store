#!/bin/sh
# Ouvre la plateforme sur le port 8000 : client à la racine, consoles sous
# /dev et /admin, API sous /v1. Relance proprement si déjà démarrée.
set -e
ICI=$(cd "$(dirname "$0")" && pwd)
NODE=/home/hermes/.hermes/tools/node-26.12.1-linux-x64/bin/node
mkdir -p /home/hermes/motema/store/public/logs

if [ -f /tmp/motema-passerelle.pid ] && kill -0 "$(cat /tmp/motema-passerelle.pid)" 2>/dev/null; then
  kill "$(cat /tmp/motema-passerelle.pid)" 2>/dev/null || true
  sleep 1
fi

PORT=8000 node "$ICI/serveur.mjs" >> /home/hermes/motema/store/public/logs/passerelle.log 2>&1 &
echo $! > /tmp/motema-passerelle.pid
sleep 1
echo "Motema sur http://$(hostname -I | awk '{print $1}'):8000"
