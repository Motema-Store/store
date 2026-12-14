'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function BoutonMasquer({ id, masque }: { id: string; masque: boolean }) {
  const router = useRouter();
  const [envoi, setEnvoi] = useState(false);
  async function basculer() {
    setEnvoi(true);
    await fetch(`/api/proxy/admin/avis/${id}/masquer`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ masque: !masque }),
    });
    setEnvoi(false);
    router.refresh();
  }
  return (
    <button className={`btn sm ${masque ? 'out' : 'danger'}`} type="button" onClick={basculer} disabled={envoi}>
      {masque ? 'Rétablir' : 'Masquer'}
    </button>
  );
}
