import { redirect } from 'next/navigation';
import { apiServeur, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { ParametreForm } from '@/components/parametre-form';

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
        <div className="panel-head"><b>Catégories</b><span>{categories.length}</span></div>
        <div className="panel-body">
          <table>
            <thead><tr><th>Libellé</th><th>Rubrique</th><th className="r">Applications</th></tr></thead>
            <tbody>
              {categories.map((c: any) => (
                <tr key={c.id}>
                  <td><b>{c.libelle}</b></td>
                  <td className="sub">{c.rubrique === 'JEU' ? 'Jeu' : 'Application'}</td>
                  <td className="r mono">{c.nombreApplications}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ParametreForm type="categorie" />
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><b>Secteurs d’activité</b><span>{secteurs.length}</span></div>
        <div className="panel-body">
          <table>
            <thead><tr><th>Secteur</th><th>État</th><th className="r">Applications</th></tr></thead>
            <tbody>
              {secteurs.map((s: any) => (
                <tr key={s.id}>
                  <td><b>{s.libelle}</b></td>
                  <td className="sub">{s.actif ? 'actif' : 'inactif'}</td>
                  <td className="r mono">{s.nombreApplications}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ParametreForm type="secteur" />
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><b>Sélections éditoriales</b><span>{selections.length}</span></div>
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
        <div className="panel-head"><b>Réglages système</b><span>lecture seule</span></div>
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
