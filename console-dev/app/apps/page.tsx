import Link from 'next/link';
import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, tonStatut, type Application } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { urlAffiche } from '@/lib/assets';

export const dynamic = 'force-dynamic';

export default async function Applications() {
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');
  const r = await apiServeur<{ data: Application[] }>('/dev/apps');
  const apps = r.data?.data ?? [];

  return (
    <Coquille compte={{ nom: compte.data?.nomPublic ?? 'Éditeur', role: 'Éditeur', editeurId: compte.data?.id ?? null }} actif="apps">
      <div className="head">
        <div>
          <h1>Applications</h1>
          <p>{apps.length} application{apps.length > 1 ? 's' : ''} dans votre espace éditeur</p>
        </div>
        <div className="actions">
          <Link className="btn icon" href="/apps/new" aria-label="Nouvelle application" title="Nouvelle application">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </Link>
        </div>
      </div>

      <section className="panel">
        {apps.length === 0 ? (
          <div className="vide">
            Aucune application. Utilisez le bouton + pour en créer une.
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Application</th><th>Identifiant</th><th>Statut</th>
                <th>Version</th><th>Dernière soumission</th><th></th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a: any) => (
                <tr key={a.id}>
                  <td>
                    <span className="app-cell">
                      {a.iconeUrl ? (
                        <img className="app-logo" src={urlAffiche(a.iconeUrl)} alt="" width={30} height={30} loading="lazy" />
                      ) : (
                        <span className="app-mini" aria-hidden="true">{a.nom?.[0] ?? '?'}</span>
                      )}
                      <b>{a.nom}</b>
                    </span>
                  </td>
                  <td className="mono sub">{a.packageName}</td>
                  <td><span className={`st ${tonStatut(a.statut)}`}><i />{libelleStatut(a.statut)}</span></td>
                  <td className="mono">{a.versionNom ?? '—'}</td>
                  <td className="sub">
                    {a.derniereSoumission ? dateCourte(a.derniereSoumission.soumiseLe) : '—'}
                  </td>
                  <td className="r"><Link className="lien" href={`/apps/${a.id}`}>Ouvrir</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <p className="aide" style={{ marginTop: 10 }}>
        Une ligne par application, tous statuts confondus. Le bouton + crée une nouvelle application.
      </p>
    </Coquille>
  );
}
