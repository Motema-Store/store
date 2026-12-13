import { redirect } from 'next/navigation';
import { apiServeur, dateCourte } from '@/lib/api';
import { Coquille } from '@/components/coquille';

export const dynamic = 'force-dynamic';

export default async function Compte() {
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');
  const c = compte.data;

  return (
    <Coquille compte={{ nom: c.nomPublic, role: 'Éditeur', editeurId: c.id }} actif="compte">
      <div className="head"><div><h1>Profil éditeur</h1>
        <p>Ce que les utilisateurs voient sur la page de l’éditeur.</p></div></div>

      <section className="panel">
        <div className="panel-body">
          <div className="form">
            <label><span>Nom public</span><input defaultValue={c.nomPublic} readOnly /></label>
            <label><span>Type</span><input defaultValue={c.type === 'ENTREPRISE' ? 'Entreprise' : 'Individuel'} readOnly /></label>
            <label><span>Vérification</span><input defaultValue={c.statutVerification.toLowerCase()} readOnly /></label>
            <label><span>Identifiant</span><input className="mono" defaultValue={c.id} readOnly /></label>
          </div>
          <p className="aide" style={{ marginTop: 14 }}>
            La modification du nom public exige un compte vérifié ; elle sera disponible ici
            dans une version ultérieure.
          </p>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><b>Pièces déposées</b><span>{c.pieces?.length ?? 0}</span></div>
        {(c.pieces?.length ?? 0) === 0 ? <div className="vide">Aucune pièce.</div> : (
          <table>
            <thead><tr><th>Type</th><th>État</th><th>Déposée</th></tr></thead>
            <tbody>{c.pieces.map((p: any, i: number) => (
              <tr key={i}><td>{p.type}</td><td className="sub">{p.etat.toLowerCase()}</td>
                <td className="sub">{dateCourte(p.deposeeLe)}</td></tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </Coquille>
  );
}
