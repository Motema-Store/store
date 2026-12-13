#!/bin/sh
if [ -f /tmp/motema-passerelle.pid ]; then
  kill "$(cat /tmp/motema-passerelle.pid)" 2>/dev/null || true
  rm -f /tmp/motema-passerelle.pid
  echo "passerelle arrêtée"
fi
