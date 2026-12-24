'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ChampImages } from './champ-images';
import { ChampVideo } from './champ-video';

type App = {
  id: string;
  iconeUrl?: string | null;
  videoUrl?: string | null;
  captures?: string[];
  capturesTablette?: string[];
  hashtags?: string[];
  ramMinMo?: number | null;
  typeEcran?: string | null;
  descriptionLongue?: string | null;
  resume?: string | null;
};

export function PresentationApp({ app }: { app: App }) {
  const router = useRouter();
  const [logo, setLogo] = useState(app.iconeUrl ?? '');
  const [video, setVideo] = useState(app.videoUrl ?? '');
  const [captures, setCaptures] = useState<string[]>(app.captures ?? []);
  const [tablette, setTablette] = useState<string[]>(app.capturesTablette ?? []);
  const [tags, setTags] = useState((app.hashtags ?? []).join(', '));
  const [ram, setRam] = useState(app.ramMinMo ?? 2048);
  const [typeEcran, setTypeEcran] = useState(app.typeEcran ?? 'TOUS');
  const [descriptionLongue, setDescriptionLongue] = useState(app.descriptionLongue ?? '');
  const [etat, setEtat] = useState<'idle' | 'envoi' | 'ok' | 'erreur'>('idle');
  const [message, setMessage] = useState('');

  async function enregistrer() {
    setEtat('envoi'); setMessage('');
    const r = await fetch(`/api/proxy/dev/apps/${app.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        iconeUrl: logo || undefined,
        videoUrl: video || undefined,
        captures,
        capturesTablette: tablette,
        hashtags: tags.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 12),
        ramMinMo: Number(ram) || 2048,
        typeEcran,
        descriptionLongue,
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setEtat('erreur'); setMessage(j?.detail ?? j?.title ?? 'Enregistrement refusé.');
      return;
    }
    setEtat('ok'); setMessage('Présentation mise à jour. Le nouveau logo apparaît dans le store.');
    router.refresh();
  }

  return (
    <section className="panel">
      <div className="panel-head"><b>Présentation de l’application</b><span>logo, vidéo, aperçus</span></div>
      <div className="panel-body">
        <div className="presentation-grid">
          <div>
            <span className="etiquette-champ">Logo · 512 × 512</span>
            <ChampImages valeurs={logo ? [logo] : []} onChange={(v) => setLogo(v[0] ?? '')} cible="logo" max={1} />
          </div>
          <div>
            <span className="etiquette-champ">Vidéo de présentation</span>
            <ChampVideo valeur={video} onChange={setVideo} />
          </div>
          <div>
            <span className="etiquette-champ">RAM minimale</span>
            <input type="number" min={512} max={16384} step={256} value={ram}
              onChange={(e) => setRam(Number(e.target.value))} />
            <div className="aide">En Mo.</div>
          </div>
          <div>
            <span className="etiquette-champ">Type d’écran</span>
            <select value={typeEcran} onChange={(e) => setTypeEcran(e.target.value)}>
              <option value="TOUS">Téléphone et tablette</option>
              <option value="TELEPHONE">Téléphone uniquement</option>
              <option value="TABLETTE">Tablette uniquement</option>
            </select>
          </div>
          <div className="full">
            <span className="etiquette-champ">Tags et mots-clés · séparés par des virgules</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)}
              placeholder="facturation, devis, commerce" />
          </div>
          <div className="full">
            <span className="etiquette-champ">Aperçus téléphone · 1080 × 1920</span>
            <ChampImages valeurs={captures} onChange={setCaptures} cible="capture" max={8} />
          </div>
          <div className="full">
            <span className="etiquette-champ">Aperçus tablette · 2048 × 1536</span>
            <ChampImages valeurs={tablette} onChange={setTablette} cible="capture" max={8} />
          </div>
        </div>
        <label className="full" style={{ marginTop: 12 }}>
          <span>Description longue</span>
          <textarea rows={4} value={descriptionLongue} maxLength={4000}
            onChange={(e) => setDescriptionLongue(e.target.value)}
            placeholder="Ce que fait l’application, pour qui, ce qui la distingue." />
          <div className="aide">Affichée sur la fiche du store. 4000 caractères maximum.</div>
        </label>
        <div className="presentation-actions">
          <button className="btn" type="button" onClick={enregistrer} disabled={etat === 'envoi'}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="m5 12 4 4L19 6" />
            </svg>
            {etat === 'envoi' ? 'Enregistrement…' : 'Enregistrer la présentation'}
          </button>
          {message && <span className={etat === 'erreur' ? 'erreur' : 'sub'}>{message}</span>}
        </div>
      </div>
    </section>
  );
}
