import { redirect } from 'next/navigation';
import { apiServeur, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { FormulaireNoeud } from '@/components/actions';
import { ActionsNoeud } from '@/components/actions-noeud';

export const dynamic = 'force-dynamic';

const ICONES: Array<[string, string]> = [
  ['commerce', 'M6 8h12l1 12H5L6 8Zm3 0a3 3 0 0 1 6 0'],
  ['finance', 'M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6'],
  ['éducation', 'M4 6c3 0 6 1 8 2 2-1 5-2 8-2v12c-3 0-6 1-8 2-2-1-5-2-8-2V6Z'],
  ['éducation2', 'M12 4 3 8l9 4 9-4-9-4Zm-5 8v5c3 2 7 2 10 0v-5'],
  ['santé', 'M10 3h4v6h6v4h-6v6h-4v-6H4V9h6V3Z'],
  ['communication', 'M4 5h16v11H9l-5 4V5Z'],
  ['réseaux', 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7 1a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3 20c0-3 2.7-5 6-5s6 2 6 5m1-6c3 0 5 1.6 5 4'],
  ['musique', 'M9 18V6l10-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm10-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z'],
  ['navigation', 'M12 3 3 21l9-4 9 4-9-18Z'],
  ['transport', 'M5 16V9l2-4h10l2 4v7h-2m-10 0h10M7 16a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm10 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z'],
  ['livraison', 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z'],
  ['voyage', 'M2 14l20-7-7 20-2-7-7-2 4-4'],
  ['photo', 'M3 7h4l2-3h6l2 3h4v13H3V7Zm9 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z'],
  ['outils', 'M14 6a4 4 0 0 1 5 5l-9 9-4-4 9-9a4 4 0 0 1-1-1Z'],
  ['actualité', 'M4 5h16v14H4V5Zm3 3h10v2H7V8Zm0 4h10v2H7v-2Zm0 4h6v2H7v-2Z'],
  ['jeux', 'M7 8h10a4 4 0 0 1 4 4l-1 4a2 2 0 0 1-3.5.5L15 15H9l-1.5 1.5A2 2 0 0 1 4 16l-1-4a4 4 0 0 1 4-4Zm0 3v3M5.5 12.5h3M16 11h.01M18 13h.01'],
];

function IconeNoeud({ libelle }: { libelle: string }) {
  const l = libelle.toLowerCase();
  const trouve = ICONES.find(([mot]) => l.includes(mot.replace('2', '')));
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
      <path d={trouve ? trouve[1] : 'M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z'} />
    </svg>
  );
}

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
              <thead><tr><th>Libellé</th><th className="col-opt2">Rubrique</th><th className="r">Applications</th><th className="r col-opt2">Ordre</th><th></th></tr></thead>
              <tbody>{parType(type).map((n: any) => (
                <tr key={n.id}>
                  <td>
                    <span className="app-id">
                      <span className="app-icone noeud-icone" aria-hidden="true">
                        <IconeNoeud libelle={n.libelle} />
                      </span>
                      <b>{n.libelle}</b>
                    </span>
                  </td>
                  <td className="sub col-opt2">{n.rubrique ?? '—'}</td>
                  <td className="r mono">{n.nombreApplications}</td>
                  <td className="r mono col-opt2">{n.ordre}</td>
                  <td className="r"><ActionsNoeud id={n.id} type={type} libelle={n.libelle} ordre={n.ordre} /></td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      ))}
    </Coquille>
  );
}
