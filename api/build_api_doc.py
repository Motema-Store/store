"""Référence HTML du contrat, autonome : ouvre openapi.yaml et rend un document
lisible hors ligne, dans le même système visuel que les maquettes."""

import base64
from pathlib import Path

import yaml

ICI = Path(__file__).resolve().parent
FONTS = ICI.parent / "maquettes" / "fonts"

SPEC = yaml.safe_load((ICI / "openapi.yaml").read_text(encoding="utf8"))

METHODES = ("get", "post", "put", "patch", "delete")
COULEUR = {"get": "lecture", "post": "ecriture", "put": "ecriture",
           "patch": "ecriture", "delete": "suppression"}


def b64(nom):
    return base64.b64encode((FONTS / nom).read_bytes()).decode("ascii")


def ref_name(ref):
    return ref.split("/")[-1]


def schema_titre(schema):
    if not isinstance(schema, dict):
        return "—"
    if "$ref" in schema:
        return ref_name(schema["$ref"])
    if "oneOf" in schema:
        return " | ".join(schema_titre(s) for s in schema["oneOf"])
    t = schema.get("type")
    if isinstance(t, list):
        t = " | ".join(t)
    if t == "array":
        return f"{schema_titre(schema.get('items', {}))}[]"
    return {"object": "objet", "string": "chaîne", "integer": "entier",
            "boolean": "booléen", "number": "nombre"}.get(t, t or "—")


def securite(op):
    sec = op.get("security", SPEC.get("security"))
    if sec == []:
        return "public"
    noms = [list(s)[0] for s in sec]
    return " · ".join(noms)


def table_params(op, chemin):
    params = list(op.get("parameters", []))
    if "{" in chemin:
        for ref in [op["parameters"][0]] if False else []:
            pass
    lignes = []
    for p in params:
        if "$ref" in p:
            p = SPEC["components"]["parameters"][ref_name(p["$ref"])]
        lignes.append((p["name"], p["in"], schema_titre(p.get("schema", {})),
                       "oui" if p.get("required") else "non",
                       (p.get("description") or "").strip()))
    return lignes


def table_reponses(op):
    lignes = []
    for code, r in op.get("responses", {}).items():
        if "$ref" in r:
            r = SPEC["components"]["responses"][ref_name(r["$ref"])]
        content = r.get("content", {})
        types = ", ".join(content) if content else "—"
        schema = "—"
        if content:
            first = next(iter(content.values()))
            schema = schema_titre(first.get("schema", {}))
        lignes.append((code, r.get("description", ""), types, schema))
    return lignes


def bloc_operation(chemin, methode, op):
    params = table_params(op, chemin)
    reps = table_reponses(op)
    desc = (op.get("description") or "").strip().replace("\n", " ")
    corps = op.get("requestBody", {})
    corps_schema = "—"
    if corps:
        contenu = corps.get("content", {})
        if contenu:
            corps_schema = schema_titre(next(iter(contenu.values())).get("schema", {}))

    lignes_params = "".join(
        f"<tr><td><code>{n}</code></td><td class='muted'>{ou}</td><td class='muted'>{t}</td>"
        f"<td class='muted'>{req}</td><td>{d}</td></tr>"
        for n, ou, t, req, d in params) or "<tr><td colspan='5' class='muted'>Aucun paramètre.</td></tr>"

    lignes_reps = "".join(
        f"<tr><td><code>{c}</code></td><td>{d}</td><td class='muted'>{ty}</td>"
        f"<td class='muted'>{s}</td></tr>" for c, d, ty, s in reps)

    idem = "Idempotency-Key" if any(
        (p.get("name") == "Idempotency-Key") for p in op.get("parameters", []) if isinstance(p, dict)) else ""
    note_idem = "<span class='chip'>idempotent</span>" if idem else ""

    return f"""
  <article class="op">
    <header>
      <span class="method {COULEUR[methode]}">{methode.upper()}</span>
      <code class="path">{chemin}</code>
      {note_idem}
      <span class="auth">{securite(op)}</span>
    </header>
    <h4>{op.get('summary', '')}</h4>
    <p class="desc">{desc}</p>
    <p class="oid">operationId · <code>{op.get('operationId','')}</code></p>
    <table class="grid">
      <thead><tr><th>Paramètre</th><th>Emplacement</th><th>Type</th><th>Requis</th><th>Rôle</th></tr></thead>
      <tbody>{lignes_params}</tbody>
    </table>
    {f"<p class='corps'>Corps de requête · <code>{corps_schema}</code></p>" if corps else ""}
    <table class="grid">
      <thead><tr><th>Code</th><th>Réponse</th><th>Type</th><th>Schéma</th></tr></thead>
      <tbody>{lignes_reps}</tbody>
    </table>
  </article>"""


def schemas_bloc():
    lignes = []
    for nom, sch in SPEC["components"]["schemas"].items():
        if "$ref" in sch:
            champs = f"réutilise <code>{ref_name(sch['$ref'])}</code>"
        elif "allOf" in sch:
            parties = [ref_name(x["$ref"]) if "$ref" in x else "propre" for x in sch["allOf"]]
            champs = " + ".join(parties)
        else:
            props = sch.get("properties", {})
            req = set(sch.get("required", []))
            champs = ", ".join(
                f"<code>{k}</code>{'*' if k in req else ''}: {schema_titre(v)}"
                for k, v in list(props.items())[:12])
            if len(props) > 12:
                champs += f" … ({len(props)} champs)"
        enum = sch.get("enum")
        detail = f"<div class='enum'>{' · '.join(enum)}</div>" if enum else ""
        lignes.append(f"<tr><td><code>{nom}</code></td><td>{champs}{detail}</td></tr>")
    return "".join(lignes)


def main():
    tags = [t["name"] for t in SPEC["tags"]]
    par_tag = {t: [] for t in tags}
    for chemin, item in SPEC["paths"].items():
        for m in METHODES:
            if m in item:
                op = item[m]
                for t in op.get("tags", []):
                    par_tag[t].append((chemin, m, op))

    n_ops = sum(len(v) for v in par_tag.values())
    sections = ""
    nav = ""
    for t in tags:
        ops = par_tag[t]
        if not ops:
            continue
        nav += f"<a href='#{t}'>{t} <span>{len(ops)}</span></a>"
        blocs = "".join(bloc_operation(c, m, o) for c, m, o in ops)
        sections += f"""<section id="{t}">
      <h2>{t}</h2>
      <p class="muted">{next((x['description'] for x in SPEC['tags'] if x['name']==t), '')}</p>
      {blocs}
    </section>"""

    servers = "".join(
        f"<tr><td><code>{s['url']}</code></td><td>{s.get('description','')}</td></tr>"
        for s in SPEC["servers"])
    codes = ", ".join(SPEC["components"]["schemas"]["Probleme"]["properties"]["code"]["enum"])

    html = f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Motema Store — contrat d'interface v{SPEC['info']['version']}</title>
<style>
@font-face{{font-family:"Archivo";src:url(data:font/woff2;base64,{b64('archivo.woff2')}) format("woff2");font-weight:100 900;font-display:swap}}
@font-face{{font-family:"Fraunces";src:url(data:font/woff2;base64,{b64('fraunces.woff2')}) format("woff2");font-weight:100 900;font-display:swap}}
:root{{--bg:#F5F7FA;--paper:#fff;--ink:#0A1020;--ink2:#33405A;--muted:#616D7B;--line:#E4E8F0;--line2:#CBD3E1;
--accent:#17368F;--ok:#116B52;--warn:#7D540F;--bad:#9E3023;--serif:"Fraunces",Georgia,serif;
--sans:"Archivo","Segoe UI",system-ui,sans-serif;--mono:ui-monospace,"DejaVu Sans Mono",monospace}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--bg);color:var(--ink);font-family:var(--sans);font-size:13.5px;line-height:1.55}}
a{{color:inherit}}
code{{font-family:var(--mono);font-size:12px;background:#EEF1F7;padding:1px 5px;border-radius:4px}}
.wrap{{display:grid;grid-template-columns:240px 1fr;gap:48px;max-width:1180px;margin:0 auto;padding:0 32px}}
header.top{{border-bottom:1px solid var(--line);background:var(--bg);padding:22px 0 18px;margin-bottom:36px}}
.top .wrap{{grid-template-columns:1fr}}
.brand{{display:flex;align-items:center;gap:12px;margin-bottom:18px}}
.glyph{{width:32px;height:32px;border-radius:8px;background:var(--ink);color:#fff;display:flex;
align-items:center;justify-content:center;font-family:var(--mono);font-size:13px}}
.brand b{{font-family:var(--serif);font-weight:500;font-size:16px}}
.brand span{{display:block;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted)}}
h1{{font-family:var(--serif);font-weight:400;font-size:38px;letter-spacing:-.02em;margin:0 0 8px}}
.lede{{color:var(--muted);max-width:70ch;margin:0 0 18px}}
.chips{{display:flex;gap:8px;flex-wrap:wrap}}
.chip{{font-size:11px;border:1px solid var(--line2);border-radius:6px;padding:4px 9px;color:var(--ink2)}}
nav{{position:sticky;top:24px;align-self:start;font-size:12.5px}}
nav a{{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--line);color:var(--ink2)}}
nav a:hover{{color:var(--ink)}}
nav span{{color:var(--muted);font-family:var(--mono);font-size:10.5px}}
main{{min-width:0;padding-bottom:80px}}
section{{margin:0 0 46px}}
h2{{font-family:var(--serif);font-weight:400;font-size:26px;margin:0 0 4px;letter-spacing:-.01em}}
h4{{font-size:14px;font-weight:600;margin:8px 0 4px}}
.muted{{color:var(--muted)}}
.op{{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:16px 18px;margin:14px 0}}
.op header{{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:2px}}
.method{{font-family:var(--mono);font-size:10.5px;letter-spacing:.06em;padding:3px 7px;border-radius:4px;
border:1px solid var(--line2);color:var(--ink2)}}
.method.lecture{{background:#E9EEF8;border-color:#C9D5EE;color:#17368F}}
.method.ecriture{{background:#E4F1EC;border-color:#BFDCD0;color:#116B52}}
.method.suppression{{background:#F6E3DF;border-color:#E3C2BA;color:#9E3023}}
.path{{font-size:13px;background:none;padding:0;font-weight:500}}
.auth{{margin-left:auto;font-size:10.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em}}
.desc{{color:var(--ink2);margin:6px 0 4px;max-width:88ch}}
.oid{{font-size:10.5px;color:var(--muted);margin:0 0 12px}}
.oid code{{background:none;padding:0;font-size:10.5px;color:var(--muted)}}
.corps{{font-size:11.5px;color:var(--muted);margin:0 0 8px}}
table.grid{{width:100%;border-collapse:collapse;font-size:12px;margin:0 0 10px}}
table.grid th{{text-align:left;font-weight:500;font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;
color:var(--muted);padding:6px 10px 6px 0;border-bottom:1px solid var(--line)}}
table.grid td{{padding:7px 10px 7px 0;border-bottom:1px solid var(--line);vertical-align:top}}
table.grid tr:last-child td{{border-bottom:0}}
table.grid td code{{background:none;padding:0}}
.servers{{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:8px}}
.servers td{{padding:8px 0;border-bottom:1px solid var(--line)}}
.note{{background:#EEF1F7;border-left:2px solid var(--line2);padding:12px 16px;font-size:12.5px;
color:var(--ink2);margin:18px 0}}
.enum{{font-family:var(--mono);font-size:10.5px;color:var(--muted);margin-top:4px}}
footer{{border-top:1px solid var(--line);margin-top:40px;padding:20px 0 60px;font-size:11.5px;color:var(--muted)}}
@media print{{nav{{display:none}}.wrap{{grid-template-columns:1fr}}.op{{break-inside:avoid}}}}
</style>
</head>
<body>
<header class="top"><div class="wrap">
  <div class="brand"><span class="glyph">MT</span><div><b>Motema Store</b>
    <span>Contrat d'interface</span></div></div>
  <h1>API Motema Store</h1>
  <p class="lede">Version {SPEC['info']['version']} · {n_ops} opérations · {len(SPEC['components']['schemas'])} schémas.
  Le contrat fait foi ; ce document en est la lecture humaine. Généré depuis <code>openapi.yaml</code>.</p>
  <div class="chips">
    <span class="chip">OpenAPI 3.1</span>
    <span class="chip">RFC 9457 pour les erreurs</span>
    <span class="chip">Pagination par curseur</span>
    <span class="chip">Deux jetons distincts</span>
  </div>
</div></header>

<div class="wrap">
  <nav>
    {nav}
    <a href="#erreurs">Erreurs <span>{len(SPEC['components']['schemas']['Probleme']['properties']['code']['enum'])}</span></a>
    <a href="#schemas">Schémas <span>{len(SPEC['components']['schemas'])}</span></a>
  </nav>

  <main>
    <section id="start">
      <h2>Commencer</h2>
      <p class="muted">Trois environnements. Recette et production ne partagent ni base, ni
      clés, ni stockage.</p>
      <table class="servers">{servers}</table>
      <div class="note">Deux jetons, jamais interchangeables : <code>utilisateur</code> pour
      l'application, <code>console</code> pour les deux consoles. Un jeton d'application
      n'ouvre aucune route d'administration, et l'inverse est vrai aussi.</div>
    </section>
    {sections}
    <section id="erreurs">
      <h2>Erreurs</h2>
      <p class="muted">Toutes les erreurs sont en <code>application/problem+json</code>, avec un
      code stable. Le champ <code>fields</code> ne sert qu'aux erreurs de validation.</p>
      <p class="enum">{codes}</p>
      <table class="grid">
        <thead><tr><th>Code HTTP</th><th>Quand</th></tr></thead>
        <tbody>
          <tr><td><code>400</code></td><td>Requête mal formée.</td></tr>
          <tr><td><code>401</code></td><td>Jeton absent, expiré ou révoqué.</td></tr>
          <tr><td><code>403</code></td><td>Rôle ou périmètre insuffisant.</td></tr>
          <tr><td><code>404</code></td><td>Ressource absente, ou hors périmètre de l'appelant.</td></tr>
          <tr><td><code>409</code></td><td>Conflit : paquet pris, version en conflit, transition interdite.</td></tr>
          <tr><td><code>410</code></td><td>Application ou version retirée du catalogue.</td></tr>
          <tr><td><code>413</code></td><td>Paquet au-delà de 2 Go.</td></tr>
          <tr><td><code>422</code></td><td>Donnée invalide, ou paquet refusé par les contrôles.</td></tr>
          <tr><td><code>429</code></td><td>Débit dépassé ; voir <code>Retry-After</code>.</td></tr>
          <tr><td><code>500</code></td><td>Erreur interne, avec <code>requestId</code>.</td></tr>
        </tbody>
      </table>
    </section>
    <section id="schemas">
      <h2>Schémas</h2>
      <p class="muted">Les champs marqués d'un astérisque sont obligatoires dans la requête.</p>
      <table class="grid"><tbody>{schemas_bloc()}</tbody></table>
    </section>
  </main>
</div>

<footer class="wrap"><p>Motema Technologies · décembre 2026 · document généré depuis
<code>openapi.yaml</code> — ne pas éditer à la main.</p></footer>
</body>
</html>"""
    (ICI / "index.html").write_text(html, encoding="utf8")
    print(ICI / "index.html", len(html) // 1024, "Ko", n_ops, "opérations")


if __name__ == "__main__":
    main()
