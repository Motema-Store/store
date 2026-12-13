'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ChampImages } from './champ-images';
import { ChampVideo } from './champ-video';
import { Etapes } from './etapes';

type Categorie = { id: string; libelle: string; rubrique: string };
type Secteur = { id: string; libelle: string };

export function FormulaireApp({ categories, secteurs }: { categories: Categorie[]; secteurs: Secteur[] }) {
  const router = useRouter();
  const [etape, setEtape] = useState(0);
  const [nom, setNom] = useState('');
  const [packageName, setPackageName] = useState('');
  const [rubrique, setRubrique] = useState<'APPLICATION' | 'JEU'>('APPLICATION');
  const [categorieId, setCategorieId] = useState(categories[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [icone, setIcone] = useState('');
  const [video, setVideo] = useState('');
  const [captures, setCaptures] = useState<string[]>([]);
  const [capturesTablette, setCapturesTablette] = useState<string[]>([]);
  const [ram, setRam] = useState(2048);
  const [typeEcran, setTypeEcran] = useState<'TOUS' | 'TELEPHONE' | 'TABLETTE'>('TOUS');
  const [choisis, setChoisis] = useState<string[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [pret, setPret] = useState(true);

  const filtrees = categories.filter((c) => c.rubrique === rubrique);

  function suivant() {
    if (etape === 0) {
      if (nom.trim().length < 2) return setErreur('Le nom de l’application est requis.');
      if (!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(packageName)) {
        return setErreur('L’identifiant de paquet doit ressembler à cd.editeur.application.');
      }
      if (!categorieId) return setErreur('Choisissez une catégorie.');
    }
    setErreur(null);
    setEtape((e) => Math.min(2, e + 1));
    setPret(false);
    setTimeout(() => setPret(true), 450);
  }

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    if (!pret) return;
    if (etape < 2) { suivant(); return; }
    if (!nom.trim() || !packageName.trim() || !categorieId) {
      setErreur('Revenez à l’étape Informations : un champ obligatoire manque.');
      return;
    }
    setErreur(null);
    setEnCours(true);
    const r = await fetch('/api/proxy/dev/apps', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        nom, packageName, rubrique,
        categorieId: categorieId || filtrees[0]?.id,
        descriptionCourte: description || undefined,
        iconeUrl: icone.trim() || undefined,
        videoUrl: video.trim() || undefined,
        hashtags: tags.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 12),
        captures,
        capturesTablette,
        ramMinMo: Number(ram) || 2048,
        typeEcran,
        secteurs: choisis,
      }),
    });
    const data = await r.json().catch(() => ({}));
    setEnCours(false);
    if (!r.ok) {
      setErreur(data?.detail ?? data?.title ?? 'Création refusée.');
      return;
    }
    router.push(`/apps/${data.id}`);
    router.refresh();
  }

  return (
    <form className="form" onSubmit={envoyer}>
      <div className="full">
        <Etapes etapes={['Informations', 'Visuels', 'Secteurs']} courante={etape} />
      </div>

      {etape === 0 && (
        <>
          <label>
            <span>Nom de l’application</span>
            <input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={60}
              placeholder="Lipa" autoFocus />
          </label>
          <label>
            <span>Identifiant de paquet</span>
            <input className="mono" value={packageName} onChange={(e) => setPackageName(e.target.value)}
              pattern="^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$"
              placeholder="cd.motema.lipa" />
            <div className="aide">Définitif après création. Format : cd.editeur.application</div>
          </label>
          <div className="full choix-rubrique">
            <button type="button"
              className={`choix-carte${rubrique === 'APPLICATION' ? ' actif' : ''}`}
              onClick={() => { setRubrique('APPLICATION'); setCategorieId(categories.find((c) => c.rubrique === 'APPLICATION')?.id ?? ''); }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="3" width="16" height="18" rx="2.5" /><path d="M9 18h6" />
              </svg>
              <b>Application</b><span>Outil, service, utilitaire</span>
            </button>
            <button type="button"
              className={`choix-carte${rubrique === 'JEU' ? ' actif' : ''}`}
              onClick={() => { setRubrique('JEU'); setCategorieId(categories.find((c) => c.rubrique === 'JEU')?.id ?? ''); }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M7 8h10a5 5 0 0 1 4.6 7l-1 2.2a2.4 2.4 0 0 1-4.1.6L14.6 16H9.4l-1.9 1.8a2.4 2.4 0 0 1-4.1-.6L2.4 15A5 5 0 0 1 7 8Z" />
                <path d="M7 12v3M5.5 13.5h3M16 12h.01M18 14h.01" />
              </svg>
              <b>Jeu</b><span>Jeux et divertissement</span>
            </button>
          </div>
          <label>
            <span>Catégorie</span>
            <select value={categorieId} onChange={(e) => setCategorieId(e.target.value)}>
              {filtrees.map((c) => <option key={c.id} value={c.id}>{c.libelle}</option>)}
            </select>
          </label>
          <label>
            <span>RAM minimale</span>
            <input type="number" min={512} max={16384} step={256} value={ram}
              onChange={(e) => setRam(Number(e.target.value))} />
            <div className="aide">En Mo. 2048 Mo = 2 Go.</div>
          </label>
          <label>
            <span>Type d’écran</span>
            <select value={typeEcran} onChange={(e) => setTypeEcran(e.target.value as any)}>
              <option value="TOUS">Téléphone et tablette</option>
              <option value="TELEPHONE">Téléphone uniquement</option>
              <option value="TABLETTE">Tablette uniquement</option>
            </select>
          </label>
          <label className="full">
            <span>Description courte · 80 caractères</span>
            <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={80}
              placeholder="Facturation, devis et reçus pour les commerces." />
          </label>
          <label className="full">
            <span>Tags et mots-clés · séparés par des virgules</span>
            <input value={tags} onChange={(e) => setTags(e.target.value)}
              placeholder="facturation, devis, commerce, kinshasa" />
            <div className="aide">
              Ils servent à la recherche, aux applications similaires et aux recommandations. 12 tags maximum, 24 caractères chacun.
            </div>
          </label>
        </>
      )}

      {etape === 1 && (
        <>
          <div className="full rangee-visuels">
            <div>
              <span className="etiquette-champ">Logo</span>
              <ChampImages valeurs={icone ? [icone] : []} onChange={(v) => setIcone(v[0] ?? '')}
                cible="logo" max={1} />
            </div>
            <div>
              <span className="etiquette-champ">Vidéo de présentation · optionnelle</span>
              <ChampVideo valeur={video} onChange={setVideo} />
            </div>
          </div>
          <div className="full">
            <span className="etiquette-champ">Aperçus téléphone · 1080 × 1920 (9:16)</span>
            <ChampImages valeurs={captures} onChange={setCaptures} cible="capture" max={8} />
          </div>
          <div className="full">
            <span className="etiquette-champ">Aperçus tablette · 2048 × 1536 (4:3) · facultatifs</span>
            <ChampImages valeurs={capturesTablette} onChange={setCapturesTablette} cible="capture" max={8} />
          </div>
        </>
      )}

      {etape === 2 && (
        <>
          <div className="full">
            <span className="etiquette-champ">Secteurs concernés · facultatif</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {secteurs.map((s) => {
                const actif = choisis.includes(s.id);
                return (
                  <button type="button" key={s.id}
                    onClick={() => setChoisis(actif ? choisis.filter((x) => x !== s.id) : [...choisis, s.id])}
                    className={`puce-secteur${actif ? ' actif' : ''}`}>{s.libelle}</button>
                );
              })}
            </div>
          </div>
          <div className="full recap-etape">
            <div>
              <span className="etiquette-champ">Récapitulatif</span>
              <b>{nom || 'Sans nom'}</b>
              <p className="mono" style={{ margin: '2px 0 0' }}>{packageName || '—'}</p>
            </div>
            <div className="recap-details">
              <span>{(categorieId ? filtrees.find((c) => c.id === categorieId)?.libelle : null) ?? '—'}</span>
              <span>{captures.length} aperçu{captures.length > 1 ? 's' : ''} téléphone</span>
              <span>{capturesTablette.length} tablette</span>
              <span>{tags.split(',').filter((x) => x.trim()).length} tags</span>
              <span>{icone ? 'logo fourni' : 'sans logo'}</span>
              <span>{video ? 'vidéo fournie' : 'sans vidéo'}</span>
              <span>{choisis.length} secteur{choisis.length > 1 ? 's' : ''}</span>
              <span>{ram} Mo RAM</span>
              <span>{typeEcran === 'TOUS' ? 'tous écrans' : typeEcran.toLowerCase()}</span>
            </div>
          </div>
        </>
      )}

      {erreur && <p className="erreur full">{erreur}</p>}

      <div className="full actions-etapes">
        {etape > 0 && (
          <button className="btn out" type="button" onClick={() => { setErreur(null); setEtape((e) => e - 1); setPret(true); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
            Retour
          </button>
        )}
        {etape < 2 ? (
          <button className="btn" type="button" onClick={suivant}>
            Continuer
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
          </button>
        ) : (
          <button className="btn" type="submit" disabled={enCours || !pret}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
            {enCours ? 'Création…' : 'Créer l’application'}
          </button>
        )}
        <button className="btn out" type="button" onClick={() => router.push('/')}>Annuler</button>
      </div>
    </form>
  );
}
