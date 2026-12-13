'use client';

import { useRouter } from 'next/navigation';
import { Etapes } from './etapes';
import { useState } from 'react';

async function envoyer(url: string, methode: string, corps?: unknown) {
  const r = await fetch(url, {
    method: methode,
    headers: corps ? { 'content-type': 'application/json' } : {},
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const texte = await r.text();
  let data: any = null;
  try { data = texte ? JSON.parse(texte) : null; } catch { data = null; }
  return { ok: r.ok, statut: r.status, data };
}

export function ActionMotif({ url, label, placeholder, corpsExtra, ton = 'out' }: {
  url: string; label: string; placeholder: string; corpsExtra?: Record<string, unknown>; ton?: string;
}) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function valider() {
    setEnCours(true); setErreur(null);
    const r = await envoyer(url, 'POST', { ...(corpsExtra ?? {}), motif });
    setEnCours(false);
    if (!r.ok) { setErreur(r.data?.detail ?? 'Action refusée.'); return; }
    setOuvert(false); setMotif('');
    router.refresh();
  }

  if (!ouvert) {
    return <button className={`btn sm ${ton}`} onClick={() => setOuvert(true)}>{label}</button>;
  }
  return (
    <div style={{ display: 'grid', gap: 8, minWidth: 260 }}>
      <textarea rows={2} value={motif} onChange={(e) => setMotif(e.target.value)}
        placeholder={placeholder} maxLength={500} />
      {erreur && <p className="erreur">{erreur}</p>}
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn sm" onClick={valider} disabled={enCours || motif.trim().length < 3}>
          {enCours ? 'Envoi…' : 'Confirmer'}
        </button>
        <button className="btn sm out" onClick={() => setOuvert(false)}>Annuler</button>
      </div>
    </div>
  );
}

export function Affectation({ soumissionId, equipe, actuel }: {
  soumissionId: string; equipe: Array<{ id: string; nom: string; role: string }>; actuel: string | null;
}) {
  const router = useRouter();
  const valideurs = equipe.filter((m) => ['TESTEUR', 'RESP_VALIDATION'].includes(m.role));
  const [choix, setChoix] = useState(actuel ?? valideurs[0]?.id ?? '');
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function affecter() {
    setEnCours(true); setErreur(null);
    const r = await envoyer(`/api/proxy/admin/submissions/${soumissionId}/assign`, 'PUT', { testeurId: choix });
    setEnCours(false);
    if (!r.ok) { setErreur(r.data?.detail ?? 'Affectation refusée.'); return; }
    router.refresh();
  }

  return (
    <div>
      {valideurs.length === 0 ? (
        <p className="aide">Aucun compte avec le rôle testeur ou responsable de validation.</p>
      ) : (
      <div style={{ display: 'flex', gap: 8 }}>
        <select value={choix} onChange={(e) => setChoix(e.target.value)}>
          {valideurs.map((m) => <option key={m.id} value={m.id}>{m.nom} · {m.role}</option>)}
        </select>
        <button className="btn sm out" onClick={affecter} disabled={enCours || !choix}>
          {enCours ? '…' : 'Affecter'}
        </button>
      </div>
      )}
      {erreur && <p className="erreur">{erreur}</p>}
    </div>
  );
}

export function FormulaireDecision({ soumissionId }: { soumissionId: string }) {
  const router = useRouter();
  const [resultat, setResultat] = useState<'APPROUVER' | 'CORRECTION' | 'REJETER'>('APPROUVER');
  const [motif, setMotif] = useState('CONFORME');
  const [commentaire, setCommentaire] = useState('');
  const [planifiee, setPlanifiee] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function decider(e: React.FormEvent) {
    e.preventDefault();
    setEnCours(true); setErreur(null);
    const r = await envoyer(`/api/proxy/admin/submissions/${soumissionId}/decision`, 'POST', {
      resultat, motifCode: motif, commentaire,
      ...(planifiee ? { publicationPlanifiee: new Date(planifiee).toISOString() } : {}),
    });
    setEnCours(false);
    if (!r.ok) { setErreur(r.data?.detail ?? 'Décision refusée.'); return; }
    router.push('/file');
    router.refresh();
  }

  return (
    <form onSubmit={decider}>
      <Etapes etapes={['Issue', 'Motif et commentaire', 'Enregistrement']}
        courante={commentaire.trim().length < 10 ? 1 : 2} compact />
      {[
        ['APPROUVER', 'Approuver', 'publication immédiate ou planifiée'],
        ['CORRECTION', 'Correction demandée', 'l’éditeur reprend et re-soumet'],
        ['REJETER', 'Rejeter', 'fin de la soumission'],
      ].map(([valeur, titre, sous]) => (
        <label key={valeur} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
          <input type="radio" name="resultat" checked={resultat === valeur}
            onChange={() => { setResultat(valeur as any); setMotif(valeur === 'APPROUVER' ? 'CONFORME' : 'ANOMALIE_FONCTIONNELLE'); }}
            style={{ width: 15, height: 15, marginTop: 3 }} />
          <span style={{ textTransform: 'none', letterSpacing: 0, fontSize: 13, color: 'var(--ink)' }}>
            <b>{titre}</b><br /><span className="sub">{sous}</span>
          </span>
        </label>
      ))}

      <label style={{ display: 'block', marginTop: 12 }}>
        <span>Motif</span>
        <select value={motif} onChange={(e) => setMotif(e.target.value)}>
          <option value="CONFORME">Conforme</option>
          <option value="ANOMALIE_FONCTIONNELLE">Anomalie fonctionnelle</option>
          <option value="SECURITE">Sécurité</option>
          <option value="INFORMATIONS_INEXACTES">Informations inexactes</option>
          <option value="CONTENU">Contenu</option>
          <option value="DROITS">Droits</option>
        </select>
      </label>

      <label style={{ display: 'block', marginTop: 10 }}>
        <span>Commentaire rendu à l’éditeur · 10 caractères minimum</span>
        <textarea rows={4} value={commentaire} onChange={(e) => setCommentaire(e.target.value)}
          placeholder="Ce qui a été vérifié, ce qui manque, ce qui est attendu." />
      </label>

      {resultat === 'APPROUVER' && (
        <label style={{ display: 'block', marginTop: 10 }}>
          <span>Publication planifiée · facultatif</span>
          <input type="datetime-local" value={planifiee} onChange={(e) => setPlanifiee(e.target.value)} />
          <div className="aide">Vide : publication immédiate. Sinon, une boucle publie à l’heure dite.</div>
        </label>
      )}

      {erreur && <p className="erreur">{erreur}</p>}
      <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
        <button className="btn" type="submit" disabled={enCours || commentaire.trim().length < 10}>
          {enCours ? 'Enregistrement…' : 'Enregistrer la décision'}
        </button>
      </div>
      <p className="aide" style={{ marginTop: 8 }}>La décision est définitive et journalisée.</p>
    </form>
  );
}

export function FormulaireNoeud() {
  const router = useRouter();
  const [type, setType] = useState('CATEGORIE');
  const [libelle, setLibelle] = useState('');
  const [rubrique, setRubrique] = useState('APPLICATION');
  const [erreur, setErreur] = useState<string | null>(null);

  async function creer(e: React.FormEvent) {
    e.preventDefault();
    const r = await envoyer('/api/proxy/admin/catalog', 'POST', {
      type, libelle, ...(type === 'CATEGORIE' ? { rubrique } : {}),
    });
    if (!r.ok) { setErreur(r.data?.detail ?? 'Création refusée.'); return; }
    setLibelle(''); setErreur(null);
    router.refresh();
  }

  return (
    <form onSubmit={creer} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
      <label style={{ minWidth: 150 }}><span>Type</span>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="CATEGORIE">Catégorie</option>
          <option value="SECTEUR">Secteur</option>
          <option value="SELECTION">Sélection</option>
        </select></label>
      <label style={{ flex: 1, minWidth: 200 }}><span>Libellé</span>
        <input value={libelle} onChange={(e) => setLibelle(e.target.value)} required maxLength={80} placeholder="Commerce de détail" /></label>
      {type === 'CATEGORIE' && (
        <label style={{ minWidth: 150 }}><span>Rubrique</span>
          <select value={rubrique} onChange={(e) => setRubrique(e.target.value)}>
            <option value="APPLICATION">Application</option>
            <option value="JEU">Jeu</option>
          </select></label>
      )}
      <button className="btn sm" type="submit">Créer</button>
      {erreur && <p className="erreur" style={{ width: '100%' }}>{erreur}</p>}
    </form>
  );
}
