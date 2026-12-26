import { redirect } from 'next/navigation';
import { apiServeur, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { Avatar } from '@/components/identite';
import { AjouterAdministrateur } from '@/components/ajouter-administrateur';

export const dynamic = 'force-dynamic';

const ROLES: Record<string, string> = {
  SUPER_ADMIN: 'Super administrateur', ADMIN: 'Administrateur', RESP_VALIDATION: 'Responsable validation',
  TESTEUR: 'Testeur', ANALYSTE: 'Analyste', CATALOGUE: 'Catalogue', EDITEUR: 'Éditeur',
};

export default async function Equipe() {
  const p = await profil();
  if (!p) redirect('/login');
  const r = await apiServeur<any>('/admin/team');
  const membres = r.data?.data ?? [];
  return (
    <Coquille compte={p} actif="equipe">
      <div className="head">
        <div><h1>Administrateurs</h1>
          <p>Ajouter un administrateur ou un super administrateur à la console.</p></div>
      </div>
      <section className="panel">
        <div className="panel-head"><b>Équipe</b><span>{membres.length} compte{membres.length > 1 ? 's' : ''} actif{membres.length > 1 ? 's' : ''}</span></div>
        {membres.length === 0 ? <div className="vide">Aucun compte.</div> : (
          <table>
            <thead><tr><th>Nom</th><th>Courriel</th><th>Rôle</th></tr></thead>
            <tbody>
              {membres.map((m: any) => (
                <tr key={m.id}>
                  <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Avatar nom={m.nom ?? m.email ?? '?'} /> <b>{m.nom}</b></span></td>
                  <td className="mono sub">{m.email}</td>
                  <td><span className="tag">{ROLES[m.role] ?? m.role}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <section className="panel">
        <div className="panel-head"><b>Ajouter un administrateur</b><span>accès immédiat</span></div>
        <div className="panel-body"><AjouterAdministrateur /></div>
      </section>
    </Coquille>
  );
}
