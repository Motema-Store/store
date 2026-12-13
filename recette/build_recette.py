"""Plan de recette Motema Store — document Word/PDF + tableau importable.

Structure conforme au gabarit TPL-REC-002 du référentiel REF-SD-001.
"""

import csv
import sys
from datetime import date
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parents[2] / "opt" / "docs"))
sys.path.insert(0, str(ICI))

from docx.enum.text import WD_ALIGN_PARAGRAPH  # noqa: E402
from docx.shared import Cm, Pt  # noqa: E402

from kit.docx_kit import (  # noqa: E402
    CORPS, GRIS_FOND, Document, _bordures, _entete_repete, _lignes_non_separees,
    _marges_cellule, _ombrage, typo,
)
from cases import CAS  # noqa: E402
from cases_ops import OPS  # noqa: E402

SORTIE = ICI / "out"
SORTIE.mkdir(exist_ok=True)

TOUS = CAS + OPS
MODULES = ["Application", "Console développeur", "Administration", "API",
           "Atelier", "Sécurité", "Installation Android"]


def tab(doc, **kwargs):
    doc.tableau(**kwargs)
    p = doc.doc.add_paragraph()
    p.paragraph_format.space_after = Pt(8)
    p.paragraph_format.space_before = Pt(0)


def garder(table):
    for row in table.rows[:-1]:
        for cell in row.cells:
            for para in cell.paragraphs:
                para.paragraph_format.keep_with_next = True


def tableau_cas(doc, cas):
    """Tableau des cas : le titre est en gras, préconditions et étapes dessous."""
    entetes = ["ID", "Cas, préconditions et étapes", "Résultat attendu", "Prio."]
    largeurs = [2.15, 8.15, 4.55, 1.1]
    table = doc.doc.add_table(rows=1, cols=4)
    table.alignment = 1
    table.autofit = False
    _bordures(table)
    _marges_cellule(table)
    for i, largeur in enumerate(largeurs):
        table.columns[i].width = Cm(largeur)

    entete = table.rows[0]
    _entete_repete(entete)
    _lignes_non_separees(entete)
    for i, texte in enumerate(entetes):
        cell = entete.cells[i]
        _ombrage(cell, GRIS_FOND)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER if i == 3 else WD_ALIGN_PARAGRAPH.LEFT
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run(typo(texte))
        r.bold = True
        r.font.size = Pt(8.6)
        r.font.name = CORPS

    for (ident, _module, titre, pre, etapes, attendu, prio, _type, _mode) in cas:
        row = table.add_row()
        _lignes_non_separees(row)
        for i, largeur in enumerate(largeurs):
            row.cells[i].width = Cm(largeur)

        c0 = row.cells[0].paragraphs[0]
        c0.paragraph_format.space_before = Pt(1.5)
        c0.paragraph_format.space_after = Pt(1.5)
        r = c0.add_run(ident)
        r.font.size = Pt(8)
        r.font.name = CORPS

        cellule = row.cells[1]
        p1 = cellule.paragraphs[0]
        p1.paragraph_format.space_before = Pt(1.5)
        p1.paragraph_format.space_after = Pt(1)
        r = p1.add_run(typo(titre))
        r.bold = True
        r.font.size = Pt(8.6)
        r.font.name = CORPS
        p2 = cellule.add_paragraph()
        p2.paragraph_format.space_before = Pt(0)
        p2.paragraph_format.space_after = Pt(1)
        p2.paragraph_format.line_spacing = 1.0
        r = p2.add_run(typo(f"Pré. {pre} — {etapes}"))
        r.font.size = Pt(8)
        r.font.name = CORPS

        c2 = row.cells[2].paragraphs[0]
        c2.paragraph_format.space_before = Pt(1.5)
        c2.paragraph_format.space_after = Pt(1.5)
        c2.paragraph_format.line_spacing = 1.0
        r = c2.add_run(typo(attendu))
        r.font.size = Pt(8)
        r.font.name = CORPS

        c3 = row.cells[3].paragraphs[0]
        c3.alignment = WD_ALIGN_PARAGRAPH.CENTER
        c3.paragraph_format.space_before = Pt(1.5)
        r = c3.add_run(prio)
        r.font.size = Pt(8)
        r.font.bold = prio == "P1"
        r.font.name = CORPS

    p = doc.doc.add_paragraph()
    p.paragraph_format.space_after = Pt(6)
    return table


def main():
    doc = Document(org="Motema Technologies",
                   division="Plateforme Motema Store — plan de recette")

    doc.bandeau()
    doc.reference(
        reference="MOT-REC-001 — version 1.0",
        objet="Plan de recette et cas de test : application, consoles, API, atelier",
        ville="Kinshasa",
        le=date(2026, 12, 13),
    )
    doc.titre("Plan de recette et cas de test")

    tab(doc,
        entetes=["Champ", "Valeur"],
        lignes=[
            ["Référence", "MOT-REC-001"],
            ["Version", "1.0 — pour exécution"],
            ["Statut", "Prêt à exécuter"],
            ["Porte associée", "G4 — recette"],
            ["Périmètre", f"{len(TOUS)} cas sur les trois surfaces, l'API et l'atelier"],
            ["Documents de référence", "MOT-CDC-001 (exigences), MOT-TECH-001 (conception), contrat OpenAPI 1.1"],
            ["Rédacteur", "Équipe Motema"],
            ["Destinataires", "Testeurs, responsable de validation, responsable du produit"],
            ["Date", "13 décembre 2026"],
        ],
        largeurs=[4.6, 11.4],
        alignements=["g", "g"],
        taille=9.5,
    )

    doc.paragraphe(
        "Comment se sert-on de ce document. Chaque cas porte un identifiant, une "
        "précondition, des étapes et un résultat attendu observable. Un cas se joue "
        "sans interprétation : si le résultat diffère, on ouvre une anomalie (section 6) "
        "et on ne coche pas le cas. Le tableau importable joint — "
        "cas-de-test.csv et cas-de-test.xlsx — contient les mêmes cas avec les colonnes "
        "de suivi (statut, anomalie, testeur, date)."
    )

    # ------------------------------------------------------------------ 1
    doc.section("1. Objet et périmètre")
    doc.paragraphe(
        "Ce plan vérifie que la plateforme fait ce que le cahier des charges décrit, et "
        "qu'elle refuse ce qu'elle doit refuser. Il couvre trois surfaces — l'application "
        "Flutter, la console développeur, la console d'administration —, l'API qu'elles "
        "partagent, et l'atelier qui analyse les paquets."
    )
    doc.paragraphe(
        "Ce qui n'est pas couvert, et pourquoi. L'installation réelle d'un APK dépend d'un "
        "build Android qui n'a pas encore été produit : les cas TC-INS-001 à 004 sont "
        "écrits mais bloqués, et le sont explicitement. Les performances de charge "
        "(5 000 téléchargements par jour) ne sont pas non plus dans ce plan : elles "
        "demandent un banc et un jeu de données à l'échelle, pas un testeur. La revue "
        "d'accessibilité au lecteur d'écran reste à planifier."
    )
    doc.paragraphe(
        "Un mot sur les limites connues. Le contrat de la plateforme prévoit des "
        "comportements que le produit n'a pas encore : analyse antivirus branchée, "
        "vérification cryptographique de la signature, découpage des AAB, envoi push. "
        "Les cas correspondants attendent le comportement actuel — un avertissement, un "
        "verdict NON_EXECUTE, une note explicite — et non le comportement futur. Un "
        "testeur qui constate autre chose ouvre une anomalie."
    )

    # ------------------------------------------------------------------ 2
    doc.section("2. Environnements, comptes et données")
    doc.paragraphe(
        "Les quatre services tournent sur la même machine. Les ports sont ceux de la "
        "recette locale ; en environnement partagé, seule l'adresse change."
    )
    tab(doc,
        entetes=["Service", "Adresse", "Ce qu'on y fait"],
        lignes=[
            ["API", "http://127.0.0.1:3210/v1", "Tous les appels ; outil HTTP pour les cas API"],
            ["Application (web)", "http://127.0.0.1:3500", "Les cas TC-APP ; même code que l'APK"],
            ["Console développeur", "http://127.0.0.1:3300", "Les cas TC-DEV"],
            ["Console d'administration", "http://127.0.0.1:3400", "Les cas TC-ADM"],
        ],
        largeurs=[4.2, 5.6, 6.2],
        alignements=["g", "g", "g"],
        taille=9,
    )

    doc.paragraphe("Comptes de recette. Mot de passe commun : Motema#2026.")
    tab(doc,
        entetes=["Compte", "Courriel", "Rôle", "Sert aux cas"],
        lignes=[
            ["Super administrateur", "admin@motema.cd", "Tout", "TC-ADM, TC-SEC"],
            ["Testeur", "testeur@motema.cd", "Test", "TC-ADM-004"],
            ["Gestionnaire de catalogue", "catalogue@motema.cd", "Catalogue", "TC-ADM-016"],
            ["Analyste", "analyste@motema.cd", "Lecture", "TC-ADM-005, TC-ADM-024"],
            ["Éditeur", "dev@motema.cd", "Éditeur vérifié", "TC-DEV"],
        ],
        largeurs=[4.0, 4.6, 3.2, 4.2],
        alignements=["g", "g", "g", "g"],
        taille=9,
    )
    doc.paragraphe(
        "Comptes utilisateurs. Les cas TC-APP créent un compte à chaque exécution avec un "
        "numéro différent : l'API impose soixante secondes entre deux envois et dix envois "
        "par jour et par numéro. En développement, le code à six chiffres est affiché dans "
        "l'application ; en recette serveur, il part par SMS."
    )
    doc.paragraphe("Données de test fournies avec la plateforme :")
    doc.puces([
        "Six applications publiées, dont deux jeux, chez deux éditeurs — dont un éditeur non vérifié.",
        "Un APK de recette valide (archive signée de test) et un APK non signé, pour les cas d'atelier.",
        "Un fichier texte renommé .apk, pour le cas « archive illisible ».",
        "Aucune soumission en attente au départ : les cas TC-DEV créent les leurs.",
    ])

    # ------------------------------------------------------------------ 3
    doc.section("3. Conventions")
    tab(doc,
        entetes=["Priorité", "Sens", "Conséquence si le cas échoue"],
        lignes=[
            ["P1", "Bloquant", "La mise en service est arrêtée : parcours principal, sécurité, publication."],
            ["P2", "Important", "La mise en service peut être différée d'une décision écrite ; l'anomalie est suivie."],
            ["P3", "Confort", "Correction au lot suivant ; ne bloque pas la recette."],
        ],
        largeurs=[2.2, 3.2, 10.6],
        alignements=["c", "g", "g"],
        taille=9,
    )
    tab(doc,
        entetes=["Sévérité", "Définition"],
        lignes=[
            ["S1", "Perte de données, faille d'accès, publication non conforme."],
            ["S2", "Fonction principale inutilisable, sans contournement."],
            ["S3", "Fonction dégradée ou message trompeur, contournement possible."],
            ["S4", "Présentation, libellé, confort."],
        ],
        largeurs=[2.2, 13.8],
        alignements=["c", "g"],
        taille=9,
    )
    doc.paragraphe(
        "Statuts d'exécution : À jouer · Réussi · Échoué · Bloqué · Non applicable. "
        "« Bloqué » se justifie ; « non applicable » se motive en une ligne. Aucun cas ne "
        "se saute en silence."
    )

    # ------------------------------------------------------------------ 4
    doc.section("4. Répartition des cas")
    lignes = []
    for module in MODULES:
        cas_module = [c for c in TOUS if c[1] == module]
        p1 = sum(1 for c in cas_module if c[6] == "P1")
        lignes.append([module, str(len(cas_module)), str(p1)])
    lignes.append(["Total", str(len(TOUS)), str(sum(1 for c in TOUS if c[6] == "P1"))])
    tab(doc,
        entetes=["Module", "Cas", "dont P1"],
        lignes=lignes,
        largeurs=[7.2, 2.4, 2.4],
        alignements=["g", "c", "c"],
        taille=9,
        total=len(lignes) - 1,
    )

    # ------------------------------------------------------------------ 5
    doc.section("5. Cas de test")
    doc.paragraphe(
        "Chaque module est présenté à part. Les préconditions sont à vérifier avant de "
        "commencer ; les étapes s'exécutent dans l'ordre ; le résultat attendu se constate "
        "à l'écran, dans la réponse HTTP ou dans la base, selon le mode indiqué dans le "
        "tableau importable."
    )
    for module in MODULES:
        cas_module = [c for c in TOUS if c[1] == module]
        if not cas_module:
            continue
        doc.section(f"5.{MODULES.index(module) + 1} {module}")
        tableau_cas(doc, cas_module)
        p = doc.doc.add_paragraph()
        p.paragraph_format.space_after = Pt(4)

    # ------------------------------------------------------------------ 6
    doc.section("6. Fiche d’anomalie")
    doc.paragraphe(
        "Une anomalie se décrit de façon reproductible, sinon elle coûte plus de temps "
        "qu'elle n'en fait gagner. Les champs ci-dessous sont le minimum ; ils "
        "correspondent aux colonnes du tableau importable."
    )
    tab(doc,
        entetes=["Champ", "Ce qu'on y met"],
        lignes=[
            ["Identifiant", "ANO-001, incrémental"],
            ["Cas lié", "TC-APP-014, par exemple"],
            ["Titre", "Une phrase qui dit le symptôme, pas la cause supposée"],
            ["Sévérité", "S1 à S4 (section 3)"],
            ["Environnement", "Service, version, appareil ou navigateur"],
            ["Étapes", "Numérotées, depuis l'état initial"],
            ["Attendu / constaté", "Les deux, séparément"],
            ["Preuve", "Capture, réponse HTTP, extrait de journal"],
            ["Statut", "Ouverte · en cours · corrigée · vérifiée"],
        ],
        largeurs=[3.6, 12.4],
        alignements=["g", "g"],
        taille=9,
    )

    # ------------------------------------------------------------------ 7
    doc.section("7. Entrée et sortie de recette")
    doc.paragraphe(
        "Conditions d'entrée. Les quatre services répondent ; le jeu de données est chargé ; "
        "les comptes de recette existent ; l'APK de recette est fourni ; le responsable de "
        "la validation a affecté au moins un testeur."
    )
    doc.paragraphe(
        "Conditions de sortie. Tous les cas P1 réussis ou explicitement acceptés par écrit ; "
        "aucune anomalie S1 ouverte ; aucune S2 ouverte sans décision écrite ; les cas "
        "bloqués (installation Android) nommés dans le procès-verbal ; journal d'audit "
        "vérifié sur au moins trois décisions."
    )
    doc.paragraphe(
        "Traçabilité. Les cas couvrent les exigences du cahier des charges par "
        "correspondance de module : TC-APP couvre EF-101 à EF-117 et EF-501 à EF-503 ; "
        "TC-DEV couvre EF-201 à EF-210 ; TC-ADM couvre EF-301 à EF-308 et EF-401 à EF-408 ; "
        "TC-ATL couvre les contrôles de l'atelier ; TC-SEC couvre les règles RM-08 à RM-16 ; "
        "TC-INS couvre EF-110 et EF-604, à ce jour bloqués. Un cas n'est pas une exigence : "
        "plusieurs cas peuvent vérifier la même exigence, et une exigence sans cas est un "
        "trou à combler avant la porte G4."
    )

    # ------------------------------------------------------------------ signatures
    doc.doc.add_page_break()
    doc.section("Journal des révisions")
    tab(doc,
        entetes=["Version", "Date", "Nature", "Auteur"],
        lignes=[["1.0", "13/12/2026", f"Version initiale : {len(TOUS)} cas, formulaire d'anomalie, critères de sortie", "Équipe Motema"]],
        largeurs=[2.0, 2.6, 8.6, 2.8],
        alignements=["c", "c", "g", "g"],
    )

    doc.section("Approbation — porte G4")
    doc.doc.paragraphs[-1].paragraph_format.keep_with_next = True
    tab(doc,
        entetes=["Rôle", "Nom", "Décision", "Date", "Visa"],
        lignes=[
            ["Responsable de validation", "", "Recette ouverte / refusée", "", ""],
            ["Responsable du produit", "", "Recette ouverte / refusée", "", ""],
        ],
        largeurs=[4.4, 4.0, 4.4, 1.9, 1.3],
        alignements=["g", "g", "g", "c", "c"],
        taille=9,
    )
    garder(doc.doc.tables[-1])

    doc.pied(mention="MOT-REC-001 — plan de recette · version 1.0")
    chemin = doc.enregistrer(str(SORTIE / "MOT-REC-001_Plan_de_recette.docx"))
    print(chemin)

    # ------------------------------------------------------------------ tableau importable
    colonnes = ["ID", "Module", "Titre", "Préconditions", "Étapes",
                "Résultat attendu", "Priorité", "Type", "Mode",
                "Statut", "Anomalie", "Testeur", "Date"]
    with open(SORTIE / "cas-de-test.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(colonnes)
        for ident, module, titre, pre, etapes, attendu, prio, type_, mode in TOUS:
            w.writerow([ident, module, titre, pre, etapes, attendu, prio, type_, mode,
                        "À jouer", "", "", ""])

    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter

    wb = Workbook()
    ws = wb.active
    ws.title = "Cas de test"
    ws.append(colonnes)
    for c in ws[1]:
        c.font = Font(bold=True, color="FFFFFF")
        c.fill = PatternFill("solid", fgColor="0A1020")
        c.alignment = Alignment(vertical="center", wrap_text=True)
    for ligne in TOUS:
        ws.append([ligne[0], ligne[1], ligne[2], ligne[3], ligne[4], ligne[5],
                   ligne[6], ligne[7], ligne[8], "À jouer", "", "", ""])
    largeurs = [13, 20, 42, 34, 52, 46, 9, 14, 10, 10, 12, 14, 12]
    for i, l in enumerate(largeurs, 1):
        ws.column_dimensions[get_column_letter(i)].width = l
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(vertical="top", wrap_text=True)
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = ws.dimensions

    # Deuxième feuille : synthèse et mode d'emploi
    res = wb.create_sheet("Lecture")
    res.append(["Plan de recette MOT-REC-001 — mode d'emploi"])
    res["A1"].font = Font(bold=True, size=14)
    res.append([])
    res.append(["Colonne", "Ce qu'on y met"])
    for c in res[3]:
        c.font = Font(bold=True)
    for champ, sens in [
        ("Statut", "À jouer · Réussi · Échoué · Bloqué · Non applicable"),
        ("Anomalie", "Identifiant ANO-xxx si échoué ou bloqué"),
        ("Testeur", "Nom de la personne"),
        ("Date", "jj/mm/aaaa"),
    ]:
        res.append([champ, sens])
    res.append([])
    res.append(["Priorité", "Nombre de cas"])
    for module in MODULES:
        res.append([module, sum(1 for c in TOUS if c[1] == module)])
    res.column_dimensions["A"].width = 26
    res.column_dimensions["B"].width = 60

    wb.save(SORTIE / "cas-de-test.xlsx")
    print(SORTIE / "cas-de-test.xlsx", len(TOUS), "cas")


if __name__ == "__main__":
    main()
