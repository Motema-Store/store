"""Fiche de prérequis et spécifications — publier une application sur Motema Store."""

import sys
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, "/home/hermes/opt/docs")

from docx.shared import Pt  # noqa: E402

from kit.docx_kit import Document  # noqa: E402

SORTIE = ICI / "out"
SORTIE.mkdir(exist_ok=True)


def tab(doc, **kwargs):
    doc.tableau(**kwargs)
    p = doc.doc.add_paragraph()
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.space_before = Pt(0)


TECHNIQUE = [
    ("Paquet", "APK ou AAB signé avec votre clé de production — jamais la clé de débogage."),
    ("Identifiant", "Nom de paquet Android unique (ex. cd.monentreprise.monappli). Impossible à changer après publication."),
    ("Versions", "Code de version entier croissant à chaque envoi ; nom de version lisible (1.0.0)."),
    ("Compatibilité", "Android 8.0 minimum (API 26). Cible recommandée : API 35."),
    ("Taille", "150 Mo maximum par paquet. Au-delà, nous contacter avant soumission."),
    ("Nom", "60 caractères maximum."),
    ("Description courte", "80 caractères maximum, affichée dans les listes."),
    ("Description longue", "1 500 caractères maximum, affichée sur la fiche."),
    ("Catégorie", "Une rubrique (Application ou Jeu) et une catégorie obligatoires."),
    ("RAM minimale", "En Mo — 2 048 Mo si vous ne savez pas."),
    ("Type d’écran", "Téléphone et tablette, téléphone uniquement, ou tablette uniquement."),
    ("Écran et sécurité", "Aucun certificat auto-signé, aucune récupération de mot de passe d’une autre application."),
]

VISUELS = [
    ("Logo", "512 × 512 px, carré, PNG ou JPEG, fond plein. Obligatoire."),
    ("Captures téléphone", "1080 × 1920 px (9:16), de 2 à 8 images, JPEG ou PNG. Obligatoire."),
    ("Captures tablette", "2048 × 1536 px (4:3), de 0 à 8 images. Facultatif."),
    ("Bannière", "Ratio 16:9, 1 280 × 720 px minimum. Facultatif, sert aux mises en avant."),
    ("Vidéo de présentation", "Lien ou fichier, format 16:9. Facultatif."),
]

POLITIQUE = [
    "Aucun programme malveillant, espion, publicitaire abusif ou accès non justifié aux données.",
    "Aucune collecte de données sans politique de confidentialité publiée et lien accessible depuis l’application.",
    "Aucun contenu illégal, haineux, violent ou sexuellement explicite.",
    "Aucun détournement d’identité : nom, logo et éditeur ne doivent pas induire en erreur.",
    "Aucune application qui se fait passer pour une application ou une marque existante sans autorisation.",
    "Les permissions demandées doivent être justifiées par une fonctionnalité réelle de l’application.",
]

PARCOURS = [
    ("1", "Créer la fiche", "Console développeur → Applications → bouton +. Renseignez nom, catégorie, description et visuels dans le formulaire en quatre étapes."),
    ("2", "Téléverser le paquet", "Déposez l’APK ou l’AAB. L’empreinte SHA-256 est calculée dans le navigateur puis vérifiée par le serveur."),
    ("3", "Soumettre à validation", "La fiche part en file de validation. Vous suivez le statut dans Soumissions."),
    ("4", "Validation", "L’équipe contrôle les visuels, les permissions, le paquet et la politique. Un refus est motivé ; vous corrigez et resoumettez."),
    ("5", "Publication", "Une fois validée, l’application apparaît dans le store et votre console affiche son état."),
    ("6", "Mise à jour", "Créez une version avec un code de version supérieur. Même parcours de validation, plus court."),
]

CHECKLIST = [
    "Paquet signé avec la clé de production et code de version jamais utilisé.",
    "Logo 512 × 512 carré et au moins deux captures 1080 × 1920.",
    "Description courte de 80 caractères maximum et description longue complète.",
    "URL de politique de confidentialité si l’application collecte des données.",
    "Permissions déclarées et justifiées.",
    "Empreinte SHA-256 vérifiée après téléversement.",
    "Application testée sur un Android 8.0 (API 26) et sur une version récente.",
]


def main():
    doc = Document(org="Motema Technologies", division="Motema Store — console développeur")
    doc.bandeau(service="Direction produit et technique")
    doc.reference(
        objet="Prérequis et spécifications pour publier une application",
        reference="MOT-SPEC-001",
        ville="Kinshasa",
    )
    doc.titre("Prérequis et spécifications — publier sur Motema Store")

    doc.section("1. Ce document")
    doc.paragraphe(
        "Il s’adresse aux éditeurs qui publient une application sur Motema Store. "
        "Il récapitule les prérequis techniques, les visuels attendus, les règles de "
        "contenu et le parcours de validation. Suivez-le avant de soumettre : c’est ce "
        "qui évite les allers-retours de validation."
    )

    doc.section("2. Prérequis techniques")
    tab(doc, entetes=["Point", "Ce qu’il faut"], lignes=[list(x) for x in TECHNIQUE],
        largeurs=[3.6, 12.4], taille=9)

    doc.section("3. Visuels")
    tab(doc, entetes=["Visuel", "Spécification"], lignes=[list(x) for x in VISUELS],
        largeurs=[4.0, 12.0], taille=9)

    doc.section("4. Règles de contenu")
    doc.paragraphe("Une application qui manque à l’une de ces règles est refusée ou retirée :")
    doc.puces(POLITIQUE)

    doc.section("5. Parcours de publication")
    tab(doc, entetes=["Étape", "Action", "Détail"], lignes=[list(x) for x in PARCOURS],
        largeurs=[1.2, 4.0, 10.8], taille=9)

    doc.section("6. Checklist avant soumission")
    doc.puces(CHECKLIST)

    doc.section("7. Nous contacter")
    doc.paragraphe(
        "Console développeur : https://dev-store.motema-technologie.com/\n"
        "Documentation de l’API : https://store.motema-technologie.com/v1/docs/\n"
        "Support : équipe Motema Store, via la console ou par téléphone."
    )

    doc.pied(mention="MOT-SPEC-001 · prérequis et spécifications · version 1.0")
    chemin = doc.enregistrer(str(SORTIE / "MOT-SPEC-001_Prerequis_et_specifications.docx"))
    print(chemin)


if __name__ == "__main__":
    main()
