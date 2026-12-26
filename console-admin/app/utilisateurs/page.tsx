import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, profil, tonStatut } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { Avatar } from '@/components/identite';
import { ActionMotif } from '@/components/actions';

export const dynamic = 'force-dynamic';

export default async function Utilisateurs({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const p = await profil();
  if (!p) redirect('/login');
  const { q } = await searchParams;
  const r = await apiServeur<any>(`/admin/users${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  const lignes = r.data?.data ?? [];

  return (
    <Coquille compte={p} actif="utilisateurs">
      <div className="head">
        <div><h1>Utilisateurs</h1><p>{lignes.length} compte{lignes.length > 1 ? 's' : ''} affiché{lignes.length > 1 ? 's' : ''}</p></div>
        <form className="actions" action="/utilisateurs">
          <input name="q" defaultValue={q ?? ''} placeholder="Numéro ou nom" style={{ width: 240 }} />
          <button className="btn sm out" type="submit">Rechercher</button>
        </form>
      </div>

      <section className="panel">
        {lignes.length === 0 ? <div className="vide">Aucun compte.</div> : (
          <table>
            <thead><tr><th>Téléphone</th><th>Nom</th><th>Statut</th><th className="r col-opt2">Appareils</th>
              <th className="r col-opt">Téléchargements</th><th className="col-opt2">Inscrit</th><th></th></tr></thead>
            <tbody>{lignes.map((u: any) => (
              <tr key={u.id}>
                <td className="mono">{u.telephone}</td>
                <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar nom={u.nom ?? u.telephone ?? '?'} />{u.nom ?? <span className="sub">—</span>}</span></td>
                <td><span className={`st ${tonStatut(u.statut)}`}><i />{libelleStatut(u.statut)}</span></td>
                <td className="r mono col-opt2">{u.appareils}</td>
                <td className="r mono col-opt">{u.telechargements}</td>
                <td className="sub col-opt2">{dateCourte(u.creeLe)}</td>
                <td className="r">
                  {u.statut === 'ACTIF' ? (
                    <ActionMotif url={`/api/proxy/admin/users/${u.id}/suspend`} label="Suspendre"
                      placeholder="Motif de la suspension." corpsExtra={{ suspendu: true }} ton="danger" />
                  ) : (
                    <ActionMotif url={`/api/proxy/admin/users/${u.id}/suspend`} label="Réactiver"
                      placeholder="Motif de la réactivation." corpsExtra={{ suspendu: false }} />
                  )}
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </Coquille>
  );
}
