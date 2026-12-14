'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function Connexion() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setEnCours(true);
    setErreur(null);
    const r = await fetch('/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, motDePasse }),
    });
    const data = await r.json().catch(() => ({}));
    setEnCours(false);
    if (!r.ok) {
      setErreur(data?.detail ?? data?.title ?? 'Connexion refusée.');
      return;
    }
    router.push('/');
    router.refresh();
  }

  return (
    <div className="connexion">
      <div className="carte-connexion">
        <div className="brand">
          <span className="glyph">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinejoin="round"><path d="M12 20.2 4.9 13a4.6 4.6 0 1 1 7.1-5.8 4.6 4.6 0 1 1 7.1 5.8Z" /></svg>
          </span>
          <div><b>Motema</b><span>Console développeur</span></div>
        </div>
        <h1>Publier vos applications</h1>
        <p className="lede">Connectez-vous avec le compte de votre éditeur.
          Les soumissions se font ensuite en quatre étapes.</p>
        <form onSubmit={envoyer}>
          <label>
            <span>Courriel</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              autoComplete="username" placeholder="vous@exemple.cd" required />
          </label>
          <label>
            <span>Mot de passe</span>
            <input type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)}
              autoComplete="current-password" required minLength={8} />
          </label>
          {erreur && <p className="erreur">{erreur}</p>}
          <button className="btn" type="submit" disabled={enCours}>
            {enCours ? 'Connexion…' : <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg> Se connecter</>}
          </button>
        </form>
        <p className="pied">Compte de démonstration : dev@motema.cd · Motema#2026</p>
      </div>
    </div>
  );
}
