import { redirect } from 'next/navigation';
import { apiServeur, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { PromotionForm } from '@/components/promotion-form';
import { Etapes } from '@/components/etapes';

export const dynamic = 'force-dynamic';

export default async function Promotions() {
  const p = await profil();
  if (!p) redirect('/login');
  const r = await apiServeur<any>('/admin/promotions');
  const apps = r.data?.data ?? r.data ?? [];
  const promues = apps.filter((a: any) => a.rang !== null).length;

  return (
    <Coquille compte={p} actif="promotions">
      <div className="head">
        <div><h1>Promotions</h1>
          <p>{promues} application{promues > 1 ? 's' : ''} mise{promues > 1 ? 's' : ''} en avant · maximum 10 rangs</p></div>
      </div>
      <Etapes etapes={['Rang', 'Date de fin', 'Publication']} courante={2} />
      <section className="panel" style={{ padding: 16 }}>
        {apps.length === 0 ? (
          <div className="vide">Aucune application publiée.</div>
        ) : apps.map((a: any) => <PromotionForm key={a.id} app={a} />)}
      </section>
      <p className="aide" style={{ marginTop: 10 }}>
        Les applis avec un rang apparaissent dans le carrousel « À la une », tant que la date n’est pas passée.
        Videz le rang pour les retirer.
      </p>
    </Coquille>
  );
}
