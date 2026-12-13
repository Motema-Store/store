import { redirect } from 'next/navigation';
import { apiServeur } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { FormulaireApp } from '@/components/formulaire-app';

export const dynamic = 'force-dynamic';

export default async function NouvelleApplication() {
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');

  const [cats, secs] = await Promise.all([
    apiServeur<{ data: any[] }>('/categories'),
    apiServeur<{ data: any[] }>('/sectors'),
  ]);

  return (
    <Coquille compte={{ nom: compte.data?.nomPublic ?? 'Éditeur', role: 'Éditeur', editeurId: compte.data?.id ?? null }} actif="apps">
      <div className="head">
        <div>
          <h1>Nouvelle application</h1>
          <p>L’identifiant de paquet est définitif. Le paquet et la soumission arrivent ensuite.</p>
        </div>
      </div>
      <section className="panel">
        <div className="panel-body">
          <FormulaireApp categories={cats.data?.data ?? []} secteurs={secs.data?.data ?? []} />
        </div>
      </section>
    </Coquille>
  );
}
