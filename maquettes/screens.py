"""Écrans des trois surfaces — contenu et mise en page."""

from ui import ig, mark, phone, console, NAV_DEV, NAV_ADM

APPS = [
    ("Lipa", "Facturation", "18 Mo"),
    ("EasyStock", "Stock", "12 Mo"),
    ("ImmatRDC", "Démarches", "24 Mo"),
    ("Afya Santé", "Santé", "31 Mo"),
    ("Kilimo", "Agriculture", "16 Mo"),
    ("Biso Learn", "Éducation", "42 Mo"),
    ("Ndaku", "Immobilier", "21 Mo"),
    ("Motema Pay", "Paiement", "27 Mo"),
    ("Pesa", "Comptabilité", "19 Mo"),
]

JEUX = [
    ("Mokili Quest", "Aventure", "84 Mo"),
    ("Kongo Racing", "Course", "112 Mo"),
    ("Bana Quiz", "Éducatif", "38 Mo"),
    ("Lenga", "Réflexion", "26 Mo"),
    ("Kinshasa Drift", "Course", "71 Mo"),
    ("Bana Mémo", "Éducatif", "19 Mo"),
]


def row(nom, sous, fin="", bouton="", idx=""):
    pre = f'<span class="idx">{idx}</span>' if idx else ""
    bout = f'<button class="btn sm out">{bouton}</button>' if bouton else ""
    finh = f'<span class="end">{fin}</span>' if fin else ""
    return (f'<div class="row">{pre}{mark(nom, 44, 11)}'
            f'<div class="t"><b>{nom}</b><span>{sous}</span></div>{finh}{bout}</div>')


# ------------------------------------------------------------------ app
def inscrire():
    return f"""<div class="pad" style="padding-top:28px">
  <div style="display:flex;align-items:center;gap:10px;margin-bottom:40px">
    {mark("motema", 32, 9)}
    <span style="font-family:var(--serif);font-size:15px">Motema Store</span>
  </div>
  <div class="eyebrow">Inscription</div>
  <h1 class="display d-30" style="margin:10px 0 12px">Votre numéro<br>suffit.</h1>
  <p class="body" style="margin-bottom:38px">Un code arrive par SMS. Pas de mot de
  passe à retenir, rien à récupérer si vous changez de téléphone.</p>
  <label class="field-line"><span>+243</span><input value="81 234 56 78" readonly></label>
  <p class="mono" style="color:var(--muted);font-size:10.5px;margin-top:10px">
    Aucun autre message ne sera envoyé.</p>
  <button class="btn" style="margin-top:36px">Recevoir le code</button>
  <p class="body s faint" style="margin-top:16px;padding-right:20px">En continuant,
  vous acceptez les conditions d’utilisation et la politique de confidentialité.</p>
  <p style="margin-top:20px"><button class="txtbtn">J’ai déjà un compte</button></p>
</div>"""


def code():
    cases = "".join(
        f'<i class="{"on" if i < 4 else ("cur" if i == 4 else "")}">{["4","9","2","7"][i] if i < 4 else ""}</i>'
        for i in range(6))
    return f"""<div class="appbar"><button class="iconbtn">{ig("back")}</button>
  <b>Vérification</b><span></span></div>
<div class="pad">
  <h1 class="display d-26" style="margin:10px 0 8px">Six chiffres</h1>
  <p class="body s faint">Envoyés au 081 234 56 78. Valables cinq minutes.</p>
  <div class="otp">{cases}</div>
  <p class="mono" style="color:var(--muted);font-size:10.5px">Renvoyer dans 0:47</p>
  <button class="btn" style="margin-top:28px">Vérifier</button>
  <div class="state-block" style="margin-top:34px">
    <b>Le code n’arrive pas ?</b>
    <p>Vérifiez que le téléphone capte. Le décompte terminé, demandez un nouvel
    envoi : cinq essais sont possibles.</p>
    <button class="txtbtn">Changer de numéro</button>
  </div>
</div>"""


SECTEURS = ["Commerce et distribution", "Finance et comptabilité", "Informatique",
            "Éducation et formation", "Santé", "Transport et logistique",
            "Agriculture", "Bâtiment", "Administration", "Autre"]


def secteur():
    opts = "".join(
        f'<div class="opt{" on" if i in (0, 1) else ""}"><span class="radio"></span>{s}</div>'
        for i, s in enumerate(SECTEURS))
    return f"""<div class="pad" style="padding-top:20px">
  <div style="display:flex;justify-content:space-between;align-items:baseline">
    <span class="eyebrow">Étape 2 sur 6</span>
    <button class="txtbtn" style="font-size:11.5px">Passer</button>
  </div>
  <div class="progressline" style="margin:12px 0 22px"><i style="width:33%"></i></div>
  <h1 class="display d-24" style="font-size:24px;margin-bottom:8px">Dans quel secteur<br>travaillez-vous ?</h1>
  <p class="body s faint" style="margin-bottom:16px">Deux choix suffisent. L’accueil
  s’en sert pour classer les applications.</p>
  <div class="options">{opts}</div>
  <div style="height:74px"></div>
  <div class="cta-fixed"><button class="btn">Continuer · 2 choisis</button></div>
</div>"""


def accueil():
    maj = row("Lipa", "2.4.1 → 2.5.0 · 18 Mo", bouton="Mettre à jour")
    tend = "".join(
        row(n, f"{c} · {t}", fin="", idx=str(i + 1)) for i, (n, c, t) in enumerate(APPS[:4]))
    return f"""<div class="pad" style="padding-top:8px">
  <div style="display:flex;justify-content:space-between;align-items:flex-start">
    <div><div class="eyebrow">Mardi 12 décembre</div>
      <h1 class="display d-26" style="margin-top:5px">Bonsoir, Mandi</h1></div>
    <span class="avatar" style="width:34px;height:34px">MS</span>
  </div>
  <div class="search" style="margin:18px 0 4px">{ig("search", 17)}
    <span>Rechercher une application, un jeu</span></div>
  <div class="sectionhead"><b>À mettre à jour</b><span>1 application</span></div>
  {maj}
  <div class="hero-pick">
    <div class="eyebrow">Sélection Motema</div>
    <b>Trois outils qui<br>travaillent hors connexion</b>
    <div class="mono" style="opacity:.65;font-size:10.5px;margin-top:8px">
      Lipa · EasyStock · Pesa</div>
  </div>
  <div class="sectionhead"><b>Tendance cette semaine</b><span>Commerce</span></div>
  <div class="ranked">{tend}</div>
</div>"""


def catalogue():
    posters = "".join(
        f'<div class="poster">{mark(n, 118, 12)}<b>{n}</b><span>{c} · {t}</span></div>'
        for n, c, t in JEUX)
    return f"""<div class="appbar"><button class="iconbtn" style="visibility:hidden"></button>
  <b>Jeux</b><button class="iconbtn">{ig("search")}</button></div>
<div class="pad">
  <div style="display:flex;align-items:baseline;gap:10px;margin:2px 0 14px">
    <h1 class="display d-26">Jeux</h1>
    <span class="mono" style="color:var(--muted);font-size:10.5px">48 titres</span>
  </div>
  <div class="chips" style="margin-bottom:20px">
    <span class="chip on">Tous</span><span class="chip">Action</span>
    <span class="chip">Stratégie</span><span class="chip">Éducatif</span>
  </div>
  <div class="grid2">{posters}</div>
</div>"""


def recherche():
    res = "".join(row(n, f"{c} · {t}") for n, c, t in [APPS[0], APPS[8], APPS[1]])
    return f"""<div class="pad" style="padding-top:16px">
  <div class="search on">{ig("search", 17)}<span class="q">facture</span>
    <span class="clear">{ig("x", 15)}</span></div>
  <div style="display:flex;justify-content:space-between;align-items:baseline;margin:16px 0 4px">
    <span class="mono" style="font-size:10.5px;color:var(--muted)">28 résultats</span>
    <button class="txtbtn" style="font-size:11.5px">Filtres</button>
  </div>
  {res}
  <div class="sectionhead"><b>Aussi</b></div>
  <div class="row"><span class="mark" style="width:44px;height:44px;border-radius:11px;
    background:none;border:1px solid var(--line-2);color:var(--muted)">{ig("doc", 18)}</span>
    <div class="t"><b>Facture normalisée RDC</b><span>Guide · Motema · PDF</span></div></div>
</div>"""


def fiche():
    return f"""<div class="appbar"><button class="iconbtn">{ig("back")}</button><span></span>
  <button class="iconbtn">{ig("dots")}</button></div>
<div class="pad">
  <div class="fiche-head">{mark("Lipa", 76, 18)}
    <div><b>Lipa</b><div class="pub">Motema Labs · vérifié</div>
      <div class="meta">2.4.1 · 18 Mo · Android 8 et plus</div></div>
  </div>
  <div class="fiche-cta"><button class="btn">Installer</button>
    <div class="count"><b>34 218</b>installations</div>
    <button class="btn out" style="width:46px;padding:0" aria-label="Ajouter aux favoris">{ig("heart", 18)}</button></div>
  <div class="shots">
    <i><b style="width:56%"></b><span class="box"></span><b style="width:78%"></b><b style="width:40%"></b></i>
    <i><b style="width:70%"></b><b style="width:46%"></b><span class="box"></span><b style="width:62%"></b></i>
    <i><b style="width:44%"></b><span class="box"></span><b style="width:82%"></b><b style="width:58%"></b></i>
  </div>
  <p class="body" style="margin-bottom:16px">Facturation, devis et reçus pour les
  commerces. Travaille hors connexion et s’aligne sur la facture normalisée.</p>
  <div class="deflist">
    <div><dt>Version</dt><dd class="mono">2.4.1 · 12 déc. 2026</dd></div>
    <div><dt>Permissions</dt><dd>Stockage, appareil photo</dd></div>
    <div><dt>Éditeur</dt><dd>Motema Labs, Kinshasa</dd></div>
  </div>
  <div class="sectionhead"><b>Nouveautés · 2.4.1</b></div>
  <p class="body s">Correction du calcul de TVA sur les remises globales. Mode
  hors connexion prolongé jusqu’à sept jours.</p>
</div>"""


def telechargements():
    return f"""<div class="appbar"><span></span><b>Téléchargements</b><span></span></div>
<div class="pad">
  <div class="dl">
    <div class="dl-head">{mark("Lipa", 44, 11)}
      <div class="t"><b>Lipa</b><span>Mise à jour · 2.5.0</span></div>
      <button class="txtbtn" style="font-size:11.5px">Pause</button></div>
    <div class="bar"><i style="width:62%"></i></div>
    <div class="dl-meta"><span>11,2 sur 18 Mo</span><span>1,4 Mo/s · 4 s</span></div>
  </div>
  <div class="sectionhead"><b>En attente</b><span>2</span></div>
  {row("Biso Learn", "42 Mo · attends le Wi-Fi", fin="")}
  {row("Kilimo", "16 Mo", fin="")}
  <div class="sectionhead"><b>Terminé</b></div>
  {row("Ndaku", "Installée · 1.2.0", bouton="Ouvrir")}
</div>"""


def mes_apps():
    maj = "".join(row(n, f"{v}", bouton="Mettre à jour")
                  for n, v in [("Lipa", "2.4.1 → 2.5.0"), ("ImmatRDC", "3.0.2 → 3.1.0")])
    ok = "".join(row(n, f"à jour · {v}") for n, v in
                 [("EasyStock", "1.8.2"), ("Motema Pay", "0.9.4")])
    return f"""<div class="appbar"><span></span><b>Mes applications</b><span></span></div>
<div class="pad">
  <div class="tabline"><span class="on">Installées</span>
    <span>Mises à jour · 2</span></div>
  <div class="sectionhead"><b>Disponibles</b><span>18 Mo au total</span></div>
  {maj}
  <button class="btn out" style="margin:16px 0 6px">Tout mettre à jour</button>
  <div class="sectionhead"><b>À jour</b><span>2</span></div>
  {ok}
</div>"""


def favoris():
    return f"""<div class="appbar"><span></span><b>Favoris</b><span></span></div>
<div class="pad">
  <p class="body s faint" style="margin:2px 0 12px">Ils suivent votre compte,
  pas ce téléphone.</p>
  {row("ImmatRDC", "Démarches · 24 Mo")}
  {row("Biso Learn", "Éducation · 42 Mo")}
  {row("Kinshasa Bus", "Transport · 14 Mo")}
  <div class="state-block" style="margin-top:30px">
    <b>Rien dans Jeux</b>
    <p>Les jeux que vous gardez apparaîtront ici, à côté de vos applications.</p>
    <button class="txtbtn">Parcourir les jeux</button>
  </div>
</div>"""


def notifications():
    return f"""<div class="appbar"><span></span><b>Notifications</b>
  <button class="iconbtn">{ig("dots")}</button></div>
<div class="pad">
  <div class="eyebrow" style="margin:6px 0 4px">Aujourd’hui</div>
  <div class="notif"><span class="pip"></span><div><b>Lipa 2.5.0 est disponible</b>
    <span>18 Mo · il y a deux heures</span></div></div>
  <div class="notif"><span class="pip"></span><div><b>Ndaku 1.3 vient de paraître</b>
    <span>Nouveauté dans Commerce · hier</span></div></div>
  <div class="eyebrow" style="margin:22px 0 4px">Plus tôt</div>
  <div class="notif read"><span class="pip"></span><div><b>Votre signalement a été traité</b>
    <span>Kongo Racing 3.1 · il y a trois jours</span></div></div>
  <div class="notif read"><span class="pip"></span><div><b>Trois mises à jour attendent</b>
    <span>Groupées pour économiser vos données · 9 déc.</span></div></div>
</div>"""


def profil():
    return f"""<div class="appbar"><span></span><b>Profil</b><span></span></div>
<div class="pad">
  <div style="display:flex;gap:14px;align-items:center;padding:4px 0 20px">
    {mark("Mandi", 54, 16)}
    <div><b style="font-size:16px;font-weight:500">Mandi Stone</b>
      <div class="mono" style="color:var(--muted);font-size:11px">+243 81 234 56 78</div></div>
  </div>
  <div class="setrow"><span>Personnalisation<small>Accueil adapté à votre secteur</small></span>
    <span class="switch on"></span></div>
  <div class="setrow"><span>Apparence<small>Clair ou sombre, comme le système</small></span>
    <span class="switch on"></span></div>
  <div class="setrow"><span>Notifications</span><span class="mono faint">4 types</span></div>
  <div class="setrow"><span>Données et confidentialité</span>
    <span class="mono faint">›</span></div>
  <div class="setrow"><span>Langue<small>Français</small></span><span class="mono faint">›</span></div>
  <p class="mono" style="color:var(--muted);font-size:10.5px;margin-top:22px">
    Version 1.0.0 · applications vérifiées avant publication</p>
  <p style="margin-top:16px"><button class="txtbtn">Se déconnecter</button></p>
</div>"""


ECRANS_APP = [
    (inscrire(), "Inscription", "EF-101"),
    (code(), "Code de vérification", "EF-101"),
    (secteur(), "Profil · secteur", "EF-103"),
    (accueil(), "Accueil", "EF-104"),
    (catalogue(), "Catalogue Jeux", "EF-105"),
    (recherche(), "Recherche", "EF-106"),
    (fiche(), "Fiche application", "EF-107"),
    (telechargements(), "Téléchargements", "EF-109"),
    (mes_apps(), "Mes applications", "EF-112"),
    (favoris(), "Favoris", "EF-108"),
    (notifications(), "Notifications", "EF-114"),
    (profil(), "Profil", "EF-503"),
]

# ------------------------------------------------------------------ états
def etat_chargement():
    lignes = "".join('<div class="sk line pulse" style="width:%d%%"></div>' % w
                     for w in (72, 48, 88, 60))
    tuiles = "".join('<div class="sk tile pulse"></div>' for _ in range(3))
    return f"""<div class="pad" style="padding-top:10px">
  <div class="sk line pulse" style="width:38%;height:7px;margin-bottom:16px"></div>
  <div class="sk line pulse" style="width:64%;height:20px;margin-bottom:26px"></div>
  <div class="sk line pulse" style="width:100%;height:34px;margin-bottom:30px"></div>
  <div class="sk line pulse" style="width:44%;margin-bottom:14px"></div>
  <div class="shelf" style="gap:16px">{tuiles}</div>
  <div style="margin-top:34px">{lignes}</div>
  <p class="mono" style="color:var(--muted);font-size:10px;margin-top:26px">
    Chargement du catalogue</p>
</div>"""


def etat_recherche():
    return f"""<div class="pad" style="padding-top:16px">
  <div class="search on">{ig("search", 17)}<span class="q">immatricu</span>
    <span class="clear">{ig("x", 15)}</span></div>
  <div class="bar indeterminate" style="margin-top:14px"><i></i></div>
  <p class="mono" style="color:var(--muted);font-size:10.5px;margin-top:10px">
    Recherche dans 184 applications</p>
  <div style="margin-top:26px">
    <div class="sk line pulse" style="width:96%"></div>
    <div class="sk line pulse" style="width:88%"></div>
    <div class="sk line pulse" style="width:92%"></div>
  </div>
  <p class="body s faint" style="margin-top:26px">Les résultats s’affinent à mesure
  de la frappe. Vous pouvez continuer à écrire.</p>
</div>"""


def etat_download():
    return f"""<div class="appbar"><span></span><b>Téléchargements</b><span></span></div>
<div class="pad">
  <div class="dl">
    <div class="dl-head">{mark("Lipa", 44, 11)}
      <div class="t"><b>Lipa</b><span>Mise à jour · 2.5.0</span></div>
      <button class="txtbtn" style="font-size:11.5px">Pause</button></div>
    <div class="bar"><i style="width:62%"></i></div>
    <div class="dl-meta"><span>62 % · 11,2 sur 18 Mo</span><span>1,4 Mo/s · 4 s</span></div>
    <div class="dl-actions"><span class="mono" style="font-size:10px;color:var(--muted)">
      Repris après coupure réseau</span></div>
  </div>
  <div class="sectionhead"><b>En attente</b><span>1</span></div>
  {row("Biso Learn", "42 Mo · attend le Wi-Fi")}
  <p class="body s faint" style="margin-top:18px">Vous pouvez quitter cet écran :
  le transfert continue en arrière-plan.</p>
</div>"""


def etat_pause():
    return f"""<div class="appbar"><span></span><b>Téléchargements</b><span></span></div>
<div class="pad">
  <div class="dl">
    <div class="dl-head">{mark("Lipa", 44, 11)}
      <div class="t"><b>Lipa</b><span>En pause</span></div>
      <button class="txtbtn" style="font-size:11.5px">Reprendre</button></div>
    <div class="bar"><i style="width:62%;background:var(--line-2)"></i></div>
    <div class="dl-meta"><span>11,2 sur 18 Mo</span><span>reste 6,8 Mo</span></div>
    <p class="body s faint" style="margin-top:10px">En pause depuis 12 minutes.
    La reprise continue au même octet.</p>
  </div>
  <div class="sectionhead"><b>En attente</b><span>1</span></div>
  {row("Biso Learn", "42 Mo · attend le Wi-Fi")}
</div>"""


def etat_verif():
    return f"""<div class="appbar"><span></span><b>Installation</b><span></span></div>
<div class="pad">
  <div style="padding:8px 0 26px">
    {mark("Lipa", 56, 14)}
  </div>
  <h1 class="display d-24" style="font-size:24px;margin-bottom:8px">Vérification<br>du fichier</h1>
  <p class="body" style="margin-bottom:22px">Lipa 2.5.0 · 18 Mo. L’empreinte est
  comparée à celle publiée par l’éditeur avant toute installation.</p>
  <div class="bar indeterminate"><i></i></div>
  <div class="dl-meta" style="margin-top:10px"><span>4f8a…c21e</span><span>SHA-256</span></div>
  <div class="state-block" style="margin-top:30px">
    <b>Ne fermez pas l’application</b>
    <p>Quelques secondes suffisent. Si l’empreinte diffère, le fichier est
    supprimé et rien n’est installé.</p>
  </div>
</div>"""


def etat_echec():
    return f"""<div class="appbar"><span></span><b>Téléchargements</b><span></span></div>
<div class="pad">
  <div class="dl fail">
    <div class="dl-head">{mark("Lipa", 44, 11)}
      <div class="t"><b>Lipa</b><span>Échec du téléchargement</span></div>
      <span class="state bad"><i></i></span></div>
    <div class="bar"><i style="width:38%;background:var(--bad)"></i></div>
    <div class="dl-meta"><span>6,8 sur 18 Mo</span><span>arrêté à 14:02</span></div>
    <div class="dl-note">{ig("alert", 15)}<span>La connexion a été coupée trop
      longtemps. Le fichier partiel est conservé.</span></div>
    <div class="dl-actions"><button class="btn sm">Reprendre</button>
      <button class="txtbtn" style="font-size:11.5px">Détails</button></div>
  </div>
  <p class="body s faint">Rien n’a été installé. Vous pouvez aussi attendre le
  Wi-Fi : 11,2 Mo restent à recevoir.</p>
</div>"""


def etat_horsligne():
    return f"""<div class="pad" style="padding-top:10px">
  <div class="offline">{ig("wifi-off", 15)}<span>Hors connexion. Vous voyez le
    catalogue tel qu’il était le 12 décembre à 08:14.</span></div>
  <div class="sectionhead"><b>Disponible sans réseau</b><span>6 applications</span></div>
  {row("EasyStock", "Stock · déjà installée")}
  {row("Lipa", "Facturation · 18 Mo · indisponible")}
  {row("Pesa", "Comptabilité · 19 Mo")}
  <div class="state-block" style="margin-top:26px">
    <b>Télécharger plus tard</b>
    <p>Mettez une application en file : elle partira au retour du réseau, sans
    occuper l’écran.</p>
    <button class="btn out">Mettre en file</button>
  </div>
</div>"""


def etat_vide():
    return f"""<div class="pad" style="padding-top:16px">
  <div class="search on">{ig("search", 17)}<span class="q">facture normalisée</span>
    <span class="clear">{ig("x", 15)}</span></div>
  <div class="state-block" style="margin-top:34px">
    <b>Rien pour « facture normalisée »</b>
    <p>Aucune application ne porte ce nom. Essayez un mot plus court, ou
    parcourez la catégorie Finance.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <span class="chip">facture</span><span class="chip">devis</span>
      <span class="chip">comptabilité</span>
    </div>
  </div>
  <div class="sectionhead" style="margin-top:30px"><b>Dans Finance</b></div>
  {row("Pesa", "Comptabilité · 19 Mo")}
  {row("Motema Pay", "Paiement · 27 Mo")}
</div>"""


def etat_succes():
    return f"""<div class="pad" style="padding-top:14px">
  <div class="dl done">
    <div class="dl-head">{mark("Lipa", 44, 11)}
      <div class="t"><b>Lipa</b><span>À jour · 2.5.0</span></div>
      <span class="state ok"><i></i>installée</span></div>
    <div class="dl-note ok">{ig("check", 15)}<span>Empreinte vérifiée, installation
      terminée. Vos données sont conservées.</span></div>
    <div class="dl-actions"><button class="btn sm">Ouvrir</button>
      <button class="txtbtn" style="font-size:11.5px">Nouveautés</button></div>
  </div>
  <div class="sectionhead"><b>Ensuite</b><span>1 en attente</span></div>
  {row("ImmatRDC", "3.0.2 → 3.1.0 · 24 Mo", bouton="Mettre à jour")}
  <p class="body s faint" style="margin-top:18px">Lipa apparaît maintenant dans
  « Mes applications » à la version 2.5.0.</p>
</div>"""


def etat_incompatible():
    return f"""<div class="appbar"><button class="iconbtn">{ig("back")}</button><span></span>
  <button class="iconbtn">{ig("dots")}</button></div>
<div class="pad">
  <div class="fiche-head">{mark("Biso Learn", 56, 14)}
    <div><b style="font-size:22px">Biso Learn</b>
      <div class="meta">Éducation · 42 Mo · Android 11 et plus</div></div>
  </div>
  <div class="offline" style="background:var(--bad-bg);color:var(--bad)">
    {ig("alert", 15)}<span>Ce téléphone tourne sous Android 9. Cette version exige
    Android 11 ou plus récent.</span></div>
  <div class="deflist" style="margin-top:20px">
    <div><dt>Votre appareil</dt><dd>Android 9 · arm64</dd></div>
    <div><dt>Version minimale</dt><dd>Android 11</dd></div>
    <div><dt>Dernière version compatible</dt><dd>1.8.4 · 38 Mo</dd></div>
  </div>
  <button class="btn out" style="margin-top:22px">Installer la version compatible</button>
  <p class="body s faint" style="margin-top:12px">Elle reste disponible et reçoit
  les correctifs de sécurité.</p>
</div>"""


def etat_suspendue():
    return f"""<div class="appbar"><button class="iconbtn">{ig("back")}</button><span></span>
  <button class="iconbtn">{ig("dots")}</button></div>
<div class="pad">
  <div class="fiche-head">{mark("Kongo Racing", 56, 14)}
    <div><b style="font-size:22px">Kongo Racing</b>
      <div class="meta">Bana Studio · 3.1 · 112 Mo</div></div>
  </div>
  <div class="offline" style="background:var(--warn-bg);color:var(--warn)">
    {ig("flag", 15)}<span>Retirée du catalogue le 12 décembre. Trois signalements
    sont en cours d’examen.</span></div>
  <div class="deflist" style="margin-top:20px">
    <div><dt>Sur ce téléphone</dt><dd>installée · 3.0</dd></div>
    <div><dt>Mises à jour</dt><dd>suspendues</dd></div>
    <div><dt>Motif</dt><dd>signalements · contenu</dd></div>
  </div>
  <p class="body s faint" style="margin-top:14px">L’application continue de
  fonctionner. Elle ne recevra plus de mise à jour tant que l’examen n’est pas
  clos.</p>
  <button class="btn out" style="margin-top:16px">Signaler un problème</button>
</div>"""


def etat_wifi():
    return f"""<div class="appbar"><span></span><b>Téléchargements</b><span></span></div>
<div class="pad">
  <div class="dl">
    <div class="dl-head">{mark("Biso Learn", 44, 11)}
      <div class="t"><b>Biso Learn</b><span>En attente du Wi-Fi</span></div>
      <span class="mono" style="font-size:10.5px;color:var(--muted)">42 Mo</span></div>
    <div class="bar"><i style="width:0"></i></div>
    <div class="dl-meta"><span>0 sur 42 Mo</span><span>réseau mobile</span></div>
    <div class="dl-actions"><button class="btn sm">Télécharger maintenant</button>
      <button class="txtbtn" style="font-size:11.5px">Annuler</button></div>
    <p class="body s faint" style="margin-top:10px">Réglage par défaut : au-delà
    de 20 Mo, le téléchargement attend une connexion Wi-Fi.</p>
  </div>
  <p class="body s faint">Vous pouvez changer ce réglage pour toutes les
  applications dans Profil → Données.</p>
</div>"""


ECRANS_ETATS = [
    (etat_chargement(), "Chargement de l’accueil", "squelette"),
    (etat_recherche(), "Recherche en cours", "barre indéterminée"),
    (etat_download(), "Téléchargement", "62 %"),
    (etat_pause(), "Téléchargement en pause", "reprise"),
    (etat_verif(), "Vérification de l’empreinte", "SHA-256"),
    (etat_echec(), "Échec", "reprise possible"),
    (etat_horsligne(), "Hors connexion", "catalogue en cache"),
    (etat_vide(), "Aucun résultat", "sortie proposée"),
    (etat_succes(), "Installation réussie", "confirmation"),
    (etat_incompatible(), "Appareil incompatible", "raison écrite"),
    (etat_suspendue(), "Application suspendue", "installée, non mise à jour"),
    (etat_wifi(), "En attente du Wi-Fi", "réglage de données"),
]

# ------------------------------------------------------------------ console dev
def dev_dash():
    tr = "".join(
        f"<tr><td><b>{n}</b><div class='sub'>{p}</div></td><td class='mono'>{v}</td>"
        f"<td><span class='state {s[1]}'><i></i>{s[0]}</span></td>"
        f"<td class='r num'>{d}</td><td class='r'><span class='sub'>Ouvrir</span></td></tr>"
        for n, p, v, s, d in [
            ("Lipa", "cd.motema.lipa", "2.4.1", ("Publiée", "ok"), "2 841"),
            ("Ndaku", "cd.motema.ndaku", "1.2.0", ("En test", "run"), "612"),
            ("Mokili Quiz", "cd.motema.mokili", "—", ("Brouillon", ""), "0"),
        ])
    corps = f"""
    <div class="alert"><span class="ico">{ig("alert", 16)}</span>
      <div><b>Correction demandée sur Lipa 2.5.0</b>
        <p>Le validateur attend une capture de la facture partielle avec la mention
        « acquittée ». Sans réponse sous quatorze jours, la soumission est archivée.</p></div>
      <button class="btn sm">Répondre</button></div>
    <div class="kpis">
      <div class="kpi"><span>Applications</span><b>3</b><em>dont 2 publiées</em></div>
      <div class="kpi"><span>En validation</span><b>1</b><em>délai 31 h</em></div>
      <div class="kpi"><span>Installations · 30 j</span><b>12 480</b><em>+ 8 %</em></div>
      <div class="kpi"><span>Note de validation</span><b>2</b><em>sur 5 paquets</em></div>
    </div>
    <div class="cols">
      <div class="panel"><div class="panel-head"><b>Vos applications</b>
          <span class="link">Nouvelle application</span></div>
        <table><thead><tr><th>Application</th><th>Version</th><th>Statut</th>
          <th class="r">Installations</th><th></th></tr></thead><tbody>{tr}</tbody></table>
      </div>
      <div class="panel"><div class="panel-head"><b>Activité récente</b></div>
        <div class="feed">
          <p><span>Lipa 2.5.0 soumise</span><span class="when">09:12</span></p>
          <p><span>Ndaku 1.2.0 passée en test</span><span class="when">hier</span></p>
          <p><span>ImmatRDC 3.1.0 publiée</span><span class="when">9 déc.</span></p>
          <p><span>Mokili Quiz créée</span><span class="when">7 déc.</span></p>
        </div>
      </div>
    </div>"""
    return console(NAV_DEV, "Tableau de bord", "Tableau de bord", corps,
                   "console.motema.cd/applications", "Motema Labs", "Éditeur vérifié")


def dev_new():
    corps = f"""
    <div class="cols">
      <div class="panel">
        <div class="panel-head"><b>Nouvelle application</b>
          <span>Étape 1 · informations générales</span></div>
        <div class="form">
          <label><span>Nom</span><input value="Lipa"></label>
          <label><span>Identifiant de paquet</span>
            <input class="mono" value="cd.motema.lipa" readonly>
            <em>Définitif après création.</em></label>
          <label><span>Rubrique</span>
            <div class="radios"><span class="on"><i></i>Application</span>
              <span><i></i>Jeu</span></div></label>
          <label><span>Catégorie</span>
            <select><option>Finance et comptabilité</option><option>Commerce</option></select></label>
          <label class="full"><span>Description courte · 80 caractères</span>
            <textarea rows="2">Facturation, devis et reçus pour les commerces.</textarea></label>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;
          margin-top:18px;padding-top:14px;border-top:1px solid var(--line)">
          <span class="sub">Enregistré automatiquement</span>
          <button class="btn sm">Créer l’application</button>
        </div>
      </div>
      <aside class="aside">
        <b>Avant de commencer</b>
        <p>L’identifiant de paquet est unique sur toute la plateforme. Un paquet
        déposé par un autre éditeur est refusé, même s’il n’est pas publié.</p>
        <b>Modifiable ensuite</b>
        <p>Le nom public, la description, les captures, les catégories. Pas
        l’identifiant, pas l’éditeur.</p>
      </aside>
    </div>"""
    return console(NAV_DEV, "Applications", "Nouvelle application", corps,
                   "console.motema.cd/applications/nouvelle", "Motema Labs", "Étape 1 sur 6")


def dev_files():
    corps = f"""
    <div class="stepper">
      <span class="step done">1 · Général</span><span class="step done">2 · Visuel</span>
      <span class="step done">3 · Technique</span><span class="step on">4 · Fichiers</span>
      <span class="step">5 · Conformité</span><span class="step">6 · Soumission</span>
    </div>
    <div class="cols">
      <div class="panel">
        <div class="panel-head"><b>Paquet</b><span>APK ou AAB · 2 Go maximum</span></div>
        <div class="drop"><b>Déposez le fichier, ou choisissez-le</b>
          <span>lipa-2.5.0.aab · 41,2 Mo</span></div>
        <div class="checks">
          <div class="check ok">{ig("check", 15)}<span>Signature lisible, schémas v2 et v3</span><b>ok</b></div>
          <div class="check ok">{ig("check", 15)}<span>Code 205, supérieur au 204 publié</span><b>ok</b></div>
          <div class="check ok">{ig("check", 15)}<span>Android 8 minimum · arm64, armv7</span><b>ok</b></div>
          <div class="check ok">{ig("check", 15)}<span>Empreinte enregistrée</span><b>4f8a…c21e</b></div>
          <div class="check warn">{ig("clock", 15)}<span>Note de version</span><b>à compléter</b></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;
          margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
          <span class="sub">Rien n’est encore envoyé en validation.</span>
          <button class="btn sm">Continuer</button>
        </div>
      </div>
      <aside class="aside">
        <b>Vérifié ensuite</b>
        <p>Antivirus, permissions sensibles, composants exportés, trafic en clair.
        Puis installation et lancement en environnement isolé.</p>
        <b>Délai</b>
        <p>48 heures ouvrées à partir de la soumission complète.</p>
      </aside>
    </div>"""
    return console(NAV_DEV, "Applications", "Lipa · version 2.5.0", corps,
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
        <div class="panel-head"><b>Récapitulatif</b><span>Lipa 2.5.0</span></div>
        <table class="kv"><tbody>
          <tr><td class="sub">Paquet</td><td class="mono">lipa-2.5.0.aab · 41,2 Mo</td></tr>
          <tr><td class="sub">Code de version</td><td class="mono">205</td></tr>
          <tr><td class="sub">Captures</td><td>3 · 1080 × 2400</td></tr>
          <tr><td class="sub">Confidentialité</td><td>lien public vérifié</td></tr>
          <tr><td class="sub">Permissions</td><td>Stockage, appareil photo</td></tr>
          <tr><td class="sub">Droits</td><td>déclaration signée</td></tr>
        </tbody></table>
        <label style="display:flex;gap:10px;margin-top:14px;font-size:11.5px;
          color:var(--ink-2);line-height:1.5">
          <input type="checkbox" checked style="margin-top:2px">
          <span>Je déclare détenir les droits sur ce paquet et fournir des
          informations exactes.</span></label>
        <div style="display:flex;justify-content:space-between;align-items:center;
          margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
          <span class="sub">Référence prévue : <b class="mono">SUB-2026-0117</b></span>
          <button class="btn sm">Soumettre</button>
        </div>
      </div>
      <aside class="aside">
        <b>Après l’envoi</b>
        <p>Cette version ne se modifie plus. Une correction passe par une version
        2.5.1, qui suit le même circuit.</p>
        <b>Suivi</b>
        <p>Statut, observations, rapport de test : tout reste attaché à la
        soumission.</p>
      </aside>
    </div>"""
    return console(NAV_DEV, "Applications", "Soumettre Lipa 2.5.0", corps,
                   "console.motema.cd/applications/lipa/versions/2.5.0/soumettre",
                   "Motema Labs", "Étape 6 sur 6")


def dev_track():
    etapes = [("Soumise", "12 déc. · 09:12", "done"),
              ("Vérification automatique", "12 déc. · 09:14", "done"),
              ("Analyse de sécurité", "12 déc. · 09:31", "done"),
              ("En cours de test", "12 déc. · 11:04", "on"),
              ("Décision", "attendue le 14 déc.", "")]
    tl = "".join(f'<li class="{c}"><b>{e}</b><span>{d}</span></li>' for e, d, c in etapes)
    corps = f"""
    <div class="cols">
      <div class="panel">
        <div class="panel-head"><b>SUB-2026-0117 · Lipa 2.5.0</b>
          <span class="state run"><i></i>En cours de test</span></div>
        <ul class="timeline">{tl}</ul>
        <div class="panel-head" style="margin-top:8px"><b>Observations</b></div>
        <div class="quote">La facture imprimée n’affiche pas la mention
          « acquittée » lorsque le paiement est partiel. Capture attendue dans la
          réponse.<span class="by">J. Mbuyi, testeur · 12 déc. 14:22</span></div>
        <div style="display:flex;gap:10px">
          <input class="mono" style="flex:1;border:0;border-bottom:1px solid var(--line-2);
            background:none;padding:8px 0;font-size:12px;color:var(--ink);outline:none"
            placeholder="Répondre à l’observation…">
          <button class="btn sm">Envoyer</button>
        </div>
      </div>
      <aside class="aside">
        <b>Rapport de test</b>
        <p>Installation, lancement, parcours de fumée : 4 min 12 s. Aucun plantage,
        mémoire stable.</p>
        <button class="txtbtn" style="font-size:11.5px">Télécharger le rapport</button>
        <b style="margin-top:16px">Décision</b>
        <p>Attendue avant le 14 décembre, 18 h.</p>
      </aside>
    </div>"""
    return console(NAV_DEV, "Soumissions", "Suivi de soumission", corps,
                   "console.motema.cd/soumissions/SUB-2026-0117", "Motema Labs", "En cours de test")


ECRANS_DEV = [
    (dev_dash(), "Tableau de bord éditeur", "EF-203"),
    (dev_new(), "Nouvelle application", "EF-204"),
    (dev_files(), "Soumission · fichiers", "EF-206"),
    (dev_recap(), "Soumission · récapitulatif", "EF-209"),
    (dev_track(), "Suivi de soumission", "EF-208"),
]


# ------------------------------------------------------------------ console admin
def adm_dash():
    tr = "".join(
        f"<tr><td class='mono'>{r}</td><td><b>{a}</b></td>"
        f"<td><span class='state {t}'><i></i>{s}</span></td>"
        f"<td class='r mono'>{age}</td><td class='sub'>{aff}</td></tr>"
        for r, a, e, s, t, age, aff in [
            ("SUB-0114", "Kilimo 1.4.0", "Kilimo Agro", "En attente", "warn", "1 j 4 h", "—"),
            ("SUB-0113", "Kongo Racing 3.1", "Bana Studio", "En test", "run", "10 h", "J. Mbuyi"),
            ("SUB-0112", "Afya Santé 2.0", "Afya", "En attente", "warn", "22 h", "—"),
            ("SUB-0111", "Pesa 4.2.1", "Pesa SARL", "Correction", "bad", "3 j", "A. Tshibola"),
        ])
    corps = f"""
    <div class="kpis">
      <div class="kpi"><span>En attente</span><b>12</b><em>3 depuis 48 h</em></div>
      <div class="kpi"><span>Délai médian</span><b>31 h</b><em>cible 48 h</em></div>
      <div class="kpi"><span>Publiées</span><b>184</b><em>9 ce mois</em></div>
      <div class="kpi"><span>Signalements</span><b>5</b><em>1 de gravité haute</em></div>
    </div>
    <div class="cols">
      <div class="panel"><div class="panel-head"><b>Les plus anciennes</b>
        <span class="link">Voir les 12</span></div>
        <table><thead><tr><th>Réf.</th><th>Application</th>
        <th>Statut</th><th class="r">Âge</th><th>Affectée</th></tr></thead>
        <tbody>{tr}</tbody></table></div>
      <div>
        <div class="panel"><div class="panel-head"><b>Charge par testeur</b></div>
          <div class="bars">
            <div><span>J. Mbuyi</span><span class="track"><i style="width:72%"></i></span><b>5</b></div>
            <div><span>A. Tshibola</span><span class="track"><i style="width:45%"></i></span><b>3</b></div>
            <div><span>M. Kalala</span><span class="track"><i style="width:18%"></i></span><b>1</b></div>
          </div></div>
        <div class="panel"><div class="panel-head"><b>Dernières décisions</b></div>
          <div class="feed">
            <p><span>Pesa 4.2.1 · correction</span><span class="when">14:22</span></p>
            <p><span>Ndaku 1.2.0 · approuvée</span><span class="when">11:04</span></p>
            <p><span>Lenga 1.0 · rejetée</span><span class="when">hier</span></p>
          </div></div>
      </div>
    </div>"""
    return console(NAV_ADM, "Tableau de bord", "Tableau de bord", corps,
                   "admin.motema.cd", "Administration", "Super administrateur")


def adm_queue():
    rows = [("SUB-0117", "Lipa 2.5.0", "Motema Labs", "En test", "run", "09:12", "4 h", "J. Mbuyi"),
            ("SUB-0114", "Kilimo 1.4.0", "Kilimo Agro", "En attente", "warn", "08:40", "1 j 4 h", "—"),
            ("SUB-0113", "Kongo Racing 3.1", "Bana Studio", "En test", "run", "15:02", "10 h", "J. Mbuyi"),
            ("SUB-0112", "Afya Santé 2.0", "Afya", "En attente", "warn", "16:20", "22 h", "—"),
            ("SUB-0110", "Pesa 4.2.1", "Pesa SARL", "Correction", "bad", "11:15", "3 j", "A. Tshibola"),
            ("SUB-0109", "Biso Learn 2.1", "Biso", "Rejetée", "bad", "09:05", "3 j", "M. Kalala")]
    tr = "".join(
        f"<tr><td class='mono'>{r}</td><td><b>{a}</b></td><td class='sub'>{e}</td>"
        f"<td><span class='state {t}'><i></i>{s}</span></td>"
        f"<td class='mono'>{d}</td><td class='r mono'>{age}</td><td class='sub'>{aff}</td>"
        f"<td class='r'><span class='sub'>Ouvrir</span></td></tr>"
        for r, a, e, s, t, d, age, aff in rows)
    corps = f"""
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:14px">
      <span class="chip on">Toutes · 12</span><span class="chip">En attente · 6</span>
      <span class="chip">En test · 4</span><span class="chip">Correction · 2</span>
      <span style="margin-left:auto" class="sub">Tri · âge décroissant</span>
    </div>
    <table><thead><tr><th>Réf.</th><th>Application</th><th>Éditeur</th><th>Statut</th>
      <th>Entrée</th><th class="r">Âge</th><th>Affectée</th><th></th></tr></thead>
      <tbody>{tr}</tbody></table>"""
    return console(NAV_ADM, "File de validation", "File de validation", corps,
                   "admin.motema.cd/validation", "Administration", "Responsable de validation")


def adm_decision():
    corps = f"""
    <div style="font-size:11px;color:var(--muted);margin-bottom:10px">
      File / <span style="color:var(--ink)">SUB-2026-0117</span></div>
    <div class="cols">
      <div class="panel">
        <div class="panel-head"><b>Lipa 2.5.0</b><span>Motema Labs · cd.motema.lipa</span></div>
        <div class="checks" style="border-top:0;margin-top:0">
          <div class="check ok">{ig("check", 15)}<span>Vérification automatique</span><b>conforme</b></div>
          <div class="check ok">{ig("check", 15)}<span>Antivirus · 4 moteurs</span><b>0 détection</b></div>
          <div class="check warn">{ig("flag", 15)}<span>Permissions sensibles</span><b>stockage, photo</b></div>
          <div class="check ok">{ig("check", 15)}<span>Installation et lancement</span><b>4 min 12 s</b></div>
          <div class="check warn">{ig("clock", 15)}<span>Parcours de fumée</span><b>anomalie</b></div>
        </div>
        <p class="body s" style="margin-top:14px">Facture partielle : la mention
        « acquittée » manque. Le reste du parcours est conforme.</p>
      </div>
      <div class="panel">
        <div class="panel-head"><b>Décision</b><span>motif obligatoire</span></div>
        <div class="radio-line on"><i></i><span><b>Correction demandée</b>
          <em>l’éditeur reprend et re-soumet</em></span></div>
        <div class="radio-line"><i></i><span><b>Approuver</b>
          <em>publication immédiate</em></span></div>
        <div class="radio-line"><i></i><span><b>Rejeter</b>
          <em>fin de la soumission</em></span></div>
        <label style="display:block;margin-top:12px">
          <span class="sub">Motif</span>
          <select style="width:100%;background:none;border:0;border-bottom:1px solid var(--line-2);
            padding:8px 0;font:inherit;font-size:12.5px;color:var(--ink)">
            <option>Anomalie fonctionnelle</option><option>Sécurité</option>
            <option>Informations inexactes</option></select></label>
        <textarea rows="3" style="width:100%;margin-top:12px;background:none;
          border:0;border-bottom:1px solid var(--line-2);font:inherit;font-size:12px;
          color:var(--ink);padding:8px 0;resize:none">La mention « acquittée » n’apparaît pas sur la facture en cas de paiement partiel. Capture attendue.</textarea>
        <div style="display:flex;justify-content:space-between;align-items:center;
          margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
          <span class="sub">Tracée au journal</span>
          <button class="btn sm">Enregistrer</button></div>
      </div>
    </div>"""
    return console(NAV_ADM, "File de validation", "Décision · SUB-2026-0117", corps,
                   "admin.motema.cd/validation/SUB-2026-0117", "Administration", "Resp. validation")


def adm_publishers():
    tr = "".join(
        f"<tr><td><b>{n}</b><div class='sub'>{t}</div></td><td class='sub'>{p1}</td>"
        f"<td class='sub'>{p2}</td><td><span class='state {ton}'><i></i>{s}</span></td>"
        f"<td class='r'><span class='sub'>Examiner</span></td></tr>"
        for n, t, p1, p2, ton, s in [
            ("Kilimo Agro", "Entreprise", "RCCM déposé", "Téléphone vérifié", "warn", "En examen"),
            ("Bana Studio", "Entreprise", "RCCM manquant", "Courriel vérifié", "bad", "Pièce attendue"),
            ("J. Kabasele", "Individuel", "Identité", "Tout vérifié", "ok", "Prêt"),
            ("Afya", "Entreprise", "RCCM déposé", "Tout vérifié", "ok", "Prêt"),
        ])
    corps = f"""
    <div class="kpis" style="grid-template-columns:repeat(3,1fr)">
      <div class="kpi"><span>À vérifier</span><b>4</b><em>dont 1 incomplet</em></div>
      <div class="kpi"><span>Vérifiés</span><b>37</b><em>depuis janvier</em></div>
      <div class="kpi"><span>Suspendus</span><b>2</b><em>aucune publication</em></div>
    </div>
    <div class="panel"><div class="panel-head"><b>Dossiers en attente</b>
      <span>pièces consultées une fois, non modifiables</span></div>
      <table><thead><tr><th>Éditeur</th><th>Pièce principale</th><th>Téléphone</th>
      <th>État</th><th></th></tr></thead><tbody>{tr}</tbody></table></div>"""
    return console(NAV_ADM, "Éditeurs", "Vérification des éditeurs", corps,
                   "admin.motema.cd/editeurs", "Administration", "Administrateur")


def adm_catalog():
    cats = "".join(
        f"<div><b>{t}</b><ul style='list-style:none;padding:0;margin:6px 0 0'>"
        + "".join(f"<li style='display:flex;justify-content:space-between;padding:6px 0;"
                  f"border-bottom:1px solid var(--line);font-size:12px'>{n}"
                  f"<span class='sub'>{c}</span></li>" for n, c in items)
        + "</ul></div>"
        for t, items in [
            ("Applications", [("Professionnel", "42"), ("Productivité", "31"),
                              ("Éducation", "18"), ("Finance", "24"), ("Commerce", "37")]),
            ("Jeux", [("Action", "17"), ("Aventure", "23"), ("Stratégie", "11"),
                      ("Éducatif", "14"), ("Réflexion", "8")]),
        ])
    corps = f"""
    <div class="cols">
      <div class="panel"><div class="panel-head"><b>Catégories</b>
        <span class="link">Ajouter une sous-catégorie</span></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:26px">{cats}</div></div>
      <div class="panel"><div class="panel-head"><b>Sélections</b>
        <span>accueil · ordre manuel</span></div>
        <ol style="padding-left:18px;font-size:12.5px;line-height:2">
          <li>Outils pour les commerces <span class="sub">· 6 applications</span></li>
          <li>Nouveautés du mois <span class="sub">· 9</span></li>
          <li>Jeux éducatifs <span class="sub">· 4</span></li>
          <li>Travailler hors connexion <span class="sub">· 5</span></li>
        </ol>
        <p class="sub" style="margin-top:10px">Une sélection de moins de trois
        applications actives est masquée, jamais publiée vide.</p></div>
    </div>"""
    return console(NAV_ADM, "Catalogue", "Catalogue et mise en avant", corps,
                   "admin.motema.cd/catalogue", "Administration", "Gestionnaire de catalogue")


def adm_reports():
    tr = "".join(
        f"<tr><td><b>{m}</b></td><td>{a}</td><td class='sub'>{g}</td>"
        f"<td><span class='state {t}'><i></i>{n}</span></td>"
        f"<td><span class='state {s}'><i></i>{st}</span></td>"
        f"<td class='r'><span class='sub'>Traiter</span></td></tr>"
        for m, a, g, n, t, s, st in [
            ("Application suspecte", "Kongo Racing 3.1", "3 signalements groupés", "haute", "bad", "warn", "Ouvert"),
            ("Contenu trompeur", "Pesa 4.2.1", "1 signalement", "moyenne", "warn", "warn", "Ouvert"),
            ("Usurpation", "Lipa Pro", "2 signalements groupés", "haute", "bad", "warn", "Ouvert"),
            ("Dysfonctionnement", "Biso Learn 2.1", "1 signalement", "basse", "", "ok", "Traité"),
        ])
    corps = f"""
    <div class="panel"><div class="panel-head"><b>Signalements ouverts · 5</b>
      <span>regroupés par application et par motif</span></div>
      <table><thead><tr><th>Motif</th><th>Application</th><th>Volume</th>
      <th>Gravité</th><th>État</th><th></th></tr></thead><tbody>{tr}</tbody></table></div>
    <div class="alert" style="background:var(--tint);color:var(--ink-2)">
      <span class="ico" style="color:var(--muted)">{ig("shield", 16)}</span>
      <div><b style="color:var(--ink)">Suspension conservatoire</b>
        <p style="color:var(--muted)">Une application signalée pour usurpation peut
        être retirée du catalogue sans être désinstallée. L’action est journalisée
        et notifiée à l’éditeur.</p></div>
      <button class="btn sm out">Procédure</button></div>"""
    return console(NAV_ADM, "Signalements", "Signalements", corps,
                   "admin.motema.cd/signalements", "Administration", "Modérateur")


def adm_audit():
    tr = "".join(
        f"<tr><td class='mono'>{h}</td><td>{a}</td><td><b>{act}</b></td>"
        f"<td class='mono'>{c}</td><td class='sub'>{v}</td></tr>"
        for h, a, act, c, v in [
            ("14:22", "A. Tshibola", "Correction demandée", "SUB-0110", "en test → correction"),
            ("13:05", "M. Kalala", "Suspension", "Kongo Racing 3.0", "publiée → suspendue"),
            ("11:47", "J. Mbuyi", "Vérification d’éditeur", "Afya", "en examen → vérifié"),
            ("09:31", "Système", "Analyse de sécurité", "SUB-0117", "empreinte 4f8a…c21e"),
            ("09:12", "Motema Labs", "Soumission", "SUB-0117", "brouillon → soumise"),
        ])
    corps = f"""
    <div class="panel"><div class="panel-head"><b>Journal d’audit</b>
      <span>ajout seul · non modifiable</span></div>
      <table><thead><tr><th>Heure</th><th>Acteur</th><th>Action</th><th>Cible</th>
      <th>Transition</th></tr></thead><tbody>{tr}</tbody></table></div>
    <p class="sub" style="max-width:70ch">Chaque entrée porte l’acteur, la cible,
    la valeur avant et la valeur après. Aucune route d’administration n’expose de
    mise à jour ni de suppression sur ce journal.</p>"""
    return console(NAV_ADM, "Journal", "Journal d’audit", corps,
                   "admin.motema.cd/audit", "Administration", "Analyste")


ECRANS_ADM = [
    (adm_dash(), "Tableau de bord administration", "EF-404"),
    (adm_queue(), "File de validation", "EF-404"),
    (adm_decision(), "Fiche de décision", "EF-305 / 306"),
    (adm_publishers(), "Vérification des éditeurs", "EF-402"),
    (adm_catalog(), "Catalogue", "EF-403"),
    (adm_reports(), "Signalements", "EF-406"),
    (adm_audit(), "Journal d’audit", "EF-407"),
]

# ------------------------------------------------------------------ états console
def adm_loading():
    rows = "".join(
        "<tr>" + "".join(
            f"<td><div class='sk line pulse' style='width:{w}%;margin:0'></div></td>"
            for w in (70, 55, 80, 40)) + "</tr>" for _ in range(6))
    corps = f"""
    <div style="display:flex;gap:8px;margin-bottom:14px">
      <span class="sk line pulse" style="width:90px;margin:0"></span>
      <span class="sk line pulse" style="width:110px;margin:0"></span>
      <span class="sk line pulse" style="width:80px;margin:0"></span></div>
    <table><thead><tr><th>Réf.</th><th>Application</th><th>Éditeur</th><th>Statut</th></tr></thead>
    <tbody>{rows}</tbody></table>
    <p class="sub" style="margin-top:14px">Chargement de la file…</p>"""
    return console(NAV_ADM, "File de validation", "File de validation", corps,
                   "admin.motema.cd/validation", "Administration", "Chargement")


def adm_empty():
    corps = f"""
    <div style="padding:70px 0 40px;text-align:center;max-width:420px;margin:0 auto">
      <div style="display:flex;justify-content:center;margin-bottom:16px;color:var(--muted)">
        {ig("shield", 30)}</div>
      <h3 style="font-family:var(--serif);font-weight:400;font-size:20px;margin-bottom:6px">
        Aucune soumission en attente</h3>
      <p class="sub" style="line-height:1.6">La file est vide. Les douze dernières
      soumissions ont reçu une décision. La prochaine arrive avec la publication du
      mardi.</p>
      <button class="btn out sm" style="margin:18px auto 0">Voir les décidées</button>
    </div>"""
    return console(NAV_ADM, "File de validation", "File de validation", corps,
                   "admin.motema.cd/validation", "Administration", "Vide")


def adm_error():
    corps = f"""
    <div style="padding:60px 0 30px;max-width:480px">
      <div style="color:var(--bad);margin-bottom:14px">{ig("alert", 28)}</div>
      <h3 style="font-family:var(--serif);font-weight:400;font-size:22px;margin-bottom:8px">
        Le chargement a échoué</h3>
      <p class="body s" style="margin-bottom:8px">Le service de validation n’a pas
      répondu dans les dix secondes. Rien n’a été modifié : les soumissions sont
      intactes.</p>
      <p class="mono" style="color:var(--muted);font-size:10.5px;margin-bottom:18px">
        Référence de l’incident · req_8f21c4 · 14:03:22</p>
      <div style="display:flex;gap:10px">
        <button class="btn sm">Réessayer</button>
        <button class="btn sm out">État du service</button>
      </div>
    </div>"""
    return console(NAV_ADM, "File de validation", "File de validation", corps,
                   "admin.motema.cd/validation", "Administration", "Erreur")


ECRANS_ETATS_CONSOLE = [
    (adm_loading(), "Chargement d’une table", "squelette de lignes"),
    (adm_empty(), "File vide", "prochaine étape"),
    (adm_error(), "Erreur de service", "identifiant de corrélation"),
]
