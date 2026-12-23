import { redirect } from 'next/navigation';
import { apiServeur, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { AdministrationSponsoring } from '@/components/administration-sponsoring';

export const dynamic = 'force-dynamic';

export default async function SponsoringAdmin() {
  const p = await profil();
  if (!p) redirect('/login');
  const [r, cats] = await Promise.all([
    apiServeur<any>('/admin/sponsorings'),
    apiServeur<any>('/categories'),
  ]);
  const campaigns = r.data?.data ?? r.data ?? [];
  const categories = cats.data?.data ?? cats.data ?? [];
  const actives = campaigns.filter((c: any) => c.statut === 'APPROUVE' || c.statut === 'ACTIF').length;
  const attente = campaigns.filter((c: any) => c.statut === 'DEMANDE').length;
  return (
    <Coquille compte={p} actif="promotions">
      <div className="head">
        <div>
          <h1>Sponsoring</h1>
          <p>{actives} campagne{actives > 1 ? 's' : ''} en cours ou programmée{actives > 1 ? 's' : ''} · {attente} demande{attente > 1 ? 's' : ''} en attente · 10 places carrousel</p>
        </div>
      </div>
      <AdministrationSponsoring campaigns={campaigns} categories={categories} />
    </Coquille>
  );
}
