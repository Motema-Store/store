import { redirect } from 'next/navigation';
import { apiServeur } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { AssistantVersion } from '@/components/assistant-version';

export const dynamic = 'force-dynamic';

export default async function NouvelleVersion({
  params, searchParams,
}: { params: Promise<{ id: string }>; searchParams: Promise<{ version?: string }> }) {
  const { id } = await params;
  const { version } = await searchParams;
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');
  const app = await apiServeur<any>(`/dev/apps/${id}`);
  if (app.statut !== 200) redirect('/');

  const initiale = version ? app.data.versions.find((v: any) => v.id === version) : undefined;

  return (
    <Coquille compte={{ nom: compte.data?.nomPublic ?? 'Éditeur', role: 'Éditeur', editeurId: compte.data?.id ?? null }} actif="apps">
      <div className="head">
        <div>
          <h1>Nouvelle version</h1>
          <p>{app.data.nom} · <span className="mono">{app.data.packageName}</span></p>
        </div>
      </div>
      <section className="panel"><div className="panel-body">
        <AssistantVersion app={app.data} versionInitiale={initiale} />
      </div></section>
    </Coquille>
  );
}
