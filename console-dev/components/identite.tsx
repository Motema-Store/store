import { urlAffiche } from '@/lib/assets';

/** Nom d'application toujours accompagné de son logo. */
export function AppNom({ nom, icone, sous }: { nom: string; icone?: string | null; sous?: string | null }) {
  return (
    <span className="app-id">
      <img className="app-icone" src={icone ? urlAffiche(icone) : '/logo-motema.png'} alt="" width={28} height={28} loading="lazy" />
      <span>
        <b>{nom}</b>
        {sous ? <span className="sub"> · {sous}</span> : null}
      </span>
    </span>
  );
}
