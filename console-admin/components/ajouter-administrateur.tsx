'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function AjouterAdministrateur() {
  const router = useRouter();
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [role, setRole] = useState<'ADMIN' | 'SUPER_ADMIN'>('ADMIN');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur(''); setMessage(''); setEnCours(true);
    const r = await fetch('/api/proxy/admin/team', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ nom, email, motDePasse, role }),
    });
    const d = await r.json().catch(() => ({}));
    setEnCours(false);
    if (!r.ok) { setErreur(d?.detail ?? d?.title ?? 'Création refusée.'); return; }
    setMessage(`${d.nom} a été ajouté comme ${d.role === 'SUPER_ADMIN' ? 'super administrateur' : 'administrateur'}.`);
    setNom(''); setEmail(''); setMotDePasse(''); setRole('ADMIN');
    router.refresh();
  }

  return (
    <form className="form" onSubmit={envoyer}>
      <label><span>Nom affiché</span>
        <input value={nom} onChange={(e) => setNom(e.target.value)} required minLength={2} maxLength={100} />
      </label>
      <label><span>Courriel</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </label>
      <label><span>Mot de passe temporaire · 10 caractères minimum</span>
        <input type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required minLength={10}
          autoComplete="new-password" />
      </label>
      <label><span>Rôle</span>
        <select value={role} onChange={(e) => setRole(e.target.value as any)}>
          <option value="ADMIN">Administrateur</option>
          <option value="SUPER_ADMIN">Super administrateur</option>
        </select>
      </label>
      {erreur && <p className="erreur full">{erreur}</p>}
      {message && <p className="sub full" style={{ color: 'var(--ok)' }}>{message}</p>}
      <div className="full" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button className="btn" type="submit" disabled={enCours}>{enCours ? 'Création…' : 'Ajouter l’administrateur'}</button>
        <span className="aide">Le nouveau compte peut se connecter immédiatement à la console admin.</span>
      </div>
    </form>
  );
}
