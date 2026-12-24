'use client';

import { useRef, useState } from 'react';
import { urlAffiche } from '@/lib/assets';

export type MediaSponsoring = {
  url: string; type: 'IMAGE' | 'VIDEO'; largeur: number; hauteur: number;
};

const RATIO = 16 / 9;

function lireDataUrl(fichier: File): Promise<string> {
  return new Promise((ok, ko) => {
    const lecteur = new FileReader();
    lecteur.onload = () => ok(String(lecteur.result));
    lecteur.onerror = () => ko(new Error('Lecture du fichier impossible.'));
    lecteur.readAsDataURL(fichier);
  });
}

export function ChampMediaSponsoring({
  valeur, onChange,
}: {
  valeur: MediaSponsoring | null;
  onChange: (valeur: MediaSponsoring | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function traiter(fichier: File) {
    setErreur(null); setEnCours(true);
    try {
      if (fichier.type.startsWith('image/')) {
        const bitmap = await createImageBitmap(fichier);
        if (Math.abs(bitmap.width / bitmap.height - RATIO) > .02) {
          throw new Error('Format 16:9 obligatoire — l’image ne doit être ni rognée ni déformée.');
        }
        const toile = document.createElement('canvas');
        toile.width = 1280; toile.height = 720;
        const ctx = toile.getContext('2d');
        if (!ctx) throw new Error('Canvas indisponible.');
        ctx.drawImage(bitmap, 0, 0, 1280, 720);
        const data = toile.toDataURL('image/jpeg', .9).split(',')[1] ?? '';
        const r = await fetch('/api/proxy/dev/assets', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ type: 'image/jpeg', data, nom: fichier.name }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j?.detail ?? j?.title ?? 'Image refusée.');
        onChange({ url: j.url, type: 'IMAGE', largeur: 1280, hauteur: 720 });
      } else if (fichier.type.startsWith('video/')) {
        if (!['video/mp4', 'video/webm', 'video/quicktime'].includes(fichier.type)) {
          throw new Error('Vidéo : MP4 ou WebM attendu.');
        }
        if (fichier.size > 20 * 1024 * 1024) throw new Error('La vidéo doit peser moins de 20 Mo.');
        const objectUrl = URL.createObjectURL(fichier);
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.src = objectUrl;
        const dims = await new Promise<{ l: number; h: number }>((ok, ko) => {
          video.onloadedmetadata = () => ok({ l: video.videoWidth, h: video.videoHeight });
          video.onerror = () => ko(new Error('Vidéo illisible.'));
        }).finally(() => URL.revokeObjectURL(objectUrl));
        if (Math.abs(dims.l / dims.h - RATIO) > .02) {
          throw new Error('Format 16:9 obligatoire — la vidéo ne doit être ni rognée ni déformée.');
        }
        const dataUrl = await lireDataUrl(fichier);
        const r = await fetch('/api/proxy/dev/videos', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ type: fichier.type, data: dataUrl.split(',')[1] ?? '', nom: fichier.name }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j?.detail ?? j?.title ?? 'Vidéo refusée.');
        onChange({ url: j.url, type: 'VIDEO', largeur: dims.l, hauteur: dims.h });
      } else {
        throw new Error('Choisissez une image ou une vidéo.');
      }
    } catch (e: any) {
      setErreur(e?.message ?? 'Téléversement impossible.');
    } finally {
      setEnCours(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/*,video/mp4,video/webm" hidden
        onChange={(e) => e.target.files?.[0] && traiter(e.target.files[0])} />
      {valeur ? (
        <div>
          <div style={{ aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: 12, background: '#07256B', maxWidth: 420 }}>
            {valeur.type === 'VIDEO' ? (
              <video src={urlAffiche(valeur.url)} controls muted loop playsInline
                style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            ) : (
              <img src={urlAffiche(valeur.url)} alt="Visuel du sponsoring"
                style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            )}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
            <button className="btn sm" type="button" onClick={() => input.current?.click()}>Remplacer</button>
            <button className="btn sm out" type="button" onClick={() => onChange(null)}>Retirer</button>
          </div>
        </div>
      ) : (
        <button type="button" className="depot-images" onClick={() => input.current?.click()}
          style={{ aspectRatio: '16 / 9', maxWidth: 420, width: '100%' }}>
          <b>{enCours ? 'Téléversement…' : 'Choisir une image ou une vidéo'}</b>
          <span>Format obligatoire 16:9 · image 1280 × 720 ou 1920 × 1080 · vidéo MP4/WebM 20 Mo max.</span>
        </button>
      )}
      {erreur && <p className="erreur" style={{ marginTop: 6 }}>{erreur}</p>}
    </div>
  );
}
