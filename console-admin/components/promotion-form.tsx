'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

type App = { id: string; nom: string; slug: string; rang: number | null; jusqua: string | null; avis: number };

export function PromotionForm({ app }: { app: App }) {
  const router = useRouter();
  const [rang, setRang] = useState(app.rang === null ? '' : String(app.rang));
  const [date, setDate] = useState(
    app.jusqua ? new Date(app.jusqua).toISOString().slice(0, 16) : '',
  );
  const [etat, setEtat] = useState<'idle' | 'envoi' | 'ok' | 'erreur'>('idle');
  const [message, setMessage] = useState('');

  async function enregistrer() {
    setEtat('envoi'); setMessage('');
    const r = await fetch(`/api/proxy/admin/apps/${app.id}/promotion`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        rang: rang === '' ? null : Number(rang),
        jusqua: date === '' ? null : new Date(date).toISOString(),
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setEtat('erreur'); setMessage(j?.detail ?? 'Enregistrement refusé.'); return; }
    setEtat('ok'); setMessage('Enregistré.');
    router.refresh();
  }

  return (
    <div className="promo-app">
      <div>
        <b>{app.nom}</b>
        <span className="mono">{app.slug}</span>
        {app.rang !== null && <span className="tag ok">rang {app.rang}</span>}
      </div>
      <label>
        <span>Rang · 1 à 10</span>
        <input type="number" min={1} max={10} value={rang}
          onChange={(e) => setRang(e.target.value)} placeholder="—" />
      </label>
      <label>
        <span>Jusqu’au</span>
        <input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      <div className="promo-action">
        <button className="btn sm" type="button" onClick={enregistrer} disabled={etat === 'envoi'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
          {etat === 'envoi' ? 'Enregistrement…' : 'Enregistrer'}
        </button>
        {message && <span className={etat === 'erreur' ? 'erreur' : 'sub'}>{message}</span>}
      </div>
    </div>
  );
}
