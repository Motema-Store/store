import { redirect } from 'next/navigation';
import { apiServeur, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { FormulaireNoeud } from '@/components/actions';

export const dynamic = 'force-dynamic';

export default async function Catalogue() {
  const p = await profil();
  if (!p) redirect('/login');
  const r = await apiServeur<any>('/admin/catalog');
  const noeuds = r.data?.data ?? [];
  const parType = (t: string) => noeuds.filter((n: any) => n.type === t);

  return (
    <Coquille compte={p} actif="catalogue">
      <div className="head">
        <div><h1>Catalogue</h1><p>Catégories, secteurs et sélections éditoriales.</p></div>
      </div>

      <section className="panel">
        <div className="panel-head"><b>Créer un nœud</b><span>prise d’effet immédiate</span></div>
        <div className="panel-body"><FormulaireNoeud /></div>
      </section>

      {['CATEGORIE', 'SECTEUR', 'SELECTION'].map((type) => (
        <section className="panel" key={type}>
          <div className="panel-head"><b>{type === 'CATEGORIE' ? 'Catégories' : type === 'SECTEUR' ? 'Secteurs' : 'Sélections'}</b>
            <span>{parType(type).length}</span></div>
          {parType(type).length === 0 ? <div className="vide">Aucun nœud.</div> : (
            <table>
              <thead><tr><th>Libellé</th><th className="col-opt2">Rubrique</th><th className="r">Applications</th><th className="r col-opt2">Ordre</th></tr></thead>
              <tbody>{parType(type).map((n: any) => (
                <tr key={n.id}>
                  <td><b>{n.libelle}</b></td>
                  <td className="sub col-opt2">{n.rubrique ?? '—'}</td>
                  <td className="r mono">{n.nombreApplications}</td>
                  <td className="r mono col-opt2">{n.ordre}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      ))}
    </Coquille>
  );
}
