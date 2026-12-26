import Link from 'next/link';
import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { AppNom } from '@/components/identite';
import { BoutonMasquer } from '@/components/bouton-masquer';

export const dynamic = 'force-dynamic';

export default async function Avis() {
  const p = await profil();
  if (!p) redirect('/login');
  const r = await apiServeur<any>('/admin/avis');
  const items = r.data?.data ?? [];

  return (
    <Coquille compte={p} actif="avis">
      <div className="head">
        <div><h1>Avis et commentaires</h1>
          <p>{items.length} message{items.length > 1 ? 's' : ''} · masquage sans suppression</p></div>
      </div>
      <section className="panel">
        {items.length === 0 ? <div className="vide">Aucun avis.</div> : (
          <table>
            <thead><tr><th>Auteur</th><th>Application</th><th>Note</th><th>Message</th><th>Date</th><th>État</th><th></th></tr></thead>
            <tbody>
              {items.map((a: any) => (
                <tr key={a.id}>
                  <td><b>{a.auteur}</b>{a.parentId && <span className="sub"> · réponse</span>}</td>
                  <td><AppNom nom={a.application} icone={a.applicationIcone} /></td>
                  <td className="mono">{a.note === null ? '—' : `${a.note}/5`}</td>
                  <td style={{ maxWidth: 380 }}><span className="sub">{(a.texte ?? '—').slice(0, 180)}</span></td>
                  <td className="sub">{dateCourte(a.creeLe)}</td>
                  <td><span className={`st ${a.masque ? 'mut' : 'ok'}`}><i />{a.masque ? 'masqué' : 'visible'}</span></td>
                  <td className="r"><BoutonMasquer id={a.id} masque={a.masque} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Coquille>
  );
}
