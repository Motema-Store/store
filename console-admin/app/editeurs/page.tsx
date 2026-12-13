import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, profil, tonStatut } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { ActionMotif } from '@/components/actions';

export const dynamic = 'force-dynamic';

export default async function Editeurs({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const p = await profil();
  if (!p) redirect('/login');
  const { statut } = await searchParams;
  const r = await apiServeur<any>(`/admin/publishers${statut ? `?statut=${statut}` : ''}`);
  const lignes = r.data?.data ?? [];
  const attente = lignes.filter((e: any) => e.statut === 'EN_ATTENTE').length;

  return (
    <Coquille compte={p} actif="editeurs">
      <div className="head">
        <div><h1>Éditeurs</h1><p>{attente} dossier{attente > 1 ? 's' : ''} en attente de vérification</p></div>
        <div className="actions">
          <a className="btn out" href="/editeurs">Tous</a>
          <a className="btn out" href="/editeurs?statut=EN_ATTENTE">En attente</a>
        </div>
      </div>

      <section className="panel">
        {lignes.length === 0 ? <div className="vide">Aucun éditeur dans ce filtre.</div> : (
          <table>
            <thead><tr><th>Éditeur</th><th className="col-opt2">Type</th><th>Vérification</th><th className="col-opt">Pièces</th><th className="col-opt2">Créé</th><th></th></tr></thead>
            <tbody>{lignes.map((e: any) => (
              <tr key={e.id}>
                <td><b>{e.nomPublic}</b></td>
                <td className="sub col-opt2">{e.type === 'ENTREPRISE' ? 'Entreprise' : 'Individuel'}</td>
                <td><span className={`st ${tonStatut(e.statut)}`}><i />{libelleStatut(e.statut)}</span></td>
                <td className="sub col-opt">{e.pieces?.length ?? 0}</td>
                <td className="sub col-opt2">{dateCourte(e.creeLe)}</td>
                <td className="r" style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                  <ActionMotif url={`/api/proxy/admin/publishers/${e.id}/verify`} label="Vérifier"
                    placeholder="Pièces contrôlées, décision motivée." corpsExtra={{ decision: 'VERIFIE' }} />
                  <ActionMotif url={`/api/proxy/admin/publishers/${e.id}/verify`} label="Refuser"
                    placeholder="Ce qui manque ou ne convient pas." corpsExtra={{ decision: 'REFUSE' }} ton="danger" />
                </td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </Coquille>
  );
}
