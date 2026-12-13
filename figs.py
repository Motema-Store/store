"""Figures du dossier Motema Store — architecture, MCD (3 vues), états de soumission.

Tout est en niveaux de gris, cohérent avec le reste du référentiel.
Canvas 1700 px pour les MCD insérés à 15,5 cm (corps 28 px ≈ 7,2 pt).
"""

import math

from PIL import Image, ImageDraw, ImageFont

from pathlib import Path

SORTIE = Path(__file__).parent / "out" / "figures"
SORTIE.mkdir(parents=True, exist_ok=True)

NOIR = (26, 26, 26)
GRIS = (130, 130, 130)
GRIS_TEXTE = (70, 70, 70)
BLANC = (255, 255, 255)
FOND_ASSOC = (245, 245, 245)

REG = "/home/hermes/.fonts/Carlito-Regular.ttf"
BOLD = "/home/hermes/.fonts/Carlito-Bold.ttf"


def police(t, gras=False):
    return ImageFont.truetype(BOLD if gras else REG, t)


class Schema:
    def __init__(self, largeur, hauteur, corps=28):
        self.img = Image.new("RGB", (largeur, hauteur), BLANC)
        self.d = ImageDraw.Draw(self.img)
        self.boites = {}
        self.corps = corps

    # ---------------- briques ----------------
    def entite(self, cle, x, y, w, nom, attributs, corps=None):
        corps = corps or self.corps
        pas = corps + 12
        h = 62 + pas * len(attributs) + 14
        self.boites[cle] = (x, y, w, h)
        self.d.rectangle([x, y, x + w, y + h], fill=BLANC, outline=NOIR, width=3)
        self.d.text((x + 20, y + 14), nom, font=police(corps + 8, True), fill=NOIR)
        ty = y + 60
        for a in attributs:
            self.d.text((x + 24, ty), a, font=police(corps), fill=GRIS_TEXTE)
            ty += pas

    def _bord(self, boite, cible):
        x, y, w, h = boite
        cx, cy = x + w / 2, y + h / 2
        dx, dy = cible[0] - cx, cible[1] - cy
        if dx == 0 and dy == 0:
            return cx, cy
        sx = (w / 2) / abs(dx) if dx else float("inf")
        sy = (h / 2) / abs(dy) if dy else float("inf")
        s = min(sx, sy)
        return cx + dx * s, cy + dy * s

    def assoc(self, a, b, nom, card_a, card_b):
        xa, ya, wa, ha = self.boites[a]
        xb, yb, wb, hb = self.boites[b]
        ca = (xa + wa / 2, ya + ha / 2)
        cb = (xb + wb / 2, yb + hb / 2)
        pa = self._bord(self.boites[a], cb)
        pb = self._bord(self.boites[b], ca)
        self.d.line([pa, pb], fill=NOIR, width=3)

        mx, my = (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2
        f_assoc = police(24, True)
        largeur = max(150, self.d.textlength(nom, font=f_assoc) + 40)
        self.d.rounded_rectangle(
            [mx - largeur / 2, my - 30, mx + largeur / 2, my + 30],
            radius=30, fill=FOND_ASSOC, outline=NOIR, width=2,
        )
        tw = self.d.textlength(nom, font=f_assoc)
        self.d.text((mx - tw / 2, my - 16), nom, font=f_assoc, fill=NOIR)

        ang = math.atan2(pb[1] - pa[1], pb[0] - pa[0])
        ux, uy = math.cos(ang), math.sin(ang)
        nx, ny = -uy, ux
        f_card = police(25, True)

        for boite, origine, texte, sens in (
            (self.boites[a], pa, card_a, 1),
            (self.boites[b], pb, card_b, -1),
        ):
            cx, cy = boite[0] + boite[2] / 2, boite[1] + boite[3] / 2
            if (nx * (origine[0] - cx) + ny * (origine[1] - cy)) * sens < 0:
                px_, py_ = -nx, -ny
            else:
                px_, py_ = nx, ny
            w = self.d.textlength(texte, font=f_card)
            bx = origine[0] + ux * 16 * sens + px_ * 36 - w / 2
            by = origine[1] + uy * 16 * sens + py_ * 36 - 16
            for _ in range(4):
                dedans = (by + 34 > boite[1] and by < boite[1] + boite[3]
                          and bx + w > boite[0] and bx < boite[0] + boite[2])
                if not dedans:
                    break
                vx = bx + w / 2 - cx
                vy = by + 16 - cy
                norme = math.hypot(vx, vy) or 1
                bx += vx / norme * 32
                by += vy / norme * 32
            self.d.rectangle([bx - 4, by - 2, bx + w + 4, by + 32], fill=BLANC)
            self.d.text((bx, by), texte, font=f_card, fill=NOIR)

    def enregistrer(self, nom):
        chemin = SORTIE / nom
        self.img.save(chemin, dpi=(300, 300))
        return chemin


# ---------------------------------------------------------------------------
# Figure 1 — architecture générale
# ---------------------------------------------------------------------------
def architecture():
    W, H = 1800, 1080
    img = Image.new("RGB", (W, H), BLANC)
    d = ImageDraw.Draw(img)

    def boite(x, y, w, h, titre, lignes, fond=BLANC):
        d.rectangle([x, y, x + w, y + h], fill=fond, outline=GRIS, width=2)
        d.text((x + 24, y + 18), titre, font=police(31, True), fill=NOIR)
        ty = y + 66
        for ligne in lignes:
            d.text((x + 24, ty), ligne, font=police(26), fill=GRIS_TEXTE)
            ty += 36

    def label(x, y, texte):
        d.text((x, y), texte, font=police(25, True), fill=GRIS_TEXTE)

    def fleche(x1, y1, x2, y2):
        d.line([x1, y1, x2, y2], fill=NOIR, width=3)
        ang = math.atan2(y2 - y1, x2 - x1)
        t = 14
        d.polygon([
            (x2, y2),
            (x2 - t * math.cos(ang - 0.45), y2 - t * math.sin(ang - 0.45)),
            (x2 - t * math.cos(ang + 0.45), y2 - t * math.sin(ang + 0.45)),
        ], fill=NOIR)

    # Bande 1 — les trois clients
    label(45, 20, "CLIENTS")
    boite(45, 62, 500, 190, "Application Android",
          ["Flutter · Dart", "canal natif : installation"])
    boite(600, 62, 520, 190, "Console développeur",
          ["web · éditeurs, versions, soumissions", "authentification par compte éditeur"])
    boite(1175, 62, 520, 190, "Console d’administration",
          ["web · catalogue, validation, rôles", "journal d’audit"])

    # Bande 2 — API
    label(45, 300, "PLATEFORME")
    boite(45, 345, 1650, 150, "API Motema — NestJS",
          ["authentification, catalogue, soumissions, validation, statistiques",
           "contrats /v1 · jetons par surface · limitation de débit"],
          fond=(241, 241, 241))
    fleche(295, 252, 295, 345)
    fleche(860, 252, 860, 345)
    fleche(1435, 252, 1435, 345)

    # Bande 3 — services
    label(45, 540, "SERVICES")
    boite(45, 585, 500, 200, "PostgreSQL 16",
          ["données métier, recherche plein texte", "journaux et statistiques"])
    boite(575, 585, 500, 200, "File et cache — Redis",
          ["validation, notifications,", "verrous et compteurs"])
    boite(1105, 585, 590, 200, "Stockage objet — S3/MinIO",
          ["APK, AAB, icônes, captures", "URL signées, empreintes SHA-256"])

    # Bande 4 — validation + diffusion
    label(45, 830, "VALIDATION ET DIFFUSION")
    boite(45, 866, 620, 152, "Atelier de validation",
          ["conteneurs isolés · émulateurs Android", "APK Analyzer, MobSF, antivirus"])
    boite(695, 866, 520, 152, "CDN de téléchargement",
          ["paquets, reprise de transfert", "cache régional"])
    boite(1245, 866, 450, 152, "SMS et notifications",
          ["passerelle OTP", "Firebase Cloud Messaging"])

    fleche(300, 495, 300, 585)
    fleche(800, 495, 800, 585)
    fleche(1200, 495, 1200, 585)
    fleche(440, 785, 440, 866)
    fleche(900, 785, 950, 866)
    fleche(1400, 785, 1450, 866)
    # alimentation des paquets par la validation
    fleche(665, 940, 695, 940)
    d.text((35, 1038), "Les paquets ne passent du stockage au CDN qu’après une décision d’approbation.",
           font=police(24), fill=GRIS_TEXTE)

    img.save(SORTIE / "architecture.png", dpi=(300, 300))


# ---------------------------------------------------------------------------
# Figure 2 — MCD vue 1 : utilisateurs et personnalisation
# ---------------------------------------------------------------------------
def mcd_1():
    s = Schema(1800, 1020)
    s.entite("user", 660, 60, 460, "UTILISATEUR",
             ["id_utilisateur", "téléphone", "nom", "statut", "créé_le"])
    s.entite("profil", 660, 660, 460, "PROFIL",
             ["id_profil", "profession", "centres_intérêt", "jeux", "mis_à_jour_le"])
    s.entite("secteur", 60, 140, 380, "SECTEUR", ["id_secteur", "libellé", "actif"])
    s.entite("appareil", 1300, 60, 440, "APPAREIL",
             ["id_appareil", "modèle", "niveau_api", "abi", "densité", "langue"])
    s.entite("interaction", 1300, 700, 440, "INTERACTION",
             ["id_interaction", "type", "cible", "horodatage"])

    s.assoc("user", "profil", "DÉCRIRE", "1,1", "0,1")
    s.assoc("user", "appareil", "UTILISER", "0,n", "1,1")
    s.assoc("profil", "secteur", "RELEVER DE", "0,n", "1,1")
    s.assoc("user", "interaction", "PRODUIRE", "0,n", "1,1")
    s.enregistrer("mcd-1-utilisateurs.png")


# ---------------------------------------------------------------------------
# Figure 3 — MCD vue 2 : éditeurs, applications, versions
# ---------------------------------------------------------------------------
def mcd_2():
    s = Schema(1800, 1150)
    s.entite("editeur", 60, 480, 420, "ÉDITEUR",
             ["id_éditeur", "type", "nom_public", "pays", "statut_vérification"])
    s.entite("app", 700, 470, 460, "APPLICATION",
             ["id_application", "package_name", "nom", "rubrique", "statut"])
    s.entite("categorie", 660, 50, 460, "CATÉGORIE",
             ["id_catégorie", "libellé", "rubrique", "catégorie_parent"])
    s.entite("version", 1300, 70, 440, "VERSION",
             ["id_version", "version_name", "version_code", "min_sdk",
              "empreinte_certificat", "statut"])
    s.entite("artefact", 1300, 760, 440, "ARTEFACT",
             ["id_artefact", "type", "sha256", "taille_octets", "url"])

    s.assoc("editeur", "app", "PUBLIER", "0,n", "1,1")
    s.assoc("app", "categorie", "APPARTENIR", "1,1", "0,n")
    s.assoc("app", "version", "DÉCLINER", "0,n", "1,1")
    s.assoc("version", "artefact", "CONSTITUER", "1,1", "1,n")
    s.enregistrer("mcd-2-catalogue.png")


# ---------------------------------------------------------------------------
# Figure 4 — MCD vue 3 : soumissions et validation
# ---------------------------------------------------------------------------
def mcd_3():
    s = Schema(1800, 1050)
    s.entite("app", 40, 420, 380, "APPLICATION", ["id_application", "package_name", "nom"])
    s.entite("version", 700, 50, 440, "VERSION",
             ["id_version", "version_code", "soumise_le"])
    s.entite("soumission", 720, 380, 440, "SOUMISSION",
             ["id_soumission", "référence", "statut", "soumise_le", "décidée_le"])
    s.entite("controle", 170, 830, 420, "CONTRÔLE",
             ["id_contrôle", "type", "résultat", "rapport_url"])
    s.entite("decision", 1360, 420, 380, "DÉCISION",
             ["id_décision", "résultat", "motif", "horodatage"])

    s.assoc("app", "version", "DÉCLINER", "0,n", "1,1")
    s.assoc("app", "soumission", "FAIRE L’OBJET DE", "0,n", "1,1")
    s.assoc("soumission", "controle", "SUBIR", "1,n", "1,1")
    s.assoc("soumission", "decision", "RECEVOIR", "1,1", "0,1")
    s.enregistrer("mcd-3-validation.png")


# ---------------------------------------------------------------------------
# Figure 5 — états d’une soumission
# ---------------------------------------------------------------------------
def etats():
    W, H = 1800, 960
    img = Image.new("RGB", (W, H), BLANC)
    d = ImageDraw.Draw(img)

    def boite(x, y, w, h, titre, sous=None, double=False):
        d.rectangle([x, y, x + w, y + h], fill=BLANC, outline=NOIR, width=3)
        if double:
            d.rectangle([x + 7, y + 7, x + w - 7, y + h - 7], outline=NOIR, width=2)
        tw = d.textlength(titre, font=police(26, True))
        d.text((x + w / 2 - tw / 2, y + 16), titre, font=police(26, True), fill=NOIR)
        if sous:
            sw = d.textlength(sous, font=police(22))
            d.text((x + w / 2 - sw / 2, y + 56), sous, font=police(22), fill=GRIS_TEXTE)

    def fleche(x1, y1, x2, y2):
        d.line([x1, y1, x2, y2], fill=NOIR, width=3)
        ang = math.atan2(y2 - y1, x2 - x1)
        t = 14
        d.polygon([
            (x2, y2),
            (x2 - t * math.cos(ang - 0.45), y2 - t * math.sin(ang - 0.45)),
            (x2 - t * math.cos(ang + 0.45), y2 - t * math.sin(ang + 0.45)),
        ], fill=NOIR)

    def etiquette(x, y, texte):
        w = d.textlength(texte, font=police(23))
        d.rectangle([x - w / 2 - 8, y - 4, x + w / 2 + 8, y + 32], fill=BLANC)
        d.text((x - w / 2, y), texte, font=police(23), fill=GRIS_TEXTE)

    d.text((40, 18), "États d’une soumission — aucune publication sans décision enregistrée",
           font=police(29, True), fill=NOIR)

    boite(40, 130, 240, 100, "BROUILLON", "enregistré")
    boite(360, 130, 240, 100, "SOUMISE", "identifiant attribué")
    boite(680, 130, 260, 100, "VÉRIF. AUTO", "format, signature")
    boite(1020, 130, 260, 100, "EN ATTENTE", "file de validation")
    boite(1360, 130, 280, 100, "EN TEST", "environnement isolé")

    fleche(280, 180, 360, 180); etiquette(320, 88, "soumettre")
    fleche(600, 180, 680, 180); etiquette(640, 88, "auto")
    fleche(940, 180, 1020, 180); etiquette(980, 88, "conforme")
    fleche(1280, 180, 1360, 180); etiquette(1320, 88, "validateur")

    boite(760, 390, 320, 100, "DÉCISION", "approbation ou refus")
    fleche(1500, 230, 1080, 405); etiquette(1330, 290, "rapport")

    boite(100, 630, 300, 110, "REJETÉE", "motif communiqué", double=True)
    boite(560, 630, 300, 110, "CORRECTION DEMANDÉE", "motif communiqué")
    boite(1020, 630, 300, 110, "PUBLIÉE", "visible, téléchargeable")
    boite(1020, 810, 300, 110, "SUSPENDUE", "retirée du catalogue", double=True)

    fleche(1080, 450, 1190, 630); etiquette(1148, 522, "approuver")
    fleche(920, 490, 720, 630); etiquette(806, 546, "corriger")
    fleche(760, 450, 250, 630); etiquette(390, 500, "rejeter")
    fleche(710, 630, 490, 230); etiquette(600, 320, "re-soumettre")
    fleche(1170, 740, 1170, 810); etiquette(1250, 762, "suspendre")

    d.text((40, 932),
           "Une correction demandée renvoie la soumission en haut du circuit ; une version suspendue reste installée chez l’utilisateur, sans mise à jour.",
           font=police(22), fill=GRIS_TEXTE)
    img.save(SORTIE / "etats-soumission.png", dpi=(300, 300))


if __name__ == "__main__":
    architecture()
    mcd_1()
    mcd_2()
    mcd_3()
    etats()
    print("figures:", sorted(p.name for p in SORTIE.glob("*.png")))
