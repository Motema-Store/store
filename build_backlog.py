"""Backlog produit Motema Store — BCK-001."""

import sys
from datetime import date
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parents[1] / "opt" / "docs"))

from docx.shared import Pt  # noqa: E402

from kit.docx_kit import Document  # noqa: E402

SORTIE = ICI / "out"
SORTIE.mkdir(exist_ok=True)

ENTETES = ["ID", "Élément", "Pourquoi", "Charge", "Dépend de", "Terminé quand"]
LARGEURS = [1.2, 3.3, 4.0, 1.2, 1.5, 4.8]


def tab(doc, **kwargs):
    doc.tableau(**kwargs)
    p = doc.doc.add_paragraph()
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.space_before = Pt(0)


def bloc(doc, lignes):
    tab(doc, entetes=ENTETES, lignes=lignes, largeurs=LARGEURS, taille=8.2)


# ---------------------------------------------------------------------------
# Palier 1 — rendre la plateforme défendable (3 → 5 sur 10)
# ---------------------------------------------------------------------------
P1 = [
    ["BCK-01", "Avis et notes",
     "Sans avis, pas de découverte ni de confiance ; c'est le manque le plus visible",
     "5 j", "—",
     "Un utilisateur note de 1 à 5 et commente ; la moyenne s'affiche sur la fiche et pèse dans la recherche ; un commentaire signalé est masqué sous 24 h"],
    ["BCK-02", "Mises à jour dans l'application",
     "Une application qui ne se met pas à jour vieillit et devient un risque",
     "4 j", "BCK-09 (partiel)",
     "Au lancement, la version installée est comparée à la version publiée ; une mise à jour est proposée ; le téléchargement reprend après coupure ; l'installation aboutit sur Android 14"],
    ["BCK-03", "Analyse des paquets à la soumission",
     "Un paquet malveillant publié détruit la réputation pour de bon",
     "4 j", "—",
     "Un APK contenant un fichier détecté est refusé sans intervention ; les permissions du manifeste sont extraites et affichées ; un paquet non signé est refusé"],
    ["BCK-04", "Second facteur et rôles fins",
     "La console d'administration peut publier n'importe quel paquet",
     "3 j", "—",
     "La connexion d'administration exige un code à usage unique ; cinq comptes de rôles différents ne peuvent pas dépasser leurs droits ; toute action sensible est journalisée avec auteur et date"],
    ["BCK-05", "Sauvegardes quotidiennes, restauration éprouvée",
     "Une sauvegarde jamais restaurée n'est pas une sauvegarde",
     "1 j", "—",
     "Une restauration complète a été faite sur une base vide et l'application répond normalement après ; la copie est sortie du serveur"],
    ["BCK-06", "Surveillance et alertes",
     "Plus personne ne regarde : une panne passerait inaperçue",
     "2 j", "—",
     "L'arrêt simulé de l'API déclenche une alerte sous 5 minutes ; espace disque, latence et erreurs sont suivis ; l'alerte arrive là où quelqu'un la lit"],
    ["BCK-07", "Pages légales et information éditeur",
     "Publier sans conditions ni politique de confidentialité est irrégulier",
     "2 j", "—",
     "Conditions, confidentialité, mentions et contact sont accessibles depuis le client et les deux consoles, datés et versionnés"],
]

# ---------------------------------------------------------------------------
# Palier 2 — tenir la charge et encaisser (5 → 7 sur 10)
# ---------------------------------------------------------------------------
P2 = [
    ["BCK-08", "Stockage objet et CDN",
     "Les paquets ne peuvent pas vivre sur le disque d'un seul serveur",
     "10 j", "BCK-05",
     "Les paquets sont servis depuis un stockage objet derrière un CDN ; les téléchargements reprennent et se parallélisent ; le coût par téléchargement est connu"],
    ["BCK-09", "APK par architecture et mises à jour différentielles",
     "46 Mo sur un forfait congolais découragent l'installation",
     "15 j", "—",
     "L'APK téléchargé fait moins de 25 Mo sur arm64 ; une mise à jour ne transfère que la différence ; le déploiement est progressif et peut être interrompu"],
    ["BCK-10", "Paiements, reversements et facture normalisée",
     "Sans encaissement, la plateforme n'a pas de modèle économique",
     "40 j", "BCK-17",
     "Un achat se règle par mobile money ; l'éditeur voit son solde et demande un reversement ; chaque reversement produit une facture normalisée conforme à la DGI"],
    ["BCK-11", "Console développeur complète",
     "Un éditeur sans données de qualité ne peut pas progresser",
     "20 j", "BCK-08",
     "Plantages et ANR remontés par version et par appareil ; publication possible depuis une chaîne d'intégration ; statistiques par pays, version et appareil"],
    ["BCK-12", "Modération outillée",
     "Une file manuelle ne tient pas au-delà de quelques dizaines de soumissions par semaine",
     "15 j", "BCK-03",
     "Engagement de délai affiché et mesuré ; sanctions graduées ; procédure d'appel ; classification par âge et par contenu"],
    ["BCK-13", "Haute disponibilité",
     "Un seul serveur, une seule panne, tout s'arrête",
     "10 j", "BCK-08",
     "Deux instances d'API derrière un répartiteur ; réplique de base avec bascule ; l'arrêt d'une instance ne coupe pas le service"],
    ["BCK-14", "Recherche et recommandation",
     "Le catalogue sera trop grand pour la navigation par catégories",
     "15 j", "BCK-01",
     "La recherche tolère les fautes et classe par pertinence mesurée sur trente requêtes ; l'accueil personnalisé ne présente jamais de section vide"],
]

# ---------------------------------------------------------------------------
# Palier 3 — devenir une place de marché (7 → 8 et plus)
# ---------------------------------------------------------------------------
P3 = [
    ["BCK-15", "Préinstallation chez fabricants et opérateurs",
     "La distribution par APK seul plafonne la portée",
     "60 j", "BCK-09",
     "Au moins un accord signé ; l'application est préinstallée sur un modèle commercialisé ; le parc installé est mesuré"],
    ["BCK-16", "Protection continue des appareils",
     "Un store sans protection équivalente à Play Protect est un vecteur d'infection",
     "40 j", "BCK-03, BCK-12",
     "Analyse continue des paquets publiés ; retrait automatique sur signal fort ; l'utilisateur est averti avant installation d'un paquet retiré"],
    ["BCK-17", "Vérification d'identité des éditeurs et garanties",
     "Un éditeur anonyme ne peut pas encaisser de revenus réels",
     "20 j", "BCK-10",
     "Pièces d'entreprise vérifiées avant tout reversement ; sanctions et résiliation prévues ; procédure de réclamation documentée"],
    ["BCK-18", "Support et engagements de service",
     "Les éditeurs qui paient attendent une réponse",
     "continu", "BCK-13",
     "Canal de support avec délai de première réponse annoncé ; incidents consignés ; bilan mensuel publié"],
    ["BCK-19", "Ouverture multi-pays",
     "Le modèle se réplique ou ne grandit pas",
     "60 j", "BCK-10, BCK-13",
     "Deuxième pays servi depuis la même plateforme : devise, langue, obligations fiscales et passerelle de paiement séparées"],
]

DECISIONS = [
    ["D-01", "Nom de domaine et hébergement", "Condition d'un certificat reconnu et d'une adresse crédible", "Immédiate"],
    ["D-02", "Commission prélevée sur les ventes", "Détermine le modèle et l'attractivité auprès des éditeurs", "Avant BCK-10"],
    ["D-03", "Agrégateur mobile money", "M-Pesa, Orange Money, Airtel : un seul point d'intégration ou trois", "Avant BCK-10"],
    ["D-04", "Stockage objet et CDN", "Fournisseur, région, coût de sortie", "Avant BCK-08"],
    ["D-05", "Équipe et astreinte", "Qui répond la nuit, qui valide les paquets", "Avant BCK-06"],
]

ANTI = [
    "Pas d'apprentissage automatique avant 100 000 téléchargements : les règles suffisent et se corrigent plus vite.",
    "Pas de version iOS avant que l'Android soit solide : le parc congolais est Android.",
    "Pas de commission à 30 % : 15 % financent l'infrastructure et attirent les éditeurs.",
    "Pas de boutique web séparée : le client web actuel suffit comme vitrine.",
    "Pas de fonctionnalité sans mesure : chaque élément clos doit prouver son effet ou être retiré.",
]

RISQUES = [
    ["Paquet malveillant publié", "Perte de confiance définitive", "BCK-03 puis BCK-16 ; retrait en moins d'une heure"],
    ["Panne de l'unique serveur", "Service interrompu, données à restaurer", "BCK-05, BCK-06 puis BCK-13"],
    ["Trésorerie des paiements", "Reversements impossibles, éditeurs partis", "BCK-10 avec rapprochement quotidien et réserve"],
    ["Dispersion de l'équipe", "Tout commence, rien ne finit", "Un palier à la fois, revue toutes les deux semaines"],
]


def main():
    doc = Document(org="Motema Technologies", division="Motema Store — backlog produit")
    doc.bandeau(service="Direction produit et technique")
    doc.reference(
        objet="Backlog produit — de la version démontrable à la place de marché",
        reference="BCK-001",
        ville="Kinshasa",
    )
    doc.titre("Backlog produit — Motema Store")

    doc.section("1. Point de départ")
    doc.paragraphe(
        "La version 1.0.0 est livrée et vérifiée (voir REL-001) : API, client, deux consoles, "
        "TLS, APK signé, stack Docker. Face à Google Play, elle se situe à 3 sur 10. Ce backlog "
        "décrit le chemin vers 5, puis 7, puis 8 et plus — et surtout l'ordre dans lequel faire "
        "les choses pour ne pas se disperser."
    )
    doc.paragraphe(
        "Trois paliers, franchis l'un après l'autre. Aucun élément du palier 2 ne commence "
        "avant que les sept éléments du palier 1 soient clos, sauf dépendance technique "
        "explicitement indiquée."
    )

    doc.section("2. Palier 1 — rendre la plateforme défendable")
    doc.paragraphe(
        "Objectif : 3 → 5 sur 10, en trois semaines environ (21 jours de charge). Ce palier ne "
        "rajoute pas de fonctionnalité séduisante ; il ferme les trous qui rendraient la "
        "plateforme indéfendable devant un éditeur ou un utilisateur."
    )
    bloc(doc, P1)

    doc.section("3. Palier 2 — tenir la charge et encaisser")
    doc.paragraphe(
        "Objectif : 5 → 7 sur 10, sur deux à trois mois. C'est ici que la plateforme devient "
        "une entreprise : elle encaisse, elle répartit la charge, elle explique ses décisions "
        "de modération et elle sert des paquets sans les faire transiter par un seul disque."
    )
    bloc(doc, P2)

    doc.section("4. Palier 3 — devenir une place de marché")
    doc.paragraphe(
        "Objectif : 7 → 8 et plus, sur douze à dix-huit mois. Rien ici ne s'improvise : chaque "
        "élément suppose des accords commerciaux, une équipe et une trésorerie."
    )
    bloc(doc, P3)

    doc.section("5. Décisions à prendre")
    doc.paragraphe(
        "Ces cinq décisions conditionnent le calendrier. Tant qu'elles ne sont pas prises, les "
        "éléments concernés restent bloqués — et il vaut mieux le savoir que le découvrir en "
        "cours de route."
    )
    tab(doc, entetes=["ID", "Décision", "Ce qu'elle débloque", "Échéance"],
        lignes=DECISIONS, largeurs=[1.4, 5.6, 6.4, 2.6], taille=8.8)

    doc.section("6. Ce qui n'entre pas au backlog")
    doc.puces(ANTI)

    doc.section("7. Risques suivis")
    tab(doc, entetes=["Risque", "Conséquence", "Parade"],
        lignes=RISQUES, largeurs=[4.6, 5.4, 6.0], taille=8.8)

    doc.section("8. Règle de conduite")
    doc.paragraphe(
        "Un élément est terminé quand il est démontré, pas quand il est codé : tests qui "
        "échouent sans le correctif, documentation à jour, contrôle de sécurité passé, "
        "surveillance en place, retour arrière possible. Un élément qui ne remplit pas ces cinq "
        "conditions reste ouvert, même s'il fonctionne « chez soi »."
    )
    doc.paragraphe(
        "Revue toutes les deux semaines : ce qui est clos, ce qui bloque, ce qui change de "
        "priorité. Le backlog se corrige ; l'ordre des paliers, non — c'est lui qui empêche de "
        "se perdre."
    )

    doc.pied(mention="BCK-001 — backlog produit · 13 décembre 2026 · révision à chaque palier clos")
    chemin = doc.enregistrer(str(SORTIE / "BCK-001_Backlog_produit.docx"))
    print(chemin)


if __name__ == "__main__":
    main()
