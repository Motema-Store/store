import { redirect } from 'next/navigation';
import { apiServeur, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { ParametreForm } from '@/components/parametre-form';
import { ParametreTable } from '@/components/parametre-table';

export const dynamic = 'force-dynamic';

export default async function Parametres() {
  const p = await profil();
  if (!p) redirect('/login');
  const r = await apiServeur<any>('/admin/parametres');
  const d = r.data ?? {};
  const categories = d.categories ?? [];
  const secteurs = d.secteurs ?? [];
  const selections = d.selections ?? [];
  const systeme = d.systeme ?? {};

  return (
    <Coquille compte={p} actif="parametres">
      <div className="head">
        <div>
          <h1>Paramètres</h1>
          <p>Catégories, secteurs d’activité, sélections et réglages de la plateforme</p>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi"><span>Catégories</span><b>{categories.length}</b><em>applications et jeux</em></div>
        <div className="kpi"><span>Secteurs</span><b>{secteurs.length}</b><em>activités</em></div>
        <div className="kpi"><span>Sélections</span><b>{selections.length}</b><em>éditoriales</em></div>
        <div className="kpi"><span>Environnement</span><b style={{ fontSize: 20 }}>{systeme.environnement ?? '—'}</b><em>API {systeme.versionApi ?? ''}</em></div>
      </div>

      <section className="panel">
        <div className="panel-head"><b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>Catégories</b><span>{categories.length}</span></div>
        <div className="panel-body">
          <ParametreTable type="categorie" items={categories} />
          <ParametreForm type="categorie" />
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M4 21V7l8-4 8 4v14"/><path d="M9 21v-6h6v6M8 9h.01M12 9h.01M16 9h.01"/></svg>Secteurs d’activité</b><span>{secteurs.length}</span></div>
        <div className="panel-body">
          <ParametreTable type="secteur" items={secteurs} />
          <ParametreForm type="secteur" />
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/></svg>Sélections éditoriales</b><span>{selections.length}</span></div>
        <div className="panel-body">
          {selections.length === 0 ? <div className="vide">Aucune sélection.</div> : (
            <table>
              <thead><tr><th>Libellé</th><th>Ordre</th><th className="r">Applications</th></tr></thead>
              <tbody>
                {selections.map((s: any) => (
                  <tr key={s.id}><td><b>{s.libelle}</b></td><td className="mono">{s.ordre}</td>
                    <td className="r mono">{s.nombreApplications}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/></svg>Réglages système</b><span>lecture seule</span></div>
        <div className="panel-body">
          <table>
            <tbody>
              <tr><td>Environnement</td><td className="r mono">{systeme.environnement}</td></tr>
              <tr><td>Version de l’API</td><td className="r mono">{systeme.versionApi}</td></tr>
              <tr><td>Stockage maximum par paquet</td><td className="r mono">{systeme.stockageMaxMo} Mo</td></tr>
              <tr><td>Codes OTP par jour</td><td className="r mono">{systeme.otpParJour}</td></tr>
              <tr><td>Essais OTP</td><td className="r mono">{systeme.otpEssais}</td></tr>
              <tr><td>Applications promues maximum</td><td className="r mono">{systeme.promotionsMax}</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </Coquille>
  );
}
