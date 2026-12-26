import Link from 'next/link';
import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, tonStatut, type Soumission } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { AppNom } from '@/components/identite';

export const dynamic = 'force-dynamic';

export default async function Soumissions() {
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');
  const r = await apiServeur<{ data: Soumission[] }>('/dev/submissions');
  const items = r.data?.data ?? [];

  return (
    <Coquille compte={{ nom: compte.data?.nomPublic ?? 'Éditeur', role: 'Éditeur', editeurId: compte.data?.id ?? null }} actif="soumissions">
      <div className="head">
        <div>
          <h1>Soumissions</h1>
          <p>{items.length} soumission{items.length > 1 ? 's' : ''}</p>
        </div>
      </div>
      <section className="panel">
        {items.length === 0 ? (
          <div className="vide">Aucune soumission pour l’instant.</div>
        ) : (
          <table>
            <thead>
              <tr><th>Référence</th><th>Application</th><th>Version</th><th>Statut</th><th>Soumise</th><th></th></tr>
            </thead>
            <tbody>
              {items.map((s: any) => (
                <tr key={s.id}>
                  <td className="mono">{s.reference}</td>
                  <td><AppNom nom={s.applicationNom} icone={s.applicationIcone} /></td>
                  <td className="mono sub">{s.versionNom}</td>
                  <td><span className={`st ${tonStatut(s.statut)}`}><i />{libelleStatut(s.statut)}</span></td>
                  <td className="sub">{dateCourte(s.soumiseLe)}</td>
                  <td className="r"><Link className="lien" href={`/submissions/${s.id}`}>Suivre</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Coquille>
  );
}
