"""Cahier des charges fonctionnel Motema Store — MOT-CDC-001 v1.0.

Structure conforme au gabarit TPL-CDC-001 du référentiel REF-SD-001.
"""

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


def garder_tableau(doc):
    table = doc.doc.tables[-1]
    for row in table.rows[:-1]:
        for cell in row.cells:
            for para in cell.paragraphs:
                para.paragraph_format.keep_with_next = True


# ---------------------------------------------------------------------------
# Exigences — application utilisateur
# ---------------------------------------------------------------------------
EF_APP = [
    ("EF-101",
     "Inscription avec le seul numéro de téléphone, vérifié par un code à six chiffres ; conditions générales acceptées avant la création.",
     "Étant donné un numéro jamais inscrit, quand l’utilisateur saisit le code reçu, alors le compte est créé et l’accueil s’ouvre ; un code erroné affiche les essais restants et ne crée rien.",
     "Indispensable"),
    ("EF-102",
     "Reconnaissance du compte sur un nouvel appareil avec le même numéro : favoris, historique de téléchargement et préférences sont retrouvés.",
     "Étant donné un compte existant, quand l’utilisateur s’inscrit sur un second téléphone, alors ses favoris et son profil apparaissent à l’identique.",
     "Indispensable"),
    ("EF-103",
     "Questionnaire de profil facultatif, six questions au maximum, avec un bouton « Passer » visible ; les réponses restent modifiables.",
     "Étant donné un nouvel inscrit, quand il appuie sur « Passer », alors l’accueil s’ouvre sans qu’aucune réponse ne soit exigée.",
     "Indispensable"),
    ("EF-104",
     "Accueil personnalisé : recommandations, populaires, nouveautés, sélections éditoriales, catégories ; aucune section vide, même sans profil.",
     "Étant donné un compte sans préférences, quand l’accueil s’ouvre, alors chaque section affiche des applications et les sections vides sont remplacées par un repli éditorial.",
     "Indispensable"),
    ("EF-105",
     "Catalogue en deux rubriques, Applications et Jeux, avec catégories, sous-catégories, filtres (gratuit, taille, secteur, éditeur) et tri.",
     "Étant donné la rubrique Jeux, quand l’utilisateur filtre sur la catégorie Stratégie, alors seuls les jeux de cette catégorie apparaissent et le compteur correspond.",
     "Indispensable"),
    ("EF-106",
     "Recherche par nom, éditeur, mot-clé, hashtag et secteur d’activité, avec suggestions dès trois caractères.",
     "Étant donné le mot « stock », quand la recherche est lancée, alors les applications dont le nom, la description ou les hashtags contiennent ce terme apparaissent, classées par pertinence.",
     "Indispensable"),
    ("EF-107",
     "Fiche application complète : description, captures, vidéo facultative, éditeur, version, taille, date, version minimale d’Android, architectures, langues, permissions, politique de confidentialité, historique des versions.",
     "Étant donné une application publiée, quand sa fiche est ouverte, alors les permissions affichées correspondent exactement à celles déclarées dans le paquet.",
     "Indispensable"),
    ("EF-108",
     "Favoris : ajout et retrait depuis la fiche et depuis la liste, consultation dans un espace dédié.",
     "Étant donné une application mise en favori, quand l’utilisateur ouvre ses favoris, alors elle y figure et le retrait la fait disparaître immédiatement.",
     "Souhaitable"),
    ("EF-109",
     "Téléchargement avec affichage de la progression, reprise après coupure réseau et vérification de l’empreinte SHA-256 avant installation.",
     "Étant donné un téléchargement interrompu à 40 %, quand le réseau revient, alors il reprend à 40 % et non à zéro.",
     "Indispensable"),
    ("EF-110",
     "Installation par le mécanisme Android natif, après explication et obtention de l’autorisation « installer des applications inconnues ».",
     "Étant donné une application téléchargée et l’autorisation accordée, quand l’utilisateur confirme, alors l’installation aboutit et l’application apparaît dans « Mes applications ».",
     "Indispensable"),
    ("EF-111",
     "File de téléchargements : pause, reprise, annulation, un seul téléchargement actif à la fois par défaut.",
     "Étant donné trois téléchargements lancés, quand l’utilisateur annule le deuxième, alors le premier continue et le troisième démarre à sa suite.",
     "Souhaitable"),
    ("EF-112",
     "« Mes applications » : applications installées par Motema Store, version installée, mises à jour disponibles, accès à la fiche.",
     "Étant donné une application installée dans une version ancienne, quand une version plus récente est publiée, alors elle apparaît comme « mise à jour disponible ».",
     "Indispensable"),
    ("EF-113",
     "Détection des mises à jour à l’ouverture de l’application et une fois par jour ; notification groupée ; installation confirmée par l’utilisateur.",
     "Étant donné trois applications à mettre à jour, quand la vérification quotidienne s’exécute, alors une seule notification est émise et l’installation reste à la main de l’utilisateur.",
     "Indispensable"),
    ("EF-114",
     "Notifications : nouveautés des catégories suivies, mises à jour, décision sur un signalement ; préférences par type et plafond quotidien.",
     "Étant donné un utilisateur ayant désactivé les nouveautés, quand une application paraît dans sa catégorie, alors aucune notification n’est envoyée.",
     "Souhaitable"),
    ("EF-115",
     "Signalement d’une application (contenu, sécurité, usurpation, dysfonctionnement) avec accusé de réception et suivi du statut.",
     "Étant donné un signalement envoyé, quand l’administrateur le clôt, alors l’auteur voit le statut « traité » sans voir l’identité du modérateur.",
     "Indispensable"),
    ("EF-116",
     "Économie de données : taille annoncée avant téléchargement, téléchargement en Wi-Fi seule au-delà de 20 Mo par défaut, réglage modifiable.",
     "Étant donné un forfait mobile actif et un paquet de 45 Mo, quand l’utilisateur lance le téléchargement, alors l’application demande confirmation et propose d’attendre le Wi-Fi.",
     "Souhaitable"),
    ("EF-117",
     "Édition distribuée sur Google Play : catalogue complet et redirection vers la fiche Play pour l’installation ; aucun téléchargement ni mise à jour de paquet dans cette édition.",
     "Étant donné l’édition Play, quand l’utilisateur ouvre une application, alors le bouton renvoie vers Google Play et aucun fichier n’est téléchargé par Motema Store.",
     "Indispensable"),
]

# ---------------------------------------------------------------------------
# Exigences — console développeur
# ---------------------------------------------------------------------------
EF_DEV = [
    ("EF-201",
     "Création d’un compte développeur, individuel ou entreprise, avec adresse électronique et téléphone vérifiés séparément.",
     "Étant donné une inscription sans vérification du téléphone, quand l’éditeur tente de soumettre une application, alors la soumission est refusée avec le motif.",
     "Indispensable"),
    ("EF-202",
     "Vérification de l’éditeur avant la première soumission : pièce d’identité pour un individuel, registre ou RCCM et représentant pour une entreprise.",
     "Étant donné un dossier de vérification déposé, quand l’administrateur l’approuve, alors le compte passe « vérifié » et la soumission devient possible.",
     "Indispensable"),
    ("EF-203",
     "Tableau de bord : applications, versions en cours, statut des soumissions, observations à traiter, téléchargements des trente derniers jours.",
     "Étant donné un éditeur avec deux applications, quand il ouvre le tableau de bord, alors chaque application affiche sa dernière version et son statut.",
     "Indispensable"),
    ("EF-204",
     "Création d’une application : nom, identifiant de paquet définitif, rubrique, catégorie, sous-catégorie, secteurs, public cible.",
     "Étant donné un identifiant de paquet déjà utilisé, quand l’éditeur tente de créer l’application, alors la création est refusée avec le nom de l’éditeur qui le détient.",
     "Indispensable"),
    ("EF-205",
     "Formulaire de soumission en six étapes, enregistré en brouillon à chaque étape, reprenable plus tard sans perte.",
     "Étant donné un formulaire rempli jusqu’à l’étape 4, quand l’éditeur ferme la session, alors il retrouve ses saisies à la réouverture.",
     "Indispensable"),
    ("EF-206",
     "Téléversement d’un APK ou d’un AAB, avec contrôles immédiats : signature lisible, code de version supérieur au précédent, version minimale d’Android, architectures, taille, empreinte du certificat.",
     "Étant donné un paquet dont le code de version égale celui de la version publiée, quand il est téléversé, alors il est refusé avant tout envoi en validation.",
     "Indispensable"),
    ("EF-207",
     "Gestion des versions : liste, brouillon, suppression d’une version jamais publiée, consultation de l’historique et des notes de version.",
     "Étant donné trois versions dont deux publiées, quand l’éditeur supprime la troisième, alors les deux publiées restent intactes et consultables.",
     "Indispensable"),
    ("EF-208",
     "Suivi d’une soumission : statut en temps réel, observations des validateurs, rapport de test technique téléchargeable.",
     "Étant donné une soumission en test, quand le validateur dépose une observation, alors l’éditeur la voit à sa prochaine ouverture et reçoit une notification.",
     "Indispensable"),
    ("EF-209",
     "Réponse aux corrections : l’éditeur peut commenter, corriger et re-soumettre ; l’historique des échanges reste attaché à la soumission.",
     "Étant donné une correction demandée, quand l’éditeur re-soumet la version corrigée, alors une nouvelle soumission est créée et l’ancienne reste consultable.",
     "Indispensable"),
    ("EF-210",
     "Page éditeur publique : nom public, description, site, logo, liste des applications publiées.",
     "Étant donné un éditeur vérifié avec trois applications, quand un utilisateur ouvre sa page, alors les trois applications publiées y figurent, et aucune application suspendue.",
     "Souhaitable"),
]

# ---------------------------------------------------------------------------
# Exigences — validation et publication
# ---------------------------------------------------------------------------
EF_VAL = [
    ("EF-301",
     "Aucune publication sans décision humaine enregistrée, même lorsque tous les contrôles automatiques sont favorables.",
     "Étant donné une soumission dont tous les contrôles sont verts, quand aucune décision n’a été prise, alors l’application n’apparaît pas dans le catalogue.",
     "Indispensable"),
    ("EF-302",
     "Contrôles automatiques à la soumission : champs obligatoires, formats des images, présence de la politique de confidentialité, signature du paquet, unicité du couple paquet et code de version, cohérence des architectures et de la version minimale.",
     "Étant donné un paquet non signé, quand il est soumis, alors la soumission est arrêtée à l’étape de vérification avec le motif « signature absente ».",
     "Indispensable"),
    ("EF-303",
     "Analyse de sécurité : antivirus multi-moteurs, permissions dangereuses, composants exportés, trafic en clair, bibliothèques connues vulnérables, chaînes et domaines contactés ; rapport et niveau de risque.",
     "Étant donné un paquet demandant l’envoi de SMS et la lecture des contacts, quand l’analyse s’exécute, alors les deux permissions apparaissent en risque élevé dans le rapport.",
     "Indispensable"),
    ("EF-304",
     "Test en environnement isolé : installation, lancement, parcours de fumée de cinq minutes, stabilité, consommation mémoire, captures d’écran automatiques, désinstallation.",
     "Étant donné un paquet qui se ferme au démarrage, quand le test isolé s’exécute, alors le rapport conclut à un échec de lancement avec la trace.",
     "Indispensable"),
    ("EF-305",
     "Évaluation fonctionnelle par un validateur : conformité de la fiche à l’application, présence des fonctionnalités annoncées, contrôle des cinq points désignés par l’éditeur.",
     "Étant donné une fiche annonçant cinq fonctionnalités, quand le validateur en constate quatre, alors la décision « correction demandée » liste la fonctionnalité absente.",
     "Indispensable"),
    ("EF-306",
     "Décision explicite : approbation, correction demandée ou rejet, avec motif obligatoire choisi dans une liste et commentaire libre.",
     "Étant donné une décision de rejet, quand elle est enregistrée sans motif, alors l’enregistrement est refusé.",
     "Indispensable"),
    ("EF-307",
     "Publication après approbation : mise en catalogue immédiate ou planifiée, notification aux utilisateurs qui ont l’application en favori.",
     "Étant donné une approbation à 14 h, quand la publication est immédiate, alors l’application est visible et téléchargeable dans la minute.",
     "Indispensable"),
    ("EF-308",
     "Onze statuts de soumission, transitions horodatées, durée passée dans chaque étape consultable par l’éditeur et par l’administrateur.",
     "Étant donné une soumission approuvée, quand l’éditeur consulte son historique, alors chaque transition porte une date et un acteur.",
     "Indispensable"),
]

# ---------------------------------------------------------------------------
# Exigences — administration
# ---------------------------------------------------------------------------
EF_ADM = [
    ("EF-401",
     "Gestion des comptes utilisateurs : recherche par numéro ou nom, consultation, suspension et réactivation ; la suspension coupe l’accès sans effacer les données.",
     "Étant donné un compte suspendu, quand l’utilisateur ouvre l’application, alors la connexion est refusée avec un message, et la réactivation rétablit l’accès.",
     "Indispensable"),
    ("EF-402",
     "File de vérification des éditeurs : pièces déposées, consultation, approbation ou refus motivé.",
     "Étant donné un dossier incomplet, quand l’administrateur le refuse, alors le motif est notifié à l’éditeur et le compte reste non vérifié.",
     "Indispensable"),
    ("EF-403",
     "Gestion du catalogue : catégories et sous-catégories, secteurs, hashtags, sélections éditoriales, ordre d’affichage des mises en avant.",
     "Étant donné une nouvelle sous-catégorie, quand elle est créée, alors elle apparaît dans les filtres et le formulaire de soumission sans redéploiement.",
     "Indispensable"),
    ("EF-404",
     "File de validation : affectation à un validateur, priorité, délai cible par niveau, réassignation, vue du charge par personne.",
     "Étant donné cinq soumissions en attente, quand l’administrateur en affecte trois à un testeur, alors le tableau du testeur les affiche par ordre de priorité.",
     "Indispensable"),
    ("EF-405",
     "Suspension et retrait d’une application : motif, effet immédiat sur le catalogue, blocage des mises à jour, conservation des installations existantes.",
     "Étant donné une application suspendue, quand un utilisateur ouvre sa fiche depuis ses applications installées, alors la fiche indique la suspension et aucune mise à jour n’est proposée.",
     "Indispensable"),
    ("EF-406",
     "Traitement des signalements : file, regroupement par application, réponse à l’auteur, décision tracée.",
     "Étant donné trois signalements sur la même application, quand ils sont regroupés, alors une seule décision s’applique et les trois auteurs reçoivent une réponse.",
     "Indispensable"),
    ("EF-407",
     "Sept rôles (super administrateur, administrateur, responsable de validation, testeur, modérateur, gestionnaire de catalogue, analyste) avec permissions distinctes et journalisation des actions sensibles.",
     "Étant donné un analyste, quand il tente de suspendre une application, alors l’action est refusée et la tentative est journalisée.",
     "Indispensable"),
    ("EF-408",
     "Statistiques et journal d’audit : utilisateurs, éditeurs, applications, téléchargements, entonnoir de validation, délais ; journal consultable et non modifiable.",
     "Étant donné une décision de suspension, quand l’audit est consulté, alors l’auteur, la date, la cible et le motif y figurent.",
     "Indispensable"),
]

# ---------------------------------------------------------------------------
# Exigences — recommandation et distribution
# ---------------------------------------------------------------------------
EF_RECO = [
    ("EF-501",
     "Recommandation de démarrage à froid fondée sur le secteur, la profession et les catégories déclarés, avec explication visible.",
     "Étant donné un profil « commerce et distribution », quand l’accueil s’ouvre, alors les applications de gestion commerciale figurent en tête et la mention « selon votre secteur » l’explique.",
     "Indispensable"),
    ("EF-502",
     "Prise en compte progressive des interactions : consultations, favoris, téléchargements, recherches, avec pondération et limite de fraîcheur.",
     "Étant donné trois téléchargements dans la catégorie Finance, quand l’accueil est recalculé, alors cette catégorie remonte sans masquer les nouveautés.",
     "Souhaitable"),
    ("EF-503",
     "Contrôle utilisateur : voir pourquoi une application est recommandée, désactiver la personnalisation, réinitialiser l’historique.",
     "Étant donné la personnalisation désactivée, quand l’accueil s’ouvre, alors il est identique pour tous les utilisateurs et aucune interaction n’est enregistrée à cette fin.",
     "Indispensable"),
    ("EF-601",
     "Édition Google Play : catalogue et redirection, sans module d’installation ni mécanisme de mise à jour interne.",
     "Étant donné l’édition Play installée, quand l’utilisateur parcourt le catalogue, alors toutes les fiches sont consultables et le bouton d’action renvoie vers Play.",
     "Indispensable"),
    ("EF-602",
     "Site officiel : page de téléchargement de l’APK avec version, date, taille, empreinte SHA-256 publiée et instructions d’installation.",
     "Étant donné le site officiel, quand l’utilisateur télécharge l’APK, alors l’empreinte affichée correspond au fichier servi.",
     "Indispensable"),
    ("EF-603",
     "Les deux éditions partagent l’identifiant d’application et la clé de signature, avec le même code de version, pour permettre la mise à jour sans désinstallation.",
     "Étant donné l’édition Play installée, quand l’utilisateur installe l’édition du site par-dessus, alors elle remplace l’autre sans perte de compte.",
     "Indispensable"),
    ("EF-604",
     "Mise à jour de Motema Store lui-même : vérification de version au lancement, notification, installation par le même mécanisme que les autres applications.",
     "Étant donné une nouvelle version publiée, quand l’utilisateur ouvre l’application, alors la mise à jour est proposée sans bloquer la navigation.",
     "Souhaitable"),
]

N_EF = len(EF_APP) + len(EF_DEV) + len(EF_VAL) + len(EF_ADM) + len(EF_RECO)

RM = [
    ("RM-01", "L’identité d’un utilisateur est son numéro de téléphone au format international ; un numéro ne porte qu’un compte actif."),
    ("RM-02", "Le code de vérification comporte six chiffres, vaut cinq minutes, tolère cinq essais, ne se renvoie qu’après soixante secondes et plafonne à dix envois par numéro et par jour."),
    ("RM-03", "L’identifiant de paquet est unique sur toute la plateforme et ne change jamais après la création de l’application."),
    ("RM-04", "Le code de version croît strictement à chaque soumission d’un même paquet ; un code publié n’est jamais réutilisé, même après retrait."),
    ("RM-05", "Toute version est signée ; le certificat doit être identique à celui de la version précédente, sauf rotation déclarée et vérifiée selon le schéma de signature Android."),
    ("RM-06", "Un artefact publié est immuable : son empreinte est figée. Corriger un fichier crée une nouvelle version, jamais un remplacement."),
    ("RM-07", "Un AAB n’est pas installable tel quel : la plateforme produit les paquets adaptés à l’appareil et l’installation porte toujours sur le jeu complet."),
    ("RM-08", "Aucune application ne passe au statut « publiée » sans une décision enregistrée, avec auteur, date et motif."),
    ("RM-09", "Le retrait d’une application n’entraîne pas sa désinstallation : l’application reste sur l’appareil, les mises à jour sont bloquées."),
    ("RM-10", "Un téléchargement est compté une fois par appareil et par version, dans une fenêtre de vingt-quatre heures ; les reprises ne comptent pas."),
    ("RM-11", "Un éditeur suspendu ne peut plus soumettre ; ses applications déjà publiées restent en ligne jusqu’à une décision explicite."),
    ("RM-12", "La suppression d’un compte entraîne l’anonymisation des données personnelles à trente jours ; les preuves de publication et le journal d’audit sont conservés selon la politique de conservation validée par le conseil juridique."),
    ("RM-13", "La personnalisation ne déduit aucune donnée sensible ; sa désactivation est effective immédiatement et l’historique d’interaction cesse d’être enregistré à cette fin."),
    ("RM-14", "Les horodatages sont stockés en temps universel et affichés à l’heure de Kinshasa."),
    ("RM-15", "Un éditeur ne voit que ses propres applications, versions et soumissions ; toute tentative d’accès hors périmètre répond « introuvable »."),
    ("RM-16", "Toute action d’administration est journalisée : acteur, cible, action, date, valeur avant et après."),
]

NFR = [
    ("Performance API",
     "Temps de réponse au 95ᵉ centile inférieur à 400 ms pour la consultation ; recherche sous 500 ms sur 500 applications ; accueil sous 800 ms.",
     "Mesure en recette, rejouée sur le jeu de données cible."),
    ("Performance application",
     "Démarrage à froid sous 2,5 s sur un appareil de référence Android 10 ; taille de l’APK sous 25 Mo ; mémoire au repos sous 250 Mo.",
     "Mesure sur trois appareils réels."),
    ("Téléchargement",
     "Reprise après coupure, débit supérieur à 70 % du débit disponible, aucun fichier corrompu installé.",
     "Essais de coupure réseau en recette."),
    ("Disponibilité",
     "99,5 % par mois hors maintenance annoncée ; en cas d’indisponibilité de la validation, le catalogue et les téléchargements restent servis en lecture.",
     "Supervision et essai de bascule."),
    ("Volumétrie de la première version",
     "50 000 comptes, 500 applications, 3 000 versions, 5 000 téléchargements par jour, 5 To de trafic mensuel.",
     "Test de charge sur le jeu de données cible."),
    ("Stockage",
     "100 Go de paquets au lancement, extensible sans interruption ; conservation de toutes les versions publiées.",
     "Mesure de croissance mensuelle."),
    ("Sécurité",
     "TLS 1.2 minimum, jetons courts avec renouvellement, mots de passe hachés, secrets hors du code, artefacts signés et vérifiés, journal d’audit inaltérable.",
     "Revue de code et test d’intrusion externe avant mise en service."),
    ("Accessibilité",
     "Contraste conforme AA, cibles tactiles de 48 dp, libellés lus par TalkBack, navigation sans geste exclusif.",
     "Parcours guidé avec lecteur d’écran."),
    ("Compatibilité",
     "Android 8.0 (API 26) minimum, cible API 35 ; écrans à partir de 360 dp ; architectures arm64 et armv7.",
     "Matrice de six appareils réels."),
    ("Résilience",
     "Aucune soumission perdue en cas de redémarrage d’un service ; reprise automatique des travaux de validation.",
     "Test de coupure brutale des services."),
    ("Sauvegarde",
     "Perte de données maximale de 24 h, remise en service en 4 h, restauration essayée avant mise en production.",
     "Exercice de restauration documenté."),
    ("Coût d’envoi des codes",
     "Plafond mensuel d’envoi de codes fixé avant lancement ; alerte à 80 % du plafond.",
     "Relevé mensuel du fournisseur."),
]

SCREENS = [
    ("Application utilisateur — 11 écrans", "Inscription, code, questionnaire, accueil, catalogue, recherche, fiche, téléchargements, mes applications, favoris, notifications.",
     "Tous les publics"),
    ("Console développeur — 9 écrans", "Connexion, tableau de bord, applications, création, formulaire en six étapes, versions, soumissions, observations, profil éditeur.",
     "Éditeurs vérifiés"),
    ("Console d’administration — 9 écrans", "Connexion, tableau de bord, utilisateurs, éditeurs, catalogue, file de validation, fiche de soumission, signalements, audit.",
     "Équipe Motema"),
]

RISQUES = [
    ("Publication d’une application malveillante",
     "Moyenne", "Fort",
     "Analyse antivirus multi-moteurs, exécution isolée, décision humaine obligatoire, retrait en moins d’une heure, procédure de notification des utilisateurs touchés.",
     "Responsable de validation"),
    ("Usurpation d’un éditeur ou d’une application connue",
     "Forte", "Fort",
     "Vérification des pièces avant première publication, réservation des identifiants de paquet, contrôle visuel de la marque, procédure de réclamation.",
     "Administrateur"),
    ("Abus de l’envoi de codes (coût, harcèlement, changement de carte SIM)",
     "Forte", "Moyen",
     "Plafonds par numéro et par adresse, délai entre deux envois, alerte sur pic, blocage temporaire, recours au support.",
     "Tech Lead"),
    ("Refus de l’édition Play par Google",
     "Moyenne", "Fort",
     "Édition Play sans module d’installation, dépôt anticipé, lecture des politiques avant développement, plan de repli sur le site officiel.",
     "Product Manager"),
    ("Compromission d’une clé de signature d’éditeur",
     "Faible", "Fort",
     "Contrôle d’empreinte à chaque version, rotation déclarée et tracée, suspension immédiate en cas de signalement.",
     "Tech Lead"),
    ("Adoption insuffisante du côté des éditeurs",
     "Moyenne", "Fort",
     "Accompagnement des vingt premiers éditeurs, formulaire court, délai de validation annoncé et tenu.",
     "Product Manager"),
    ("Coût de bande passante supérieur au budget",
     "Moyenne", "Moyen",
     "Diffusion par cache régional, plafond de taille par paquet, mesure hebdomadaire du trafic, tarification à l’usage.",
     "Tech Lead"),
    ("Contenu portant atteinte aux droits d’auteur",
     "Moyenne", "Moyen",
     "Déclaration de droits à la soumission, procédure de retrait sur réclamation, suspension conservatoire sous 48 h.",
     "Administrateur"),
]

DEPENDANCES = [
    ("Hébergement (serveurs, stockage objet, cache)", "Infrastructure", "Prestataire à choisir", "Avant le lot 1", "Aucun environnement de recette"),
    ("Passerelle d’envoi de SMS", "Service", "Opérateur ou agrégateur", "Avant le lot 1", "Inscription impossible"),
    ("Notifications push", "Service", "Firebase", "Avant le lot 1", "Mises à jour non signalées"),
    ("Analyse antivirus et bac à sable", "Service", "Fournisseur à choisir", "Avant le lot 4", "Validation réduite au contrôle manuel"),
    ("Compte Google Play Console", "Service", "Motema Technologies", "Avant le lot 6", "Édition Play non publiée"),
    ("Appareils Android de test", "Matériel", "Équipe technique", "Avant le lot 2", "Installation non recettée"),
    ("Conseil juridique (conditions, données personnelles, retrait)", "Humain", "Cabinet à désigner", "Avant la porte G2", "Conditions générales non opposables"),
]

METRIQUES = [
    ("Taux d’installation réussie", "Non mesuré", "Plus de 90 % des téléchargements", "Événements de téléchargement et d’installation"),
    ("Délai médian de validation", "Non mesuré", "Moins de 48 h ouvrées", "Horodatage des transitions"),
    ("Applications à jour à 30 jours", "Non mesuré", "Plus de 80 % des installations actives", "Comparaison version installée et publiée"),
    ("Part d’applications vérifiées", "0 %", "100 % des applications publiées", "Table des éditeurs vérifiés"),
    ("Rétention à 30 jours", "Non mesuré", "À fixer après le premier mois", "Ouvertures uniques par mois"),
    ("Signalements traités sous 72 h", "Non mesuré", "Plus de 95 %", "Journal des signalements"),
]


def main() -> None:
    doc = Document(org="Motema Technologies", division="Motema Store — plateforme de distribution d’applications")

    doc.bandeau()
    doc.reference(
        reference="MOT-CDC-001 — version 1.0",
        objet="Cahier des charges fonctionnel : Motema Store, application, consoles et chaîne de validation",
        ville="Kinshasa",
        le=date(2026, 12, 12),
    )
    doc.titre("Cahier des charges fonctionnel")

    tab(
        doc,
        entetes=["Champ", "Valeur"],
        lignes=[
            ["Référence", "MOT-CDC-001"],
            ["Version", "1.0 — soumise à approbation"],
            ["Statut", "En revue — non approuvé"],
            ["Porte associée", "G2 — exigences approuvées"],
            ["Niveau de projet", "T3 — nouveau produit (référentiel REF-SD-001)"],
            ["Gabarit appliqué", "TPL-CDC-001 — cahier des charges"],
            ["Document suivant", "MOT-TECH-001 — dossier de conception, version 1.0, en revue"],
            ["Source", "Note descriptive du produit, version 1.0, Motema Technologies"],
            ["Rédacteur", "Équipe produit Motema Technologies"],
            ["Approbateur", "Direction générale et responsable du produit (noms à compléter)"],
            ["Date", "12 décembre 2026"],
        ],
        largeurs=[4.8, 11.2],
        alignements=["g", "g"],
        taille=9.5,
    )

    doc.paragraphe(
        "Note de lecture. Ce document décrit ce que le produit doit faire, pour qui, et à quelles "
        "conditions on le déclarera conforme. Il ne tranche aucune question de construction : la pile, "
        "l’architecture, le modèle de données et les contrats d’interface appartiennent au dossier de "
        "conception MOT-TECH-001, qui vient après la porte G2. Les exigences portent un identifiant "
        "stable ; une exigence retirée n’est jamais effacée, elle est marquée abandonnée avec son motif."
    )

    # ------------------------------------------------------------------ 1
    doc.section("1. Introduction")

    doc.paragraphe(
        "Problème réel. Sur le marché congolais, une application Android circule aujourd’hui par un lien "
        "WhatsApp, une clé USB ou un fichier transmis de téléphone en téléphone. L’utilisateur ne sait ni "
        "qui l’a produite, ni si le fichier est celui de l’éditeur, ni quelle version il détient ; il n’est "
        "jamais averti d’une mise à jour, et une correction de sécurité peut rester des mois sans atteindre "
        "les appareils. Les éditeurs locaux, de leur côté, n’ont pas de vitrine : publier sur une boutique "
        "internationale suppose un compte payant, une carte bancaire, des appareils compatibles et des "
        "délais qu’un studio de deux personnes ne maîtrise pas. Le résultat est un marché où la confiance "
        "ne repose sur aucun mécanisme vérifiable."
    )
    doc.paragraphe(
        "Objectif principal. Donner aux utilisateurs Android un canal unique, contrôlé et tenu à jour pour "
        "découvrir et installer des applications, et aux éditeurs un espace professionnel où publier sans "
        "dépendre d’une boutique étrangère."
    )
    doc.paragraphe(
        "Utilisateurs visés. Trois populations, trois surfaces. L’utilisateur final, sur téléphone Android, "
        "cherche une application, la télécharge, l’installe et la met à jour. L’éditeur, particulier ou "
        "entreprise, dépose une application, suit sa validation et publie des versions. L’équipe Motema "
        "vérifie les éditeurs, teste les applications, décide de la publication et traite les signalements. "
        "L’usage est quotidien côté utilisateur, hebdomadaire côté éditeur, continu côté administration."
    )
    doc.paragraphe(
        "Ce que le produit n’est pas. Ce n’est ni un système d’exploitation, ni un remplacement de Google "
        "Play : il vit à côté et, dans son édition Play, y renvoie. Ce n’est pas un hébergeur de contenus "
        "illicites, ni une régie publicitaire, ni un antivirus. La première version ne vend rien : ni "
        "application payante, ni abonnement, ni achat intégré, ni commission. Enfin, ce n’est pas un "
        "mécanisme de mise à jour des applications installées hors de son catalogue."
    )

    doc.paragraphe(
        "Périmètre de la première version. Il couvre les trois surfaces et la chaîne de validation, sur "
        "téléphones Android uniquement : inscription par téléphone, profil facultatif, catalogue et "
        "recherche, fiches, téléchargement et installation, gestion des applications installées, "
        "notifications essentielles ; côté éditeur, compte, vérification, formulaire de soumission, "
        "téléversement, versions et suivi ; côté administration, utilisateurs, éditeurs, catalogue, file "
        "de validation, décisions, signalements, rôles et statistiques. Ce périmètre correspond à la "
        "section 11 de la note descriptive du produit."
    )
    doc.paragraphe(
        "Hors périmètre de la première version, et assumé comme tel : tablettes et iOS (phases 2 et 3), "
        "évaluations et commentaires publics, monétisation et achats intégrés, distribution privée "
        "d’entreprise, recommandation par apprentissage automatique ou recherche en langage naturel, "
        "mises à jour automatiques sans confirmation, version web du catalogue. Ces éléments sont décrits "
        "comme évolutions ; aucun ne conditionne la recette de la version 1.0."
    )

    # ------------------------------------------------------------------ 2
    doc.section("2. Parties prenantes")
    tab(
        doc,
        entetes=["Rôle", "Nom", "Décide / conseille / est informé"],
        lignes=[
            ["Direction générale", "[à compléter]", "Décide"],
            ["Responsable du produit", "[à compléter]", "Décide"],
            ["Responsable de la validation", "[à compléter]", "Décide"],
            ["Responsable technique", "[à compléter]", "Conseille"],
            ["Référent sécurité", "[à compléter]", "Conseille"],
            ["Conseil juridique", "[à compléter]", "Conseille"],
            ["Éditeurs pilotes (3 à 5)", "[à préciser]", "Est informé"],
            ["Utilisateurs pilotes (20 à 30)", "[à préciser]", "Est informé"],
        ],
        largeurs=[7.2, 5.4, 3.4],
        alignements=["g", "g", "g"],
    )
    doc.paragraphe(
        "Qui valide ce document. La Direction générale et le responsable du produit signent la porte G2, "
        "chacun nommément. Une validation au nom d’un service ne vaut pas décision. Le conseil juridique "
        "ne signe pas la porte, mais son avis conditionne les conditions générales et la politique de "
        "conservation des données, citées en RM-12."
    )

    # ------------------------------------------------------------------ 3
    doc.section("3. Besoins fonctionnels")
    doc.paragraphe(
        "Chaque besoin porte un identifiant, décrit un comportement observable et un critère "
        "d’acceptation vérifiable par une personne qui n’a pas écrit le code. La priorité « Indispensable » "
        "conditionne la mise en service ; « Souhaitable » peut être reportée sans bloquer la recette, à "
        "condition que le report soit décidé et écrit."
    )

    doc.paragraphe("Application utilisateur. Découverte, téléchargement, installation et suivi.")
    tab(
        doc,
        entetes=["ID", "Exigence", "Critère d’acceptation", "Priorité"],
        lignes=[[i, e, c, p] for i, e, c, p in EF_APP],
        largeurs=[1.5, 6.05, 6.25, 2.2],
        alignements=["c", "g", "g", "g"],
        taille=8.6,
    )

    doc.paragraphe("Console développeur. Publication et suivi côté éditeur.")
    tab(
        doc,
        entetes=["ID", "Exigence", "Critère d’acceptation", "Priorité"],
        lignes=[[i, e, c, p] for i, e, c, p in EF_DEV],
        largeurs=[1.5, 6.05, 6.25, 2.2],
        alignements=["c", "g", "g", "g"],
        taille=8.6,
    )

    doc.paragraphe("Validation et publication. Le contrôle avant mise à disposition.")
    tab(
        doc,
        entetes=["ID", "Exigence", "Critère d’acceptation", "Priorité"],
        lignes=[[i, e, c, p] for i, e, c, p in EF_VAL],
        largeurs=[1.5, 6.05, 6.25, 2.2],
        alignements=["c", "g", "g", "g"],
        taille=8.6,
    )

    doc.paragraphe("Administration. Supervision, décisions et traçabilité.")
    tab(
        doc,
        entetes=["ID", "Exigence", "Critère d’acceptation", "Priorité"],
        lignes=[[i, e, c, p] for i, e, c, p in EF_ADM],
        largeurs=[1.5, 6.05, 6.25, 2.2],
        alignements=["c", "g", "g", "g"],
        taille=8.6,
    )

    doc.paragraphe("Recommandation et distribution de Motema Store lui-même.")
    tab(
        doc,
        entetes=["ID", "Exigence", "Critère d’acceptation", "Priorité"],
        lignes=[[i, e, c, p] for i, e, c, p in EF_RECO],
        largeurs=[1.5, 6.05, 6.25, 2.2],
        alignements=["c", "g", "g", "g"],
        taille=8.6,
    )

    doc.paragraphe(
        "Règles métier. Elles s’appliquent à plusieurs exigences à la fois et priment sur toute commodité "
        "d’interface. Les règles RM-03 à RM-09 sont celles qui protègent la chaîne de publication : les "
        "enfreindre produit soit une application impossible à mettre à jour, soit une usurpation."
    )
    tab(
        doc,
        entetes=["ID", "Règle"],
        lignes=[[i, r] for i, r in RM],
        largeurs=[1.7, 14.3],
        alignements=["c", "g"],
        taille=9,
    )

    doc.paragraphe("Cas limites. Ils sont traités, pas laissés à l’interprétation :")
    doc.puces(
        [
            "Code non reçu ou carte SIM changée : renvoi possible après soixante secondes, puis recours au support après le plafond ; aucune création de compte sans code vérifié.",
            "Appareil incompatible (version d’Android trop ancienne, architecture absente) : la fiche reste consultable, le bouton d’installation est remplacé par la raison exacte de l’incompatibilité.",
            "Espace de stockage insuffisant : le téléchargement est refusé avant transfert, avec la place nécessaire annoncée ; aucun fichier partiel n’est conservé.",
            "Autorisation d’installation refusée : l’application explique où l’activer, le fichier reste téléchargé, aucune relance automatique n’est faite.",
            "Paquet déjà installé avec une signature différente : l’installation est refusée et le message distingue « autre signature » de « version inférieure ».",
            "Réseau coupé pendant le transfert : reprise au dernier octet reçu ; un fichier dont l’empreinte diffère est supprimé, jamais installé.",
            "Application suspendue après installation : elle continue de fonctionner, sa fiche indique la suspension, aucune mise à jour n’est proposée.",
            "Deux soumissions simultanées du même paquet : la seconde est refusée tant que la première n’est pas close.",
            "File de validation saturée : le délai annoncé est recalculé et affiché à l’éditeur ; aucune soumission n’est perdue.",
            "Éditeur supprimé ou suspendu en cours de validation : la soumission passe en « archivée » avec son motif, elle n’est pas publiée.",
        ]
    )

    # ------------------------------------------------------------------ 4
    doc.section("4. Besoins non fonctionnels")
    doc.paragraphe(
        "Ces exigences sont chiffrées. Les valeurs sont des cibles de recette, pas des mesures déjà "
        "constatées : aucune campagne de mesure n’a été conduite à ce jour. Les volumétries de la première "
        "version sont des hypothèses de dimensionnement, à réviser dès les premiers relevés."
    )
    tab(
        doc,
        entetes=["Domaine", "Exigence chiffrée", "Vérification"],
        lignes=[[d, e, v] for d, e, v in NFR],
        largeurs=[3.4, 9.0, 3.6],
        alignements=["g", "g", "g"],
        taille=8.8,
    )

    # ------------------------------------------------------------------ 5
    doc.section("5. Interactions utilisateur et design")
    doc.paragraphe("Parcours principaux. Cinq parcours couvrent l’essentiel de l’usage :")
    doc.liste_numerotee(
        [
            "Première installation : télécharger Motema Store depuis le site officiel, autoriser l’installation, ouvrir, saisir son numéro, recevoir le code, passer ou remplir le questionnaire, arriver sur un accueil déjà trié par secteur.",
            "Découverte et installation : rechercher « facture », ouvrir une fiche, vérifier la taille et les permissions, télécharger, installer, retrouver l’application dans « Mes applications ».",
            "Mise à jour : recevoir une notification groupée, ouvrir « Mes applications », lire la note de version, mettre à jour, constater la nouvelle version installée.",
            "Publication : créer un compte éditeur, faire vérifier son identité, créer l’application, remplir les six étapes, téléverser le paquet, suivre la soumission, répondre à une correction, obtenir la publication.",
            "Contrôle : recevoir une soumission, lire le rapport automatique, exécuter le test isolé, vérifier les cinq points annoncés, décider avec motif, constater la publication.",
        ]
    )
    doc.paragraphe(
        "Écrans et maquettes. Aucune maquette datée n’existe à ce jour. Les écrans ci-dessous délimitent "
        "le périmètre ; toute maquette produite ensuite porte un numéro de version et une date, et remplace "
        "la description textuelle pour le développement."
    )
    tab(
        doc,
        entetes=["Surface", "Écrans", "Public"],
        lignes=[[s, e, p] for s, e, p in SCREENS],
        largeurs=[4.6, 8.8, 2.6],
        alignements=["g", "g", "g"],
        taille=8.8,
    )
    doc.paragraphe(
        "États à prévoir. Chaque écran de liste gère l’état vide, le chargement, l’erreur, le succès et le "
        "désactivé. Les écrans de téléchargement ajoutent quatre états propres : en attente, en cours avec "
        "progression et débit, en pause, échec avec motif. Un formulaire bloqué ne perd jamais la saisie."
    )
    doc.paragraphe(
        "Règles d’interface. Vocabulaire constant : « application », « jeu », « version », « mise à jour », "
        "« éditeur », « suspension ». Français comme langue de la première version, montants et tailles en "
        "unités lisibles (Mo, Go), dates au format jj/mm/aaaa, horodatages affichés à l’heure de Kinshasa. "
        "Une action destructive — suppression d’une version non publiée, suspension — est toujours "
        "confirmée et son effet est annoncé avant confirmation. Aucun écran ne demande une permission sans "
        "dire à quoi elle sert."
    )

    # ------------------------------------------------------------------ 6
    doc.doc.add_page_break()
    doc.section("6. Risques et stratégies de mitigation")
    doc.paragraphe(
        "Le risque principal n’est pas technique : c’est qu’une application dangereuse soit publiée sous "
        "la marque Motema. Les mesures ci-dessous sont dimensionnées pour ce cas, pas pour un catalogue "
        "de démonstration."
    )
    tab(
        doc,
        entetes=["Risque", "Probabilité", "Impact", "Mesure décidée", "Responsable"],
        lignes=[[r, p, i, m, resp] for r, p, i, m, resp in RISQUES],
        largeurs=[5.0, 1.9, 1.4, 5.2, 2.5],
        alignements=["g", "c", "c", "g", "g"],
        taille=8.4,
    )

    # ------------------------------------------------------------------ 7
    doc.section("7. Dépendances")
    doc.paragraphe(
        "Chaque dépendance a un responsable côté fournisseur et une date de disponibilité. Sans date, "
        "elle devient un blocage découvert en recette."
    )
    tab(
        doc,
        entetes=["Dépendance", "Type", "Qui la fournit", "Disponible", "Impact si retard"],
        lignes=[[d, t, q, l, i] for d, t, q, l, i in DEPENDANCES],
        largeurs=[4.8, 2.0, 3.2, 2.6, 3.4],
        alignements=["g", "g", "g", "g", "g"],
        taille=8.6,
    )

    # ------------------------------------------------------------------ 8
    doc.section("8. Délai et plan de test")
    doc.paragraphe(
        "Jalons. Les échéances sont exprimées à partir de la remise de ce document, en jours ouvrés, et "
        "non en dates de calendrier : approbation du cahier des charges à J+5 (porte G2), dossier de "
        "conception validé à J+15 (porte G3), socle technique et catalogue en recette interne à J+35, "
        "chaîne de publication complète à J+60, version de recette à J+80, recette métier sur dix jours "
        "ouvrés à partir de J+82, décision de mise en service à J+95 (porte G5). Ces échéances engagent "
        "l’équipe projet et seront confirmées au lancement de chaque lot."
    )
    doc.paragraphe(
        "Périmètre de la recette. Le métier vérifie les parcours 1 à 5 et les exigences EF-101 à EF-117, "
        "EF-601 à EF-604. L’équipe technique vérifie les exigences de publication et de validation "
        "(EF-201 à EF-308), les refus de droits et les besoins non fonctionnels. L’administration vérifie "
        "EF-401 à EF-408 sur un jeu de données de recette, avec au moins dix applications dont deux "
        "volontairement défectueuses."
    )
    doc.paragraphe(
        "Types de tests. Tests unitaires sur les règles de publication et de signature ; tests de contrat "
        "sur les interfaces ; tests d’intégration sur la chaîne de validation avec un paquet piégé ; tests "
        "de bout en bout sur les cinq parcours, sur appareils réels ; essais de coupure réseau et de "
        "reprise de téléchargement ; test de charge sur la volumétrie cible ; test d’intrusion externe "
        "avant mise en service."
    )
    doc.paragraphe(
        "Critères de sortie. Aucune anomalie bloquante ou majeure ouverte, toutes les exigences "
        "indispensables vérifiées, aucun paquet de test publié par erreur, procès-verbal de recette signé "
        "par le responsable du produit et par le responsable de la validation, restauration de sauvegarde "
        "essayée, et politique de retrait d’urgence testée au moins une fois."
    )

    # ------------------------------------------------------------------ 9
    doc.section("9. Évaluation et métriques")
    doc.paragraphe(
        "Aucune valeur de départ n’a été mesurée : le produit n’existe pas encore en production. Les "
        "valeurs seront relevées pendant le premier mois d’usage réel ; sans relevé initial, une cible ne "
        "mesure rien."
    )
    tab(
        doc,
        entetes=["Indicateur", "Valeur actuelle", "Cible à trois mois", "Mesuré comment"],
        lignes=[[i, a, c, m] for i, a, c, m in METRIQUES],
        largeurs=[4.8, 3.2, 4.6, 3.4],
        alignements=["g", "c", "g", "g"],
        taille=8.8,
    )

    # ------------------------------------------------------------------ 10
    doc.section("10. Conclusion")
    doc.paragraphe(
        "Vision en une phrase. Un utilisateur qui installe une application sait qui l’a faite, quelle "
        "version il détient et quand elle sera mise à jour ; un éditeur qui publie sait à quelle condition "
        "et en combien de temps."
    )
    doc.paragraphe(
        "Ce qui est demandé à l’approbation. Approuver le périmètre décrit, et rien de plus. Toute exigence "
        "ajoutée après la porte G2 passe par une demande de changement avec analyse d’impact sur le "
        "calendrier, les tests et les données."
    )
    doc.paragraphe(
        "Ce que ce document ne règle pas, et qui doit l’être avant la conception : les noms des "
        "responsables, le prestataire d’hébergement, le fournisseur d’envoi de SMS, le cabinet juridique "
        "et le budget mensuel d’infrastructure. Ces quatre points conditionnent le dossier de conception, "
        "pas le présent périmètre."
    )

    # ------------------------------------------------------------------ annexes
    doc.doc.add_page_break()
    doc.section("Annexe A — Écrire un critère d’acceptation")
    doc.paragraphe(
        "Un critère se vérifie par une personne qui n’a pas écrit le code, sans lui demander "
        "d’explication. La forme la plus fiable reste celle-ci : « Étant donné [une situation de départ], "
        "quand [une action est réalisée], alors [un résultat observable est obtenu] ». Les critères de la "
        "section 3 suivent cette forme ; ceux qui décrivent un état plutôt qu’une action sont vérifiés par "
        "inspection de l’écran ou du rapport."
    )
    tab(
        doc,
        entetes=["À éviter", "À écrire"],
        lignes=[
            ["« L’installation doit fonctionner. »",
             "« Étant donné un paquet signé et l’autorisation accordée, quand l’utilisateur confirme, alors l’application apparaît dans Mes applications en moins de 30 secondes. »"],
            ["« La validation doit être rapide. »",
             "« Étant donné une soumission complète, quand elle entre en file, alors le délai annoncé est calculé sur la charge réelle et affiché à l’éditeur. »"],
            ["« Le catalogue doit être sécurisé. »",
             "« Étant donné un paquet non signé, quand il est soumis, alors la soumission est arrêtée avant l’analyse et le motif est affiché. »"],
        ],
        largeurs=[5.6, 10.4],
        alignements=["g", "g"],
        taille=8.8,
    )

    doc.section("Annexe B — Liste de contrôle avant la porte G2")
    doc.paragraphe(
        "Le cahier des charges est prêt à être approuvé quand les dix points suivants sont vrais. L’état "
        "indiqué est celui du présent document : deux points restent ouverts et sont nommés comme tels."
    )
    tab(
        doc,
        entetes=["Point", "État"],
        lignes=[
            ["Chaque exigence porte un identifiant et un critère vérifiable.", f"Fait — {N_EF} exigences"],
            ["Le hors-périmètre est écrit et assumé.", "Fait — section 1"],
            ["Les besoins non fonctionnels sont chiffrés.", "Fait — section 4"],
            ["Les cas limites sont traités.", "Fait — section 3"],
            ["Les parties prenantes sont nommées.", "Ouvert — noms à compléter"],
            ["Chaque dépendance a un responsable et une date.", "Partiel — fournisseurs non désignés"],
            ["Les risques ont une mesure et un nom.", "Fait — section 6"],
            ["Les métriques ont une valeur de départ.", "Ouvert — produit non en service"],
            ["Le document ne contient aucune décision technique.", "Fait, à une réserve : la séparation des deux éditions est décrite comme exigence produit"],
            ["Le document se lit en une heure.", "À vérifier par le relecteur"],
        ],
        largeurs=[11.6, 4.4],
        alignements=["g", "g"],
        taille=9,
    )
    doc.paragraphe(
        "Les deux points ouverts ne bloquent pas l’approbation du périmètre : ils bloquent l’approbation "
        "définitive du dossier. Ils doivent être clos avant la porte G3."
    )

    doc.section("Annexe C — Glossaire")
    doc.paragraphe(
        "Ces termes reviennent dans les échanges avec les éditeurs et dans les rapports de validation. "
        "Ils sont définis une fois, ici, pour éviter les quiproquos en réunion."
    )
    doc.doc.paragraphs[-1].paragraph_format.keep_with_next = True
    tab(
        doc,
        entetes=["Terme", "Définition"],
        lignes=[
            ["APK", "Fichier installable d’une application Android. C’est ce que l’utilisateur télécharge et installe."],
            ["AAB", "Format de publication d’un paquet Android. Il n’est pas installable tel quel : la plateforme en tire les APK adaptés à chaque appareil."],
            ["Identifiant de paquet", "Nom technique unique de l’application, de la forme cd.motema.exemple. Il ne change jamais."],
            ["Code de version", "Nombre entier qui doit augmenter à chaque publication ; c’est lui qui permet à Android de savoir qu’une version est plus récente."],
            ["Nom de version", "Étiquette lisible par l’utilisateur, par exemple 2.3.1 ; elle n’a aucune valeur pour le système."],
            ["Empreinte", "Résumé calculé du fichier (SHA-256). Deux fichiers identiques ont la même empreinte ; un fichier modifié ne l’a plus."],
            ["Signature", "Preuve cryptographique que le fichier vient bien du détenteur de la clé de l’éditeur. Android refuse une mise à jour signée d’une autre clé."],
            ["Split", "Partie d’une application découpée par architecture ou par densité d’écran. Les splits s’installent ensemble, jamais séparément."],
            ["Installation hors boutique", "Installation d’un fichier téléchargé hors de Google Play. Android exige une autorisation explicite, accordée par l’utilisateur à l’application qui installe."],
            ["Bac à sable", "Environnement isolé où une application suspecte est exécutée sans risque pour les postes de travail."],
            ["OTP", "Code à usage unique envoyé par SMS pour vérifier qu’un numéro appartient bien à la personne qui s’inscrit."],
        ],
        largeurs=[4.0, 12.0],
        alignements=["g", "g"],
        taille=9,
    )
    garder_tableau(doc)

    doc.section("Journal des révisions")
    tab(
        doc,
        entetes=["Version", "Date", "Nature", "Auteur"],
        lignes=[
            ["1.0", "12/12/2026",
             f"Version initiale : périmètre des trois surfaces, {N_EF} exigences, {len(RM)} règles métier, plan de recette",
             "Équipe produit"],
        ],
        largeurs=[2.0, 2.6, 8.6, 2.8],
        alignements=["c", "c", "g", "g"],
    )

    doc.section("Approbation — porte G2")
    doc.doc.paragraphs[-1].paragraph_format.keep_with_next = True
    tab(
        doc,
        entetes=["Rôle", "Nom", "Décision", "Date", "Visa"],
        lignes=[
            ["Direction générale", "", "Approuvé / à corriger / refusé", "", ""],
            ["Responsable du produit", "", "Approuvé / à corriger / refusé", "", ""],
            ["Responsable de la validation", "", "Approuvé / à corriger / refusé", "", ""],
        ],
        largeurs=[4.2, 4.0, 4.4, 2.0, 1.4],
        alignements=["g", "g", "g", "c", "c"],
        taille=9,
    )
    garder_tableau(doc)

    doc.pied(mention="MOT-CDC-001 — cahier des charges fonctionnel · version 1.0 · en revue")
    chemin = doc.enregistrer(str(SORTIE / "MOT-CDC-001_Cahier_des_charges.docx"))
    print(chemin)


if __name__ == "__main__":
    main()
