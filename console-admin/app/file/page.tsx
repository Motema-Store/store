import Link from 'next/link';
import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, profil, tonStatut } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { AppNom } from '@/components/identite';

export const dynamic = 'force-dynamic';

const FILTRES = [
  ['', 'Toutes'],
  ['EN_ATTENTE', 'En attente'],
  ['EN_TEST', 'En test'],
  ['CORRECTION', 'Correction'],
  ['REJETEE', 'Rejetées'],
  ['PUBLIEE', 'Publiées'],
];

export default async function File({ searchParams }: { searchParams: Promise<{ statut?: string }> }) {
  const p = await profil();
  if (!p) redirect('/login');
  const { statut } = await searchParams;

  const r = await apiServeur<any>(`/admin/submissions${statut ? `?statut=${statut}` : ''}`);
  const lignes = r.data?.data ?? [];

  return (
    <Coquille compte={p} actif="file">
      <div className="head">
        <div><h1>File de validation</h1>
          <p>{lignes.length} soumission{lignes.length > 1 ? 's' : ''}{statut ? ` · ${libelleStatut(statut).toLowerCase()}` : ''}</p></div>
        <div className="actions"><Link className="btn out" href="/">Tableau de bord</Link></div>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {FILTRES.map(([valeur, titre]) => (
          <Link key={valeur || 'toutes'} href={valeur ? `/file?statut=${valeur}` : '/file'}
            className="btn sm"
            style={(!statut && !valeur) || statut === valeur
              ? { background: 'var(--ink)', color: 'var(--bg)' }
              : { background: 'transparent', borderColor: 'var(--line2)', color: 'var(--ink2)' }}>
            {titre}
          </Link>
        ))}
      </div>

      <section className="panel">
        {lignes.length === 0 ? (
          <div className="vide">Aucune soumission dans ce filtre.</div>
        ) : (
          <table>
            <thead><tr><th className="col-opt">Référence</th><th>Application</th><th className="col-opt">Éditeur</th><th>Statut</th>
              <th className="col-opt2">Entrée</th><th className="r">Âge</th><th className="col-opt">Affectée</th><th></th></tr></thead>
            <tbody>{lignes.map((x: any) => (
              <tr key={x.id}>
                <td className="mono col-opt">{x.reference}</td>
                <td><AppNom nom={x.applicationNom} icone={x.applicationIcone} /></td>
                <td className="sub col-opt">{x.editeurNom}</td>
                <td><span className={`st ${tonStatut(x.statut)}`}><i />{libelleStatut(x.statut)}</span></td>
                <td className="sub col-opt2">{dateCourte(x.soumiseLe)}</td>
                <td className="r mono" style={{ color: x.ageHeures > 48 ? 'var(--bad)' : undefined }}>{x.ageHeures} h</td>
                <td className="sub col-opt">{x.affecteA?.nom ?? '—'}</td>
                <td className="r"><Link className="lien" href={`/soumissions/${x.id}`}>Examiner</Link></td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </Coquille>
  );
}
