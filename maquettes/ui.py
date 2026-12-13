"""Composants de la maquette : icônes, marques, cadre téléphone, cadre console."""

# ---------------------------------------------------------------- icônes 24px
_PATHS = {
    "search": '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m15.6 15.6 4.9 4.9"/>',
    "home": '<path d="M3 10.6 12 3l9 7.6"/><path d="M5.6 9.4V20h12.8V9.4"/>',
    "grid": '<path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/>',
    "down": '<path d="M12 3.5v11.5"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M4.5 20h15"/>',
    "user": '<circle cx="12" cy="8" r="4.2"/><path d="M4.6 21c1.2-4 3.9-6 7.4-6s6.2 2 7.4 6"/>',
    "back": '<path d="M15 4 7 12l8 8"/>',
    "check": '<path d="m4.5 12.5 5 5L19.5 6.5"/>',
    "pause": '<path d="M9 4.5v15M15 4.5v15"/>',
    "play": '<path d="M8 4.8 19 12 8 19.2z"/>',
    "clock": '<circle cx="12" cy="12" r="8.6"/><path d="M12 7v5.2l3.4 2"/>',
    "shield": '<path d="M12 3.2 19 6v6.2c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    "doc": '<path d="M6.5 3h7l4.5 4.5V21h-11.5z"/><path d="M13.5 3v4.5h4.5"/>',
    "users": '<circle cx="9" cy="8.4" r="3.6"/><path d="M2.8 20c1-3.6 3.4-5.2 6.2-5.2s5.2 1.6 6.2 5.2"/><path d="M16 5.4a3.6 3.6 0 0 1 0 7"/><path d="M18.2 15.2c2 .7 3.1 2.3 3.7 4.8"/>',
    "tag": '<path d="M3.5 12.5V4h8.5L20.5 12.5 12.5 20.5z"/><circle cx="7.6" cy="8" r="1.1"/>',
    "flag": '<path d="M6 21V3.8"/><path d="M6 4h11.4l-1.6 4 1.6 4H6"/>',
    "chart": '<path d="M4 20V10.5"/><path d="M10 20V4.5"/><path d="M16 20v-6.5"/><path d="M21.5 20H2.5"/>',
    "alert": '<path d="M12 3.5 21.5 20.5H2.5z"/><path d="M12 9.5v5"/><circle cx="12" cy="17.6" r=".9" fill="currentColor" stroke="none"/>',
    "wifi-off": '<path d="M2 2l20 20"/><path d="M8.5 15.6a5 5 0 0 1 5.6-.8"/><path d="M5 12.2a10 10 0 0 1 3.2-2"/><path d="M13.5 9.5a10 10 0 0 1 5.5 2.7"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
    "refresh": '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/>',
    "lock": '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/>',
    "dots": '<circle cx="5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    "plus": '<path d="M12 5v14M5 12h14"/>',
    "x": '<path d="M6 6l12 12M18 6 6 18"/>',
    "arrow": '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    "moon": '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
    "heart": '<path d="M12 20.2 4.9 13a4.6 4.6 0 1 1 7.1-5.8 4.6 4.6 0 1 1 7.1 5.8Z"/>',
    "sun": '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/>',
}


def ig(nom, taille=18, cls=""):
    p = _PATHS[nom]
    return (f'<svg class="{cls}" width="{taille}" height="{taille}" viewBox="0 0 24 24" '
            f'fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" '
            f'stroke-linejoin="round" aria-hidden="true">{p}</svg>')


# ---------------------------------------------------------------- marques
# Un seul bleu, des glyphes différents : c'est le dessin qui distingue
# les applications, pas la couleur.
_GLYPHS = [
    '<circle cx="12" cy="12" r="6.2"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    '<rect x="6.3" y="6.3" width="11.4" height="11.4" rx="2.2" transform="rotate(45 12 12)"/>',
    '<path d="M9.5 5 17 12l-7.5 7"/><path d="M5 5l7.5 7L5 19"/>',
    '<path d="M4 17.5a8 8 0 0 1 16 0"/><path d="M4 17.5h16"/>',
    '<circle cx="8" cy="8" r="1.8"/><circle cx="16" cy="8" r="1.8"/><circle cx="12" cy="16.5" r="1.8"/>',
    '<path d="M12 5 20 19H4z"/>',
    '<path d="M18.5 8.4a6.6 6.6 0 1 0 0 7.2"/><path d="M11 12h7.5"/>',
    '<circle cx="12" cy="12" r="7.4"/><path d="M12 7.6v8.8M7.6 12h8.8"/>',
    '<rect x="4.5" y="4.5" width="6" height="15" rx="2"/><rect x="13.5" y="4.5" width="6" height="9" rx="2"/>',
    '<path d="M4 19.5h5v-5h5v-5h5V4"/>',
]

MARQUES = {}


def _hash(nom):
    return sum(ord(c) for c in nom)


def mark(nom, taille=46, radius=12, glyph=None):
    """Tuile monochrome : le glyphe dépend du nom, jamais au hasard d'un appel."""
    g = glyph if glyph is not None else _hash(nom) % len(_GLYPHS)
    path = _GLYPHS[g]
    return (f'<span class="mark" style="width:{taille}px;height:{taille}px;'
            f'border-radius:{radius}px"><svg viewBox="0 0 24 24" fill="none" '
            f'stroke="currentColor" stroke-width="1.7" stroke-linecap="round" '
            f'stroke-linejoin="round">{path}</svg></span>')


# ---------------------------------------------------------------- cadres
STATUS = ('<div class="status"><span>9:41</span><span class="dots">'
          '<svg width="16" height="10" viewBox="0 0 17 11" fill="currentColor">'
          '<rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.5" y="5" width="3" height="6" rx="1"/>'
          '<rect x="9" y="2.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="0" width="3" height="11" rx="1"/></svg>'
          '<svg width="14" height="10" viewBox="0 0 15 11" fill="none" stroke="currentColor" stroke-width="1.4">'
          '<path d="M1 3.6a10 10 0 0 1 13 0"/><path d="M3.6 6.4a6.4 6.4 0 0 1 7.8 0"/>'
          '<circle cx="7.5" cy="9.4" r="1" fill="currentColor" stroke="none"/></svg>'
          '<svg width="22" height="10" viewBox="0 0 23 11" fill="none">'
          '<rect x=".6" y=".6" width="18" height="9.8" rx="2.6" stroke="currentColor" stroke-width="1.1"/>'
          '<rect x="2.4" y="2.4" width="13" height="6.2" rx="1.3" fill="currentColor"/>'
          '<path d="M20.4 3.6v3.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
          '</span></div>')

NAV = [("home", "Accueil"), ("grid", "Catalogue"), ("down", "Téléchargements"), ("user", "Profil")]


def nav_bar(actif):
    items = "".join(
        f'<a class="{ "on" if n == actif else "" }">{ig(i, 20)}<span>{n}</span></a>'
        for i, n in NAV)
    return f'<div class="tabsbar">{items}</div>'


def phone(titre, corps, ref="", actif="Accueil", barre=True):
    bar = nav_bar(actif) if barre else ""
    return (f'<figure class="shot"><div class="phone">{STATUS}'
            f'<div class="view">{corps}</div>{bar}</div>'
            f'<figcaption><b>{titre}</b><em>{ref}</em></figcaption></figure>')


def console(nav, actif, titre, corps, url="", role="Motema Labs", tag="", right=""):
    items = "".join(
        f'<a class="{ "on" if n == actif else "" }">{ig(i, 16)}<span>{n}</span></a>'
        for i, n in nav)
    av = "".join(w[0] for w in role.split()[:2]).upper() or "MT"
    return f"""<figure class="shot">
  <div class="window">
    <div class="chrome"><span class="dot"></span><span class="dot"></span><span class="dot"></span>
      <span class="url">{url}</span><span class="tag">{tag}</span></div>
    <div class="win">
      <aside class="side">
        <div class="who">{mark("motema", 28, 8)}<span><b>{role}</b></span></div>
        <nav>{items}</nav>
        <div class="foot"><span>Aide</span><span>Déconnexion</span></div>
      </aside>
      <div class="main">
        <div class="mhead"><h2>{titre}</h2><div class="right">{right}<span class="avatar">{av}</span></div></div>
        {corps}
      </div>
    </div>
  </div>
  <figcaption><b>{titre}</b><em></em></figcaption>
</figure>"""


NAV_DEV = [("grid", "Tableau de bord"), ("doc", "Applications"), ("clock", "Soumissions"),
           ("chart", "Statistiques"), ("user", "Profil éditeur")]
NAV_ADM = [("grid", "Tableau de bord"), ("shield", "File de validation"),
           ("users", "Éditeurs"), ("tag", "Catalogue"), ("user", "Utilisateurs"),
           ("flag", "Signalements"), ("doc", "Journal")]
