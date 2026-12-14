'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type Item = {
  id: string; libelle: string; rubrique?: string | null;
  actif?: boolean; ordre: number; nombreApplications: number;
};

export function ParametreTable({ type, items }: { type: 'categorie' | 'secteur'; items: Item[] }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Libellé</th>
          {type === 'categorie' ? <th>Rubrique</th> : <th>État</th>}
          <th className="r">Ordre</th><th className="r">Applications</th><th></th>
        </tr>
      </thead>
      <tbody>
        {items.map((i) => <Ligne key={i.id} type={type} item={i} />)}
      </tbody>
    </table>
  );
}

function Ligne({ type, item }: { type: 'categorie' | 'secteur'; item: Item }) {
  const router = useRouter();
  const [libelle, setLibelle] = useState(item.libelle);
  const [rubrique, setRubrique] = useState(item.rubrique ?? 'APPLICATION');
  const [actif, setActif] = useState(item.actif ?? true);
  const [ordre, setOrdre] = useState(String(item.ordre));
  const [etat, setEtat] = useState<'idle' | 'envoi' | 'ok' | 'erreur'>('idle');
  const [message, setMessage] = useState('');

  const base = type === 'categorie' ? 'categories' : 'sectors';

  async function enregistrer() {
    setEtat('envoi'); setMessage('');
    const corps = type === 'categorie'
      ? { libelle, rubrique, ordre: Number(ordre) || 0 }
      : { libelle, actif, ordre: Number(ordre) || 0 };
    const r = await fetch(`/api/proxy/admin/${base}/${item.id}`, {
      method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setEtat('erreur'); setMessage(j?.detail ?? 'Refusé.'); return; }
    setEtat('ok'); setMessage('Enregistré.'); router.refresh();
  }

  async function supprimer() {
    if (!confirm(`Supprimer « ${item.libelle} » ?`)) return;
    const r = await fetch(`/api/proxy/admin/${base}/${item.id}`, { method: 'DELETE' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setEtat('erreur'); setMessage(j?.detail ?? 'Suppression refusée.'); return; }
    router.refresh();
  }

  return (
    <tr>
      <td><input value={libelle} onChange={(e) => setLibelle(e.target.value)} aria-label="Libellé" /></td>
      <td>
        {type === 'categorie' ? (
          <select value={rubrique} onChange={(e) => setRubrique(e.target.value)} aria-label="Rubrique">
            <option value="APPLICATION">Application</option>
            <option value="JEU">Jeu</option>
          </select>
        ) : (
          <select value={actif ? '1' : '0'} onChange={(e) => setActif(e.target.value === '1')} aria-label="État">
            <option value="1">Actif</option>
            <option value="0">Inactif</option>
          </select>
        )}
      </td>
      <td className="r"><input className="ordre" type="number" min={0} max={9999} value={ordre}
        onChange={(e) => setOrdre(e.target.value)} aria-label="Ordre" /></td>
      <td className="r mono">{item.nombreApplications}</td>
      <td className="r">
        <span className="param-actions">
          <button className="icon-btn" type="button" onClick={enregistrer} disabled={etat === 'envoi'}
            title="Enregistrer" aria-label="Enregistrer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
          </button>
          <button className="icon-btn danger" type="button" onClick={supprimer}
            title="Supprimer" aria-label="Supprimer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>
          </button>
        </span>
        {message && <div className={etat === 'erreur' ? 'erreur' : 'sub'} style={{ marginTop: 4 }}>{message}</div>}
      </td>
    </tr>
  );
}
