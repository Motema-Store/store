"""Dossier de conception Motema Store — MOT-TECH-001 v1.0.

Structure conforme au gabarit TPL-TECH-002 du référentiel REF-SD-001.
"""

import sys
from datetime import date
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parents[1] / "opt" / "docs"))

from docx.enum.text import WD_ALIGN_PARAGRAPH  # noqa: E402
from docx.shared import Cm, Pt  # noqa: E402

from kit.docx_kit import Document, typo  # noqa: E402

SORTIE = ICI / "out"
FIG = SORTIE / "figures"


def tab(doc, **kwargs):
    doc.tableau(**kwargs)
    p = doc.doc.add_paragraph()
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.space_before = Pt(0)


def figure(doc, nom, largeur_cm, legende):
    p = doc.doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(str(FIG / nom), width=Cm(largeur_cm))
    c = doc.doc.add_paragraph()
    c.alignment = WD_ALIGN_PARAGRAPH.CENTER
    c.paragraph_format.space_after = Pt(10)
    r = c.add_run(typo(legende))
    r.italic = True
    r.font.size = Pt(8.5)


def garder_tableau(doc):
    table = doc.doc.tables[-1]
    for row in table.rows[:-1]:
        for cell in row.cells:
            for para in cell.paragraphs:
                para.paragraph_format.keep_with_next = True


# ---------------------------------------------------------------------------
# 1. Couverture des exigences
# ---------------------------------------------------------------------------
COUVERTURE = [
    ("EF-101", "Inscription par téléphone et code", "App + API", "Parcours de recette P1 ; test d’expiration du code"),
    ("EF-102", "Compte retrouvé sur un autre appareil", "API", "Essai sur deux téléphones, même numéro"),
    ("EF-103", "Questionnaire facultatif", "App + API", "Test « Passer » puis modification des réponses"),
    ("EF-104", "Accueil personnalisé sans section vide", "API + reco", "Inspection des six sections avec profil vide"),
    ("EF-105", "Catalogue, catégories, filtres", "App + API", "Jeu de 60 applications, filtres croisés"),
    ("EF-106", "Recherche et suggestions", "API (plein texte)", "Mesure de pertinence sur 30 requêtes"),
    ("EF-107", "Fiche complète, permissions réelles", "App + API", "Comparaison avec le manifeste extrait"),
    ("EF-108", "Favoris", "App + API", "Ajout, retrait, persistance après reconnexion"),
    ("EF-109", "Téléchargement avec reprise et empreinte", "App + CDN", "Coupure réseau à 40 %, contrôle SHA-256"),
    ("EF-110", "Installation native", "App (module Android)", "Installation réelle sur trois appareils"),
    ("EF-111", "File de téléchargements", "App", "Pause, reprise, annulation sur trois fichiers"),
    ("EF-112", "Mes applications et mises à jour", "App + API", "Comparaison version installée et publiée"),
    ("EF-113", "Vérification quotidienne des mises à jour", "App + API", "Notification groupée sur trois mises à jour"),
    ("EF-114", "Notifications et préférences", "API + FCM", "Désactivation d’un type, aucun envoi"),
    ("EF-115", "Signalement", "App + API", "Accusé, suivi, clôture"),
    ("EF-116", "Économie de données", "App", "Confirmation au-delà de 20 Mo en réseau mobile"),
    ("EF-117", "Édition Play sans installation", "App (variante)", "Aucun appel de téléchargement présent dans le binaire"),
    ("EF-201", "Compte développeur vérifié", "Console + API", "Soumission refusée sans vérification"),
    ("EF-202", "Vérification des pièces", "Console admin", "Dossier entreprise approuvé, dossier incomplet refusé"),
    ("EF-203", "Tableau de bord éditeur", "Console + API", "Deux applications, statuts à jour"),
    ("EF-204", "Création d’application, paquet unique", "Console + API", "Refus d’un paquet déjà pris"),
    ("EF-205", "Formulaire six étapes, brouillon", "Console + API", "Fermeture de session au milieu, reprise"),
    ("EF-206", "Téléversement et contrôles immédiats", "API + atelier", "Paquet non signé, code de version égal, refus"),
    ("EF-207", "Gestion des versions", "Console + API", "Suppression d’un brouillon, versions publiées intactes"),
    ("EF-208", "Suivi de soumission", "Console + API", "Observation visible, notification reçue"),
    ("EF-209", "Correction et re-soumission", "Console + API", "Nouvelle soumission, ancienne conservée"),
    ("EF-210", "Page éditeur publique", "API", "Trois applications publiées, aucune suspendue"),
    ("EF-301", "Aucune publication sans décision", "API (règle)", "Tentative de publication directe refusée"),
    ("EF-302", "Contrôles automatiques", "Atelier", "Six paquets piégés, six refus motivés"),
    ("EF-303", "Analyse de sécurité", "Atelier + antivirus", "Rapport sur paquet demandant SMS et contacts"),
    ("EF-304", "Test en environnement isolé", "Atelier + émulateur", "Paquet qui plante au démarrage, rapport d’échec"),
    ("EF-305", "Évaluation fonctionnelle", "Console de validation", "Cinq points annoncés, quatre constatés"),
    ("EF-306", "Décision motivée", "Console + API", "Rejet sans motif refusé"),
    ("EF-307", "Publication et notification", "API + FCM", "Publication en moins d’une minute"),
    ("EF-308", "Onze statuts, historique", "API", "Transition par transition, acteur et date"),
    ("EF-401", "Comptes utilisateurs", "Console admin", "Suspension puis réactivation"),
    ("EF-402", "File de vérification des éditeurs", "Console admin", "Refus motivé notifié"),
    ("EF-403", "Catalogue administrable", "Console admin", "Création d’une sous-catégorie à chaud"),
    ("EF-404", "File de validation", "Console admin", "Affectation de trois soumissions"),
    ("EF-405", "Suspension d’application", "API", "Fiche suspendue, mise à jour bloquée"),
    ("EF-406", "Signalements regroupés", "Console admin", "Trois signalements, une décision"),
    ("EF-407", "Sept rôles, journalisation", "API (RBAC)", "Analyste tentant une suspension : refus journalisé"),
    ("EF-408", "Statistiques et audit", "Console + API", "Entrée d’audit complète après décision"),
    ("EF-501", "Recommandation à froid", "Reco (lot 5)", "Profil commerce, applications commerciales en tête"),
    ("EF-502", "Recommandation par interactions", "Reco (lot 5)", "Trois téléchargements Finance, remontée mesurée"),
    ("EF-503", "Contrôle utilisateur", "App + reco", "Désactivation : accueil identique pour tous"),
    ("EF-601", "Édition Play", "App (variante)", "Binaire sans module d’installation"),
    ("EF-602", "Site officiel et empreinte", "Site + CDN", "Empreinte affichée égale au fichier servi"),
    ("EF-603", "Deux éditions compatibles", "Build + signature", "Installation croisée sans perte de compte"),
    ("EF-604", "Mise à jour du store lui-même", "App + API", "Nouvelle version proposée sans blocage"),
]

# ---------------------------------------------------------------------------
# 4. Modèle de données
# ---------------------------------------------------------------------------
ENTITES = [
    ("utilisateur", "id, téléphone (E.164, unique), nom, statut, créé_le, dernier_accès", "id_utilisateur"),
    ("profil", "profession, centres d’intérêt, jeux, mis_à_jour_le", "id_profil (= utilisateur)"),
    ("appareil", "modèle, niveau_api, abi, densité, langue, empreinte_appareil", "id_appareil"),
    ("secteur", "libellé, actif", "id_secteur"),
    ("editeur", "type, nom_public, pays, ville, description, site, logo, statut_vérification", "id_editeur"),
    ("compte_editeur", "courriel, mot_de_passe_hash, second_facteur, editeur_id, rôle", "id_compte"),
    ("application", "package_name (unique), nom, slug, rubrique, catégorie_id, description courte et longue, public cible, statut", "id_application"),
    ("categorie", "libellé, rubrique, catégorie_parent, ordre", "id_catégorie"),
    ("version", "version_name, version_code, min_sdk, cible_sdk, abis, langues, taille, empreinte_certificat, notes, statut, publiée_le", "id_version"),
    ("artefact", "type (APK, AAB, OBB), sha256, taille_octets, url_objet, créé_le", "id_artefact"),
    ("capture", "type (icône, capture, bannière, vidéo), url, largeur, hauteur, ordre", "id_capture"),
    ("soumission", "référence, statut, soumise_le, affectée_le, décidée_le, version_id", "id_soumission"),
    ("controle", "type, résultat, détail_json, rapport_url, exécuté_le, durée_ms", "id_contrôle"),
    ("decision", "résultat, motif_code, motif_texte, décideur_id, horodatage", "id_décision"),
    ("telechargement", "utilisateur_id (nullable), appareil_id, version_id, horodatage, octets_servis, source", "id_téléchargement"),
    ("interaction", "type (recherche, consultation, favori, installation), cible_id, horodatage", "id_interaction"),
    ("favori", "utilisateur_id, application_id, ajouté_le", "clé composite"),
    ("signalement", "cible_type, cible_id, motif, texte, statut, auteur_id, traité_le", "id_signalement"),
    ("message_soumission", "soumission_id, auteur, corps, horodatage", "id_message"),
    ("journal_audit", "acteur_id, acteur_type, action, cible_type, cible_id, avant_json, après_json, horodatage", "id_journal"),
]

CONTRAINTES = [
    ("package_name unique", "application", "Deux applications au même identifiant de paquet, donc une seule installable"),
    ("(application_id, version_code) unique", "version", "Deux versions au même code : Android ne sait pas laquelle installer"),
    ("version_code strictement croissant", "version", "Mise à jour impossible ou rétrogradation silencieuse"),
    ("sha256 unique", "artefact", "Deux artefacts identiques stockés deux fois, et un remplacement non détecté"),
    ("téléphone unique (E.164)", "utilisateur", "Un numéro portant deux comptes, donc deux historiques"),
    ("statut dans une liste fermée", "soumission, application, version", "Publication d’un état non prévu par la machine à états"),
    ("décision obligatoire avant publication", "soumission", "Application en ligne sans qu’aucun humain n’ait tranché"),
    ("journal_audit en ajout seul", "journal_audit", "Effacement de la trace d’une décision contestée"),
]

MIGRATIONS = [
    "001 — comptes : utilisateur, appareil, profil, secteur",
    "002 — éditeurs : editeur, compte_editeur, vérification",
    "003 — catalogue : catégorie, application, version, artefact, capture",
    "004 — publication : soumission, contrôle, décision, message",
    "005 — usages : téléchargement, favori, interaction, signalement",
    "006 — exploitation : journal_audit, index de recherche, vues de statistiques",
]

ROUTES = [
    ("Authentification", "POST /auth/otp/request · POST /auth/otp/verify · POST /auth/refresh · POST /auth/logout · POST /auth/device · POST /console/sessions", "Public, puis jeton utilisateur ou console"),
    ("Profil", "GET et PATCH /me · GET et PUT /me/profile · GET et PUT /me/favorites · GET /me/downloads · PUT /me/preferences · GET /me/notifications", "Jeton utilisateur"),
    ("Catalogue", "GET /home · GET /apps · GET /apps/{slug} · GET /apps/{id}/versions · GET /categories · GET /sectors · GET /publishers/{id} · GET /search", "Public (limité par débit)"),
    ("Téléchargement", "GET /apps/{id}/versions/{vid}/artifact · GET /apps/{id}/updates · POST /downloads", "Jeton utilisateur ou anonyme pour la fiche"),
    ("Signalement", "POST /me/reports · GET /me/reports/{id}", "Jeton utilisateur"),
    ("Console éditeur", "POST /dev/accounts · GET et PATCH /dev/me · GET et POST /dev/apps · PATCH /dev/apps/{id} · POST /dev/apps/{id}/versions · DELETE /dev/apps/{id}/versions/{vid} · POST /dev/versions/{id}/upload-url · POST /dev/versions/{id}/upload-complete · POST /dev/versions/{id}/submit · GET /dev/submissions · GET /dev/submissions/{id} · POST /dev/submissions/{id}/messages", "Jeton console, éditeur vérifié"),
    ("Administration", "GET /admin/users · POST /admin/users/{id}/suspend · GET /admin/publishers · POST /admin/publishers/{id}/verify · GET /admin/submissions · GET /admin/submissions/{id} · GET /admin/team · PUT /admin/submissions/{id}/assign · POST /admin/submissions/{id}/decision · GET et POST /admin/catalog · GET /admin/reports · POST /admin/reports/{id}/resolve · POST /admin/apps/{id}/suspend · GET /admin/stats · GET /admin/audit", "Jeton console, rôle habilité"),
    ("Interne", "POST /internal/scan-callback · POST /internal/publish · POST /internal/reindex", "Réseau interne, signature partagée"),
]

ERREURS = [
    ("400", "Mauvais format", "Requête acceptée mais données invalides ; dit quel champ."),
    ("401", "Jeton absent, expiré ou révoqué", "Le client renouvelle puis se reconnecte."),
    ("403", "Rôle ou périmètre insuffisant", "Jamais utilisé pour masquer l’existence d’une ressource d’un autre éditeur : voir 404."),
    ("404", "Ressource absente ou hors périmètre", "Un éditeur qui demande l’application d’un autre reçoit 404, pas 403."),
    ("409", "Conflit", "Paquet déjà pris, version déjà soumise, transition interdite."),
    ("422", "Paquet refusé par les contrôles", "Signature, code de version, version minimale : le motif accompagne."),
    ("429", "Débit dépassé", "Codes par numéro, recherche par adresse, téléversement par compte."),
    ("500", "Erreur interne", "Journalisée avec un identifiant de corrélation rendu au client."),
]

PERMISSIONS = [
    ("Consulter les comptes et les éditeurs", "oui", "oui", "non", "non", "non"),
    ("Vérifier un éditeur", "oui", "oui", "non", "non", "non"),
    ("Suspendre un compte utilisateur", "oui", "oui", "non", "non", "non"),
    ("Affecter une soumission", "oui", "oui", "oui", "non", "non"),
    ("Décider d’une publication", "oui", "oui", "oui", "non", "non"),
    ("Exécuter les tests techniques", "oui", "non", "non", "oui", "non"),
    ("Modifier catégories et mises en avant", "oui", "oui", "non", "non", "oui"),
    ("Traiter un signalement", "oui", "oui", "non", "non", "oui"),
    ("Consulter statistiques et audit", "oui", "oui", "non", "non", "oui"),
]

MENACES = [
    ("Repaquetage d’une application connue sous un autre nom", "Signature différente de celle de l’éditeur légitime",
     "Empreinte du certificat stockée et comparée à chaque version ; contrôle visuel de la marque ; procédure de réclamation."),
    ("Paquet malveillant publié", "Exécution de code indésirable chez l’utilisateur",
     "Analyse multi-moteurs, bac à sable, permissions sensibles signalées, décision humaine, retrait en moins d’une heure."),
    ("Vol de la clé de signature d’un éditeur", "Publication d’une mise à jour falsifiée",
     "Détection du changement de certificat, suspension automatique en attente, rotation tracée avec preuve."),
    ("Faux éditeur ou usurpation d’identité", "Confiance accordée à une application frauduleuse",
     "Vérification des pièces avant première publication, unicité du nom public, contrôle du domaine du site."),
    ("Abus d’envoi de codes (coût et harcèlement)", "Facture SMS et nuisances",
     "Plafonds par numéro et par adresse, délai entre envois, alerte de pic, blocage temporaire."),
    ("Falsification d’un artefact en transit", "Installation d’un fichier corrompu",
     "HTTPS, empreinte SHA-256 vérifiée côté client, URL de téléchargement signée et à durée courte."),
    ("Abus de pouvoir d’un administrateur", "Suspension ou publication injustifiée",
     "Séparation des rôles, motif obligatoire, journal en ajout seul, revue mensuelle des décisions."),
    ("Aspiration du catalogue", "Copie des fiches et des fichiers par un concurrent",
     "Limitation de débit, URL signées, détection de schémas d’accès anormaux, filigrane sur les captures."),
]

PERF = [
    ("Accueil applicatif", "Moins de 800 ms pour 6 sections", "Au-delà de 20 sections calculées à la volée, passer à un cache précalculé par profil type."),
    ("Recherche", "Moins de 500 ms sur 500 applications", "Au-delà de 20 000 documents, PostgreSQL plein texte ne suffit plus : index de recherche dédié."),
    ("Fiche application", "Moins de 300 ms", "Le nombre de captures et de versions est la variable ; plafonner à 8 captures et 20 versions affichées."),
    ("Téléversement", "Moins de 2 min pour 100 Mo", "Le temps de calcul de l’empreinte devient dominant : calcul en flux pendant le transfert."),
    ("Téléchargement", "Débit supérieur à 70 % du lien", "Sans cache régional, la bande passante du serveur d’origine plafonne vers 5 000 fichiers par jour."),
    ("Analyse de sécurité", "Moins de 20 min par paquet", "File saturée au-delà de 40 analyses simultanées : ajouter un ouvrier, pas une machine plus grosse."),
    ("Stockage", "100 Go au lancement, +15 Go par mois", "Au-delà de 1 To, revoir la politique de conservation des anciennes versions."),
]

CONFIG = [
    ("DATABASE_URL", "aucun", "Chaîne de connexion PostgreSQL"),
    ("REDIS_URL", "aucun", "File de validation, cache, verrous"),
    ("S3_ENDPOINT · S3_BUCKET · S3_KEY · S3_SECRET", "aucun", "Stockage des paquets et des images"),
    ("CDN_BASE_URL", "aucun", "Domaine de diffusion des téléchargements"),
    ("JWT_PRIVATE_KEY · JWT_PUBLIC_KEY", "aucun", "Signature des jetons ; clé différente par environnement"),
    ("OTP_PROVIDER_KEY · OTP_SENDER_ID", "aucun", "Passerelle SMS ; deux fournisseurs configurés pour la bascule"),
    ("FCM_PROJECT · FCM_SERVICE_ACCOUNT", "aucun", "Notifications push"),
    ("SCAN_API_KEY", "aucun", "Analyse antivirus et bac à sable"),
    ("MAX_PACKAGE_BYTES", "2 147 483 648", "Taille maximale d’un paquet téléversé"),
    ("DOWNLOAD_URL_TTL", "900", "Durée de validité d’une URL de téléchargement, en secondes"),
    ("SANDBOX_IMAGE · SANDBOX_TIMEOUT", "android-34 / 900", "Image d’émulateur et délai maximal d’un test isolé"),
    ("FEATURE_PLAYLESS_EDITION", "false", "Active le module d’installation ; désactivé dans l’édition Play"),
]

TESTS = [
    ("Unitaire", "Règles de publication : unicité, version croissante, transitions d’état, calcul du statut", "À chaque livraison, bloquant"),
    ("Contrat", "Schémas des routes /v1, codes d’erreur, pagination", "À chaque livraison, bloquant"),
    ("Intégration", "Chaîne complète sur un paquet de recette : téléversement, contrôles, analyse, test isolé, décision, publication", "À chaque livraison de la chaîne, bloquant"),
    ("Bout en bout", "Cinq parcours du cahier des charges sur émulateur puis appareils réels", "Quotidien, bloquant"),
    ("Sécurité", "Paquet piégé, signature falsifiée, permissions abusives, injection sur les routes de recherche", "À chaque livraison, bloquant"),
    ("Charge", "5 000 téléchargements par jour simulés, 200 soumissions en file", "Avant chaque porte, non bloquant mais mesuré"),
    ("Matériel", "Six appareils réels, dont un Android 8 et un appareil à surcouche restrictive", "À chaque version de recette, manuel"),
]

ALTERNATIVES = [
    ("Servir directement les AAB",
     "Un AAB n’est pas installable : Android attend des APK. Il faudrait imposer à l’utilisateur un outil de conversion. Écarté : la plateforme produit les splits avec bundletool et ne sert que des APK."),
    ("Servir un APK universel unique",
     "Plus simple, mais ajoute 20 à 40 % de taille et prive des bénéfices du découpage. Retenu comme repli lorsque la génération de splits échoue, pas comme défaut."),
    ("Client Kotlin natif, sans Flutter",
     "Plus direct pour l’installation, mais il contredirait le standard de pile et ferait vivre deux façons d’écrire une application dans l’entreprise. Écarté en décembre 2026 : le client est en Flutter, avec un canal de plateforme Kotlin limité à l’installation, à la signature et au téléchargement en arrière-plan."),
    ("Distribution Play d’abord, site ensuite",
     "Plus simple à faire adopter, mais expose le produit entier à un refus de Google et prive l’utilisateur de la fonction qui fait la différence. Écarté : deux éditions, site d’abord."),
    ("Recherche sur moteur dédié dès la première version",
     "Coût d’exploitation d’un cluster pour 500 applications. Écarté au lancement ; PostgreSQL plein texte suffit jusqu’à 20 000 documents, point de bascule documenté."),
    ("Stockage objet géré par un fournisseur cloud avec CDN intégré",
     "Moins d’exploitation, coût en devises et dépendance de réseau international. Retenu comme option ; MinIO et un cache auto-hébergé restent la configuration par défaut, réversible."),
    ("Édition Play avec un drapeau de fonctionnalité",
     "Un binaire unique qui active l’installation par configuration est plus simple à construire, mais revient à embarquer du code de distribution dans l’édition Play — précisément ce que la politique Google interdit. Écarté : deux variantes de compilation, pas un drapeau."),
]

RISQUES_TECH = [
    ("Surcouches constructeur bloquant l’installation", "L’utilisateur ne peut pas installer malgré l’autorisation", "Détection du constructeur, écran d’aide par marque, journal de refus pour mesurer la fréquence réelle."),
    ("Google Play Protect signalant Motema Store", "Avertissement à l’installation, abandon de l’utilisateur", "Signature stable, réputation construite, page de vérification publiée, aucune permission inutile."),
    ("Splits générés incompatibles avec l’appareil", "Installation refusée ou application qui plante", "Génération à partir des caractéristiques déclarées par l’appareil, repli sur l’APK universel, contrôle de cohérence avant service."),
    ("Atelier de test trop lent", "File qui s’allonge, délai de validation subi par les éditeurs", "Parallélisation par ouvrier, délai cible par paquet, priorité aux mises à jour simples, mesure continue."),
    ("Croissance du stockage non maîtrisée", "Coût d’infrastructure et sauvegardes lentes", "Conservation de toutes les versions publiées, purge programmée des brouillons et des paquets rejetés après 90 jours."),
    ("Recommandation à froid décevante", "Accueil identique pour tous, promesse non tenue", "Sections éditoriales en repli, mesure de la diversité, révision manuelle des premières semaines."),
    ("Dépendance à un seul fournisseur SMS", "Inscription impossible si le fournisseur tombe", "Deux fournisseurs configurés, bascule manuelle documentée, surveillance du taux de livraison."),
]

LOTS = [
    ("M0", "Socle : dépôt, intégration continue, environnements, schéma de base, authentification par code, catalogue en lecture", "Connexion et catalogue consultable"),
    ("M1", "Application Android : accueil, recherche, fiche, téléchargement avec reprise, installation, mes applications", "Une application installée depuis le store, mise à jour comprise"),
    ("M2", "Console développeur : compte, vérification, création d’application, formulaire, téléversement, versions", "Une soumission complète déposée"),
    ("M3", "Chaîne de validation : contrôles automatiques, analyse de sécurité, test isolé, rapport", "Un paquet piégé arrêté avant publication"),
    ("M4", "Administration : file, décisions, catalogue, utilisateurs, signalements, rôles, audit", "Publication décidée et tracée de bout en bout"),
    ("M5", "Recommandation, notifications, statistiques", "Accueil personnalisé par secteur, notification de mise à jour"),
    ("M6", "Édition Play, site officiel, durcissement, supervision, sauvegardes, recette", "Mise en service décidée en porte G5"),
]


def main() -> None:
    doc = Document(org="Motema Technologies", division="Motema Store — dossier de conception logiciel")

    doc.bandeau()
    doc.reference(
        reference="MOT-TECH-001 — version 1.0",
        objet="Dossier de conception : architecture, données, interfaces, sécurité et découpage",
        ville="Kinshasa",
        le=date(2026, 12, 12),
    )
    doc.titre("Dossier de conception")

    tab(
        doc,
        entetes=["Champ", "Valeur"],
        lignes=[
            ["Référence", "MOT-TECH-001"],
            ["Version", "1.0 — soumise à validation"],
            ["Statut", "En revue — non approuvé"],
            ["Porte associée", "G3 — conception validée"],
            ["Niveau de projet", "T3 — nouveau produit"],
            ["Gabarit appliqué", "TPL-TECH-002 — dossier de conception"],
            ["Cahier des charges couvert", "MOT-CDC-001, version 1.0"],
            ["Référentiel et standards", "REF-SD-001 ; STD-DEV-001 (sous réserve de la décision de pile)"],
            ["Rédacteur", "Équipe technique Motema Technologies"],
            ["Approbateur", "Responsable technique, et référent sécurité (données personnelles et paquets)"],
            ["Date", "12 décembre 2026"],
        ],
        largeurs=[5.2, 10.8],
        alignements=["g", "g"],
    )
    doc.paragraphe(
        "Note de lecture. Ce document répond à une seule question : comment construit-on ce qui est décrit "
        "dans MOT-CDC-001, et pourquoi de cette façon. Il contient des décisions — pile, découpage, "
        "contrats, contraintes — et les raisons de ces décisions. Les exigences du cahier des charges sont "
        "reprises telles quelles ; aucune n’est reformulée ni complétée ici."
    )
    doc.paragraphe(
        "Ce que ce document n’est pas. Ce n’est pas le cahier des charges, qui décrit le besoin et se "
        "valide avant. Ce n’est pas un manuel d’exploitation, ni un dossier d’homologation Google Play. "
        "Les prix, les seuils commerciaux et le modèle de rémunération des éditeurs n’y figurent pas : "
        "ils relèvent de la Direction et ne conditionnent aucune décision technique de cette version."
    )

    # ------------------------------------------------------------------ 1
    doc.section("1. Exigences couvertes")
    doc.paragraphe(
        "Chaque exigence du cahier des charges est reliée à son composant et à sa preuve. Une exigence "
        "partiellement couverte est nommée comme telle ; aucune ne disparaît du tableau."
    )
    tab(
        doc,
        entetes=["ID", "Exigence", "Composant", "Preuve attendue"],
        lignes=[[i, e, c, p] for i, e, c, p in COUVERTURE],
        largeurs=[1.5, 5.6, 3.5, 5.4],
        alignements=["c", "g", "g", "g"],
        taille=8.2,
    )
    doc.paragraphe(
        "Couverture à ce stade. Les exigences EF-501 et EF-502 sont couvertes par une conception de "
        "recommandation volontairement simple (section 2) et ne seront mesurées qu’au lot M5. Les "
        "exigences EF-601 à EF-603 dépendent de la variante de compilation décrite en annexe A : elles "
        "sont conçues, non encore vérifiées."
    )

    # ------------------------------------------------------------------ 2
    doc.section("2. Solution proposée")
    doc.paragraphe(
        "Trois surfaces, un seul cœur. L’utilisateur dispose d’une application Android native qui parle à "
        "une API unique ; les deux consoles sont des applications web qui parlent à la même API, avec des "
        "jetons et des rôles différents. Les paquets sont stockés dans un stockage objet, diffusés par un "
        "cache de téléchargement, et ne deviennent visibles qu’après une décision enregistrée. La "
        "validation s’exécute dans des conteneurs isolés qui ne partagent rien avec la production."
    )
    doc.puces(
        [
            "Une seule règle de publication, côté serveur : le client ne décide jamais qu’une version est publiable.",
            "Le paquet publié est immuable ; une correction est une nouvelle version, jamais un remplacement de fichier.",
            "L’application Android est écrite en Flutter, conformément au standard de pile. L’installation, la vérification de signature et le téléchargement en arrière-plan passent par un canal de plateforme Kotlin, limité à ces trois interfaces ; tout le reste — écrans, navigation, état, appels réseau — reste en Dart.",
            "L’édition Play est une variante de compilation sans module d’installation, pas un binaire unique piloté par un drapeau.",
            "Le stockage et la diffusion sont séparés : le stockage garde tout, le cache ne sert que ce qui est publié.",
            "La recommandation de la première version est explicable : elle s’appuie sur ce que l’utilisateur a déclaré et sur les interactions, jamais sur une déduction sensible.",
        ]
    )

    # ------------------------------------------------------------------ 3
    doc.section("3. Architecture")
    doc.paragraphe(
        "Le schéma ci-dessous situe les nœuds réels et le sens des flux. Deux points méritent d’être lus "
        "avant le tableau : les consoles web n’ont aucun accès direct à la base, et l’atelier de validation "
        "n’écrit jamais dans le catalogue — il produit un rapport que la décision consomme."
    )
    figure(doc, "architecture.png", 16.0,
           "Figure 1 — Architecture : trois clients, une API, trois services de données, un atelier isolé et un cache de diffusion.")

    tab(
        doc,
        entetes=["Composant", "Rôle", "Technologie"],
        lignes=[
            ["Application Android", "Catalogue, recherche, fiche, téléchargement, installation, mises à jour", "Flutter 3.5x (Dart, Material 3), canal natif Kotlin pour PackageInstaller et le téléchargement, stockage local chiffré"],
            ["API", "Authentification, catalogue, soumissions, décisions, statistiques", "NestJS, TypeScript, REST /v1, jetons JWT courts"],
            ["Consoles web", "Console développeur et console d’administration", "Next.js, rendu serveur, même API que le mobile"],
            ["Base de données", "Données métier, journaux, index de recherche", "PostgreSQL 16, recherche plein texte, migrations versionnées"],
            ["File et cache", "Validation asynchrone, notifications, verrous, compteurs", "Redis"],
            ["Stockage objet", "Paquets, icônes, captures, rapports", "S3 compatible (MinIO), empreintes SHA-256"],
            ["Diffusion", "Téléchargement des paquets, reprise de transfert", "Cache HTTP avec support des requêtes partielles"],
            ["Atelier de validation", "Contrôles automatiques, analyse de sécurité, tests isolés", "Conteneurs, émulateurs Android, APK Analyzer, MobSF, antivirus"],
            ["Notifications", "Codes d’inscription et messages applicatifs", "Passerelle SMS, Firebase Cloud Messaging"],
        ],
        largeurs=[3.6, 7.4, 5.0],
        alignements=["g", "g", "g"],
        taille=8.8,
    )

    doc.paragraphe(
        "Flux d’installation. L’application demande l’URL d’un artefact ; l’API vérifie que la version est "
        "publiée, choisit le jeu de splits correspondant aux caractéristiques de l’appareil (architecture, "
        "densité, langue) et renvoie des URLs signées à durée courte, avec la taille et l’empreinte. "
        "L’application télécharge, vérifie l’empreinte, puis ouvre une session d’installation Android. "
        "L’événement d’installation est remonté après coup, jamais avant : un échec d’installation ne doit "
        "pas compter comme un téléchargement réussi."
    )
    doc.paragraphe(
        "Flux de publication. L’éditeur téléverse un paquet ; l’API calcule l’empreinte en flux, vérifie la "
        "signature et le code de version, stocke l’artefact et crée une soumission en statut « soumise ». "
        "Les contrôles automatiques s’exécutent dans l’atelier, qui dépose un rapport. Un validateur affecté "
        "exécute le test isolé, contrôle les cinq points annoncés, puis enregistre une décision. La "
        "publication est un effet de cette décision : elle n’a pas de route publique."
    )
    doc.paragraphe(
        "Séparation des environnements. L’atelier de validation ne voit ni la base de production ni les "
        "clés de signature. Il reçoit un paquet, rend un rapport, et rien d’autre. C’est cette séparation "
        "qui rend crédible l’affirmation « les applications non fiables ne sont jamais exécutées sur un "
        "poste de travail »."
    )
    doc.paragraphe(
        "File d’attente. Toutes les opérations longues — analyse, test isolé, génération de splits, envoi de "
        "notifications — passent par la file. Un redémarrage ne perd rien : chaque travail est repris à son "
        "dernier état enregistré, et un travail interrompu trois fois passe en échec motivé plutôt que de "
        "boucler indéfiniment."
    )

    # ------------------------------------------------------------------ 4
    doc.section("4. Modèle de données")
    doc.paragraphe(
        "Le modèle est présenté en trois vues, comme un modèle conceptuel : les entités et leurs "
        "associations, sans les index ni les types. Le passage au physique — clés, contraintes, ordre des "
        "migrations — figure aux sections 4.4 et 4.5."
    )
    doc.paragraphe(
        "Lecture des cardinalités : elles se lisent depuis l’entité citée en premier. « Un UTILISATEUR "
        "utilise zéro ou plusieurs APPAREILS (0,n) ; un APPAREIL appartient à un et un seul UTILISATEUR "
        "(1,1) »."
    )

    doc.doc.add_page_break()
    doc.section("4.1 Vue 1 — Utilisateurs et personnalisation")
    doc.paragraphe(
        "L’utilisateur est identifié par son téléphone, jamais par un courriel. Son profil est facultatif "
        "et distinct de son compte : la cardinalité 0,1 côté profil autorise un inscrit qui a passé le "
        "questionnaire. Les interactions sont stockées séparément, ce qui permet de les désactiver sans "
        "toucher au profil déclaré."
    )
    figure(doc, "mcd-1-utilisateurs.png", 16.0,
           "Figure 2 — UTILISATEUR, PROFIL, APPAREIL, SECTEUR et INTERACTION.")
    tab(
        doc,
        entetes=["Association", "Entités et cardinalités", "Règle"],
        lignes=[
            ["DÉCRIRE", "UTILISATEUR (1,1) — PROFIL (0,1)", "Un profil au plus par compte ; son absence n’empêche rien."],
            ["UTILISER", "UTILISATEUR (0,n) — APPAREIL (1,1)", "Un appareil appartient à un seul compte ; il peut changer de main après déconnexion."],
            ["RELEVER DE", "PROFIL (0,n) — SECTEUR (1,1)", "Un profil relève d’un secteur unique, choisi dans une liste fermée."],
            ["PRODUIRE", "UTILISATEUR (0,n) — INTERACTION (1,1)", "Toute interaction a un auteur ; elle cesse d’être enregistrée si la personnalisation est désactivée."],
        ],
        largeurs=[3.4, 7.2, 5.4],
        alignements=["g", "g", "g"],
        taille=8.6,
    )

    doc.doc.add_page_break()
    doc.section("4.2 Vue 2 — Éditeurs, applications et versions")
    doc.paragraphe(
        "L’éditeur est l’entité juridique ou la personne ; le compte éditeur est l’identité de connexion. "
        "Les séparer permet à une entreprise de compter plusieurs comptes sans dupliquer l’éditeur, et de "
        "conserver l’historique de publication si un salarié part. La version porte l’empreinte du "
        "certificat : c’est cette donnée, et non la fiche, qui empêche une mise à jour signée par un autre."
    )
    figure(doc, "mcd-2-catalogue.png", 16.0,
           "Figure 3 — ÉDITEUR, APPLICATION, CATÉGORIE, VERSION et ARTEFACT.")
    tab(
        doc,
        entetes=["Association", "Entités et cardinalités", "Règle"],
        lignes=[
            ["PUBLIER", "ÉDITEUR (0,n) — APPLICATION (1,1)", "Une application a un seul éditeur, qui ne change jamais."],
            ["APPARTENIR", "APPLICATION (1,1) — CATÉGORIE (0,n)", "Une catégorie unique ; la sous-catégorie est une catégorie dont le parent est renseigné."],
            ["DÉCLINER", "APPLICATION (0,n) — VERSION (1,1)", "Une application sans version n’est pas publiée ; une version appartient à une seule application."],
            ["CONSTITUER", "VERSION (1,1) — ARTEFACT (1,n)", "Une version porte au moins un artefact : l’original téléversé, puis les splits générés."],
        ],
        largeurs=[3.4, 7.2, 5.4],
        alignements=["g", "g", "g"],
        taille=8.6,
    )

    doc.doc.add_page_break()
    doc.section("4.3 Vue 3 — Soumissions, contrôles et décisions")
    doc.paragraphe(
        "La soumission est l’objet qui porte le travail de validation : elle relie une version, des "
        "contrôles et une décision. Un contrôle appartient à une seule soumission ; une décision est "
        "facultative tant que la soumission est ouverte, ce qui explique la cardinalité 0,1. C’est cette "
        "structure qui rend vérifiable la règle « aucune publication sans décision » : il suffit de "
        "constater qu’une version publiée a une décision."
    )
    figure(doc, "mcd-3-validation.png", 16.0,
           "Figure 4 — VERSION, SOUMISSION, CONTRÔLE et DÉCISION.")
    tab(
        doc,
        entetes=["Association", "Entités et cardinalités", "Règle"],
        lignes=[
            ["FAIRE L’OBJET DE", "APPLICATION (0,n) — SOUMISSION (1,1)", "Une soumission porte sur une application et une version précises."],
            ["SUBIR", "SOUMISSION (1,n) — CONTRÔLE (1,1)", "Toute soumission subit au moins le contrôle automatique ; les autres s’ajoutent."],
            ["RECEVOIR", "SOUMISSION (1,1) — DÉCISION (0,1)", "Une décision close la soumission ; elle n’est jamais modifiée, seulement remplacée par une nouvelle soumission."],
        ],
        largeurs=[3.6, 7.2, 5.2],
        alignements=["g", "g", "g"],
        taille=8.6,
    )

    doc.doc.add_page_break()
    doc.section("4.4 Cycle de vie d’une soumission")
    doc.paragraphe(
        "Onze statuts, dont trois états finaux. Les transitions ne sont pas libres : chaque flèche du "
        "schéma correspond à une opération autorisée dans l’API, et toute autre transition est refusée en "
        "409. Une correction demandée ne modifie pas la soumission : elle en crée une nouvelle, ce qui "
        "conserve la trace de ce qui a été refusé."
    )
    figure(doc, "etats-soumission.png", 16.0,
           "Figure 5 — Cycle de vie d’une soumission ; les états à double cadre sont finaux jusqu’à une nouvelle soumission.")
    tab(
        doc,
        entetes=["Statut", "Entrée", "Sortie autorisée"],
        lignes=[
            ["Brouillon", "Création par l’éditeur", "Soumise, ou suppression"],
            ["Soumise", "Envoi du formulaire", "Vérification automatique"],
            ["Vérification automatique", "Contrôles techniques", "En attente de validation, ou Correction demandée si un contrôle échoue"],
            ["En attente de validation", "File d’attente", "En cours de test"],
            ["En cours de test", "Affectation à un validateur", "Approuvée, Correction demandée, Rejetée"],
            ["Correction demandée", "Décision", "Nouvelle soumission (l’ancienne reste close)"],
            ["Approuvée", "Décision", "Publiée, Archivée"],
            ["Publiée", "Publication effective", "Suspendue"],
            ["Suspendue", "Décision d’administration", "Publiée (réintégration) ou Archivée"],
            ["Rejetée", "Décision", "Archivée"],
            ["Archivée", "Fin de vie", "—"],
        ],
        largeurs=[4.0, 4.8, 7.2],
        alignements=["g", "g", "g"],
        taille=8.6,
    )

    doc.section("4.5 Entités et attributs")
    tab(
        doc,
        entetes=["Table", "Attributs principaux", "Identifiant"],
        lignes=[[t, a, i] for t, a, i in ENTITES],
        largeurs=[3.4, 10.0, 2.6],
        alignements=["g", "g", "g"],
        taille=8.2,
    )

    doc.section("4.6 Contraintes portées par la base")
    doc.paragraphe(
        "Ces contraintes survivent aux imports, aux scripts de correction et aux migrations. Une règle "
        "uniquement vérifiée dans le service se contourne le jour où quelqu’un écrit une requête directe."
    )
    tab(
        doc,
        entetes=["Contrainte", "Table", "Ce qui casse sans elle"],
        lignes=[[c, t, q] for c, t, q in CONTRAINTES],
        largeurs=[4.8, 3.4, 7.8],
        alignements=["g", "g", "g"],
        taille=8.6,
    )

    doc.section("4.7 Ordre des migrations")
    doc.paragraphe(
        "Les migrations sont versionnées et s’exécutent dans cet ordre, en une seule transaction par "
        "fichier. Aucune migration n’est modifiée après avoir été appliquée en recette : on en ajoute une."
    )
    doc.liste_numerotee(MIGRATIONS)

    # ------------------------------------------------------------------ 5
    doc.section("5. API et intégrations")
    doc.paragraphe(
        "L’API expose soixante-deux opérations sous le préfixe /v1, regroupées par domaine. Les réponses sont "
        "paginées par curseur, les écritures acceptent une clé d’idempotence, et chaque erreur porte un "
        "code stable que le client traduit en message. Le contrat OpenAPI versionné (api/openapi.yaml) fait "
        "foi ; ce document en fixe les principes et les routes, pas les schémas champ par champ."
    )
    tab(
        doc,
        entetes=["Domaine", "Routes", "Accès"],
        lignes=[[d, r, a] for d, r, a in ROUTES],
        largeurs=[3.2, 9.6, 3.2],
        alignements=["g", "g", "g"],
        taille=8.2,
    )
    tab(
        doc,
        entetes=["Code", "Signification", "Ce que le client doit faire"],
        lignes=[[c, s, q] for c, s, q in ERREURS],
        largeurs=[1.6, 6.4, 8.0],
        alignements=["c", "g", "g"],
        taille=8.6,
    )
    doc.paragraphe(
        "Codes métier. Au-delà des codes HTTP, les refus portent un code stable : PKG_TAKEN, "
        "VERSION_CONFLICT, SIG_MISMATCH, MIN_SDK_UNSUPPORTED, QUOTA_EXCEEDED, APP_SUSPENDED, "
        "TRANSITION_FORBIDDEN. L’éditeur voit un message en français ; le code sert au support et aux tests."
    )
    doc.paragraphe(
        "Limitation de débit. Les routes d’envoi de code sont limitées par numéro et par adresse ; la "
        "recherche par adresse ; le téléversement par compte éditeur ; les routes publiques par adresse. "
        "Le dépassement répond 429 avec un délai d’attente en secondes, jamais un blocage silencieux."
    )
    doc.paragraphe(
        "Téléversement. Le paquet ne traverse pas l’API : l’éditeur demande une URL signée, dépose le fichier "
        "directement dans le stockage objet, puis confirme. L’empreinte est vérifiée à la confirmation, et un "
        "fichier dont l’empreinte diffère est supprimé. Ce découpage en deux appels remplace l’envoi direct "
        "prévu en version 1.0 du présent document, que le contrat a corrigé : un paquet de deux gigaoctets "
        "immobiliserait un processus HTTP pendant plusieurs minutes."
    )
    doc.paragraphe(
        "Téléchargement. La route d’artefact ne sert pas le fichier : elle renvoie une URL signée, une "
        "durée de validité de quinze minutes, la taille, l’empreinte et la liste des splits attendus. Le "
        "cache de diffusion assure la reprise par requêtes partielles ; l’origine n’est jamais exposée au "
        "client."
    )

    # ------------------------------------------------------------------ 6
    doc.section("6. Sécurité")
    doc.paragraphe(
        "Données à protéger, par ordre de sensibilité : les paquets et leurs empreintes (preuve de ce qui a "
        "été distribué), les comptes et les pièces de vérification des éditeurs, les numéros de téléphone "
        "des utilisateurs, les journaux de décision. Les mots de passe des comptes éditeurs sont hachés "
        "côté serveur ; les codes d’inscription sont stockés hachés et à durée courte ; les secrets "
        "d’infrastructure ne figurent ni dans le code ni dans une image de conteneur."
    )
    tab(
        doc,
        entetes=["Permission", "Super admin", "Admin", "Resp. validation", "Testeur", "Autres rôles"],
        lignes=[[p, a, b, c, d, e] for p, a, b, c, d, e in PERMISSIONS],
        largeurs=[7.2, 1.9, 1.6, 2.2, 1.6, 2.5],
        alignements=["g", "c", "c", "c", "c", "c"],
        taille=8.4,
    )
    doc.paragraphe(
        "Menaces retenues et contrôles. Le tableau ci-dessous n’est pas une liste de souhaits : chaque "
        "ligne correspond à un contrôle implémenté à un lot précis, et à un test de la section 9."
    )
    tab(
        doc,
        entetes=["Menace", "Effet redouté", "Contrôle retenu"],
        lignes=[[m, e, c] for m, e, c in MENACES],
        largeurs=[5.0, 4.4, 6.6],
        alignements=["g", "g", "g"],
        taille=8.2,
    )
    doc.paragraphe(
        "Cloisonnement. Un éditeur ne voit que ses applications : la requête filtre par éditeur, et une "
        "ressource hors périmètre répond 404, pas 403 — l’existence même de l’objet n’est pas révélée. Le "
        "même principe s’applique entre un utilisateur et l’historique d’un autre."
    )
    doc.paragraphe(
        "Journalisation. Les décisions, les suspensions, les vérifications d’éditeur et les changements de "
        "rôle sont journalisés avec la valeur avant et après. Le journal est en ajout seul : aucune route "
        "n’expose de mise à jour ni de suppression. Aucun code d’inscription, aucun jeton, aucun mot de "
        "passe n’y figure."
    )
    doc.paragraphe(
        "Réserve honnête. Aucun test d’intrusion n’a été conduit à ce jour. Le plan de test prévoit un "
        "test externe avant la porte G5 ; tant qu’il n’a pas eu lieu, la sécurité décrite ici est une "
        "conception, pas un constat."
    )

    # ------------------------------------------------------------------ 7
    doc.section("7. Performance et volumétrie")
    doc.paragraphe(
        "Les cibles reprennent celles du cahier des charges. La colonne « point de rupture » dit à partir "
        "de quel volume la conception doit changer : c’est la seule colonne qui évite de découvrir la "
        "limite en production."
    )
    tab(
        doc,
        entetes=["Attendu", "Cible", "Point de rupture"],
        lignes=[[a, b, c] for a, b, c in PERF],
        largeurs=[4.4, 5.6, 6.0],
        alignements=["g", "g", "g"],
        taille=8.4,
    )
    doc.paragraphe(
        "Dimensionnement de départ. Cinq cents applications, six versions conservées en moyenne, "
        "trente-cinq mégaoctets par paquet : environ cent cinq gigaoctets de stockage, plus les images. "
        "Cinq mille téléchargements par jour à la même taille représentent cent soixante-quinze "
        "gigaoctets par jour, soit environ cinq téraoctets par mois. Ce chiffre, à lui seul, impose un "
        "cache de diffusion : servir depuis le stockage d’origine coûterait plus cher que l’hébergement "
        "complet de la plateforme."
    )
    doc.paragraphe(
        "Aucune mesure n’a encore été faite : ce sont des calculs de dimensionnement, pas des relevés. Les "
        "premiers chiffres réels seront obtenus au lot M2, sur les téléchargements de recette, et "
        "remplaceront ces hypothèses dans la version 1.1."
    )

    # ------------------------------------------------------------------ 8
    doc.section("8. Configuration et environnements")
    doc.paragraphe(
        "Trois environnements : développement, recette, production. Chacun a sa base, son stockage et ses "
        "clés. Une clé de production ne doit jamais être disponible en recette, et l’atelier de validation "
        "n’a aucune clé du tout."
    )
    tab(
        doc,
        entetes=["Variable", "Défaut", "Rôle"],
        lignes=[[v, d, r] for v, d, r in CONFIG],
        largeurs=[6.4, 3.2, 6.4],
        alignements=["g", "g", "g"],
        taille=8.4,
    )
    doc.paragraphe(
        "Secrets. Les clés de signature des éditeurs ne sont pas conservées par la plateforme : elle "
        "vérifie l’empreinte du certificat, elle ne signe pas à leur place. Les clés d’infrastructure "
        "vivent dans un coffre, sont tournées à chaque départ d’un membre de l’équipe, et ne sont jamais "
        "affichées dans une console d’administration."
    )
    doc.paragraphe(
        "Particularités par environnement. En développement, l’envoi de SMS est remplacé par un journal "
        "local et un code fixe documenté ; en recette, un numéro de test reçoit réellement les codes pour "
        "vérifier la passerelle ; en production, deux fournisseurs sont configurés et la bascule est "
        "manuelle, décidée par le responsable technique."
    )

    # ------------------------------------------------------------------ 9
    doc.section("9. Plan de test technique")
    doc.paragraphe(
        "Ce qui peut être automatisé l’est, à chaque livraison, et bloque la fusion. Ce qui dépend du "
        "matériel reste manuel, avec une fiche de recette par appareil."
    )
    tab(
        doc,
        entetes=["Niveau", "Ce qui est vérifié", "Exécution"],
        lignes=[[n, c, e] for n, c, e in TESTS],
        largeurs=[2.6, 10.0, 3.4],
        alignements=["g", "g", "g"],
        taille=8.6,
    )
    doc.paragraphe(
        "Jeu de paquets de recette. Six paquets sont construits pour la recette et conservés dans le "
        "dépôt : un paquet sain, un paquet non signé, un paquet dont le code de version est déjà publié, un "
        "paquet plantant au démarrage, un paquet demandant des permissions sensibles, et un paquet dont la "
        "signature diffère de la version précédente. Chacun doit produire un refus précis, et le refus doit "
        "être lisible par un éditeur qui n’est pas technicien."
    )
    doc.paragraphe(
        "Critère de sortie du lot M3. Les six paquets produisent les six refus attendus ; aucun n’atteint "
        "le statut « publiée » ; le rapport de chaque refus est consultable par l’éditeur concerné."
    )

    # ------------------------------------------------------------------ 10
    doc.section("10. Alternatives écartées")
    doc.paragraphe(
        "Chaque option a été étudiée puis écartée pour une raison écrite. C’est la section qui évite de "
        "rediscuter la décision dans six mois, quand quelqu’un proposera de « simplifier »."
    )
    tab(
        doc,
        entetes=["Option", "Raison de l’écartement"],
        lignes=[[o, r] for o, r in ALTERNATIVES],
        largeurs=[5.4, 10.6],
        alignements=["g", "g"],
        taille=8.4,
    )

    # ------------------------------------------------------------------ 11
    doc.section("11. Risques techniques")
    tab(
        doc,
        entetes=["Risque", "Effet", "Mesure"],
        lignes=[[r, e, m] for r, e, m in RISQUES_TECH],
        largeurs=[4.8, 6.4, 4.8],
        alignements=["g", "g", "g"],
        taille=8.2,
    )

    # ------------------------------------------------------------------ 12
    doc.section("12. Découpage")
    doc.paragraphe(
        "Sept lots, dans cet ordre. Chaque lot se termine par quelque chose de démontrable : un lot qui ne "
        "montre rien n’est pas un lot, c’est une durée."
    )
    tab(
        doc,
        entetes=["Lot", "Contenu", "Démontrable à la fin"],
        lignes=[[l, c, d] for l, c, d in LOTS],
        largeurs=[1.4, 9.6, 5.0],
        alignements=["c", "g", "g"],
        taille=8.4,
    )

    # ------------------------------------------------------------------ annexes
    doc.doc.add_page_break()
    doc.section("Annexe A — Anatomie d’un paquet et règles de signature")
    doc.paragraphe(
        "Un APK est une archive signée. Android ne se contente pas de vérifier l’intégrité : il compare le "
        "certificat au précédent pour décider si une mise à jour est légitime. Une mise à jour signée d’une "
        "autre clé est refusée par le système, et l’utilisateur doit désinstaller puis réinstaller — ce qui "
        "efface ses données. C’est pourquoi l’empreinte du certificat est stockée à chaque version, "
        "comparée à la précédente, et affichée en cas d’écart."
    )
    doc.paragraphe(
        "AAB et splits. Un AAB n’est pas un fichier installable : c’est un format de publication dont on "
        "tire, pour un appareil donné, un ensemble d’APK — un pour le code, d’autres pour les ressources "
        "selon la densité et la langue. Deux conséquences pour la plateforme : les paquets sont générés à "
        "partir des caractéristiques déclarées par l’appareil, et ils s’installent en une seule session "
        "d’installation, jamais l’un après l’autre."
    )
    tab(
        doc,
        entetes=["Élément", "Ce que la plateforme en fait", "Ce qu’elle refuse"],
        lignes=[
            ["Signature (schémas v2 et v3)", "Lit le certificat, calcule l’empreinte, la stocke sur la version", "Paquet non signé, signature illisible, certificat différent sans rotation déclarée"],
            ["Code de version", "Compare au dernier code publié du même paquet", "Code égal ou inférieur, code déjà utilisé par une version retirée"],
            ["Version minimale d’Android", "Vérifie la cohérence avec les appareils visés", "Valeur absente, supérieure à la version cible déclarée"],
            ["Architectures", "Vérifie la présence d’au moins arm64 ou armv7", "Paquet ne contenant aucune architecture compatible"],
            ["Empreinte SHA-256", "Calculée en flux au téléversement, figée", "Empreinte recalculée différente au moment du service"],
            ["Rotation de clé", "Acceptée si la preuve de rotation accompagne la soumission", "Changement silencieux de certificat"],
        ],
        largeurs=[4.0, 6.4, 5.6],
        alignements=["g", "g", "g"],
        taille=8.4,
    )

    doc.section("Annexe B — Conformité Google Play")
    doc.paragraphe(
        "La politique de Google Play encadre strictement les applications qui installent ou mettent à jour "
        "d’autres applications. Une boutique tierce n’y est pas admise comme telle : l’édition Play est donc "
        "conçue comme un catalogue avec redirection, sans module d’installation et sans mécanisme de mise "
        "à jour interne. Ce n’est pas une restriction technique que l’on contourne, c’est le périmètre "
        "autorisé."
    )
    tab(
        doc,
        entetes=["Point", "Édition Play", "Édition site officiel"],
        lignes=[
            ["Téléchargement d’un paquet par l’application", "Absent du binaire", "Présent"],
            ["Installation d’une application tierce", "Absente ; renvoi vers la fiche Play", "Présente, avec autorisation Android"],
            ["Mise à jour de Motema Store lui-même", "Par Google Play uniquement", "Par le mécanisme interne"],
            ["Mise à jour des applications installées", "Par Google Play", "Par Motema Store"],
            ["Identifiant d’application et clé de signature", "Identiques aux deux éditions", "Identiques aux deux éditions"],
            ["Code de version", "Commun", "Commun"],
        ],
        largeurs=[6.2, 5.6, 4.2],
        alignements=["g", "g", "g"],
        taille=8.4,
    )
    doc.paragraphe(
        "Conséquences de conception. Les deux variantes sortent de la même base de code, avec un module "
        "d’installation compilé uniquement dans l’édition site. Un drapeau de configuration ne suffit pas : "
        "le code de distribution serait présent dans le binaire Play, ce qui est précisément ce que la "
        "politique interdit. La décision est donc une décision de compilation, vérifiable en inspectant le "
        "binaire livré."
    )
    doc.paragraphe(
        "Risque résiduel. Google peut refuser l’édition Play même sans module d’installation, en "
        "considérant la fonction de catalogue comme une incitation à sortir de son écosystème. Le dépôt est "
        "donc préparé tôt, la réponse est attendue avant le lot M6, et le lancement ne dépend pas d’elle : "
        "le site officiel est le canal principal."
    )

    doc.section("Annexe C — Liste de contrôle avant la porte G3")
    tab(
        doc,
        entetes=["Point", "État"],
        lignes=[
            ["Toutes les exigences du cahier des charges sont couvertes ou nommées comme non couvertes.", "Fait — section 1"],
            ["La solution est expliquée en cinq lignes compréhensibles par le sponsor.", "Fait — section 2"],
            ["L’architecture est un schéma, pas un paragraphe.", "Fait — figure 1"],
            ["Le modèle de données couvre les exigences, avec ses contraintes.", "Fait — section 4"],
            ["Les routes et les codes d’erreur sont fixés.", "Fait — section 5"],
            ["Les menaces ont un contrôle associé.", "Fait — section 6"],
            ["Les volumétries et points de rupture sont écrits.", "Fait — section 7"],
            ["Les variables d’environnement et les secrets sont listés.", "Fait — section 8"],
            ["Le plan de test distingue automatique et manuel.", "Fait — section 9"],
            ["Les alternatives écartées sont argumentées.", "Fait — section 10"],
            ["La pile est ratifiée : Flutter pour le client, canal natif limité à l’installation.", "Tranché — décembre 2026"],
            ["Un test d’intrusion a été planifié avec une date.", "Ouvert — à planifier avant G5"],
        ],
        largeurs=[12.0, 4.0],
        alignements=["g", "g"],
        taille=8.8,
    )
    doc.paragraphe(
        "Les deux points ouverts relèvent de la Direction pour le premier, du responsable technique pour "
        "le second. Aucun des deux ne bloque la validation de la conception : ils bloquent la mise en "
        "service."
    )

    doc.section("Journal des révisions")
    tab(
        doc,
        entetes=["Version", "Date", "Nature", "Auteur"],
        lignes=[
            ["1.0", "12/12/2026",
             "Version initiale : architecture, modèle de données, interfaces, sécurité, découpage, conformité Play",
             "Équipe technique"],
        ],
        largeurs=[2.0, 2.6, 8.6, 2.8],
        alignements=["c", "c", "g", "g"],
    )

    doc.section("Approbation — porte G3")
    doc.doc.paragraphs[-1].paragraph_format.keep_with_next = True
    tab(
        doc,
        entetes=["Rôle", "Nom", "Décision", "Date", "Visa"],
        lignes=[
            ["Responsable technique", "", "Approuvé / à corriger / refusé", "", ""],
            ["Référent sécurité", "", "Approuvé / à corriger / refusé", "", ""],
            ["Direction générale (pile retenue)", "", "Approuvé / à corriger / refusé", "", ""],
        ],
        largeurs=[4.6, 4.0, 4.4, 1.8, 1.2],
        alignements=["g", "g", "g", "c", "c"],
        taille=9,
    )
    garder_tableau(doc)

    doc.pied(mention="MOT-TECH-001 — dossier de conception · version 1.0 · en revue")
    chemin = doc.enregistrer(str(SORTIE / "MOT-TECH-001_Dossier_de_conception.docx"))
    print(chemin)


if __name__ == "__main__":
    main()
