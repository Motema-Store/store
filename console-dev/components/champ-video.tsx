'use client';

import { useRef, useState } from 'react';
import { urlAffiche } from '@/lib/assets';

export function ChampVideo({
  valeur, onChange,
}: {
  valeur: string;
  onChange: (valeur: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function traiter(fichier: File) {
    const acceptes = ['video/mp4', 'video/webm', 'video/quicktime'];
    if (!acceptes.includes(fichier.type)) {
      setErreur('Format attendu : MP4 ou WebM.');
      return;
    }
    if (fichier.size > 20 * 1024 * 1024) {
      setErreur('La vidéo doit peser moins de 20 Mo.');
      return;
    }
    setEnCours(true); setErreur(null);
    try {
      const dataUrl = await new Promise<string>((ok, ko) => {
        const lecteur = new FileReader();
        lecteur.onload = () => ok(String(lecteur.result));
        lecteur.onerror = () => ko(new Error('Lecture du fichier impossible.'));
        lecteur.readAsDataURL(fichier);
      });
      const base64 = dataUrl.split(',')[1] ?? '';
      const r = await fetch('/api/proxy/dev/videos', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: fichier.type, data: base64, nom: fichier.name }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j?.detail ?? j?.title ?? 'Téléversement refusé.');
      onChange(j.url);
    } catch (e: any) {
      setErreur(e?.message ?? 'Téléversement impossible.');
    } finally {
      setEnCours(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div
      className="champ-video"
      onDragEnter={(e) => { e.preventDefault(); setSurvol(true); }}
      onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
      onDragLeave={() => setSurvol(false)}
      onDrop={(e) => {
        e.preventDefault(); setSurvol(false);
        const fichier = e.dataTransfer.files?.[0];
        if (fichier) traiter(fichier);
      }}
    >
      <input
        ref={input}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        hidden
        onChange={(e) => {
          const fichier = e.target.files?.[0];
          if (fichier) traiter(fichier);
        }}
      />

      {valeur ? (
        <>
          <video className="apercu-video" src={urlAffiche(valeur)} controls preload="metadata" />
          <div className="video-actions">
            <button type="button" onClick={() => input.current?.click()}>Remplacer</button>
            <button type="button" onClick={() => onChange('')}>Retirer</button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className={`depot-images video${survol ? ' survol' : ''}`}
          onClick={() => input.current?.click()}
          aria-label="Choisir une vidéo"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="6" width="12" height="12" rx="2" />
            <path d="m15 10 6-3v10l-6-3" />
          </svg>
          <b>{enCours ? 'Téléversement…' : 'Glisser la vidéo ici'}</b>
          <span>MP4 ou WebM · 20 Mo maximum</span>
        </button>
      )}

      {erreur && <p className="erreur">{erreur}</p>}
      <input
        className="lien-video"
        value={valeur}
        onChange={(e) => onChange(e.target.value)}
        placeholder="ou coller un lien vidéo (https://…)"
        aria-label="Lien de la vidéo"
      />
      <p className="aide">
        Optionnelle. Elle s’ouvre depuis la fiche de l’application. Une vidéo téléversée
        est stockée avec les visuels de l’application.
      </p>
    </div>
  );
}
