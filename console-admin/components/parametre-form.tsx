'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function ParametreForm({ type }: { type: 'categorie' | 'secteur' }) {
  const router = useRouter();
  const [libelle, setLibelle] = useState('');
  const [rubrique, setRubrique] = useState<'APPLICATION' | 'JEU'>('APPLICATION');
  const [etat, setEtat] = useState<'idle' | 'envoi' | 'ok' | 'erreur'>('idle');
  const [message, setMessage] = useState('');

  async function ajouter() {
    if (libelle.trim().length < 2) return;
    setEtat('envoi'); setMessage('');
    const url = type === 'categorie' ? '/api/proxy/admin/categories' : '/api/proxy/admin/sectors';
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(type === 'categorie' ? { libelle, rubrique } : { libelle }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setEtat('erreur'); setMessage(j?.detail ?? 'Ajout refusé.'); return; }
    setLibelle(''); setEtat('ok'); setMessage('Ajouté.');
    router.refresh();
  }

  return (
    <div className="param-form">
      <label>
        <span>Libellé</span>
        <input value={libelle} onChange={(e) => setLibelle(e.target.value)}
          placeholder={type === 'categorie' ? 'Nouvelle catégorie' : 'Nouveau secteur'} />
      </label>
      {type === 'categorie' && (
        <label>
          <span>Rubrique</span>
          <select value={rubrique} onChange={(e) => setRubrique(e.target.value as any)}>
            <option value="APPLICATION">Application</option>
            <option value="JEU">Jeu</option>
          </select>
        </label>
      )}
      <button className="btn" type="button" onClick={ajouter} disabled={etat === 'envoi'}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        {etat === 'envoi' ? 'Ajout…' : 'Ajouter'}
      </button>
      {message && <span className={etat === 'erreur' ? 'erreur' : 'sub'}>{message}</span>}
    </div>
  );
}
