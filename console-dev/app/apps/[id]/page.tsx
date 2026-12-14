import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, tonStatut } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { PresentationApp } from '@/components/presentation-app';

export const dynamic = 'force-dynamic';

export default async function Application({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');

  const app = await apiServeur<any>(`/dev/apps/${id}`);
  if (app.statut === 404) notFound();

  const a = app.data;
  return (
    <Coquille compte={{ nom: compte.data?.nomPublic ?? 'Éditeur', role: 'Éditeur', editeurId: compte.data?.id ?? null }} actif="apps">
      <div className="head">
        <div>
          <h1>{a.nom}</h1>
          <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>{a.packageName}</p>
        </div>
        <div className="actions">
          <Link className="btn" href={`/apps/${id}/versions/new`}>Nouvelle version</Link>
          <Link className="btn out" href="/">Retour</Link>
        </div>
      </div>

      <PresentationApp app={a} />

      <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="kpi"><span>Statut</span><b style={{ fontSize: 20, marginTop: 8 }}>
          <span className={`st ${tonStatut(a.statut)}`}><i />{libelleStatut(a.statut)}</span></b>
          <em>{a.rubrique === 'JEU' ? 'Jeu' : 'Application'} · {a.categorie?.libelle ?? '—'}</em></div>
        <div className="kpi"><span>Version publiée</span><b style={{ fontSize: 26 }}>{a.versionNom ?? '—'}</b>
          <em>{a.tailleOctets ? `${(a.tailleOctets / 1048576).toFixed(1)} Mo` : 'aucun paquet'}</em></div>
        <div className="kpi"><span>Soumissions</span><b>{a.soumissions?.length ?? 0}</b>
          <em>depuis la création</em></div>
      </div>

      <section className="panel">
        <div className="panel-head"><b>Versions</b><span>{a.versions?.length ?? 0}</span></div>
        {(a.versions?.length ?? 0) === 0 ? (
          <div className="vide">Aucune version. Créez-en une pour téléverser un paquet.</div>
        ) : (
          <table>
            <thead><tr><th>Version</th><th className="col-opt2">Code</th><th className="col-opt2">Android min.</th><th className="col-opt">Taille</th><th>Statut</th><th className="col-opt2">Publiée</th><th></th></tr></thead>
            <tbody>
              {a.versions.map((v: any) => (
                <tr key={v.id}>
                  <td className="mono">{v.versionNom}</td>
                  <td className="mono col-opt2">{v.versionCode}</td>
                  <td className="mono col-opt2">{v.minSdk}</td>
                  <td className="sub col-opt">{v.tailleOctets ? `${(v.tailleOctets / 1048576).toFixed(1)} Mo` : '—'}</td>
                  <td><span className={`st ${tonStatut(v.statut)}`}><i />{libelleStatut(v.statut)}</span></td>
                  <td className="sub col-opt2">{v.publieeLe ? dateCourte(v.publieeLe) : '—'}</td>
                  <td className="r">
                    {v.statut === 'BROUILLON'
                      ? <Link className="lien" href={`/apps/${id}/versions/new?version=${v.id}`}>Reprendre</Link>
                      : <span className="sub">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <div className="panel-head"><b>Soumissions</b><span>20 dernières</span></div>
        {(a.soumissions?.length ?? 0) === 0 ? (
          <div className="vide">Aucune soumission pour cette application.</div>
        ) : (
          <table>
            <thead><tr><th className="col-opt2">Référence</th><th>Version</th><th>Statut</th><th className="col-opt">Soumise</th><th></th></tr></thead>
            <tbody>
              {a.soumissions.map((s: any) => (
                <tr key={s.id}>
                  <td className="mono col-opt2">{s.reference}</td>
                  <td className="mono sub">{s.versionNom}</td>
                  <td><span className={`st ${tonStatut(s.statut)}`}><i />{libelleStatut(s.statut)}</span></td>
                  <td className="sub col-opt">{dateCourte(s.soumiseLe)}</td>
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
