# Checklist de clôture — Motema Store 1.0.0

## Livraison
- [x] Store web en HTTPS sur store.motema-technologie.com
- [x] Console développeur en HTTPS sur dev-store.motema-technologie.com
- [x] Console admin en HTTPS sur admin-store.motema-technologie.com
- [x] API en production, santé `/v1/health` à 200
- [x] APK v45 pointé sur le domaine de production et téléchargeable
- [x] Certificats Let’s Encrypt valides et renouvelés par Caddy
- [x] Base PostgreSQL, stockage des paquets et médias persistants
- [x] Sauvegarde quotidienne planifiée (timer systemd 03:00)
- [x] Comptes admin et développeur de production actifs
- [x] Inscriptions publiques des développeurs actives
- [x] Sponsoring : demande, Validation, refus, arrêt, dates/rangs, visuel 16:9
- [x] Filtrage des applications suspendues et non publiées
- [x] Registre local des applications installées et badge de téléchargement

## Documentation
- [x] MAN-001 Manuel utilisateur (28 pages, 27 captures)
- [x] CLO-001 Dossier de clôture
- [x] REL-002 Note de version finale
- [x] Référentiels indexés dans REFERENTIELS.md
- [x] Captures dans CLOTURE/captures

## À planifier après clôture
- [ ] Passerelle SMS Thelingate réelle et retrait de OTP_DEV_CODE
- [ ] Keystore Android de production et nouvelle signature
- [ ] Sauvegarde hors site et test de restauration
- [ ] Paiement et facturation du sponsoring
- [ ] Statistiques de campagnes, notifications et calendrier d’occupation
- [ ] Bascule ou redirection du domaine racine motema-technologie.com
