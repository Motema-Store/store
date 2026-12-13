'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Etapes } from './etapes';

type Version = { id: string; versionNom: string; versionCode: number; statut: string };

function taille(octets: number) {
  if (!octets) return '—';
  if (octets < 1048576) return `${Math.max(1, Math.round(octets / 1024))} Ko`;
  return `${(octets / 1048576).toFixed(1)} Mo`;
}

function hex(buf: ArrayBuffer) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function AssistantVersion({
  app, versionInitiale,
}: { app: { id: string; nom: string; packageName: string; versions: Version[] }; versionInitiale?: Version }) {
  const router = useRouter();
  const suivantCode = useMemo(
    () => Math.max(0, ...app.versions.map((v) => v.versionCode)) + 1,
    [app.versions],
  );

  const [etape, setEtape] = useState(versionInitiale ? 2 : 1);
  const [versionNom, setVersionNom] = useState(versionInitiale?.versionNom ?? '1.0.0');
  const [versionCode, setVersionCode] = useState(versionInitiale?.versionCode ?? suivantCode);
  const [minSdk, setMinSdk] = useState(26);
  const [notes, setNotes] = useState('');
  const [versionId, setVersionId] = useState<string | null>(versionInitiale?.id ?? null);

  const [fichier, setFichier] = useState<File | null>(null);
  const [sha, setSha] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState<{ etat: 'attente' | 'envoi' | 'verification' | 'pret'; info?: any }>({ etat: 'attente' });
  const [empreinte, setEmpreinte] = useState<string | null>(null);

  const [points, setPoints] = useState('');
  const [politique, setPolitique] = useState('');
  const [declaration, setDeclaration] = useState(false);

  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function creerVersion(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null); setEnCours(true);
    const r = await fetch(`/api/proxy/dev/apps/${app.id}/versions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ versionName: versionNom, versionCode: Number(versionCode), minSdk: Number(minSdk), notes: notes || undefined }),
    });
    const data = await r.json().catch(() => ({}));
    setEnCours(false);
    if (!r.ok) { setErreur(data?.detail ?? data?.title ?? 'Version refusée.'); return; }
    setVersionId(data.id);
    setEtape(2);
  }

  async function choisirFichier(f: File) {
    setFichier(f); setErreur(null); setSha(null); setEnvoi({ etat: 'envoi' });
    try {
      const empreinteFichier = hex(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()));
      setSha(empreinteFichier);
      const r = await fetch(`/api/proxy/dev/versions/${versionId}/upload-url`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sha256: empreinteFichier, tailleOctets: f.size, contentType: 'application/vnd.android.package-archive' }),
      });
      const url = await r.json();
      if (!r.ok) throw new Error(url?.detail ?? 'URL de téléversement refusée.');

      const depot = await fetch(url.url, {
        method: 'PUT',
        headers: { 'content-type': 'application/vnd.android.package-archive' },
        body: f,
      });
      if (!depot.ok) throw new Error('Le dépôt du fichier a échoué.');

      setEnvoi({ etat: 'verification' });
      const fin = await fetch(`/api/proxy/dev/versions/${versionId}/upload-complete`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ uploadId: url.uploadId }),
      });
      const artefact = await fin.json();
      if (!fin.ok) throw new Error(artefact?.detail ?? 'Empreinte refusée.');

      setEnvoi({ etat: 'pret', info: artefact });
      setEtape(3);
    } catch (err: any) {
      setEnvoi({ etat: 'attente' });
      setErreur(err?.message ?? 'Le téléversement a échoué.');
    }
  }

  async function validerConformite(e: React.FormEvent) {
    e.preventDefault();
    setErreur(null); setEnCours(true);
    if (politique) {
      await fetch(`/api/proxy/dev/apps/${app.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ politiqueConfidentialite: politique }),
      });
    }
    setEnCours(false);
    setEtape(4);
  }

  async function soumettre() {
    setErreur(null); setEnCours(true);
    const liste = points.split('\n').map((p) => p.trim()).filter(Boolean).slice(0, 5);
    const r = await fetch(`/api/proxy/dev/versions/${versionId}/submit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ declarationDroits: true, pointsDeTest: liste }),
    });
    const data = await r.json().catch(() => ({}));
    setEnCours(false);
    if (!r.ok) { setErreur(data?.detail ?? data?.title ?? 'Soumission refusée.'); return; }
    router.push(`/submissions/${data.id}`);
    router.refresh();
  }

  return (
    <div>
      <Etapes etapes={['Informations', 'Paquet', 'Conformité', 'Soumission']} courante={etape - 1} />

      {erreur && <div className="alert bad" style={{ marginBottom: 18 }}>{erreur}</div>}

      {etape === 1 && (
        <form className="form" onSubmit={creerVersion}>
          <label><span>Nom de version</span>
            <input value={versionNom} onChange={(e) => setVersionNom(e.target.value)} required maxLength={20} />
            <div className="aide">2.5.0, par exemple. Visible par les utilisateurs.</div></label>
          <label><span>Code de version</span>
            <input type="number" className="mono" value={versionCode} onChange={(e) => setVersionCode(Number(e.target.value))} required min={1} />
            <div className="aide">Doit dépasser {suivantCode - 1}. Android refuse un code déjà utilisé.</div></label>
          <label><span>Android minimum · API</span>
            <input type="number" className="mono" value={minSdk} onChange={(e) => setMinSdk(Number(e.target.value))} required min={26} />
            <div className="aide">26 = Android 8.0, la cible de la première version.</div></label>
          <label><span>Notes de version</span>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="Correction du calcul de TVA." /></label>
          <div className="full" style={{ display: 'flex', gap: 10 }}>
            <button className="btn" type="submit" disabled={enCours}>{enCours ? 'Création…' : 'Continuer'}</button>
          </div>
        </form>
      )}

      {etape === 2 && (
        <div>
          <div className="depot">
            <b>Déposez le paquet APK ou AAB</b>
            <span>2 Go maximum. L’empreinte est calculée dans votre navigateur, puis vérifiée par le serveur.</span>
            <div style={{ marginTop: 14 }}>
              <label className="btn sm" style={{ display: 'inline-flex', cursor: 'pointer' }}>
                {fichier ? 'Choisir un autre fichier' : 'Choisir le fichier'}
                <input type="file" accept=".apk,.aab" onChange={(e) => e.target.files?.[0] && choisirFichier(e.target.files[0])} />
              </label>
            </div>
          </div>

          {fichier && (
            <div className="controles">
              <div className="controle"><span>{fichier.name}</span><b>{taille(fichier.size)}</b></div>
              <div className={`controle ${sha ? 'ok' : ''}`}><span>Empreinte SHA-256 calculée</span><b>{sha ? sha.slice(0, 16) + '…' : 'en cours'}</b></div>
              <div className={`controle ${envoi.etat === 'pret' ? 'ok' : ''}`}>
                <span>Dépôt sur le stockage</span>
                <b>{envoi.etat === 'envoi' ? 'en cours' : envoi.etat === 'verification' ? 'vérification' : envoi.etat === 'pret' ? 'reçu' : 'en attente'}</b></div>
              <div className={`controle ${envoi.etat === 'pret' ? 'ok' : ''}`}>
                <span>Contrôle serveur de l’empreinte</span>
                <b>{envoi.etat === 'pret' ? 'conforme' : '—'}</b></div>
            </div>
          )}
        </div>
      )}

      {etape === 3 && (
        <form className="form" onSubmit={validerConformite}>
          <label className="full"><span>Points à vérifier par le validateur · cinq au maximum, un par ligne</span>
            <textarea rows={5} value={points} onChange={(e) => setPoints(e.target.value)}
              placeholder={`créer une facture
imprimer un reçu
mode hors connexion`} />
            <div className="aide">Le validateur contrôle ces cinq points pendant le test. Soyez précis.</div></label>
          <label className="full"><span>Politique de confidentialité · adresse publique</span>
            <input type="url" value={politique} onChange={(e) => setPolitique(e.target.value)} placeholder="https://exemple.cd/confidentialite" />
            <div className="aide">Obligatoire pour une application qui collecte des données.</div></label>
          <label className="full" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 12.5, color: 'var(--ink2)' }}>
            <input type="checkbox" checked={declaration} onChange={(e) => setDeclaration(e.target.checked)} style={{ width: 16, height: 16, marginTop: 2 }} />
            <span style={{ textTransform: 'none', letterSpacing: 0, fontSize: 12.5, color: 'var(--ink2)' }}>
              Je déclare détenir les droits sur ce paquet et fournir des informations exactes.
            </span>
          </label>
          <div className="full" style={{ display: 'flex', gap: 10 }}>
            <button className="btn" type="submit" disabled={!declaration || enCours}>Continuer</button>
            <button className="btn out" type="button" onClick={() => setEtape(2)}>Retour</button>
          </div>
        </form>
      )}

      {etape === 4 && (
        <div>
          <table>
            <tbody>
              <tr><td className="sub">Application</td><td>{app.nom} · <span className="mono">{app.packageName}</span></td></tr>
              <tr><td className="sub">Version</td><td className="mono">{versionNom} · code {versionCode}</td></tr>
              <tr><td className="sub">Android minimum</td><td className="mono">{minSdk}</td></tr>
              <tr><td className="sub">Paquet</td><td className="mono">{fichier?.name} · {taille(fichier?.size ?? 0)}</td></tr>
              <tr><td className="sub">Empreinte</td><td className="mono">{sha?.slice(0, 24)}…</td></tr>
              <tr><td className="sub">Points de test</td><td>{points.split('\n').filter(Boolean).length || 0}</td></tr>
            </tbody>
          </table>
          <p className="aide" style={{ marginTop: 14 }}>
            Après l’envoi, la version ne se modifie plus. Une correction passera par une nouvelle version.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
            <button className="btn" onClick={soumettre} disabled={enCours}>{enCours ? 'Envoi…' : 'Soumettre à validation'}</button>
            <button className="btn out" onClick={() => setEtape(3)}>Retour</button>
          </div>
        </div>
      )}
    </div>
  );
}
