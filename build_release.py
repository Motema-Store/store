"""Note de version Motema Store 1.0.0 — REL-001."""

import sys
from datetime import date
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parents[1] / "opt" / "docs"))

from docx.shared import Pt  # noqa: E402

from kit.docx_kit import Document  # noqa: E402

SORTIE = ICI / "out"
SORTIE.mkdir(exist_ok=True)


def tab(doc, **kwargs):
    doc.tableau(**kwargs)
    p = doc.doc.add_paragraph()
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.space_before = Pt(0)


LIVRE = [
    ("API", "61 opérations, 28 tables, 3 migrations appliquées, 5 comptes de console",
     "OpenAPI validé, recette de bout en bout, 20 à 33 ms sur le catalogue"),
    ("Client Flutter", "11 écrans : accueil, recherche, secteur, fiche, favoris, "
     "téléchargements, code, profil, notifications, mes applications",
     "Analyse statique sans défaut, build web et APK signé"),
    ("Console développeur", "Tableau de bord, création d'application, formulaire en six étapes, "
     "téléversement, versions, suivi de soumission, statistiques",
     "Connexion vérifiée au navigateur, parcours complet"),
    ("Console d'administration", "File de validation, dossiers éditeurs, signalements, "
     "journal d'audit, comptes",
     "Recette 8/8, captures de production"),
    ("Publication", "Contrôles immédiats au téléversement, décision, publication idempotente "
     "à chemin unique", "Refus si la décision n'est pas « approuver »"),
    ("Sécurité de transport", "TLS sur 9443 à 9445, HSTS, cookies Secure conditionnels, "
     "certificat épinglé dans l'APK", "Trois surfaces en HTTPS vérifiées au navigateur"),
    ("Industrialisation", "Stack Docker complet : base, API, deux consoles, client, Caddy "
     "et certificats automatiques, sauvegarde, documentation",
     "Configuration validée par docker compose config"),
    ("Documentation", "Contrat OpenAPI publié, Swagger interactif, 18 pages de conception, "
     "cahier des charges", "Aucun avertissement de validation"),
]

ACCES = [
    ("APK Android", "https://162.35.53.231:9443/telechargements/motema-store-1.0.0.apk"),
    ("Client web", "https://162.35.53.231:9443/"),
    ("Documentation API", "https://162.35.53.231:9443/api-doc/"),
    ("Console développeur", "https://162.35.53.231:9444/"),
    ("Console d'administration", "https://162.35.53.231:9445/"),
    ("API (santé)", "https://162.35.53.231:9443/v1/health"),
]

COMPTES = [
    ("dev@motema.cd", "Éditeur", "Motema Labs"),
    ("admin@motema.cd", "Super administrateur", "Direction"),
    ("testeur@motema.cd", "Test", "Qualité"),
    ("catalogue@motema.cd", "Catalogue", "Éditorial"),
    ("analyste@motema.cd", "Statistiques", "Analyse"),
]

CORRECTIONS = [
    ("Réponse vide sur une mise à jour de fiche",
     "L'API renvoyait 204, le relais refusait un corps : 500 côté console",
     "Réponse sans corps au relais, processus obsolètes arrêtés"),
    ("Connexion réussie mais retour à l'écran de connexion",
     "Cookie Secure posé en HTTP, donc rejeté par le navigateur",
     "Secure calculé depuis le protocole réellement vu, jamais depuis NODE_ENV"),
    ("API relancée 425 fois sans que personne ne le voie",
     "Un processus lancé à la main occupait le port 3210",
     "Port libéré, service réinitialisé, règle « un seul propriétaire par port » écrite"),
    ("Consoles cassées derrière un préfixe",
     "Next réécrit en texte casse les assets, les polices et la navigation",
     "Une origine par surface, chacune à la racine"),
    ("APK signé avec la clé de débogage",
     "Chemin du magasin de clés faux d'un niveau",
     "Chemin corrigé, signature vérifiée, empreinte publiée"),
    ("Testeurs bloqués sur l'écran de code",
     "Le code partait dans les journaux, invisibles pour eux",
     "Code renvoyé dans la réponse tant que le fournisseur est simulé"),
]

LIMITES = [
    ("Certificat auto-signé",
     "Avertissement du navigateur à la première visite ; l'APK n'en affiche pas",
     "Nom de domaine et ports 80/443 : Caddy obtient alors un certificat reconnu"),
    ("SMS simulé",
     "Aucun envoi réel ; le code s'affiche dans l'application",
     "Brancher la passerelle SMS et passer OTP_DEV_CODE à « off »"),
    ("APK de 46 Mo, universel",
     "Téléchargement long sur réseau mobile",
     "Découpage par architecture dans la version 1.1 (environ 20 Mo)"),
    ("Aucun paiement",
     "Pas d'achat, pas de reversement aux éditeurs",
     "Palier 2 du backlog, avec mobile money et facture normalisée"),
    ("Aucun scan des paquets",
     "Un paquet malveillant publié ne serait détecté qu'après signalement",
     "Palier 1 du backlog : analyse antivirus et permissions au téléversement"),
    ("Clé de signature de recette",
     "Ne peut pas servir à une publication réelle",
     "Générer la clé de production, la sauvegarder hors du serveur, ne plus la changer"),
    ("Une seule machine, sans sauvegarde planifiée",
     "Panne ou erreur humaine non récupérable",
     "Palier 1 : sauvegardes quotidiennes testées ; palier 2 : réplique et seconde instance"),
]


def main():
    doc = Document(org="Motema Technologies", division="Motema Store — note de version")
    doc.bandeau(service="Direction produit et technique")
    doc.reference(
        objet="Note de version 1.0.0 — première version démontrable",
        reference="REL-001",
        ville="Kinshasa",
    )
    doc.titre("Note de version — Motema Store 1.0.0")

    doc.section("1. Résumé")
    doc.paragraphe(
        "La version 1.0.0 rend la plateforme utilisable de bout en bout : un utilisateur "
        "s'inscrit par téléphone, parcourt un catalogue, consigne une application ; un éditeur "
        "soumet un paquet depuis la console ; un administrateur valide et publie. Trois surfaces "
        "sont en ligne et chiffrées, l'APK est signé, et le déploiement complet tient dans un "
        "dossier Docker reproductible sur un autre serveur."
    )
    doc.paragraphe(
        "Cette version n'est pas une version de production commerciale : elle ne prend aucun "
        "paiement, ne scanne aucun paquet et sert un certificat auto-signé. Elle est faite pour "
        "être montrée, testée sur de vrais téléphones, et pour que les décisions restantes se "
        "prennent sur du concret."
    )

    doc.section("2. Contenu livré et vérifié")
    tab(doc, entetes=["Domaine", "Livré", "Preuve"],
        lignes=[list(l) for l in LIVRE],
        largeurs=[3.4, 8.2, 4.4], taille=9)

    doc.section("3. Accès")
    tab(doc, entetes=["Surface", "Adresse"],
        lignes=[list(a) for a in ACCES], largeurs=[4.0, 12.0], taille=9)
    doc.paragraphe(
        "Le certificat étant auto-signé, un navigateur demande une exception à la première "
        "visite. L'application Android épingle ce certificat et n'affiche aucun avertissement."
    )

    doc.section("4. Comptes de recette")
    tab(doc, entetes=["Compte", "Rôle", "Service"],
        lignes=[list(c) for c in COMPTES], largeurs=[5.4, 5.6, 5.0], taille=9)
    doc.paragraphe(
        "Le mot de passe commun de ces comptes est celui du jeu de recette, communiqué "
        "séparément et à changer avant toute ouverture. Ces comptes sont des comptes de "
        "démonstration, pas des comptes réels."
    )

    doc.section("5. Corrections notables")
    tab(doc, entetes=["Symptôme", "Cause", "Correctif"],
        lignes=[list(c) for c in CORRECTIONS],
        largeurs=[5.0, 6.0, 5.0], taille=8.5)

    doc.section("6. Limites connues")
    tab(doc, entetes=["Limite", "Effet", "Levier"],
        lignes=[list(l) for l in LIMITES],
        largeurs=[4.2, 6.2, 5.6], taille=8.5)

    doc.section("7. Retour arrière")
    doc.paragraphe(
        "Les migrations sont additives : aucune colonne ni table supprimée, aucune réécriture "
        "de données. Revenir à la version précédente consiste à redémarrer les services sur "
        "l'image antérieure ; la base reste compatible. Aucune opération de retour arrière ne "
        "nécessite de restauration de sauvegarde."
    )

    doc.section("8. Prochaine version — 1.1")
    doc.paragraphe(
        "La 1.1 reprend le premier palier du backlog référencé BCK-001 : avis et notes, mises "
        "à jour dans l'application, analyse des paquets à la soumission, second facteur sur la "
        "console d'administration, sauvegardes testées, surveillance, pages légales. Objectif : "
        "passer de 3 à 5 sur 10 face à Google Play, et rendre la plateforme défendable."
    )

    doc.pied(mention="REL-001 — note de version 1.0.0 · 13 décembre 2026")
    chemin = doc.enregistrer(str(SORTIE / "REL-001_Note_de_version_1.0.0.docx"))
    print(chemin)


if __name__ == "__main__":
    main()
