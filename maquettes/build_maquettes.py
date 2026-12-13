"""Assemble la planche de maquettes : un seul fichier HTML, polices incluses."""

import base64
from pathlib import Path

from ui import phone, mark, ig
from screens import (ECRANS_APP, ECRANS_ETATS, ECRANS_DEV, ECRANS_ADM,
                     ECRANS_ETATS_CONSOLE)

ICI = Path(__file__).resolve().parent
SORTIE = ICI / "index.html"


def fonte(nom):
    data = (ICI / "fonts" / nom).read_bytes()
    return base64.b64encode(data).decode("ascii")


CSS = (ICI / "style.css").read_text(encoding="utf8")
ARCHIVO = fonte("archivo.woff2")
FRAUNCES = fonte("fraunces.woff2")

FACE = f"""
@font-face{{font-family:"Archivo";src:url(data:font/woff2;base64,{ARCHIVO}) format("woff2");
  font-weight:100 900;font-style:normal;font-display:swap}}
@font-face{{font-family:"Fraunces";src:url(data:font/woff2;base64,{FRAUNCES}) format("woff2");
  font-weight:100 900;font-style:normal;font-display:swap}}
"""

JS = r"""
const tabs=[...document.querySelectorAll('.tabs button')];
const panes=[...document.querySelectorAll('main section')];
function show(id,scroll){
  tabs.forEach(b=>b.classList.toggle('on',b.dataset.tab===id));
  panes.forEach(p=>p.classList.toggle('on',p.id===id));
  try{localStorage.setItem('motema-tab',id)}catch(e){}
  if(scroll!==false) window.scrollTo({top:0,behavior:'auto'});
}
tabs.forEach(b=>b.addEventListener('click',()=>show(b.dataset.tab)));
let start=location.hash.replace('#','');
if(!['app','etats','dev','admin'].includes(start)){
  try{start=localStorage.getItem('motema-tab')}catch(e){}
}
show(start||'app');

/* thème : clair, sombre, ou celui du système */
const root=document.documentElement;
const btn=document.querySelector('.theme-switch');
const label=btn.querySelector('span');
function apply(t){
  root.dataset.theme=t;
  label.textContent = t==='dark' ? 'Sombre' : 'Clair';
  btn.setAttribute('aria-label','Basculer en mode '+(t==='dark'?'clair':'sombre'));
  try{localStorage.setItem('motema-theme',t)}catch(e){}
}
let saved=null;
try{saved=localStorage.getItem('motema-theme')}catch(e){}
const forced=new URLSearchParams(location.search).get('theme');
const system=window.matchMedia('(prefers-color-scheme: dark)');
apply(forced || saved || (system.matches?'dark':'light'));
btn.addEventListener('click',()=>apply(root.dataset.theme==='dark'?'light':'dark'));

/* agrandissement */
const overlay=document.createElement('div');
overlay.className='overlay';
document.body.appendChild(overlay);
document.querySelectorAll('.shot').forEach(s=>s.addEventListener('click',e=>{
  e.stopPropagation();
  overlay.innerHTML='';
  overlay.appendChild(s.cloneNode(true));
  overlay.classList.add('on');
}));
overlay.addEventListener('click',()=>overlay.classList.remove('on'));
document.addEventListener('keydown',e=>{if(e.key==='Escape')overlay.classList.remove('on')});
"""


def planche(id, titre, sous, cartes, classe="gallery"):
    items = "".join(cartes)
    return f"""<section id="{id}">
    {sous}
    <div class="band"><h2>{titre}</h2><span>{len(cartes)} écrans</span>
      <span class="count">{classe == 'gallery' and 'mobile' or 'bureau'}</span></div>
    <div class="{classe}">{items}</div>
  </section>"""


def cartes_app(liste):
    out = []
    for corps, titre, ref in liste:
        nav = titre not in ("Inscription", "Code de vérification", "Profil · secteur")
        out.append(phone(titre, corps, ref, actif="Accueil" if titre == "Accueil" else "", barre=nav))
    return out


def cartes_console(liste):
    return [c for c, _, _ in liste]


def main():
    entete_app = """<div class="lede">
      <h1>Un catalogue qui se lit</h1>
      <p>Douze écrans Android. Le bleu de nuit porte la matière — en-têtes,
      aplats, boutons ; le blanc laisse respirer les listes. Les marques
      d’application sont dessinées, pas coloriées : un seul bleu, des glyphes
      différents.</p>
    </div>"""

    entete_etats = """<div class="lede">
      <h1>Les moments où l’écran pourrait mentir</h1>
      <p>Chargement, reprise, échec, absence de réseau, résultat vide,
      incompatibilité. Chaque état dit ce qui se passe, ce qui reste acquis, et
      ce que l’utilisateur peut faire — sans animation décorative. Basculez en
      sombre pour les voir dans l’autre matière.</p>
    </div>"""

    entete_dev = """<div class="lede">
      <h1>Publier sans intermédiaire</h1>
      <p>Cinq écrans de la console éditeur. Le travail se fait à droite, la
      navigation ne bouge pas. Les contrôles d’un paquet sont montrés, pas
      racontés : signature, code de version, architectures, empreinte.</p>
    </div>"""

    entete_adm = """<div class="lede">
      <h1>Décider, et pouvoir le prouver</h1>
      <p>Sept écrans d’administration. La file est l’écran principal ; la
      décision porte toujours un motif, et le journal en garde la trace. Aucune
      carte géante, aucun graphique décoratif.</p>
    </div>"""

    app_cartes = cartes_app(ECRANS_APP)
    etat_cartes = cartes_app([(c, t, r) for c, t, r in ECRANS_ETATS])
    dev_cartes = cartes_console(ECRANS_DEV)
    adm_cartes = cartes_console(ECRANS_ADM)
    adm_etats = cartes_console(ECRANS_ETATS_CONSOLE)

    html = f"""<!DOCTYPE html>
<html lang="fr" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Motema Store — maquettes v2</title>
<style>{FACE}
{CSS}</style>
</head>
<body>

<div class="top"><div class="top-in">
  <div class="brand">{'<span class="glyph">' + ig("heart", 17) + '</span>'}<div>
    <b>Motema Store</b><span>Maquettes · décembre 2026</span></div></div>
  <div class="tabs">
    <button data-tab="app" class="on">Application</button>
    <button data-tab="etats">États</button>
    <button data-tab="dev">Console développeur</button>
    <button data-tab="admin">Console d’administration</button>
  </div>
  <div class="top-right">
    <span class="note">v2 · données de démonstration</span>
    <button class="theme-switch">{ig("moon", 15)}<span>Clair</span></button>
  </div>
</div></div>

<main>
  <section id="app" class="on">
    {entete_app}
    <div class="band"><h2>Application</h2><span>12 écrans</span>
      <span class="count">390 × 868</span></div>
    <div class="gallery">{''.join(app_cartes)}</div>
  </section>

  <section id="etats">
    {entete_etats}
    <div class="band"><h2>Application</h2><span>douze états</span>
      <span class="count">mêmes composants</span></div>
    <div class="gallery">{''.join(etat_cartes)}</div>
    <div class="band"><h2>Consoles</h2><span>trois états</span>
      <span class="count">chargement · vide · erreur</span></div>
    <div class="gallery wide">{''.join(adm_etats)}</div>
  </section>

  <section id="dev">
    {entete_dev}
    <div class="band"><h2>Console développeur</h2><span>5 écrans</span>
      <span class="count">1180 px</span></div>
    <div class="gallery wide">{''.join(dev_cartes)}</div>
  </section>

  <section id="admin">
    {entete_adm}
    <div class="band"><h2>Console d’administration</h2><span>7 écrans</span>
      <span class="count">1180 px</span></div>
    <div class="gallery wide">{''.join(adm_cartes)}</div>
  </section>
</main>

<footer>
  Maquettes de démonstration — Motema Technologies, décembre 2026. Les
  applications, éditeurs, montants et dates sont fictifs : ils servent à juger la
  mise en page, pas à annoncer un contenu. Cliquer sur un écran l’agrandit,
  Échap referme. La référence sous chaque écran renvoie à l’exigence du cahier
  des charges MOT-CDC-001.
</footer>

<script>{JS}</script>
</body>
</html>"""

    SORTIE.write_text(html, encoding="utf8")
    print(SORTIE, len(html) // 1024, "Ko")


if __name__ == "__main__":
    main()
