"""Maquettes Motema Store — génère un fichier HTML autonome.

Trois surfaces : application Android, console développeur, console d'administration.
Aucune dépendance réseau : polices système, icônes SVG inline, tout en un fichier.
"""

from pathlib import Path

ICI = Path(__file__).resolve().parent
SORTIE = ICI / "maquettes"
SORTIE.mkdir(exist_ok=True)

# ---------------------------------------------------------------------------
# Données de démonstration
# ---------------------------------------------------------------------------
APPS = [
    ("EasyStock", "E", "#1F4E46", "Stock", "12 Mo"),
    ("Lipa", "L", "#B23A22", "Facturation", "18 Mo"),
    ("ImmatRDC", "I", "#2B4C7E", "Démarches", "24 Mo"),
    ("Afya Santé", "A", "#3E6B4F", "Santé", "31 Mo"),
    ("Kilimo", "K", "#6B7A3A", "Agriculture", "16 Mo"),
    ("Biso Learn", "B", "#8F6416", "Éducation", "42 Mo"),
    ("Ndaku", "N", "#3D3A55", "Immobilier", "21 Mo"),
    ("Motema Pay", "M", "#9E3B2A", "Paiement", "27 Mo"),
    ("Pesa", "P", "#2E4C6D", "Comptabilité", "19 Mo"),
    ("Kinshasa Bus", "K", "#1F4E46", "Transport", "14 Mo"),
]

JEUX = [
    ("Mokili Quest", "M", "#2B4C7E", "Aventure", "84 Mo"),
    ("Kongo Racing", "K", "#B23A22", "Course", "112 Mo"),
    ("Bana Quiz", "B", "#6B7A3A", "Éducatif", "38 Mo"),
    ("Lenga", "L", "#8F6416", "Réflexion", "26 Mo"),
    ("Kinshasa Drift", "K", "#2E4C6D", "Course", "71 Mo"),
    ("Bana Mémo", "B", "#9E3B2A", "Éducatif", "19 Mo"),
]

SECTEURS = ["Informatique", "Commerce", "Finance", "Éducation", "Santé",
            "Transport", "Agriculture", "Bâtiment", "Médias", "Industrie",
            "Administration", "Autre"]


def ic(nom, taille=20, stroke=1.6):
    """Petites icônes dessinées à la main, sans bibliothèque."""
    p = {
        "search": '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20 20"/>',
        "home": '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/>',
        "grid": '<rect x="3.5" y="3.5" width="7" height="7"/><rect x="13.5" y="3.5" width="7" height="7"/><rect x="3.5" y="13.5" width="7" height="7"/><rect x="13.5" y="13.5" width="7" height="7"/>',
        "down": '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 20h16"/>',
        "user": '<circle cx="12" cy="8" r="4"/><path d="M4.5 21c1.2-4 4-6 7.5-6s6.3 2 7.5 6"/>',
        "back": '<path d="M15 4 7 12l8 8"/>',
        "check": '<path d="m4 12.5 5 5L20 6.5"/>',
        "play": '<path d="M8 4.5 19 12 8 19.5z"/>',
        "clock": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
        "doc": '<path d="M6 3h7l5 5v13H6z"/><path d="M13 3v5h5"/>',
        "shield": '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
        "users": '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"/><path d="M16 5.5a3.5 3.5 0 0 1 0 7"/><path d="M18 15c2.2.6 3.4 2.2 4 5"/>',
        "flag": '<path d="M6 21V4"/><path d="M6 4h11l-1.5 4L17 12H6"/>',
        "chart": '<path d="M4 20V10"/><path d="M10 20V5"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
        "gear": '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
        "tag": '<path d="M3 12.5V4h8.5L20 12.5 12.5 20z"/><circle cx="7.5" cy="8" r="1.2"/>',
        "clock2": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 1.5"/>',
    }[nom]
    return (f'<svg class="ic" width="{taille}" height="{taille}" viewBox="0 0 24 24" '
            f'fill="none" stroke="currentColor" stroke-width="{stroke}" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg>')


def logo(taille=34):
    return (f'<span class="logo" style="width:{taille}px;height:{taille}px">'
            f'<svg viewBox="0 0 32 32" width="{taille*0.62}" height="{taille*0.62}" fill="none" '
            f'stroke="currentColor" stroke-width="2.4" stroke-linejoin="round">'
            f'<path d="M16 27S5 20.5 5 13.2A5.4 5.4 0 0 1 16 9.6 5.4 5.4 0 0 1 27 13.2C27 20.5 16 27 16 27Z"/></svg>'
            f'</span>')


def app_tile(nom, lettre, couleur, taille=52, radius=13):
    return (f'<span class="tile" style="width:{taille}px;height:{taille}px;'
            f'background:{couleur};border-radius:{radius}px">{lettre}</span>')


def statusbar():
    return ('<div class="statusbar"><span>9:41</span>'
            '<span class="sb-r">'
            '<svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.5" y="5" width="3" height="6" rx="1"/><rect x="9" y="2.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="0" width="3" height="11" rx="1"/></svg>'
            '<svg width="15" height="11" viewBox="0 0 15 11" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M1 3.6a10 10 0 0 1 13 0"/><path d="M3.6 6.4a6.4 6.4 0 0 1 7.8 0"/><circle cx="7.5" cy="9.4" r="1" fill="currentColor" stroke="none"/></svg>'
            '<svg width="23" height="11" viewBox="0 0 23 11" fill="none"><rect x="0.6" y="0.6" width="18" height="9.8" rx="2.6" stroke="currentColor" stroke-width="1.2"/><rect x="2.4" y="2.4" width="12" height="6.2" rx="1.4" fill="currentColor"/><path d="M20.4 3.6v3.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
            '</span></div>')


NAV_APP = [
    ("home", "Accueil"), ("grid", "Catalogue"), ("down", "Téléchargements"), ("user", "Profil"),
]


def phone(titre, corps, actif="Accueil", nav=True, indicateur=""):
    items = "".join(
        f'<span class="nav-item{" on" if n == actif else ""}">{ic(i, 21)}<b>{n}</b></span>'
        for i, n in NAV_APP)
    barre = f'<div class="tabbar">{items}</div>' if nav else ""
    return f"""
<figure class="shot" data-titre="{titre}">
  <div class="phone">
    {statusbar()}
    <div class="screen">{corps}</div>
    {barre}
  </div>
  <figcaption><span>{titre}</span>{indicateur}</figcaption>
</figure>"""


def appbar(retour=True, titre="", droite=""):
    g = f'<button class="ghost">{ic("back", 20)}</button>' if retour else "<span></span>"
    return f'<div class="appbar">{g}<b>{titre}</b>{droite}</div>'


# ---------------------------------------------------------------------------
# Écrans — application
# ---------------------------------------------------------------------------
def ecran_inscription():
    return f"""
<div class="pad top-space">
  <div class="brand-row">{logo(38)}<span class="brand-name">Motema Store</span></div>
  <h1 class="h1">Entrez votre<br>numéro de téléphone</h1>
  <p class="lede">Il servira à retrouver vos applications et vos favoris,
  même si vous changez d’appareil.</p>
  <label class="field"><span>Numéro</span>
    <div class="input-row"><b>+243</b><input value="81 234 56 78" readonly></div>
  </label>
  <p class="fine">Un code à six chiffres vous sera envoyé par SMS.
  Aucun mot de passe à retenir.</p>
  <button class="btn full">Recevoir le code</button>
  <p class="fine center">En continuant, vous acceptez les conditions d’utilisation
  et la politique de confidentialité.</p>
  <p class="link">J’ai déjà un compte</p>
</div>"""


def ecran_code():
    cases = "".join(f'<span class="otp{" on" if i < 4 else ""}">{["4","9","2","7"][i] if i < 4 else ""}</span>'
                    for i in range(6))
    return f"""
{appbar(titre="Vérification")}
<div class="pad">
  <h1 class="h1">Entrez le code</h1>
  <p class="lede">Envoyé au <b>+243 81 234 56 78</b>. Il expire dans
  <b>4 min 12 s</b>.</p>
  <div class="otp-row">{cases}</div>
  <p class="fine">Renvoyer le code dans <b>0:47</b></p>
  <button class="btn full">Vérifier</button>
  <p class="fine center">Numéro incorrect ? <b>Modifier</b></p>
  <div class="note-block">
    <b>Le code n’arrive pas ?</b>
    <p>Vérifiez que le téléphone capte, puis attendez la fin du décompte pour
    demander un nouvel envoi. Cinq essais sont possibles par code.</p>
  </div>
</div>"""


def ecran_questionnaire():
    chips = "".join(
        f'<span class="chip{" on" if s in ("Commerce", "Finance") else ""}">{s}</span>'
        for s in SECTEURS)
    return f"""
<div class="pad">
  <div class="step-head"><span class="kicker">Étape 2 sur 6</span><b class="skip">Passer</b></div>
  <div class="bar"><i style="width:33%"></i></div>
  <h1 class="h1">Quel est votre<br>secteur d’activité ?</h1>
  <p class="lede">Deux réponses suffisent pour trier l’accueil. Vous pourrez
  changer plus tard.</p>
  <div class="chips">{chips}</div>
</div>
<div class="pad bottom-cta">
  <button class="btn full">Continuer · 2 sélectionnés</button>
</div>"""


def carte_app(nom, lettre, couleur, cat, taille, large=False):
    return f"""<div class="card-app">
      {app_tile(nom, lettre, couleur, 46, 12)}
      <div class="ca-txt"><b>{nom}</b><span>{cat}</span></div>
      <span class="size">{taille}</span>
    </div>"""


def ecran_accueil():
    shelf = "".join(
        f"""<div class="mini">
          {app_tile(n, l, c, 58, 15)}
          <b>{n}</b><span>{cat}</span>
        </div>""" for n, l, c, cat, _ in APPS[:4])
    liste = "".join(carte_app(*a) for a in APPS[4:8])
    return f"""
<div class="pad">
  <div class="home-head">
    <div><span class="kicker">Bonsoir</span><b class="who">Mandi</b></div>
    {app_tile("M", "M", "#3D3A55", 34, 17)}
  </div>
  <div class="search">{ic("search", 18)}<span>Rechercher une application, un jeu, un éditeur</span></div>
  <div class="shelf-head"><b>Pour votre secteur</b><span>Commerce</span></div>
  <div class="shelf">{shelf}</div>
  <div class="shelf-head"><b>Populaires cette semaine</b><span>Tout voir</span></div>
  {liste}
</div>"""


def ecran_catalogue():
    chips = "".join(f'<span class="chip{" on" if c == "Tous" else ""}">{c}</span>'
                    for c in ["Tous", "Action", "Stratégie", "Éducatif"])
    grille = "".join(
        f"""<div class="grid-card">{app_tile(n, l, c, 62, 16)}
        <b>{n}</b><span>{cat} · {t}</span></div>""" for n, l, c, cat, t in JEUX)
    return f"""
{appbar(retour=False, titre="Jeux")}
<div class="pad">
  <div class="segmented"><span>Applications</span><span class="on">Jeux</span></div>
  <div class="chips">{chips}</div>
  <div class="filter-row"><span class="filter">Tri · populaires</span>
  <span class="filter">Filtres</span><span class="count">48 jeux</span></div>
  <div class="grid-apps">{grille}</div>
</div>"""


def ecran_recherche():
    res = "".join(carte_app(*a) for a in [APPS[1], APPS[8], APPS[2]])
    return f"""
<div class="pad">
  <div class="search on">{ic("search", 18)}<b>facture</b><span class="x">×</span></div>
  <div class="filter-row"><span class="filter on">Applications</span>
  <span class="filter">Jeux</span><span class="filter">Gratuit</span><span class="count">28 résultats</span></div>
  <div class="result-head">Meilleurs résultats</div>
  {res}
  <div class="result-head">Aussi</div>
  <div class="card-app"><span class="tile-sq">F</span>
    <div class="ca-txt"><b>Facture normalisée RDC</b><span>Guide · Motema</span></div>
    <span class="size">PDF</span></div>
</div>"""


def ecran_fiche():
    caps = "".join('<span class="cap"><i></i><i></i><i></i><b></b></span>' for _ in range(3))
    return f"""
{appbar(titre="")}
<div class="pad">
  <div class="fiche-head">
    {app_tile("Lipa", "L", "#B23A22", 84, 20)}
    <div><b class="fiche-name">Lipa</b>
      <div class="pub">Motema Labs <span class="verified">Vérifié</span></div>
      <div class="meta">2.4.1 · 18 Mo · Android 8+</div></div>
  </div>
  <div class="installe-row">
    <button class="btn">Installer</button>
    <div class="installe-meta"><b>34 218</b><span>installations</span></div>
    <button class="btn-ghost">Favori</button>
  </div>
  <div class="caps">{caps}</div>
  <div class="shelf-head"><b>À propos</b></div>
  <p class="body">Facturation, devis et reçus pour les commerces. Fonctionne
  hors connexion et s’aligne sur la facture normalisée.</p>
  <div class="shelf-head"><b>Permissions</b></div>
  <div class="perm"><span>Stockage</span><em>enregistrer les factures PDF</em></div>
  <div class="perm"><span>Appareil photo</span><em>numériser un reçu</em></div>
  <div class="shelf-head"><b>Nouveautés · 2.4.1</b></div>
  <p class="body small">Correction du calcul de TVA sur les remises globales.
  Ajout du mode hors connexion prolongé.</p>
</div>"""


def ecran_telechargements():
    return f"""
{appbar(retour=False, titre="Téléchargements")}
<div class="pad">
  <div class="dl-card">
    <div class="dl-top">{app_tile("L", "L", "#B23A22", 44, 12)}
      <div class="ca-txt"><b>Lipa</b><span>Mise à jour · 2.5.0</span></div>
      <span class="pause">Pause</span></div>
    <div class="progress"><i style="width:62%"></i></div>
    <div class="dl-foot"><span>11,2 Mo sur 18 Mo</span><span>1,4 Mo/s</span></div>
  </div>
  <div class="queue-head">En attente · 2</div>
  <div class="dl-row">{app_tile("B", "B", "#8F6416", 38, 11)}
    <div class="ca-txt"><b>Biso Learn</b><span>42 Mo · Wi-Fi requis</span></div>
    <span class="quiet">En attente</span></div>
  <div class="dl-row">{app_tile("K", "K", "#6B7A3A", 38, 11)}
    <div class="ca-txt"><b>Kilimo</b><span>16 Mo</span></div>
    <span class="quiet">En attente</span></div>
  <div class="queue-head">Terminés</div>
  <div class="dl-row">{app_tile("N", "N", "#3D3A55", 38, 11)}
    <div class="ca-txt"><b>Ndaku</b><span>Installée · 1.2.0</span></div>
    <span class="quiet">Ouvrir</span></div>
</div>"""


def ecran_mes_apps():
    rows = "".join(f"""<div class="dl-row">{app_tile(n, l, c, 40, 11)}
      <div class="ca-txt"><b>{n}</b><span>version {v}</span></div>
      <span class="link-btn">Mettre à jour</span></div>"""
                   for n, l, c, v in [("Lipa", "L", "#B23A22", "2.4.1 → 2.5.0"),
                                      ("ImmatRDC", "I", "#2B4C7E", "3.0.2 → 3.1.0")])
    ok = "".join(f"""<div class="dl-row">{app_tile(n, l, c, 40, 11)}
      <div class="ca-txt"><b>{n}</b><span>à jour · {v}</span></div></div>"""
                 for n, l, c, v in [("EasyStock", "E", "#1F4E46", "1.8.2"),
                                    ("Motema Pay", "M", "#9E3B2A", "0.9.4")])
    return f"""
{appbar(retour=False, titre="Mes applications")}
<div class="pad">
  <div class="segmented"><span class="on">Installées</span><span>Mises à jour <i class="dot">2</i></span></div>
  <div class="queue-head">Mises à jour disponibles</div>
  {rows}
  <button class="btn full secondary">Mettre à jour les 2</button>
  <div class="queue-head">À jour · 2</div>
  {ok}
</div>"""


def ecran_favoris():
    rows = "".join(carte_app(*a) for a in [APPS[2], APPS[5], APPS[9]])
    return f"""
{appbar(retour=False, titre="Favoris")}
<div class="pad">
  <p class="fine">Vos favoris suivent votre compte, pas cet appareil.</p>
  {rows}
  <div class="empty">
    <b>Aucun favori dans Jeux</b>
    <span>Les jeux que vous gardez apparaîtront ici.</span>
  </div>
</div>"""


def ecran_notifications():
    return f"""
{appbar(retour=False, titre="Notifications")}
<div class="pad">
  <p class="fine">Réglages par type dans Profil · Notifications.</p>
  <div class="notif"><span class="ndot"></span><div>
    <b>Lipa 2.5.0 est disponible</b>
    <span>Mise à jour de 18 Mo · il y a 2 h</span></div></div>
  <div class="notif"><span class="ndot"></span><div>
    <b>Nouveauté dans Commerce</b>
    <span>Ndaku 1.3 vient d’être publiée · hier</span></div></div>
  <div class="notif lu"><span class="ndot"></span><div>
    <b>Votre signalement a été traité</b>
    <span>Kongo Racing 3.1 · il y a 3 jours</span></div></div>
  <div class="notif lu"><span class="ndot"></span><div>
    <b>3 mises à jour attendent</b>
    <span>Grouper pour économiser des données · 5 déc.</span></div></div>
</div>"""


def ecran_profil():
    return f"""
{appbar(retour=False, titre="Profil")}
<div class="pad">
  <div class="profil-head">{app_tile("M", "M", "#3D3A55", 52, 16)}
    <div><b>Mandi Stone</b><span>+243 81 234 56 78</span></div></div>
  <div class="setting"><span>Personnalisation</span><b class="switch on"></b></div>
  <div class="setting"><span>Notifications</span><b class="chev">›</b></div>
  <div class="setting"><span>Mes téléchargements</span><b class="chev">›</b></div>
  <div class="setting"><span>Données et confidentialité</span><b class="chev">›</b></div>
  <div class="setting"><span>Langue · Français</span><b class="chev">›</b></div>
  <div class="setting"><span>À propos de Motema Store</span><b class="chev">›</b></div>
  <p class="fine">Version 1.0.0 · applications vérifiées avant publication.</p>
  <p class="link">Se déconnecter</p>
</div>"""


APP_SCREENS = [
    ecran_inscription(), ecran_code(), ecran_questionnaire(), ecran_accueil(),
    ecran_catalogue(), ecran_recherche(), ecran_fiche(), ecran_telechargements(),
    ecran_mes_apps(), ecran_favoris(), ecran_notifications(), ecran_profil(),
]
APP_TITRES = ["Inscription", "Code de vérification", "Questionnaire de profil",
              "Accueil", "Catalogue Jeux", "Recherche", "Fiche application",
              "Téléchargements", "Mes applications", "Favoris",
              "Notifications", "Profil"]
APP_NOTES = ["EF-101", "EF-101", "EF-103", "EF-104", "EF-105",
             "EF-106", "EF-107", "EF-109 / 111", "EF-112 / 113", "EF-108",
             "EF-114", "EF-114 / 503"]


# ---------------------------------------------------------------------------
# Console — coquille commune
# ---------------------------------------------------------------------------
def console(nav_items, actif, titre, corps, fil="", utilisateur="Motema Labs",
            badge=""):
    items = "".join(
        f'<a class="nav{" on" if n == actif else ""}">{i}{n}</a>'
        for i, n in nav_items)
    return f"""
<div class="window">
  <div class="win-bar"><span class="dots"><i></i><i></i><i></i></span>
    <span class="url">{fil}</span><span class="win-badge">{badge}</span></div>
  <div class="win-body">
    <aside class="side">
      <div class="side-brand">{logo(26)}<span>Motema<br><b>{utilisateur}</b></span></div>
      <nav>{items}</nav>
      <div class="side-foot">Aide · Déconnexion</div>
    </aside>
    <main class="main">
      <div class="main-head"><h2>{titre}</h2><div class="who-sm">MD</div></div>
      {corps}
    </main>
  </div>
</div>"""


NAV_DEV = [
    (ic("grid", 17), "Tableau de bord"), (ic("doc", 17), "Applications"),
    (ic("clock", 17), "Soumissions"), (ic("chart", 17), "Statistiques"),
    (ic("user", 17), "Profil éditeur"),
]
NAV_ADM = [
    (ic("grid", 17), "Tableau de bord"), (ic("shield", 17), "File de validation"),
    (ic("users", 17), "Éditeurs"), (ic("tag", 17), "Catalogue"),
    (ic("user", 17), "Utilisateurs"), (ic("flag", 17), "Signalements"),
    (ic("doc", 17), "Journal d’audit"),
]


def statut(txt, ton="att"):
    return f'<span class="st {ton}">{txt}</span>'


# ---------------------------------------------------------------------------
# Écrans — console développeur
# ---------------------------------------------------------------------------
def dev_dashboard():
    rows = [
        ("Lipa", "cd.motema.lipa", "2.4.1", statut("Publiée", "ok"), "2 841"),
        ("Ndaku", "cd.motema.ndaku", "1.2.0", statut("En test"), "612"),
        ("Mokili Quiz", "cd.motema.mokili", "—", statut("Brouillon", "mut"), "0"),
    ]
    tr = "".join(
        f"<tr><td><b>{n}</b><div class='sub'>{p}</div></td><td class='mono'>{v}</td>"
        f"<td>{s}</td><td class='num'>{t}</td><td class='r'><span class='link'>Ouvrir</span></td></tr>"
        for n, p, v, s, t in rows)
    corps = f"""
    <div class="callout">
      <div><b>Une correction est attendue sur Lipa 2.5.0</b>
      <p>Le validateur demande une capture de l’écran de facture avec la mention
      « acquittée ». Répondez avant l’archivage automatique, à 14 jours.</p></div>
      <button class="btn small">Répondre</button>
    </div>
    <div class="kpis">
      <div class="kpi"><span>Applications</span><b>3</b></div>
      <div class="kpi"><span>En validation</span><b>1</b></div>
      <div class="kpi"><span>Téléchargements · 30 j</span><b>12 480</b></div>
      <div class="kpi"><span>Délai moyen</span><b>31 h</b></div>
    </div>
    <div class="cols wide-left">
      <div class="panel">
        <div class="panel-head"><b>Vos applications</b><span class="link">Nouvelle application</span></div>
        <table class="tbl"><thead><tr><th>Application</th><th>Version</th><th>Statut</th>
        <th class="num">Installations</th><th></th></tr></thead><tbody>{tr}</tbody></table>
      </div>
      <div class="panel slim">
        <div class="panel-head"><b>Activité récente</b></div>
        <div class="feed">
          <p><b>Lipa 2.5.0</b> soumise · aujourd’hui 09:12</p>
          <p><b>Ndaku 1.2.0</b> passée en test · hier 16:40</p>
          <p><b>ImmatRDC 3.1.0</b> publiée · 9 déc.</p>
          <p><b>Mokili Quiz</b> créée · 7 déc.</p>
        </div>
      </div>
    </div>"""
    return console(NAV_DEV, "Tableau de bord", "Tableau de bord", corps,
                   "console.motema.cd/applications", "Motema Labs", "Éditeur vérifié")


def dev_nouvelle():
    chips = "".join(f'<span class="chip{" on" if s in ("Commerce", "Finance") else ""}">{s}</span>'
                    for s in ["Commerce", "Finance", "Éducation", "Santé", "Transport", "Autre"])
    corps = f"""
    <div class="cols">
      <div class="panel">
        <div class="panel-head"><b>Nouvelle application</b><span class="sub">Étape 1 · informations générales</span></div>
        <div class="form">
          <label><span>Nom de l’application</span><input value="Lipa"></label>
          <label><span>Identifiant de paquet</span>
            <input class="mono" value="cd.motema.lipa" readonly>
            <em>Définitif : il ne pourra plus changer.</em></label>
          <label><span>Rubrique</span>
            <div class="radio-row"><span class="radio on">Application</span><span class="radio">Jeu</span></div></label>
          <label><span>Catégorie</span>
            <select><option>Finance et comptabilité</option><option>Commerce</option></select></label>
          <label><span>Secteurs concernés</span><div class="chips">{chips}</div></label>
          <label><span>Description courte · 80 caractères</span>
            <textarea rows="2">Facturation, devis et reçus pour les commerces.</textarea></label>
        </div>
        <div class="panel-foot"><span class="sub">Enregistré automatiquement</span>
          <button class="btn">Créer l’application</button></div>
      </div>
      <aside class="aside-note">
        <b>Avant de commencer</b>
        <p>L’identifiant de paquet est unique sur toute la plateforme. Un paquet déjà
        déposé par un autre éditeur sera refusé, même s’il n’est pas publié.</p>
        <b>Ce que vous pourrez changer</b>
        <p>Le nom public, la description, les captures, les catégories. Pas l’identifiant,
        pas l’éditeur.</p>
      </aside>
    </div>"""
    return console(NAV_DEV, "Applications", "Nouvelle application", corps,
                   "console.motema.cd/applications/nouvelle", "Motema Labs", "Étape 1 sur 6")


def dev_soumission_fichiers():
    corps = f"""
    <div class="stepper">
      <span class="step done">1 · Général</span><span class="step done">2 · Visuel</span>
      <span class="step done">3 · Technique</span><span class="step on">4 · Fichiers</span>
      <span class="step">5 · Conformité</span><span class="step">6 · Soumission</span>
    </div>
    <div class="cols">
      <div class="panel">
        <div class="panel-head"><b>Paquet</b><span class="sub">APK ou AAB · 2 Go maximum</span></div>
        <div class="drop">
          <b>Déposez le fichier ou choisissez-le</b>
          <span>lipa-2.5.0.aab · 41,2 Mo</span>
        </div>
        <div class="checks">
          <div class="check ok">{ic("check", 15)}<span>Signature lisible — schémas v2 et v3</span><b>ok</b></div>
          <div class="check ok">{ic("check", 15)}<span>Code de version 205, supérieur au 204 publié</span><b>ok</b></div>
          <div class="check ok">{ic("check", 15)}<span>Android 8.0 minimum, arm64 et armv7</span><b>ok</b></div>
          <div class="check ok">{ic("check", 15)}<span>Empreinte SHA-256 enregistrée</span><b class="mono">4f8a…c21e</b></div>
          <div class="check warn">{ic("clock", 15)}<span>Aucune note de version</span><b>à compléter</b></div>
        </div>
        <div class="panel-foot"><span class="sub">Le paquet n’est pas encore envoyé en validation.</span>
          <button class="btn">Continuer</button></div>
      </div>
      <aside class="aside-note">
        <b>Ce qui sera vérifié ensuite</b>
        <p>Antivirus, permissions sensibles, composants exportés, trafic en clair.
        Puis un test d’installation et de lancement en environnement isolé.</p>
        <b>Délai annoncé</b>
        <p>48 heures ouvrées à partir de la soumission complète.</p>
      </aside>
    </div>"""
    return console(NAV_DEV, "Applications", "Lipa · nouvelle version", corps,
                   "console.motema.cd/applications/lipa/versions/2.5.0", "Motema Labs", "Étape 4 sur 6")


def dev_recap():
    corps = f"""
    <div class="stepper">
      <span class="step done">1 · Général</span><span class="step done">2 · Visuel</span>
      <span class="step done">3 · Technique</span><span class="step done">4 · Fichiers</span>
      <span class="step done">5 · Conformité</span><span class="step on">6 · Soumission</span>
    </div>
    <div class="cols">
      <div class="panel">
        <div class="panel-head"><b>Récapitulatif</b><span class="sub">Lipa 2.5.0</span></div>
        <table class="tbl kv"><tbody>
          <tr><td>Paquet</td><td class="mono">lipa-2.5.0.aab · 41,2 Mo</td></tr>
          <tr><td>Code de version</td><td class="mono">205</td></tr>
          <tr><td>Capture de paiement</td><td>3 captures · 1080 × 2400</td></tr>
          <tr><td>Politique de confidentialité</td><td>lien public vérifié</td></tr>
          <tr><td>Permissions déclarées</td><td>Stockage, appareil photo</td></tr>
          <tr><td>Droits de distribution</td><td>déclaration signée</td></tr>
        </tbody></table>
        <label class="consent"><input type="checkbox" checked>
          <span>Je déclare détenir les droits sur ce paquet et sur les contenus
          qui l’accompagnent, et fournir des informations exactes.</span></label>
        <div class="panel-foot"><span class="sub">Référence attribuée à la soumission :
          <b class="mono">SUB-2026-0117</b></span>
          <button class="btn">Soumettre à validation</button></div>
      </div>
      <aside class="aside-note">
        <b>Après la soumission</b>
        <p>Vous ne pourrez plus modifier cette version. Une correction passe par
        une nouvelle version 2.5.1.</p>
        <b>Suivi</b>
        <p>Statut en temps réel, observations des validateurs, rapport de test
        téléchargeable depuis l’onglet Soumissions.</p>
      </aside>
    </div>"""
    return console(NAV_DEV, "Applications", "Soumettre Lipa 2.5.0", corps,
                   "console.motema.cd/applications/lipa/versions/2.5.0/soumettre", "Motema Labs", "Étape 6 sur 6")


def dev_suivi():
    etapes = [
        ("Soumise", "12 déc. · 09:12", "ok"),
        ("Vérification automatique", "12 déc. · 09:14", "ok"),
        ("Analyse de sécurité", "12 déc. · 09:31", "ok"),
        ("En cours de test", "12 déc. · 11:04", "on"),
        ("Décision", "en attente", ""),
    ]
    tl = "".join(
        f'<li class="{c}"><i></i><b>{e}</b><span>{d}</span></li>' for e, d, c in etapes)
    corps = f"""
    <div class="cols wide-left">
      <div class="panel">
        <div class="panel-head"><b>SUB-2026-0117 · Lipa 2.5.0</b>{statut("En cours de test", "run")}</div>
        <ul class="timeline">{tl}</ul>
        <div class="panel-subhead">Observations</div>
        <div class="observation">
          <div class="obs-head"><b>J. Mbuyi</b><span class="sub">testeur · 12 déc. 14:22</span>
            {statut("Correction demandée", "warn")}</div>
          <p>La facture imprimée n’affiche pas la mention « acquittée » lorsque le
          paiement est partiel. Capture attendue dans la réponse.</p>
        </div>
        <div class="reply"><textarea rows="2" placeholder="Répondre à l’observation…"></textarea>
          <button class="btn small">Envoyer</button></div>
      </div>
      <aside class="aside-note">
        <b>Rapport de test</b>
        <p>Installation, lancement, parcours de fumée : 4 min 12 s.
        Aucun plantage. Consommation mémoire stable.</p>
        <button class="btn-ghost small">Télécharger le rapport</button>
        <b>Délai annoncé</b>
        <p>Décision attendue avant le 14 décembre, 18 h.</p>
      </aside>
    </div>"""
    return console(NAV_DEV, "Soumissions", "Suivi de soumission", corps,
                   "console.motema.cd/soumissions/SUB-2026-0117", "Motema Labs", "En cours de test")


# ---------------------------------------------------------------------------
# Écrans — console d'administration
# ---------------------------------------------------------------------------
def adm_dashboard():
    rows = [
        ("SUB-2026-0114", "Kilimo 1.4.0", "Kilimo Agro", "En attente", "1 j 4 h", "Non affectée"),
        ("SUB-2026-0113", "Kongo Racing 3.1", "Bana Studio", "En test", "10 h", "J. Mbuyi"),
        ("SUB-2026-0112", "Afya Santé 2.0", "Afya", "En attente", "22 h", "Non affectée"),
        ("SUB-2026-0111", "Pesa 4.2.1", "Pesa SARL", "Correction", "3 j", "A. Tshibola"),
    ]
    tr = "".join(
        f"<tr><td class='mono'>{r}</td><td><b>{a}</b></td><td>{e}</td>"
        f"<td>{statut(s, 'run' if s == 'En test' else 'att')}</td><td class='num'>{age}</td>"
        f"<td>{aff}</td></tr>" for r, a, e, s, age, aff in rows)
    corps = f"""
    <div class="kpis">
      <div class="kpi"><span>En attente</span><b>12</b><em>dont 3 depuis 48 h</em></div>
      <div class="kpi"><span>Délai médian</span><b>31 h</b><em>cible 48 h</em></div>
      <div class="kpi"><span>Publiées</span><b>184</b><em>ce mois : 9</em></div>
      <div class="kpi"><span>Signalements ouverts</span><b>5</b><em>1 de niveau élevé</em></div>
    </div>
    <div class="panel">
      <div class="panel-head"><b>Les plus anciennes en file</b><span class="link">Voir les 12</span></div>
      <table class="tbl"><thead><tr><th>Référence</th><th>Application</th><th>Éditeur</th>
      <th>Statut</th><th class="num">Âge</th><th>Affectée à</th></tr></thead><tbody>{tr}</tbody></table>
    </div>
    <div class="two">
      <div class="panel slim"><div class="panel-head"><b>Charge par testeur</b></div>
        <div class="bars">
          <div><span>J. Mbuyi</span><i style="width:72%"></i><b>5</b></div>
          <div><span>A. Tshibola</span><i style="width:45%"></i><b>3</b></div>
          <div><span>M. Kalala</span><i style="width:18%"></i><b>1</b></div>
        </div></div>
      <div class="panel slim"><div class="panel-head"><b>Dernières décisions</b></div>
        <div class="feed">
          <p><b>Pesa 4.2.1</b> correction demandée · A. Tshibola</p>
          <p><b>Ndaku 1.2.0</b> approuvée · J. Mbuyi</p>
          <p><b>Lenga 1.0</b> rejetée · M. Kalala</p>
        </div></div>
    </div>"""
    return console(NAV_ADM, "Tableau de bord", "Tableau de bord", corps,
                   "admin.motema.cd", "Administration", "Super administrateur")


def adm_file():
    rows = [
        ("SUB-2026-0117", "Lipa 2.5.0", "Motema Labs", "En test", "12 déc. 09:12", "4 h", "J. Mbuyi"),
        ("SUB-2026-0114", "Kilimo 1.4.0", "Kilimo Agro", "En attente", "11 déc. 08:40", "1 j 4 h", "—"),
        ("SUB-2026-0113", "Kongo Racing 3.1", "Bana Studio", "En test", "11 déc. 15:02", "10 h", "J. Mbuyi"),
        ("SUB-2026-0112", "Afya Santé 2.0", "Afya", "En attente", "10 déc. 16:20", "22 h", "—"),
        ("SUB-2026-0110", "Pesa 4.2.1", "Pesa SARL", "Correction", "9 déc. 11:15", "3 j", "A. Tshibola"),
        ("SUB-2026-0109", "Biso Learn 2.1", "Biso", "Rejetée", "9 déc. 09:05", "3 j", "M. Kalala"),
    ]
    tr = "".join(
        f"<tr><td class='mono'>{r}</td><td><b>{a}</b></td><td>{e}</td>"
        f"<td>{statut(s, {'En test': 'run', 'En attente': 'att', 'Correction': 'warn', 'Rejetée': 'bad'}[s])}</td>"
        f"<td class='mono'>{d}</td><td class='num'>{age}</td><td>{aff}</td>"
        f"<td class='r'><span class='link'>Ouvrir</span></td></tr>"
        for r, a, e, s, d, age, aff in rows)
    corps = f"""
    <div class="filters">
      <span class="chip on">Toutes · 12</span><span class="chip">En attente · 6</span>
      <span class="chip">En test · 4</span><span class="chip">Correction · 2</span>
      <span class="spacer"></span><span class="filter">Trier · âge décroissant</span>
    </div>
    <div class="panel">
      <table class="tbl"><thead><tr><th>Référence</th><th>Application</th><th>Éditeur</th>
      <th>Statut</th><th>Entrée</th><th class="num">Âge</th><th>Affectée à</th><th></th></tr></thead>
      <tbody>{tr}</tbody></table>
    </div>"""
    return console(NAV_ADM, "File de validation", "File de validation · 12", corps,
                   "admin.motema.cd/validation", "Administration", "Responsable de validation")


def adm_decision():
    corps = f"""
    <div class="crumbs"><span class="link">File</span> / SUB-2026-0117</div>
    <div class="cols decision-cols">
      <div class="panel">
        <div class="panel-head"><b>Lipa 2.5.0</b><span class="sub">Motema Labs · cd.motema.lipa</span></div>
        <div class="checks tight">
          <div class="check ok">{ic("check", 15)}<span>Vérification automatique</span><b>conforme</b></div>
          <div class="check ok">{ic("check", 15)}<span>Antivirus · 4 moteurs</span><b>0 détection</b></div>
          <div class="check warn">{ic("flag", 15)}<span>Permissions sensibles</span><b>Stockage, appareil photo</b></div>
          <div class="check ok">{ic("check", 15)}<span>Test d’installation et de lancement</span><b>4 min 12 s</b></div>
          <div class="check warn">{ic("clock", 15)}<span>Parcours de fumée</span><b>mention « acquittée » absente</b></div>
        </div>
        <div class="panel-subhead">Rapport du test isolé</div>
        <p class="body">Installation OK. Lancement OK. Aucun plantage sur 4 min.
        Mémoire stable. Une anomalie fonctionnelle relevée sur la facture partielle.</p>
      </div>
      <div class="panel decision">
        <div class="panel-head"><b>Décision</b><span class="sub">obligatoire, motivée</span></div>
        <label class="radio-line"><input type="radio" name="d" checked>
          <span><b>Correction demandée</b><em>l’éditeur reprend et re-soumet</em></span></label>
        <label class="radio-line"><input type="radio" name="d">
          <span><b>Approuver</b><em>publication immédiate</em></span></label>
        <label class="radio-line"><input type="radio" name="d">
          <span><b>Rejeter</b><em>fin de la soumission</em></span></label>
        <label class="field"><span>Motif</span>
          <select><option>Anomalie fonctionnelle</option><option>Sécurité</option>
          <option>Informations inexactes</option></select></label>
        <label class="field"><span>Commentaire rendu à l’éditeur</span>
          <textarea rows="3">La mention « acquittée » n’apparaît pas sur la facture en cas de paiement partiel. Capture attendue.</textarea></label>
        <div class="panel-foot"><span class="sub">Tracée au journal</span>
          <button class="btn">Enregistrer</button></div>
      </div>
    </div>"""
    return console(NAV_ADM, "File de validation", "Décision · SUB-2026-0117", corps,
                   "admin.motema.cd/validation/SUB-2026-0117", "Administration", "Resp. validation")


def adm_editeurs():
    rows = [
        ("Kilimo Agro", "Entreprise", "RCCM déposé", "Téléphone vérifié", "att", "En examen"),
        ("Bana Studio", "Entreprise", "RCCM manquant", "Courriel vérifié", "warn", "Pièce attendue"),
        ("J. Kabasele", "Individuel", "Pièce d’identité", "Tout vérifié", "ok", "Prêt"),
        ("Afya", "Entreprise", "RCCM déposé", "Tout vérifié", "ok", "Prêt"),
    ]
    tr = "".join(
        f"<tr><td><b>{n}</b><div class='sub'>{t}</div></td><td>{p1}</td><td>{p2}</td>"
        f"<td>{statut(s, {'att': 'att', 'warn': 'warn', 'ok': 'ok'}[ton])}</td>"
        f"<td class='r'><span class='link'>Examiner</span></td></tr>"
        for n, t, p1, p2, ton, s in rows)
    corps = f"""
    <div class="kpis"><div class="kpi"><span>À vérifier</span><b>4</b></div>
      <div class="kpi"><span>Vérifiés</span><b>37</b></div>
      <div class="kpi"><span>Suspendus</span><b>2</b></div></div>
    <div class="panel"><div class="panel-head"><b>Dossiers en attente</b>
      <span class="sub">pièces consultées une fois, non modifiables</span></div>
      <table class="tbl"><thead><tr><th>Éditeur</th><th>Pièce principale</th><th>Téléphone</th>
      <th>État</th><th></th></tr></thead><tbody>{tr}</tbody></table></div>"""
    return console(NAV_ADM, "Éditeurs", "Vérification des éditeurs", corps,
                   "admin.motema.cd/editeurs", "Administration", "Administrateur")


def adm_catalogue():
    cats = [
        ("Applications", ["Professionnel", "Productivité", "Éducation", "Finance",
                          "Commerce", "Communication", "Santé"]),
        ("Jeux", ["Action", "Aventure", "Stratégie", "Éducation", "Réflexion"]),
    ]
    blocs = ""
    for titre, items in cats:
        comptes = (["42", "31", "18", "24", "37", "12", "9"] if titre == "Applications"
                   else ["17", "23", "11", "14", "8"])
        lignes = "".join(f"<li>{i}<span class='sub'>{n} apps</span></li>"
                         for i, n in zip(items, comptes))
        blocs += f"<div class='cat-block'><b>{titre}</b><ul>{lignes}</ul></div>"
    corps = f"""
    <div class="cols wide-left">
      <div class="panel"><div class="panel-head"><b>Catégories</b>
        <span class="link">Ajouter une sous-catégorie</span></div>
        <div class="cats">{blocs}</div></div>
      <div class="panel"><div class="panel-head"><b>Sélections éditoriales</b>
        <span class="sub">accueil · ordre manuel</span></div>
        <ol class="rank">
          <li><b>Outils pour les commerces</b><span>6 applications</span></li>
          <li><b>Nouveautés du mois</b><span>9 applications</span></li>
          <li><b>Jeux éducatifs</b><span>4 applications</span></li>
          <li><b>Travailler hors connexion</b><span>5 applications</span></li>
        </ol>
        <p class="sub pad-x">Une sélection ne peut pas être vide à la publication :
        elle est masquée si moins de trois applications sont actives.</p></div>
    </div>"""
    return console(NAV_ADM, "Catalogue", "Catalogue et mise en avant", corps,
                   "admin.motema.cd/catalogue", "Administration", "Gestionnaire de catalogue")


def adm_signalements():
    rows = [
        ("Application suspecte", "Kongo Racing 3.1", "3 signalements groupés", "élevé", "att"),
        ("Contenu trompeur", "Pesa 4.2.1", "1 signalement", "moyen", "warn"),
        ("Usurpation", "Lipa Pro", "2 signalements groupés", "élevé", "att"),
        ("Dysfonctionnement", "Biso Learn 2.1", "1 signalement", "faible", "ok"),
    ]
    tr = "".join(
        f"<tr><td><b>{m}</b></td><td>{a}</td><td>{g}</td>"
        f"<td>{statut(n, {'élevé': 'bad', 'moyen': 'warn', 'faible': 'mut'}[n])}</td>"
        f"<td>{statut(s, {'att': 'att', 'warn': 'warn', 'ok': 'ok'}[s])}</td>"
        f"<td class='r'><span class='link'>Traiter</span></td></tr>"
        for m, a, g, n, s in rows)
    corps = f"""
    <div class="panel"><div class="panel-head"><b>Signalements ouverts · 5</b>
      <span class="sub">regroupés par application et par motif</span></div>
      <table class="tbl"><thead><tr><th>Motif</th><th>Application</th><th>Volume</th>
      <th>Gravité</th><th>État</th><th></th></tr></thead><tbody>{tr}</tbody></table></div>
    <div class="callout tight">
      <div><b>Suspension conservatoire</b><p>Une application signalée pour usurpation
      peut être retirée du catalogue en attendant l’examen, sans désinstallation
      chez les utilisateurs. L’action est journalisée et notifiée à l’éditeur.</p></div>
      <button class="btn-ghost small">Procédure</button>
    </div>"""
    return console(NAV_ADM, "Signalements", "Signalements", corps,
                   "admin.motema.cd/signalements", "Administration", "Modérateur")


def adm_audit():
    rows = [
        ("14:22", "A. Tshibola", "Décision de correction", "SUB-2026-0110", "En test → Correction"),
        ("13:05", "M. Kalala", "Suspension d’application", "Kongo Racing 3.0", "Publiée → Suspendue"),
        ("11:47", "J. Mbuyi", "Vérification d’éditeur", "Afya", "En examen → Vérifié"),
        ("09:31", "Système", "Analyse de sécurité", "SUB-2026-0117", "Empreinte 4f8a…c21e"),
        ("09:12", "Motema Labs", "Soumission", "SUB-2026-0117", "Brouillon → Soumise"),
    ]
    tr = "".join(
        f"<tr><td class='mono'>{h}</td><td>{a}</td><td>{act}</td>"
        f"<td class='mono'>{c}</td><td class='sub'>{v}</td></tr>"
        for h, a, act, c, v in rows)
    corps = f"""
    <div class="panel"><div class="panel-head"><b>Journal d’audit</b>
      <span class="sub">ajout seul · non modifiable</span></div>
      <table class="tbl"><thead><tr><th>Heure</th><th>Acteur</th><th>Action</th>
      <th>Cible</th><th>Transition</th></tr></thead><tbody>{tr}</tbody></table></div>
    <p class="sub pad-x">Chaque entrée porte l’acteur, la cible, la valeur avant et
    la valeur après. Aucune route d’administration n’expose de mise à jour ni de
    suppression sur ce journal.</p>"""
    return console(NAV_ADM, "Journal d’audit", "Journal d’audit", corps,
                   "admin.motema.cd/audit", "Administration", "Analyste")


DEV_SCREENS = [dev_dashboard(), dev_nouvelle(), dev_soumission_fichiers(),
               dev_recap(), dev_suivi()]
DEV_TITRES = ["Tableau de bord éditeur", "Nouvelle application",
              "Soumission · étape fichiers", "Soumission · récapitulatif",
              "Suivi d’une soumission"]
DEV_NOTES = ["EF-203", "EF-204", "EF-205 / 206", "EF-209", "EF-208"]

ADM_SCREENS = [adm_dashboard(), adm_file(), adm_decision(), adm_editeurs(),
               adm_catalogue(), adm_signalements(), adm_audit()]
ADM_TITRES = ["Tableau de bord administration", "File de validation",
              "Fiche de décision", "Vérification des éditeurs", "Catalogue",
              "Signalements", "Journal d’audit"]
ADM_NOTES = ["EF-404 / 408", "EF-404", "EF-305 / 306", "EF-402", "EF-403",
             "EF-406", "EF-407 / 408"]

# ---------------------------------------------------------------------------
# Assemblage
# ---------------------------------------------------------------------------
CSS = r"""
:root{
  --ink:#17181C; --ink-soft:#3D3A35; --muted:#736C61; --paper:#F6F3ED;
  --surface:#FFFFFF; --line:#E2DACC; --line-soft:#EFE9DE;
  --clay:#B23A22; --clay-soft:#F6E7E1; --green:#1D6B4B; --green-soft:#E4F0EA;
  --amber:#8A6116; --amber-soft:#F7EFDA; --red:#96301F; --red-soft:#F5E2DE;
  --slate:#2E4C6D;
  --sans:"Segoe UI","Liberation Sans",system-ui,-apple-system,Arial,sans-serif;
  --serif:Georgia,"Liberation Serif","Times New Roman",serif;
  --mono:ui-monospace,"DejaVu Sans Mono",Consolas,monospace;
}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{background:var(--paper);color:var(--ink);font-family:var(--sans);
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
a{color:inherit;text-decoration:none}
.ic{flex:none}

/* ---------- entête de la planche ---------- */
.top{position:sticky;top:0;z-index:40;background:rgba(246,243,237,.94);
  backdrop-filter:blur(6px);border-bottom:1px solid var(--line)}
.top-in{max-width:1420px;margin:0 auto;padding:16px 28px;display:flex;
  align-items:center;gap:22px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:11px}
.logo{display:inline-flex;align-items:center;justify-content:center;
  background:var(--clay);color:#fff;border-radius:9px;flex:none}
.brand b{font-family:var(--serif);font-size:19px;letter-spacing:.2px}
.brand span.sub{display:block;font-size:11.5px;color:var(--muted);letter-spacing:.06em;
  text-transform:uppercase}
.tabs{display:flex;gap:2px;margin-left:auto;background:#fff;border:1px solid var(--line);
  border-radius:10px;padding:3px}
.tabs button{font:inherit;font-size:13.5px;border:0;background:none;color:var(--muted);
  padding:8px 14px;border-radius:7px;cursor:pointer}
.tabs button.on{background:var(--ink);color:#fff}
.tabs button:hover:not(.on){color:var(--ink)}
.meta-tag{font-size:12px;color:var(--muted);border-left:1px solid var(--line);
  padding-left:18px}

/* ---------- planche ---------- */
main{max-width:1420px;margin:0 auto;padding:34px 28px 90px}
.intro{max-width:720px;margin-bottom:34px}
.intro h1{font-family:var(--serif);font-weight:400;font-size:34px;line-height:1.15;
  margin:0 0 10px;letter-spacing:-.01em}
.intro p{margin:0;color:var(--muted);font-size:14.5px;line-height:1.6}
.panel-titre{display:flex;align-items:baseline;gap:14px;margin:38px 0 18px;
  border-bottom:1px solid var(--line);padding-bottom:10px}
.panel-titre h2{font-family:var(--serif);font-weight:400;font-size:21px;margin:0}
.panel-titre span{font-size:12.5px;color:var(--muted)}
section{display:none}
section.on{display:block}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(390px,1fr));
  gap:34px 30px;align-items:start}
.gallery.consoles{grid-template-columns:1fr;gap:44px}

/* ---------- téléphone ---------- */
.shot{cursor:zoom-in;margin:0}
.phone{width:390px;height:844px;background:var(--paper);border-radius:42px;
  border:1px solid var(--line);box-shadow:0 30px 50px -42px rgba(23,24,28,.55),
  0 0 0 9px #fff, 0 0 0 10px var(--line);
  display:flex;flex-direction:column;overflow:hidden;position:relative}
.statusbar{height:46px;flex:none;display:flex;align-items:center;justify-content:space-between;
  padding:0 26px;font-size:12.5px;font-weight:600}
.sb-r{display:flex;gap:6px;align-items:center;color:var(--ink)}
.screen{flex:1;overflow:hidden;position:relative}
.tabbar{flex:none;height:62px;display:flex;background:#fff;border-top:1px solid var(--line-soft)}
.nav-item{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:4px;color:var(--muted);font-size:9.5px}
.nav-item b{font-weight:500}
.nav-item.on{color:var(--clay)}
figcaption{display:flex;justify-content:space-between;gap:10px;max-width:390px;
  margin-top:14px;font-size:12.5px;color:var(--muted)}
figcaption span{color:var(--ink);font-weight:600}
figcaption em{font-style:normal;font-family:var(--mono);font-size:11px;color:var(--muted)}

/* ---------- éléments d'application ---------- */
.pad{padding:8px 22px 22px}
.top-space{padding-top:26px}
.brand-row{display:flex;align-items:center;gap:10px;margin-bottom:26px}
.brand-name{font-family:var(--serif);font-size:17px}
.h1{font-family:var(--serif);font-weight:400;font-size:27px;line-height:1.2;
  margin:0 0 10px;letter-spacing:-.01em}
.lede{font-size:13.5px;line-height:1.55;color:var(--muted);margin:0 0 22px}
.lede b{color:var(--ink)}
.field{display:block;margin:0 0 16px}
.field>span{display:block;font-size:11.5px;color:var(--muted);margin-bottom:6px}
.input-row{display:flex;align-items:center;gap:10px;border:1px solid var(--line);
  border-radius:10px;background:#fff;padding:12px 14px}
.input-row b{font-size:15px}
.input-row input{border:0;font:inherit;font-size:15px;flex:1;outline:none;background:none}
.btn{font:inherit;font-size:14px;font-weight:600;background:var(--ink);color:#fff;
  border:0;border-radius:10px;padding:13px 18px;cursor:pointer}
.btn.full{width:100%}
.btn.secondary{background:var(--clay)}
.btn.small{padding:9px 14px;font-size:12.5px}
.btn-ghost{font:inherit;font-size:13px;background:none;border:1px solid var(--line);
  border-radius:9px;padding:10px 14px;cursor:pointer;color:var(--ink)}
.ghost{border:0;background:none;padding:6px;color:var(--ink);cursor:pointer;display:flex}
.fine{font-size:11px;color:var(--muted);line-height:1.5;margin:12px 0}
.fine.center{text-align:center}
.note-block{border-top:1px solid var(--line-soft);margin-top:28px;padding-top:16px}
.note-block b{font-size:12px}
.note-block p{margin:4px 0 0;font-size:11.5px;line-height:1.55;color:var(--muted)}
.link{color:var(--clay);font-weight:600;font-size:13px}
.link.center,.center{text-align:center}
.appbar{display:grid;grid-template-columns:36px 1fr 36px;align-items:center;
  padding:6px 18px 14px;font-size:15px}
.appbar b{text-align:center}
.otp-row{display:flex;gap:9px;margin:26px 0 14px}
.otp{flex:1;height:54px;border:1px solid var(--line);border-radius:10px;background:#fff;
  display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:600}
.otp.on{border-color:var(--ink)}
.step-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
.kicker{font-size:11px;text-transform:uppercase;letter-spacing:.09em;color:var(--muted)}
.skip{font-size:12.5px;color:var(--clay)}
.bar{height:3px;background:var(--line-soft);border-radius:2px;margin-bottom:26px}
.bar i{display:block;height:3px;background:var(--ink);border-radius:2px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{font-size:12.5px;padding:8px 12px;border:1px solid var(--line);border-radius:20px;
  background:#fff;color:var(--ink-soft)}
.chip.on{background:var(--ink);border-color:var(--ink);color:#fff}
.bottom-cta{position:absolute;left:0;right:0;bottom:0;background:var(--paper);
  border-top:1px solid var(--line-soft);padding:14px 22px 18px}
.home-head{display:flex;justify-content:space-between;align-items:center;margin:6px 0 18px}
.who{display:block;font-family:var(--serif);font-size:22px;font-weight:400}
.search{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--line);
  border-radius:12px;padding:12px 14px;font-size:13px;color:var(--muted);margin-bottom:24px}
.search.on{color:var(--ink)}
.search .x{margin-left:auto;font-size:17px;color:var(--muted)}
.shelf-head{display:flex;justify-content:space-between;align-items:baseline;margin:0 0 12px}
.shelf-head b{font-size:14.5px}
.shelf-head span{font-size:11.5px;color:var(--clay)}
.shelf{display:flex;gap:14px;margin-bottom:26px;overflow:hidden}
.mini{width:96px}
.mini b{display:block;font-size:11.5px;margin-top:8px;font-weight:600}
.mini > span:not(.tile){font-size:10.5px;color:var(--muted)}
.tile{display:inline-flex;align-items:center;justify-content:center;color:#fff;
  font-family:var(--serif);font-size:22px;flex:none}
.card-app{display:flex;align-items:center;gap:12px;padding:11px 0;
  border-bottom:1px solid var(--line-soft)}
.ca-txt{flex:1;min-width:0}
.ca-txt b{display:block;font-size:13.5px}
.ca-txt span{font-size:11.5px;color:var(--muted)}
.size{font-size:11.5px;color:var(--muted);font-family:var(--mono)}
.segmented{display:flex;gap:2px;background:#EFE9DE;border-radius:10px;padding:3px;
  margin-bottom:16px}
.segmented span{flex:1;text-align:center;font-size:12.5px;padding:8px;border-radius:7px;color:var(--muted)}
.segmented span.on{background:#fff;color:var(--ink);font-weight:600}
.dot{background:var(--clay);color:#fff;font-style:normal;border-radius:9px;padding:1px 5px;
  font-size:10px;margin-left:4px}
.filter-row{display:flex;align-items:center;gap:8px;margin:14px 0 18px;flex-wrap:wrap}
.filter{font-size:11.5px;border:1px solid var(--line);border-radius:8px;padding:7px 10px;
  color:var(--ink-soft);background:#fff}
.filter.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.count{margin-left:auto;font-size:11px;color:var(--muted)}
.grid-apps{display:grid;grid-template-columns:1fr 1fr;gap:18px 14px}
.grid-card{font-size:11.5px}
.grid-card b{display:block;margin:9px 0 2px;font-size:12.5px}
.grid-card > span:not(.tile){color:var(--muted);font-size:11px}
.result-head{font-size:11px;text-transform:uppercase;letter-spacing:.08em;
  color:var(--muted);margin:18px 0 6px}
.tile-sq{width:46px;height:46px;border:1px solid var(--line);border-radius:12px;
  display:flex;align-items:center;justify-content:center;font-family:var(--serif);
  font-size:18px;color:var(--muted);flex:none;background:#fff}
.fiche-head{display:flex;gap:16px;align-items:center;margin:4px 0 18px}
.fiche-name{font-family:var(--serif);font-size:25px;font-weight:400}
.pub{font-size:12px;color:var(--clay);margin:3px 0 4px}
.verified{background:var(--green-soft);color:var(--green);font-size:9.5px;
  padding:2px 6px;border-radius:5px;margin-left:4px;vertical-align:1px}
.meta{font-size:11.5px;color:var(--muted)}
.installe-row{display:flex;align-items:center;gap:14px;margin-bottom:22px}
.installe-row .btn{flex:1}
.installe-meta{text-align:center}
.installe-meta b{display:block;font-size:13px}
.installe-meta span{font-size:10px;color:var(--muted)}
.caps{display:flex;gap:10px;margin:0 0 22px;overflow:hidden}
.cap{width:104px;height:196px;border-radius:10px;border:1px solid var(--line);
  background:#fff;flex:none;position:relative;overflow:hidden}
.cap i{position:absolute;left:10px;height:5px;border-radius:3px;background:#EDE7DB}
.cap i:nth-child(1){top:16px;right:10px}
.cap i:nth-child(2){top:29px;right:28px}
.cap i:nth-child(3){top:42px;right:40px}
.cap b{position:absolute;left:10px;right:10px;top:62px;height:96px;border-radius:6px;
  background:#F6F2E9;border:1px solid #EFE9DE}
.body{font-size:12.5px;line-height:1.6;color:var(--ink-soft);margin:0 0 8px}
.body.small{font-size:12px}
.perm{display:flex;justify-content:space-between;gap:12px;font-size:12px;
  padding:8px 0;border-bottom:1px solid var(--line-soft)}
.perm em{font-style:normal;color:var(--muted);text-align:right}
.dl-card{border:1px solid var(--line);border-radius:14px;background:#fff;padding:14px;
  margin-bottom:20px}
.dl-top{display:flex;align-items:center;gap:12px}
.pause{font-size:11.5px;color:var(--clay);font-weight:600}
.progress{height:4px;background:var(--line-soft);border-radius:2px;margin:14px 0 8px}
.progress i{display:block;height:4px;background:var(--ink);border-radius:2px}
.dl-foot{display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted)}
.queue-head{font-size:10.5px;text-transform:uppercase;letter-spacing:.09em;
  color:var(--muted);margin:18px 0 4px}
.dl-row{display:flex;align-items:center;gap:12px;padding:10px 0;
  border-bottom:1px solid var(--line-soft)}
.quiet{font-size:11px;color:var(--muted)}
.link-btn{font-size:11.5px;color:var(--clay);font-weight:600}
.empty{border:1px dashed var(--line);border-radius:12px;padding:18px;text-align:center;
  margin-top:18px}
.empty b{display:block;font-size:12.5px;margin-bottom:4px}
.notif{display:flex;gap:12px;padding:14px 0;border-bottom:1px solid var(--line-soft)}
.notif b{display:block;font-size:12.5px;margin-bottom:3px}
.notif span{font-size:11px;color:var(--muted)}
.ndot{width:7px;height:7px;border-radius:50%;background:var(--clay);margin-top:6px;flex:none}
.notif.lu .ndot{background:var(--line)}
.notif.lu b{color:var(--ink-soft)}
.profil-head{display:flex;gap:14px;align-items:center;margin:6px 0 22px}
.profil-head b{display:block;font-size:16px}
.profil-head > div > span{font-size:12px;color:var(--muted)}
.setting{display:flex;justify-content:space-between;align-items:center;padding:14px 0;
  border-bottom:1px solid var(--line-soft);font-size:13px}
.switch{width:38px;height:22px;border-radius:11px;background:var(--green);position:relative}
.switch::after{content:"";position:absolute;right:3px;top:3px;width:16px;height:16px;
  border-radius:50%;background:#fff}
.chev{color:var(--muted);font-size:17px;font-weight:400}
.empty b{display:block;font-size:12.5px;margin-bottom:4px}
.empty span{font-size:11.5px;color:var(--muted)}

/* ---------- console ---------- */
.window{width:1180px;background:#fff;border:1px solid var(--line);border-radius:12px;
  overflow:hidden;box-shadow:0 40px 60px -50px rgba(23,24,28,.5)}
.win-bar{height:38px;background:var(--paper);border-bottom:1px solid var(--line);
  display:flex;align-items:center;gap:12px;padding:0 14px}
.dots{display:flex;gap:6px}
.dots i{width:9px;height:9px;border-radius:50%;background:#D8D0C2;display:block}
.url{font-size:11px;color:var(--muted);font-family:var(--mono);
  background:#fff;border:1px solid var(--line);border-radius:6px;padding:3px 10px}
.win-badge{margin-left:auto;font-size:10.5px;color:var(--muted);
  text-transform:uppercase;letter-spacing:.07em}
.win-body{display:flex;min-height:700px}
.side{width:214px;flex:none;background:var(--paper);border-right:1px solid var(--line);
  padding:18px 14px;display:flex;flex-direction:column}
.side-brand{display:flex;gap:10px;align-items:center;margin-bottom:26px;font-size:11.5px;
  line-height:1.3;color:var(--muted)}
.side-brand b{color:var(--ink);font-size:12.5px}
.side nav{display:flex;flex-direction:column;gap:2px}
.nav{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:8px;
  font-size:13px;color:var(--ink-soft)}
.nav.on{background:#fff;color:var(--ink);font-weight:600;box-shadow:0 1px 0 var(--line)}
.side-foot{margin-top:auto;font-size:11.5px;color:var(--muted);display:flex;gap:12px;
  padding:10px 4px 0}
.main{flex:1;padding:22px 26px 28px;min-width:0}
.main-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}
.main-head h2{font-family:var(--serif);font-weight:400;font-size:24px;margin:0}
.who-sm{width:30px;height:30px;border-radius:50%;background:var(--ink);color:#fff;
  display:flex;align-items:center;justify-content:center;font-size:11px}
.callout{display:flex;justify-content:space-between;align-items:center;gap:20px;
  background:var(--amber-soft);border:1px solid #E7D8B4;border-radius:10px;
  padding:14px 16px;margin-bottom:18px}
.callout b{font-size:13px;display:block;margin-bottom:4px}
.callout p{margin:0;font-size:12px;color:#6B5417;line-height:1.5;max-width:620px}
.callout.tight{margin-top:18px}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:18px}
.kpi{background:#fff;border:1px solid var(--line);border-radius:10px;padding:14px}
.kpi span{font-size:11px;color:var(--muted);display:block}
.kpi b{font-family:var(--serif);font-size:26px;font-weight:400;display:block;
  margin:6px 0 2px;letter-spacing:-.01em}
.kpi em{font-style:normal;font-size:10.5px;color:var(--muted)}
.panel{background:#fff;border:1px solid var(--line);border-radius:10px;margin-bottom:18px}
.panel-head{display:flex;justify-content:space-between;align-items:center;
  padding:14px 16px;border-bottom:1px solid var(--line-soft)}
.panel-head b{font-size:13.5px}
.panel-subhead{padding:14px 16px 6px;font-size:11px;text-transform:uppercase;
  letter-spacing:.08em;color:var(--muted);border-top:1px solid var(--line-soft)}
.panel-foot{display:flex;justify-content:space-between;align-items:center;
  padding:13px 16px;border-top:1px solid var(--line-soft);background:#FCFAF6;
  border-radius:0 0 10px 10px}
.panel.slim{margin:0}
.two{display:grid;grid-template-columns:1.15fr 1fr;gap:16px}
.tbl{width:100%;border-collapse:collapse;font-size:12.5px}
.tbl th{text-align:left;font-weight:600;font-size:10.5px;text-transform:uppercase;
  letter-spacing:.06em;color:var(--muted);padding:10px 16px;border-bottom:1px solid var(--line)}
.tbl td{padding:12px 16px;border-bottom:1px solid var(--line-soft);vertical-align:middle}
.tbl tr:last-child td{border-bottom:0}
.tbl .num{text-align:right;font-variant-numeric:tabular-nums}
.tbl .r{text-align:right}
.tbl.kv td:first-child{color:var(--muted);width:42%}
.sub{font-size:11.5px;color:var(--muted);font-weight:400}
.mono{font-family:var(--mono);font-size:11.5px}
.st{font-size:10.5px;padding:3px 8px;border-radius:20px;white-space:nowrap;
  background:#EFE9DE;color:var(--ink-soft)}
.st.ok{background:var(--green-soft);color:var(--green)}
.st.att{background:var(--amber-soft);color:var(--amber)}
.st.warn{background:var(--amber-soft);color:#7A5312}
.st.bad{background:var(--red-soft);color:var(--red)}
.st.run{background:#E7EDF5;color:var(--slate)}
.st.mut{background:#F0EDE7;color:var(--muted)}
.cols{display:grid;grid-template-columns:1.55fr .85fr;gap:18px;align-items:start}
.cols.wide-left{grid-template-columns:1.9fr .8fr}
.cols.decision-cols{grid-template-columns:1.35fr 1fr}
.panel > p.body{padding:4px 16px 14px}
.aside-note{background:#FBF8F2;border:1px solid var(--line);border-radius:10px;
  padding:16px;font-size:12px;line-height:1.55;color:var(--ink-soft)}
.aside-note b{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.07em;
  color:var(--muted);margin-bottom:6px}
.aside-note p{margin:0 0 16px}
.aside-note p:last-child{margin-bottom:0}
.form{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px;padding:16px}
.form label{display:block}
.form label>span{display:block;font-size:11px;color:var(--muted);margin-bottom:6px}
.form input,.form select,.form textarea{width:100%;font:inherit;font-size:12.5px;
  border:1px solid var(--line);border-radius:8px;padding:9px 10px;background:#fff;
  color:var(--ink);outline:none}
.form input:focus,.form textarea:focus{border-color:var(--ink)}
.form label:nth-child(6){grid-column:1 / -1}
.form em{display:block;font-style:normal;font-size:10.5px;color:var(--muted);margin-top:5px}
.form .chips{margin-top:2px}
.radio-row{display:flex;gap:8px}
.radio{font-size:12px;border:1px solid var(--line);border-radius:8px;padding:8px 14px;
  background:#fff}
.radio.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.stepper{display:flex;gap:0;margin-bottom:18px;border:1px solid var(--line);
  border-radius:10px;overflow:hidden;background:#fff}
.step{flex:1;font-size:11px;padding:10px 8px;text-align:center;color:var(--muted);
  border-right:1px solid var(--line-soft)}
.step:last-child{border-right:0}
.step.done{color:var(--green);background:#F7FBF9}
.step.on{color:#fff;background:var(--ink);font-weight:600}
.drop{border:1px dashed #CFC5B4;border-radius:10px;margin:16px;padding:26px;
  text-align:center;background:#FCFAF6}
.drop b{display:block;font-size:13px;margin-bottom:6px}
.drop span{font-size:11.5px;color:var(--muted);font-family:var(--mono)}
.checks{padding:0 16px 8px}
.checks.tight{padding:12px 16px}
.check{display:flex;align-items:center;gap:9px;padding:9px 0;font-size:12px;
  border-bottom:1px solid var(--line-soft);color:var(--ink-soft)}
.check:last-child{border-bottom:0}
.check b{margin-left:auto;font-size:11px;font-weight:600;color:var(--muted)}
.check.ok svg{color:var(--green)}
.check.warn svg{color:var(--amber)}
.check.warn b{color:var(--amber)}
.consent{display:flex;gap:10px;padding:14px 16px;font-size:11.5px;line-height:1.5;
  color:var(--ink-soft);border-top:1px solid var(--line-soft)}
.consent input{margin-top:2px}
.timeline{list-style:none;margin:0;padding:18px 16px 6px}
.timeline li{position:relative;padding:0 0 20px 26px;font-size:12px;color:var(--muted)}
.timeline li i{position:absolute;left:0;top:2px;width:11px;height:11px;border-radius:50%;
  border:1.5px solid var(--line);background:#fff}
.timeline li.ok i{background:var(--green);border-color:var(--green)}
.timeline li.on i{background:#fff;border-color:var(--ink);box-shadow:0 0 0 3px #EDE7DC}
.timeline li b{display:block;color:var(--ink);font-size:12.5px}
.timeline li:not(:last-child)::after{content:"";position:absolute;left:5px;top:14px;
  bottom:0;width:1px;background:var(--line)}
.observation{border:1px solid var(--line);border-radius:9px;margin:8px 16px 12px;
  padding:12px 14px;background:#FCFAF6}
.obs-head{display:flex;align-items:center;gap:10px;margin-bottom:6px;font-size:12px}
.obs-head b{font-size:12.5px}
.obs-head .st{margin-left:auto}
.observation p{margin:0;font-size:12px;line-height:1.55;color:var(--ink-soft)}
.reply{display:flex;gap:10px;padding:0 16px 16px}
.reply textarea{flex:1;font:inherit;font-size:12px;border:1px solid var(--line);
  border-radius:8px;padding:9px;resize:none;background:#fff}
.crumbs{font-size:11.5px;color:var(--muted);margin-bottom:12px}
.decision .panel-head{padding-bottom:12px}
.radio-line{display:flex;gap:10px;align-items:flex-start;padding:12px 16px;
  border-bottom:1px solid var(--line-soft);font-size:12.5px}
.radio-line b{display:block}
.radio-line em{font-style:normal;font-size:11px;color:var(--muted)}
.decision .field{margin:12px 16px}
.decision textarea{width:100%;font:inherit;font-size:12px;border:1px solid var(--line);
  border-radius:8px;padding:9px;resize:none}
.decision select{width:100%;font:inherit;font-size:12.5px}
.filters{display:flex;gap:8px;align-items:center;margin-bottom:14px}
.filters .spacer{margin-left:auto}
.bars{padding:14px 16px}
.bars div{display:flex;align-items:center;gap:10px;margin-bottom:10px;font-size:12px}
.bars span{width:92px;color:var(--muted)}
.bars i{height:6px;background:var(--ink);border-radius:3px;flex:none}
.bars b{font-size:12px;color:var(--muted)}
.feed{padding:6px 16px 14px}
.feed p{margin:0;padding:9px 0;font-size:12px;color:var(--ink-soft);
  border-bottom:1px solid var(--line-soft)}
.feed p:last-child{border-bottom:0}
.cats{display:grid;grid-template-columns:1fr 1fr;gap:22px;padding:16px}
.cat-block b{font-size:12px;text-transform:uppercase;letter-spacing:.06em;
  color:var(--muted);display:block;margin-bottom:8px}
.cat-block ul{list-style:none;margin:0;padding:0}
.cat-block li{display:flex;justify-content:space-between;font-size:12.5px;
  padding:7px 0;border-bottom:1px solid var(--line-soft)}
.rank{margin:0;padding:8px 16px 8px 34px;font-size:12.5px}
.rank li{padding:9px 0;border-bottom:1px solid var(--line-soft)}
.rank li:last-child{border-bottom:0}
.rank b{display:block}
.rank span{font-size:11px;color:var(--muted)}
.pad-x{padding:0 16px 14px}

/* ---------- zoom ---------- */
.overlay{position:fixed;inset:0;background:rgba(23,24,28,.86);display:none;
  overflow:auto;z-index:100;padding:40px;cursor:zoom-out}
.overlay.on{display:block}
.overlay .shot{cursor:zoom-out;margin:0 auto;width:max-content}
.overlay figcaption{color:#CFC7B8}
.overlay figcaption span{color:#fff}

footer{max-width:1420px;margin:0 auto;padding:0 28px 60px;color:var(--muted);
  font-size:12px;line-height:1.7}
@media print{.top{position:static}section{display:block !important}}
"""

JS = r"""
const tabs=[...document.querySelectorAll('.tabs button')];
const panes=[...document.querySelectorAll('main section')];
function show(id){
  tabs.forEach(b=>b.classList.toggle('on',b.dataset.tab===id));
  panes.forEach(p=>p.classList.toggle('on',p.id===id));
  try{localStorage.setItem('motema-tab',id)}catch(e){}
  window.scrollTo({top:0,behavior:'auto'});
}
tabs.forEach(b=>b.addEventListener('click',()=>show(b.dataset.tab)));
let start=location.hash.replace('#','');
if(!['app','dev','admin'].includes(start)){try{start=localStorage.getItem('motema-tab')}catch(e){}}
show(start||'app');

const overlay=document.createElement('div');
overlay.className='overlay';
document.body.appendChild(overlay);
document.querySelectorAll('.shot').forEach(s=>{
  s.addEventListener('click',e=>{
    e.stopPropagation();
    overlay.innerHTML='';
    const c=s.cloneNode(true);
    overlay.appendChild(c);
    overlay.classList.add('on');
  });
});
overlay.addEventListener('click',()=>overlay.classList.remove('on'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')overlay.classList.remove('on')});
"""


def planche(titre, sous_titre, cartes, consoles=False):
    classe = "gallery consoles" if consoles else "gallery"
    return f"""
    <div class="panel-titre"><h2>{titre}</h2><span>{sous_titre}</span></div>
    <div class="{classe}">{''.join(cartes)}</div>"""


def main():
    app_cards = [phone(t, c, actif=("Accueil" if i == 3 else ""),
                       nav=(i != 0))
                 for i, (t, c) in enumerate(zip(APP_TITRES, APP_SCREENS))]
    # une note par écran sous la vignette
    app_cards = []
    for i, (t, c) in enumerate(zip(APP_TITRES, APP_SCREENS)):
        html = phone(t, c, actif="Accueil", nav=(i > 2))
        html = html.replace("</figcaption>", f"<em>{APP_NOTES[i]}</em></figcaption>")
        app_cards.append(html)

    dev_cards = []
    for t, c, n in zip(DEV_TITRES, DEV_SCREENS, DEV_NOTES):
        html = f'<figure class="shot">{c}<figcaption><span>{t}</span><em>{n}</em></figcaption></figure>'
        dev_cards.append(html)

    adm_cards = []
    for t, c, n in zip(ADM_TITRES, ADM_SCREENS, ADM_NOTES):
        html = f'<figure class="shot">{c}<figcaption><span>{t}</span><em>{n}</em></figcaption></figure>'
        adm_cards.append(html)

    html = f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Motema Store — maquettes v1.0</title>
<style>{CSS}</style>
</head>
<body>
<div class="top"><div class="top-in">
  <div class="brand">{logo(32)}<div><b>Motema Store</b><span class="sub">Maquettes · décembre 2026</span></div></div>
  <div class="meta-tag">v1.0 · à valider · données de démonstration</div>
  <div class="tabs">
    <button data-tab="app" class="on">Application</button>
    <button data-tab="dev">Console développeur</button>
    <button data-tab="admin">Console d’administration</button>
  </div>
</div></div>

<main>
  <section id="app" class="on">
    <div class="intro">
      <h1>Découvrir, installer, mettre à jour</h1>
      <p>Dix écrans Android, du premier code reçu jusqu’aux mises à jour. Une seule
      action domine chaque écran : entrer son numéro, choisir un secteur, appuyer
      sur Installer. Les références renvoient aux exigences de MOT-CDC-001.</p>
    </div>
    {planche("Application utilisateur", "Android · 390 × 844", app_cards)}
  </section>

  <section id="dev">
    <div class="intro">
      <h1>Publier sans intermédiaire</h1>
      <p>Cinq écrans de la console éditeur : le tableau de bord, la création,
      le téléversement contrôlé, le récapitulatif et le suivi des observations.
      La colonne de gauche ne bouge pas ; le travail se fait à droite.</p>
    </div>
    {planche("Console développeur", "web · 1180 px", dev_cards, consoles=True)}
  </section>

  <section id="admin">
    <div class="intro">
      <h1>Décider, et pouvoir le prouver</h1>
      <p>Sept écrans d’administration. La file de validation est l’écran principal :
      chaque décision y porte un motif, et le journal d’audit en garde la trace.</p>
    </div>
    {planche("Console d’administration", "web · 1180 px", adm_cards, consoles=True)}
  </section>
</main>

<footer>
  Maquettes de démonstration — Motema Technologies, décembre 2026. Les applications,
  éditeurs et chiffres affichés sont fictifs ; ils servent à vérifier la mise en page,
  pas à annoncer un contenu. Aucune donnée réelle n’est représentée.
  Cliquer sur un écran l’agrandit ; Échap referme.
</footer>

<script>{JS}</script>
</body>
</html>"""
    chemin = SORTIE / "index.html"
    chemin.write_text(html, encoding="utf8")
    print(chemin, len(html) // 1024, "Ko")


if __name__ == "__main__":
    main()
