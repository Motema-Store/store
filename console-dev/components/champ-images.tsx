'use client';

import { useRef, useState } from 'react';
import { urlAffiche } from '@/lib/assets';

type Cible = 'logo' | 'capture';

export function ChampImages({
  valeurs, onChange, cible = 'capture', max = 8, format = '1080 × 1920 (9:16)',
}: {
  valeurs: string[];
  onChange: (valeurs: string[]) => void;
  cible?: Cible;
  max?: number;
  format?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function preparer(fichier: File): Promise<{ data: string; type: string }> {
    const bitmap = await createImageBitmap(fichier);
    const carre = cible === 'logo';
    const maxL = carre ? 512 : 1080;
    const maxH = carre ? 512 : 1920;
    let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height;
    if (carre) {
      const cote = Math.min(sw, sh);
      sx = (sw - cote) / 2; sy = (sh - cote) / 2; sw = cote; sh = cote;
    }
    const ratio = Math.min(maxL / sw, maxH / sh, 1);
    const l = Math.max(1, Math.round(sw * ratio));
    const h = Math.max(1, Math.round(sh * ratio));
    const toile = document.createElement('canvas');
    toile.width = l; toile.height = h;
    const ctx = toile.getContext('2d');
    if (!ctx) throw new Error('Canvas indisponible.');
    ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, l, h);
    const type = carre ? 'image/png' : 'image/jpeg';
    const dataUrl = toile.toDataURL(type, carre ? undefined : .82);
    return { data: dataUrl.split(',')[1], type };
  }

  async function traiter(fichiers: File[]) {
    if (fichiers.length === 0) return;
    const places = Math.max(0, max - valeurs.length);
    const liste = fichiers.slice(0, places);
    if (liste.length === 0) {
      setErreur(`Maximum ${max} visuel${max > 1 ? 's' : ''}.`);
      return;
    }
    setEnCours(true); setErreur(null);
    try {
      const urls: string[] = [];
      for (const fichier of liste) {
        if (!fichier.type.startsWith('image/')) {
          throw new Error(`${fichier.name} n’est pas une image.`);
        }
        if (fichier.size > 12 * 1024 * 1024) {
          throw new Error(`${fichier.name} dépasse 12 Mo.`);
        }
        const { data, type } = await preparer(fichier);
        const r = await fetch('/api/proxy/dev/assets', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ type, data, nom: fichier.name }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j?.detail ?? j?.title ?? 'Téléversement refusé.');
        urls.push(j.url);
      }
      onChange([...valeurs, ...urls].slice(0, max));
    } catch (e: any) {
      setErreur(e?.message ?? 'Téléversement impossible.');
    } finally {
      setEnCours(false);
      if (input.current) input.current.value = '';
    }
  }

  function retirer(i: number) {
    onChange(valeurs.filter((_, j) => j !== i));
  }

  const carre = cible === 'logo';
  return (
    <div className={`champ-images${carre ? ' logo' : ''}`}>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple={!carre}
        hidden
        onChange={(e) => traiter(Array.from(e.target.files ?? []))}
      />
      <button
        type="button"
        className={`depot-images${carre ? ' logo' : ''}${survol ? ' survol' : ''}`}
        onClick={() => input.current?.click()}
        onDragEnter={(e) => { e.preventDefault(); setSurvol(true); }}
        onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
        onDragLeave={() => setSurvol(false)}
        onDrop={(e) => {
          e.preventDefault(); setSurvol(false);
          traiter(Array.from(e.dataTransfer.files));
        }}
        aria-label={carre ? 'Choisir un logo' : 'Choisir des captures'}
      >
        {carre && valeurs[0] ? (
          <img src={urlAffiche(valeurs[0])} alt="Logo de l’application" className="apercu-logo" />
        ) : (
          <>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 16V4m0 0L7 9m5-5 5 5" />
              <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />
            </svg>
            <b>{enCours ? 'Téléversement…' : carre ? 'Déposer le logo' : 'Glisser les captures ici'}</b>
            {!carre && <span>ou cliquer pour parcourir</span>}
          </>
        )}
      </button>

      {carre && valeurs[0] && (
        <button type="button" className="retirer-logo" onClick={() => retirer(0)}>
          Retirer le logo
        </button>
      )}
      {valeurs.length > 0 && !carre && (
        <div className="previews">
          {valeurs.map((url, i) => (
            <div className={`vignette-image${carre ? ' logo' : ''}`} key={url}>
              <img src={urlAffiche(url)} alt={`Visuel ${i + 1}`} />
              <button type="button" onClick={() => retirer(i)} aria-label={`Retirer le visuel ${i + 1}`}>×</button>
            </div>
          ))}
          {!carre && valeurs.length < max && (
            <button type="button" className="ajout-image" onClick={() => input.current?.click()}
              aria-label="Ajouter une capture">+</button>
          )}
        </div>
      )}

      {erreur && <p className="erreur">{erreur}</p>}
      <p className="aide">
        {carre
          ? '512 × 512, carré, PNG ou JPEG. Recadré automatiquement. Cliquer sur le logo pour le remplacer.'
          : `${format}, 2 à ${max} captures, JPEG ou PNG. Redimensionnées automatiquement.`}
      </p>
    </div>
  );
}
