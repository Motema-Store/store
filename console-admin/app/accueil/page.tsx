import { redirect } from 'next/navigation';
import { apiServeur, profil } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { AccueilAdmin } from '@/components/accueil-admin';

export const dynamic = 'force-dynamic';

export default async function AccueilPage() {
  const p = await profil();
  if (!p) redirect('/login');
  const [s, e, o, apps] = await Promise.all([
    apiServeur<any>('/admin/accueil/sections'),
    apiServeur<any>('/admin/editorial/evenement'),
    apiServeur<any>('/admin/editorial/offre'),
    apiServeur<any>('/admin/promotions'),
  ]);
  const sections = s.data?.data ?? [];
  const evenements = e.data?.data ?? [];
  const offres = o.data?.data ?? [];
  const listeApps = (apps.data?.data ?? apps.data ?? []).map((a: any) => ({ id: a.id, nom: a.nom }));
  return (
    <Coquille compte={p} actif="accueil">
      <div className="head">
        <div>
          <h1>Accueil</h1>
          <p>Sections de la vitrine, événements et offres</p>
        </div>
      </div>
      <AccueilAdmin sections={sections} evenements={evenements} offres={offres} apps={listeApps} />
    </Coquille>
  );
}
