import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, profil, tonStatut } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { ActionMotif } from '@/components/actions';
import { AppNom } from '@/components/identite';

export const dynamic = 'force-dynamic';

export default async function Signalements() {
  const p = await profil();
  if (!p) redirect('/login');
  const r = await apiServeur<any>('/admin/reports');
  const lignes = r.data?.data ?? [];
  const ouverts = lignes.filter((x: any) => x.statut === 'OUVERT').length;

  return (
    <Coquille compte={p} actif="signalements">
      <div className="head">
        <div><h1>Signalements</h1><p>{ouverts} ouvert{ouverts > 1 ? 's' : ''} sur {lignes.length}</p></div>
      </div>

      <div className="alert warn" style={{ background: 'var(--tint)', color: 'var(--ink2)' }}>
        <div><b style={{ color: 'var(--ink)' }}>Une décision vaut pour le groupe</b>
          Les signalements de même motif sur la même application sont traités ensemble.
          L’auteur reçoit le statut, jamais l’identité du modérateur.</div>
      </div>

      <section className="panel">
        {lignes.length === 0 ? <div className="vide">Aucun signalement.</div> : (
          <table>
            <thead><tr><th>Motif</th><th>Application</th><th className="col-opt2">Groupe</th><th className="col-opt">Gravité</th><th>État</th><th className="col-opt2">Reçu</th><th></th></tr></thead>
            <tbody>{lignes.map((x: any) => (
              <tr key={x.id}>
                <td><b>{x.motif}</b><div className="sub">{x.message ?? ''}</div></td>
                <td><AppNom nom={x.applicationNom} icone={x.applicationIcone} /></td>
                <td className="mono col-opt2">{x.groupe}</td>
                <td className="sub col-opt">{x.gravite}</td>
                <td><span className={`st ${tonStatut(x.statut)}`}><i />{libelleStatut(x.statut)}</span></td>
                <td className="sub col-opt2">{dateCourte(x.creeLe)}</td>
                <td className="r">
                  {x.statut === 'OUVERT' ? (
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                      <ActionMotif url={`/api/proxy/admin/reports/${x.id}/resolve`} label="Traiter"
                        placeholder="Constat et suite donnée." corpsExtra={{ statut: 'TRAITE' }} />
                      <ActionMotif url={`/api/proxy/admin/reports/${x.id}/resolve`} label="Rejeter"
                        placeholder="Pourquoi le signalement n’est pas fondé." corpsExtra={{ statut: 'REJETE' }} ton="danger" />
                    </div>
                  ) : <span className="sub">clos</span>}
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </Coquille>
  );
}
