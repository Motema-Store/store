'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Actions d'un nœud de catalogue : modifier (libellé, ordre) ou supprimer. */
export function ActionsNoeud({ id, type, libelle, ordre }: {
  id: string; type: string; libelle: string; ordre: number;
}) {
  const router = useRouter();
  const base = type === 'CATEGORIE' ? 'categories' : type === 'SECTEUR' ? 'sectors' : null;
  const [edition, setEdition] = useState(false);
  const [nom, setNom] = useState(libelle);
  const [ordreVal, setOrdreVal] = useState(String(ordre));
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  if (!base) return <span className="sub">—</span>;

  async function enregistrer() {
    setEnCours(true); setErreur(null);
    const r = await fetch(`/api/proxy/admin/${base}/${id}`, {
      method: 'PATCH', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ libelle: nom.trim(), ordre: Number(ordreVal) }),
    });
    setEnCours(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setErreur(j?.detail ?? 'Modification refusée.');
      return;
    }
    setEdition(false);
    router.refresh();
  }

  async function supprimer() {
    if (!confirm(`Supprimer « ${libelle} » ?`)) return;
    setEnCours(true); setErreur(null);
    const r = await fetch(`/api/proxy/admin/${base}/${id}`, { method: 'DELETE' });
    setEnCours(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setErreur(j?.detail ?? 'Suppression refusée : des applications utilisent ce nœud.');
      return;
    }
    router.refresh();
  }

  if (edition) {
    return (
      <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', justifyContent: 'flex-end' }}>
        <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={60}
          style={{ width: 160 }} aria-label="Libellé" />
        <input type="number" min={0} max={9999} value={ordreVal}
          onChange={(e) => setOrdreVal(e.target.value)} style={{ width: 64 }} aria-label="Ordre" />
        <button className="btn sm" onClick={enregistrer} disabled={enCours || nom.trim().length < 2}>
          {enCours ? '…' : 'Enregistrer'}
        </button>
        <button className="btn sm out" onClick={() => { setEdition(false); setErreur(null); }}>Annuler</button>
        {erreur && <span className="erreur">{erreur}</span>}
      </span>
    );
  }

  return (
    <span style={{ display: 'inline-flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' }}>
      {erreur && <span className="erreur">{erreur}</span>}
      <button className="btn sm out" onClick={() => setEdition(true)}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16v4Z" /></svg>
        Modifier
      </button>
      <button className="btn sm danger" onClick={supprimer} disabled={enCours}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></svg>
        Supprimer
      </button>
    </span>
  );
}
