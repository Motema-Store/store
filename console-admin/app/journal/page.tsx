import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';

export const dynamic = 'force-dynamic';

export default async function Journal() {
  const p = await profil();
  if (!p) redirect('/login');
  const r = await apiServeur<any>('/admin/audit?limit=120');
  const lignes = r.data?.data ?? [];

  return (
    <Coquille compte={p} actif="journal">
      <div className="head">
        <div><h1>Journal d’audit</h1><p>Ajout seul · {lignes.length} entrées</p></div>
      </div>

      <section className="panel">
        {lignes.length === 0 ? <div className="vide">Journal vide.</div> : (
          <table>
            <thead><tr><th>Heure</th><th>Acteur</th><th>Action</th><th>Cible</th><th>Transition</th></tr></thead>
            <tbody>{lignes.map((e: any) => {
              const avant = e.avant && Object.keys(e.avant).length ? JSON.stringify(e.avant).slice(0, 40) : '—';
              const apres = e.apres && Object.keys(e.apres).length ? JSON.stringify(e.apres).slice(0, 40) : '—';
              return (
                <tr key={e.id}>
                  <td className="mono sub">{dateCourte(e.horodatage)}</td>
                  <td>{e.acteur?.nom ?? 'Système'}<div className="sub">{e.acteur?.type === 'SYSTEME' ? 'système' : 'console'}</div></td>
                  <td><b className="mono" style={{ fontSize: 11.5 }}>{e.action}</b></td>
                  <td className="mono sub">{e.cible ?? '—'}</td>
                  <td className="sub mono" style={{ fontSize: 10.5 }}>{avant} → {apres}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </section>
      <p className="aide">Aucune route n’expose de mise à jour ni de suppression sur ce journal.</p>
    </Coquille>
  );
}
