import { urlImage } from '@/lib/images';

/** Nom d'application toujours accompagné de son logo. */
export function AppNom({ nom, icone, sous }: { nom: string; icone?: string | null; sous?: string | null }) {
  return (
    <span className="app-id">
      {icone
        ? <img className="app-icone" src={urlImage(icone)} alt="" width={28} height={28} loading="lazy" />
        : <span className="app-icone app-icone-vide">{(nom ?? '?').slice(0, 1).toUpperCase()}</span>}
      <span>
        <b>{nom}</b>
        {sous ? <span className="sub"> · {sous}</span> : null}
      </span>
    </span>
  );
}

/** Avatar rond : initiales sur fond coloré, dérivé du nom. */
export function Avatar({ nom, taille = 26 }: { nom: string; taille?: number }) {
  const lettres = nom.trim().split(/\s+/).map((m) => m[0]).slice(0, 2).join('').toUpperCase() || '?';
  const teintes = ['#17368F', '#0E7C66', '#8A3FFC', '#B4530A', '#0E7490', '#9F1239'];
  let h = 0;
  for (const c of nom) h = (h * 31 + c.charCodeAt(0)) & 0x7fffffff;
  return (
    <span className="avatar-rond" style={{ width: taille, height: taille, fontSize: taille * 0.4, background: teintes[h % teintes.length] }}>
      {lettres}
    </span>
  );
}
