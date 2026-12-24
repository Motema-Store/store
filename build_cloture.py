"""Documents de clôture Motema Store — manuel utilisateur, dossier de clôture, note de version finale."""

import sys
from datetime import date
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parents[1] / "opt" / "docs"))

from docx.enum.text import WD_ALIGN_PARAGRAPH  # noqa: E402
from docx.shared import Cm, Pt, RGBColor  # noqa: E402
from kit.docx_kit import Document  # noqa: E402

SORTIE = ICI / "out"
SORTIE.mkdir(exist_ok=True)
CAPTURES = ICI.parent / "CLOTURE" / "captures"

MISE_EN_LIGNE = "https://store.motema-technologie.com"
ADMIN_URL = "https://admin-store.motema-technologie.com"
DEV_URL = "https://dev-store.motema-technologie.com"


def image(doc, nom: str, legende: str, largeur: float = 12.0) -> None:
    chemin = CAPTURES / nom
    if not chemin.exists():
        doc.paragraphe(f"[Capture manquante : {nom}]")
        return
    p = doc.doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(2)
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(str(chemin), width=Cm(largeur))
    c = doc.doc.add_paragraph()
    c.alignment = WD_ALIGN_PARAGRAPH.CENTER
    c.paragraph_format.space_after = Pt(10)
    run = c.add_run(legende)
    run.italic = True
    run.font.size = Pt(8.5)
    run.font.color.rgb = RGBColor(0x61, 0x6D, 0x7B)


def captures_trois(doc, prefixe: str, titre: str) -> None:
    doc.section(titre)
    image(doc, f"{prefixe}-mobile.png", f"{titre} — mobile 390 × 844", 7.0)
    image(doc, f"{prefixe}-tablette-portrait.png", f"{titre} — tablette portrait 768 × 1024", 9.5)
    image(doc, f"{prefixe}-tablette-paysage.png", f"{titre} — tablette paysage 1024 × 768", 15.5)


def manuel() -> None:
    doc = Document(org="Motema Technologies", division="Motema Store — manuel utilisateur")
    doc.bandeau(service="Direction produit et technique")
    doc.reference(objet="Manuel utilisateur — workflows store, développeur et administration",
                  reference="MAN-001", ville="Kinshasa")
    doc.titre("Manuel utilisateur — Motema Store")

    doc.section("1. Présentation")
    doc.paragraphe(
        "Motema Store est la boutique d’applications et de jeux Android de Motema Technologies. "
        "Ce manuel décrit les trois parcours de la plateforme : le store pour le public, la console "
        "développeur pour les éditeurs, et la console d’administration pour l’équipe Motema."
    )
    doc.paragraphe(
        "La version documentée est la version 1.0.0 en production, accessible sur le nom de domaine "
        "motema-technologie.com. L’application Android est téléchargeable depuis le store ; la version "
        "web est accessible depuis un navigateur."
    )

    doc.section("2. Accès")
    doc.tableau(
        entetes=["Surface", "Adresse", "Public"],
        lignes=[
            ["Store web", MISE_EN_LIGNE + "/", "Tout public"],
            ["Application Android", MISE_EN_LIGNE + "/telechargements/motema-store-1.0.0.apk", "Tout public"],
            ["Console développeur", DEV_URL + "/", "Développeurs et éditeurs"],
            ["Console d’administration", ADMIN_URL + "/", "Équipe Motema"],
            ["Santé de l’API", MISE_EN_LIGNE + "/v1/health", "Exploitation"],
        ],
        largeurs=[3.8, 9.2, 4.0], taille=8.5,
    )
    doc.paragraphe(
        "Les comptes de production et leurs mots de passe sont conservés dans le coffre "
        "d’exploitation, hors dépôt public. La console développeur accepte toute inscription "
        "publique ; la console d’administration est réservée aux comptes créés par un administrateur."
    )

    doc.section("3. Workflow Store — public")
    doc.paragraphe(
        "Le store s’ouvre sans compte. L’accueil présente le carrousel de recommandations sponsorisées, "
        "les sections Applications, Coups de cœur, Jeux, Nouveautés et Populaires, ainsi que le carrousel "
        "publicitaire. La recherche est accessible depuis la barre fixe en haut."
    )
    doc.puces([
        "Accueil : parcourir les sections, ouvrir une application, utiliser le carrousel ou la recherche.",
        "Fiche : logo, nom, éditeur, note par cœurs, version, taille, captures, vidéo, description repliable et informations techniques.",
        "Installer : confirmer l’installation, suivre le téléchargement, ouvrir le programme Android puis revenir au store.",
        "Mes applications : retrouver uniquement les applications installées depuis Motema Store, suivre les téléchargements en cours et les mises à jour.",
        "Profil : renseigner ses informations, gérer les favoris, les notifications, le secteur, l’apparence et la déconnexion.",
    ])
    doc.paragraphe(
        "Le stockage local conserve la session et le profil pour rester connecté hors ligne. Les applications "
        "suspendues ou retirées disparaissent de l’accueil, de la recherche et du téléchargement."
    )
    captures_trois(doc, "store-accueil", "Accueil du store")
    captures_trois(doc, "store-fiche", "Fiche application")

    doc.section("4. Workflow développeur")
    doc.paragraphe(
        "Tout développeur peut créer un compte depuis l’adresse de la console développeur, sans "
        "appartenir à Motema. Il renseigne son identité, son compte, son mot de passe et ses coordonnées, "
        "puis accède immédiatement à son espace."
    )
    doc.liste_numerotee([
        "Ouvrir la console développeur et cliquer sur « Créer un compte ».",
        "Remplir le formulaire d’inscription : type de compte, nom, nom public, e-mail, mot de passe, téléphone, pays, ville.",
        "Après validation, le compte éditeur est créé en attente de vérification et la session s’ouvre.",
        "Créer une application : le nom, la catégorie, la description, les tags et les prérequis sont saisis ; l’identifiant de paquet est généré automatiquement et n’apparaît plus dans le formulaire.",
        "Ajouter les visuels (logo, captures, vidéo), la description longue et les secteurs.",
        "Ajouter la première version avec son paquet APK ou AAB ; l’empreinte SHA-256 est calculée dans le navigateur.",
        "Suivre la soumission dans l’onglet Soumissions et répondre aux demandes de correction.",
        "Depuis Sponsoring, demander un placement : carrousel rang 1 à 10 ou catégorie, durée souhaitée, et visuel obligatoire au format 16:9 (image 1280×720/1920×1080 ou vidéo MP4/WebM).",
    ])
    doc.paragraphe(
        "Le développeur ne peut pas approuver son propre sponsoring : la demande part en statut « En attente ». "
        "La console indique le début estimé selon la campagne déjà en place sur l’emplacement."
    )
    captures_trois(doc, "dev-inscription", "Inscription développeur")
    captures_trois(doc, "dev-dashboard", "Tableau de bord développeur")
    captures_trois(doc, "dev-nouvelle-app", "Nouvelle application")
    captures_trois(doc, "dev-sponsoring", "Demande de sponsoring")

    doc.section("5. Workflow administrateur")
    doc.paragraphe(
        "La console d’administration centralise la validation, les éditeurs, le catalogue, le sponsoring, "
        "les signalements, les utilisateurs, les administrateurs, le journal d’audit et les paramètres."
    )
    doc.puces([
        "Tableau de bord : file de validation, charge par testeur, dernières décisions.",
        "File de validation : affecter un testeur, consulter un dossier, approuver, refuser ou demander une correction.",
        "Éditeurs : vérifier les dossiers et les pièces déposées.",
        "Catalogue : catégories et secteurs.",
        "Sponsoring : approuver, refuser, démarrer, couper ou modifier une campagne ; changer le rang, les dates, la durée et la catégorie ; consulter le visuel 16:9.",
        "Administrateurs : ajouter un administrateur ou un super administrateur avec un mot de passe temporaire.",
        "Utilisateurs, signalements, avis, journal d’audit et paramètres : gestion et traçabilité.",
    ])
    doc.paragraphe(
        "Une publicité active dans le carrousel apparaît sur l’accueil pendant sa fenêtre de diffusion. "
        "L’administrateur peut l’arrêter immédiatement ; une campagne coupée disparaît du store."
    )
    captures_trois(doc, "admin-dashboard", "Tableau de bord administrateur")
    captures_trois(doc, "admin-sponsoring", "Gestion du sponsoring")
    captures_trois(doc, "admin-equipe", "Administrateurs")

    doc.section("6. Limites connues de la version")
    doc.tableau(
        entetes=["Point", "État actuel", "Conséquence"],
        lignes=[
            ["OTP / SMS", "Passerelle SMS simulée ; OTP_DEV_CODE=on", "Le code s’affiche dans l’interface ; aucun SMS réel n’est envoyé"],
            ["Signature Android", "Keystore de recette", "Play Protect peut demander une analyse ; clé de production à créer"],
            ["Paiements", "Désactivés", "Le sponsoring est gratuit pour le lancement"],
            ["Sauvegardes", "Quotidiennes sur le VPS", "Une copie hors site reste à mettre en place"],
            ["Domaine racine", "Site Apache existant sur une autre IP", "Le store vit sur store, dev-store et admin-store"],
        ],
        largeurs=[3.2, 6.0, 7.8], taille=8.2,
    )

    doc.section("7. Dépannage rapide")
    doc.puces([
        "Page hors ligne : vérifier la connexion puis « Réessayer » ; les applications publiées restent accessibles via le cache.",
        "Connexion OTP : tant que SMS n’est pas branché, lire le code affiché dans l’écran de vérification.",
        "Installation Android : autoriser les applications inconnues pour Motema Store, puis utiliser « Installer sans analyser » si Play Protect demande une analyse.",
        "Visuel de sponsoring refusé : vérifier le ratio 16:9 et le poids de la vidéo (20 Mo maximum).",
        "Accès console perdu : utiliser le compte administrateur de production ou recréer un administrateur depuis la console.",
    ])

    doc.pied(mention="MAN-001 — manuel utilisateur Motema Store 1.0.0 · décembre 2026")
    doc.enregistrer(str(SORTIE / "MAN-001_Manuel_utilisateur.docx"))
    print("MAN-001 écrit")


def cloture() -> None:
    doc = Document(org="Motema Technologies", division="Motema Store — dossier de clôture")
    doc.bandeau(service="Direction produit et technique")
    doc.reference(objet="Dossier de clôture et de transfert de la plateforme",
                  reference="CLO-001", ville="Kinshasa")
    doc.titre("Dossier de clôture — Motema Store 1.0.0")

    doc.section("1. Décision")
    doc.paragraphe(
        "La plateforme Motema Store 1.0.0 est livrée en production sur le VPS de Motema Technologies. "
        "Le périmètre fonctionnel du lancement est couvert : store public, console développeur, console "
        "d’administration, API, authentification, publication, sponsoring, installation Android, sauvegardes. "
        "La clôture constate la fin de la phase de construction et le passage en exploitation courante."
    )

    doc.section("2. Environnement de production")
    doc.tableau(
        entetes=["Élément", "Valeur"],
        lignes=[
            ["Serveur", "VPS Linux 67.211.222.139 · Ubuntu 26.04 · 15 Go RAM · 312 Go disque"],
            ["Conteneurs", "PostgreSQL 16, API NestJS, console développeur, console admin, Flutter web + Caddy"],
            ["Domains", "store / dev-store / admin-store .motema-technologie.com"],
            ["Certificats", "Let’s Encrypt automatique via Caddy"],
            ["Données", "Volume PostgreSQL docker_base · stockage docker_storage"],
            ["Sauvegarde", "Timer systemd quotidien 03:00 → /root/sauvegardes/motema, rétention 7 jours"],
            ["Dépôt", "github.com/Motema-Store/store — branche main"],
            ["API", "https://store.motema-technologie.com/v1"],
        ],
        largeurs=[3.8, 12.2], taille=8.5,
    )

    doc.section("3. Contenu livré")
    doc.tableau(
        entetes=["Domaine", "Contenu"],
        lignes=[
            ["Store public", "Accueil éditorial, carrousels publicitaires et de catégories, recherche, fiche complète, aperçus, vidéo, description repliable, cœurs, avis, favoris, téléchargement, installation, mises à jour, hors ligne, PWA."],
            ["Développeur", "Inscription publique, connexion, tableau de bord, création d’application avec paquet automatique, visuels, versions APK/AAB, soumissions, sponsoring avec visuel 16:9."],
            ["Administration", "File de validation, éditeurs, catalogue, modération, utilisateurs, signalements, avis, journal d’audit, sponsoring, ajout d’administrateurs, paramètres."],
            ["API", "Contrat OpenAPI, santé, migrations automatiques, stockage, notifications, publication, sponsoring, audit."],
            ["Application Android", "APK v45 pointé sur le domaine de production, chargement animé M + cœur, installation directe, registre local des applications installées."],
            ["Documentation", "MAN-001, CLO-001, REL-002, CDC, dossier technique, backlog, benchmark UI/UX, OpenAPI."],
        ],
        largeurs=[3.2, 12.8], taille=8.5,
    )

    doc.section("4. Décisions et points de vigilance")
    doc.tableau(
        entetes=["Point", "Décision / état", "Suite"],
        lignes=[
            ["OTP", "Code affiché dans l’interface tant que SMS n’est pas configuré", "Brancher Thelingate puis retirer OTP_DEV_CODE"],
            ["Signature APK", "Keystore de recette", "Créer le keystore de production et resigner"],
            ["Play Protect", "Analyse proposée pour un APK hors Play Store", "Accepter « Installer sans analyser » ou préinstallation OEM"],
            ["Paiements", "Désactivés", "Activer le paiement et la facturation du sponsoring"],
            ["Sauvegarde", "Locale au VPS", "Copie hors site S3/autre serveur"],
            ["Domaine racine", "Site Apache existant conservé", "Décider d’une bascule ou d’une redirection"],
            ["Applications de démonstration", "Six applications seed + AmandeKin, magitApp, krs", "Remplacer par les applications réelles ou conserver la vitrine"],
        ],
        largeurs=[3.4, 7.0, 5.6], taille=8.2,
    )

    doc.section("5. Exploitation courante")
    doc.paragraphe(
        "Mise à jour : se placer dans /opt/motema, exécuter git pull, puis cd deploy/docker et "
        "docker compose up -d --build. Les migrations sont appliquées au démarrage de l’API. "
        "Les journaux se consultent avec docker compose logs -f api|web|dev|admin. "
        "La santé se vérifie sur /v1/health et le certificat avec openssl s_client."
    )
    doc.paragraphe(
        "Sauvegarde : le timer motema-backup.timer exécute sauvegarde.sh chaque nuit. "
        "Restauration : décompresser le dump SQL et le réinjecter dans le conteneur base, "
        "restaurer l’archive du volume storage, puis redémarrer l’API."
    )

    doc.section("6. Ce qui reste hors périmètre ou à planifier")
    doc.puces([
        "Passerelle SMS Thelingate réelle et retrait du code OTP visible.",
        "Keystore de production et publication Android fiable.",
        "Paiement, facturation et packs payants du sponsoring.",
        "Sauvegarde hors site et test de restauration documenté.",
        "Statistiques de campagnes (impressions, clics, installations), notifications et calendrier d’occupation.",
        "Mise à jour de fond des PDF CDC/TECH/BCK selon les évolutions de production.",
    ])

    doc.section("7. Procès-verbal de clôture")
    doc.paragraphe(
        "Le présent dossier atteste que la version 1.0.0 est en ligne, testée sur les trois surfaces "
        "(store, console développeur, console d’administration), documentée et accompagnée de ses "
        "procédures d’exploitation. Les limites listées sont acceptées pour la phase de lancement."
    )
    doc.tableau(
        entetes=["Rôle", "Mission", "Validation"],
        lignes=[
            ["Direction produit", "Périmètre et recette fonctionnelle", "Validé"],
            ["Direction technique", "Déploiement, sécurité, exploitation", "Validé"],
            ["Référent qualité", "Captures, manuel, limites", "Validé"],
        ],
        largeurs=[4.2, 8.0, 3.8], taille=8.5,
    )
    doc.pied(mention="CLO-001 — dossier de clôture Motema Store 1.0.0 · décembre 2026")
    doc.enregistrer(str(SORTIE / "CLO-001_Dossier_de_cloture.docx"))
    print("CLO-001 écrit")


def release() -> None:
    doc = Document(org="Motema Technologies", division="Motema Store — note de version")
    doc.bandeau(service="Direction produit et technique")
    doc.reference(objet="Note de version finale 1.0.0 — mise en production",
                  reference="REL-002", ville="Kinshasa")
    doc.titre("Note de version — Motema Store 1.0.0 finale")

    doc.section("1. Résumé")
    doc.paragraphe(
        "Cette note remplace REL-001 et acte la mise en production réelle de Motema Store sur le "
        "domaine motema-technologie.com. La plateforme n’est plus une démonstration locale : elle "
        "est déployée en HTTPS, alimentée, sauvegardée et exploitable par l’équipe."
    )
    doc.section("2. Livré depuis REL-001")
    doc.tableau(
        entetes=["Domaine", "Livré"],
        lignes=[
            ["Identité", "Nouveau logo, palette bleu nuit/bleu/azur, icônes Android adaptatives, loader M + cœur animé, nom Motema Store."],
            ["Store", "Accueil avec carrousels sponsorisés, sections éditoriales, jeux sponsorisés, recherche compacte, barre flottante sur toutes les pages, fiche compacte, description repliable, galerie, favoris, avis, hors ligne."],
            ["Installation", "Téléchargement direct, vérification SHA-256, confirmation, progression, reprise de téléchargement, badge de téléchargement, registre des applications installées depuis Motema."],
            ["Développeur", "Inscription publique, formulaire de création simplifié, identifiant de paquet généré, sponsoring avec visuel 16:9 obligatoire, durée, début estimé."],
            ["Administration", "Sponsoring exhaustif, approbation/refus/arrêt, modification des dates/rangs/catégories, liste des administrateurs et ajout d’un administrateur."],
            ["Exploitation", "Docker Compose en production, Caddy TLS, sauvegarde quotidienne, santé, journal d’audit, PWA, OTP affiché tant que SMS non configuré."],
        ],
        largeurs=[3.2, 12.8], taille=8.5,
    )
    doc.section("3. Accès de production")
    doc.tableau(
        entetes=["Surface", "Adresse"],
        lignes=[
            ["Store", MISE_EN_LIGNE + "/"],
            ["APK", MISE_EN_LIGNE + "/telechargements/motema-store-1.0.0.apk"],
            ["Console développeur", DEV_URL + "/"],
            ["Console admin", ADMIN_URL + "/"],
            ["API santé", MISE_EN_LIGNE + "/v1/health"],
        ],
        largeurs=[4.2, 11.8], taille=8.7,
    )
    doc.section("4. Limites de la version")
    doc.puces([
        "SMS réel non branché : le code OTP est affiché dans l’interface.",
        "APK signé avec le keystore de recette ; Play Protect propose l’analyse.",
        "Paiements et facturation désactivés ; sponsoring gratuit.",
        "Sauvegarde locale au VPS ; copie hors site à mettre en place.",
        "Applications de démonstration et jeux à remplacer ou compléter par les contenus définitifs.",
    ])
    doc.section("5. Prochaine étape recommandée")
    doc.paragraphe(
        "Ouvrir la phase d’exploitation : brancher Thelingate, produire la clé de signature définitive, "
        "mettre en place la sauvegarde hors site, puis activer le paiement du sponsoring et les statistiques "
        "de campagne. La base technique est prête pour ces évolutions sans refonte."
    )
    doc.pied(mention="REL-002 — note de version finale Motema Store 1.0.0 · décembre 2026")
    doc.enregistrer(str(SORTIE / "REL-002_Note_de_version_finale.docx"))
    print("REL-002 écrit")


if __name__ == "__main__":
    manuel()
    cloture()
    release()
