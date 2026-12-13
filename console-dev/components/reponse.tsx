'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function Reponse({ soumissionId, desactive }: { soumissionId: string; desactive: boolean }) {
  const router = useRouter();
  const [corps, setCorps] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  if (desactive) return <p className="aide">La soumission est close : aucune réponse n’est possible.</p>;

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setEnCours(true); setErreur(null);
    const r = await fetch(`/api/proxy/dev/submissions/${soumissionId}/messages`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ corps }),
    });
    const data = await r.json().catch(() => ({}));
    setEnCours(false);
    if (!r.ok) { setErreur(data?.detail ?? 'Envoi refusé.'); return; }
    setCorps('');
    router.refresh();
  }

  return (
    <form onSubmit={envoyer} style={{ marginTop: 14 }}>
      <textarea rows={3} value={corps} onChange={(e) => setCorps(e.target.value)}
        placeholder="Répondre au validateur…" maxLength={2000} required />
      {erreur && <p className="erreur">{erreur}</p>}
      <div style={{ marginTop: 10 }}>
        <button className="btn sm" disabled={enCours || !corps.trim()}>{enCours ? 'Envoi…' : 'Envoyer la réponse'}</button>
      </div>
    </form>
  );
}
