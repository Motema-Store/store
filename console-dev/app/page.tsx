import Link from 'next/link';
import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, tonStatut, type Application, type Soumission } from '@/lib/api';
import { Coquille } from '@/components/coquille';

export const dynamic = 'force-dynamic';

export default async function TableauDeBord() {
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');
  if (compte.statut !== 200 || !compte.data) {
    return <div className="connexion"><p>API indisponible. Réessayez dans un instant.</p></div>;
  }

  const [apps, subs] = await Promise.all([
    apiServeur<{ data: Application[] }>('/dev/apps'),
    apiServeur<{ data: Soumission[] }>('/dev/submissions'),
  ]);

  const listeApps = apps.data?.data ?? [];
  const listeSubs = subs.data?.data ?? [];
  const enCours = listeSubs.filter((s) => ['EN_ATTENTE', 'EN_TEST', 'SOUMISE'].includes(s.statut)).length;
  const corrections = listeSubs.filter((s) => s.statut === 'CORRECTION').length;
  const publiees = listeApps.filter((a) => a.statut === 'PUBLIEE').length;

  return (
    <Coquille compte={{ nom: compte.data.nomPublic, role: 'Éditeur', editeurId: compte.data.id }} actif="tableau">
      <div className="head">
        <div>
          <h1>{compte.data.nomPublic}</h1>
          <p>Vérification : {compte.data.statutVerification === 'VERIFIE' ? 'vérifié' : 'en attente'} ·
            {listeApps.length} application{listeApps.length > 1 ? 's' : ''}</p>
        </div>
        <div className="actions">
          <Link className="btn icon" href="/apps/new" aria-label="Nouvelle application" title="Nouvelle application"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></Link>
        </div>
      </div>

      {compte.data.statutVerification !== 'VERIFIE' && (
        <div className="alert warn">
          <div><b>Compte en attente de vérification</b>
            Votre identité doit être contrôlée avant la première publication. Vous pouvez préparer
            une application et téléverser un paquet dès maintenant.</div>
        </div>
      )}

      {corrections > 0 && (
        <div className="alert bad">
          <div><b>{corrections} soumission{corrections > 1 ? 's' : ''} attend{corrections > 1 ? 'ent' : ''} une correction</b>
            Une observation du validateur est en attente de réponse.</div>
        </div>
      )}

      <div className="kpis">
        <div className="kpi"><span>Applications</span><b>{listeApps.length}</b><em>{publiees} publiée{publiees > 1 ? 's' : ''}</em></div>
        <div className="kpi"><span>En validation</span><b>{enCours}</b><em>file de test</em></div>
        <div className="kpi"><span>Corrections</span><b>{corrections}</b><em>à traiter</em></div>
        <div className="kpi"><span>Téléchargements · 30 j</span><b>{listeApps.reduce((n, a) => n + (a.installations30j ?? 0), 0)}</b><em>toutes applications</em></div>
      </div>

      <section className="panel">
        <div className="panel-head"><b>Vos applications</b><span>{listeApps.length}</span></div>
        {listeApps.length === 0 ? (
          <div className="vide">Aucune application pour l’instant.
            <div style={{ marginTop: 12 }}><Link className="btn sm" href="/apps/new">Créer la première</Link></div>
          </div>
        ) : (
          <table>
            <thead><tr><th>Application</th><th>Paquet</th><th>Version</th><th>Statut</th><th>Dernière soumission</th><th></th></tr></thead>
            <tbody>
              {listeApps.map((a) => (
                <tr key={a.id}>
                  <td><b>{a.nom}</b><div className="sub">{a.rubrique === 'JEU' ? 'Jeu' : 'Application'}</div></td>
                  <td className="mono sub">{a.packageName}</td>
                  <td className="mono">{a.versionNom ?? '—'}</td>
                  <td><span className={`st ${tonStatut(a.statut)}`}><i />{libelleStatut(a.statut)}</span></td>
                  <td className="sub">{a.derniereSoumission ? `${a.derniereSoumission.reference} · ${dateCourte(a.derniereSoumission.soumiseLe)}` : '—'}</td>
                  <td className="r"><Link className="lien" href={`/apps/${a.id}`}>Ouvrir</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel" id="soumissions">
        <div className="panel-head"><b>Soumissions récentes</b><span>{listeSubs.length}</span></div>
        {listeSubs.length === 0 ? (
          <div className="vide">Aucune soumission. Une version soumise apparaîtra ici avec son statut.</div>
        ) : (
          <table>
            <thead><tr><th>Référence</th><th>Statut</th><th>Soumise</th><th>Décidée</th><th></th></tr></thead>
            <tbody>
              {listeSubs.slice(0, 12).map((s) => (
                <tr key={s.id}>
                  <td className="mono">{s.reference}</td>
                  <td><span className={`st ${tonStatut(s.statut)}`}><i />{libelleStatut(s.statut)}</span></td>
                  <td className="sub">{dateCourte(s.soumiseLe)}</td>
                  <td className="sub">{s.decideeLe ? dateCourte(s.decideeLe) : '—'}</td>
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
