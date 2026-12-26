import Link from 'next/link';
import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, profil, tonStatut } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { AppNom } from '@/components/identite';

export const dynamic = 'force-dynamic';

export default async function TableauDeBord() {
  const p = await profil();
  if (!p) redirect('/login');

  const [stats, file, audit, signalements] = await Promise.all([
    apiServeur<any>('/admin/stats'),
    apiServeur<any>('/admin/submissions'),
    apiServeur<any>('/admin/audit?limit=8'),
    apiServeur<any>('/admin/reports?statut=OUVERT'),
  ]);
  if (stats.statut === 401) redirect('/login');

  const s = stats.data ?? {};
  const soumissions = file.data?.data ?? [];
  const attente = soumissions.filter((x: any) => x.statut === 'EN_ATTENTE');
  const plusAnciennes = [...attente].sort((a: any, b: any) => b.ageHeures - a.ageHeures).slice(0, 6);
  const ouverts = signalements.data?.data?.length ?? 0;

  const charge = new Map<string, number>();
  for (const x of soumissions) {
    if (x.affecteA && ['EN_TEST', 'EN_ATTENTE'].includes(x.statut)) {
      charge.set(x.affecteA.nom, (charge.get(x.affecteA.nom) ?? 0) + 1);
    }
  }
  const maxCharge = Math.max(1, ...charge.values());

  return (
    <Coquille compte={p} actif="tableau">
      <div className="head">
        <div><h1>File de validation</h1>
          <p>{attente.length} soumission{attente.length > 1 ? 's' : ''} en attente ·
            délai médian {s.delaiMedianHeures ?? '—'} h</p></div>
        <div className="actions"><Link className="btn" href="/file">Ouvrir la file</Link></div>
      </div>

      {plusAnciennes.some((x: any) => x.ageHeures > 48) && (
        <div className="alert bad">
          <div><b>Délai dépassé</b>
            {plusAnciennes.filter((x: any) => x.ageHeures > 48).length} soumission(s) attendent depuis
            plus de 48 heures ouvrées. La cible est de 48 heures.</div>
        </div>
      )}

      <div className="kpis">
        <div className="kpi"><span>En attente</span><b>{s.soumissionsEnAttente ?? attente.length}</b>
          <em>file de test</em></div>
        <div className="kpi"><span>Délai médian</span><b>{s.delaiMedianHeures ?? '—'}<small style={{ fontSize: 14 }}> h</small></b>
          <em>cible 48 h</em></div>
        <div className="kpi"><span>Publiées</span><b>{s.applicationsPubliees ?? 0}</b>
          <em>{s.jeuxPublies ?? 0} jeux</em></div>
        <div className="kpi"><span>Signalements</span><b>{ouverts}</b><em>ouverts</em></div>
      </div>

      <section className="panel">
        <div className="panel-head"><b>Les plus anciennes</b>
          <Link className="lien" href="/file">Voir la file</Link></div>
        {plusAnciennes.length === 0 ? (
          <div className="vide">Aucune soumission en attente. La file est vide.</div>
        ) : (
          <table>
            <thead><tr><th>Référence</th><th>Application</th><th>Éditeur</th><th>Entrée</th>
              <th className="r">Âge</th><th>Affectée</th><th></th></tr></thead>
            <tbody>{plusAnciennes.map((x: any) => (
              <tr key={x.id}>
                <td className="mono">{x.reference}</td>
                <td><AppNom nom={x.applicationNom} icone={x.applicationIcone} /></td>
                <td className="sub">{x.editeurNom}</td>
                <td className="sub">{dateCourte(x.soumiseLe)}</td>
                <td className="r mono" style={{ color: x.ageHeures > 48 ? 'var(--bad)' : undefined }}>{x.ageHeures} h</td>
                <td className="sub">{x.affecteA?.nom ?? '—'}</td>
                <td className="r"><Link className="lien" href={`/soumissions/${x.id}`}>Examiner</Link></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <section className="panel">
          <div className="panel-head"><b>Charge par testeur</b><span>en cours</span></div>
          <div className="panel-body">
            {charge.size === 0 ? <div className="vide">Aucune affectation en cours.</div> : (
              <div style={{ display: 'grid', gap: 12 }}>
                {[...charge.entries()].sort((a, b) => b[1] - a[1]).map(([nom, n]) => (
                  <div key={nom} style={{ display: 'grid', gridTemplateColumns: '130px 1fr 24px', gap: 10, alignItems: 'center', fontSize: 12.5 }}>
                    <span>{nom}</span>
                    <span style={{ height: 5, background: 'var(--line2)', opacity: .55, borderRadius: 3, position: 'relative' }}>
                      <i style={{ position: 'absolute', inset: '0 auto 0 0', width: `${(n / maxCharge) * 100}%`, background: 'var(--ink)', borderRadius: 3, display: 'block' }} />
                    </span>
                    <b>{n}</b>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head"><b>Dernières décisions</b><Link className="lien" href="/journal">Journal</Link></div>
          <div className="panel-body" style={{ paddingTop: 6 }}>
            {(audit.data?.data ?? []).filter((e: any) => e.action.startsWith('decision') || e.action === 'publication')
              .slice(0, 6).map((e: any) => (
                <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--line)', fontSize: 12 }}>
                  <span>{e.action.replace('decision.', '')} · <span className="mono sub">{e.cible}</span></span>
                  <span className="sub mono">{new Date(e.horodatage).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              ))}
            {(audit.data?.data ?? []).length === 0 && <div className="vide">Aucune décision enregistrée.</div>}
          </div>
        </section>
      </div>
    </Coquille>
  );
}
