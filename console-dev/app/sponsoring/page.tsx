import { redirect } from 'next/navigation';
import { apiServeur } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { DemandeSponsoring } from '@/components/demande-sponsoring';

export const dynamic = 'force-dynamic';

export default async function Sponsoring() {
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');
  const [apps, options, demandes] = await Promise.all([
    apiServeur<any>('/dev/apps'),
    apiServeur<any>('/dev/sponsoring/options'),
    apiServeur<any>('/dev/sponsorings'),
  ]);
  const listeApps = (apps.data?.data ?? apps.data ?? []).filter((a: any) => a.statut === 'PUBLIEE');
  const listeDemandes = demandes.data?.data ?? demandes.data ?? [];
  return (
    <Coquille compte={{ nom: compte.data?.nomPublic ?? 'Éditeur', role: 'Éditeur', editeurId: compte.data?.id ?? null }} actif="sponsoring">
      <div className="head">
        <div>
          <h1>Sponsoring</h1>
          <p>Demandez une place dans le carrousel ou dans une catégorie. Paiements désactivés : c’est gratuit pour le moment.</p>
        </div>
      </div>
      <section className="panel"><div className="panel-body">
        <DemandeSponsoring apps={listeApps} options={options.data ?? options} demandes={listeDemandes} />
      </div></section>
    </Coquille>
  );
}
