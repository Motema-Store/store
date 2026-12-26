'use client';

import { AppNom } from '@/components/identite';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ChampMediaSponsoring } from './champ-media-sponsoring';
import type { MediaSponsoring } from './champ-media-sponsoring';

type App = { id: string; nom: string; statut: string };
type Option = { rang: number; prochaineDisponibilite: string; occupe: boolean };
type Categorie = { id: string; libelle: string; prochaineDisponibilite: string };
type Demande = {
  id: string; application: string; iconeUrl?: string | null; type: string; rang: number | null; categorie: string | null;
  dureeJours: number; statut: string; debutLe: string | null; finLe: string | null; motif: string | null;
};
type Options = { carrousel: Option[]; categories: Categorie[]; durees: number[]; gratuit: boolean };

const STATUTS: Record<string, string> = {
  DEMANDE: 'En attente', APPROUVE: 'Approuvée', ACTIF: 'Active', TERMINE: 'Terminée',
  REFUSE: 'Refusée', ANNULE: 'Annulée',
};

function date(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function DemandeSponsoring({ apps, options, demandes }: { apps: App[]; options: Options; demandes: Demande[] }) {
  const router = useRouter();
  const [applicationId, setApplicationId] = useState(apps[0]?.id ?? '');
  const [type, setType] = useState<'CARROUSEL' | 'CATEGORIE'>('CARROUSEL');
  const [rang, setRang] = useState(options.carrousel[0]?.rang ?? 1);
  const [categorieId, setCategorieId] = useState(options.categories[0]?.id ?? '');
  const [dureeJours, setDureeJours] = useState(options.durees[0] ?? 7);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [media, setMedia] = useState<MediaSponsoring | null>(null);

  const slot = options.carrousel.find((c) => c.rang === rang);
  const cat = options.categories.find((c) => c.id === categorieId);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    if (!media) { setErreur('Ajoutez une image ou une vidéo 16:9 pour accompagner la demande.'); return; }
    setErreur(''); setMessage(''); setEnCours(true);
    const r = await fetch('/api/proxy/dev/sponsorings', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        applicationId,
        type,
        rang: type === 'CARROUSEL' ? Number(rang) : undefined,
        categorieId: type === 'CATEGORIE' ? categorieId : undefined,
        dureeJours: Number(dureeJours),
        mediaUrl: media.url, mediaType: media.type,
        mediaLargeur: media.largeur, mediaHauteur: media.hauteur,
      }),
    });
    const d = await r.json().catch(() => ({}));
    setEnCours(false);
    if (!r.ok) { setErreur(d?.detail ?? d?.title ?? 'Demande refusée.'); return; }
    setMessage(`Demande enregistrée. Début estimé : ${date(d.debutLe)}${d.gratuit ? ' · gratuit' : ''}.`);
    router.refresh();
  }

  async function annuler(id: string) {
    const r = await fetch(`/api/proxy/dev/sponsorings/${id}`, { method: 'DELETE' });
    if (r.ok) router.refresh();
  }

  return (
    <div>
      <form className="form" onSubmit={envoyer}>
        <label>
          <span>Application à promouvoir</span>
          <select value={applicationId} onChange={(e) => setApplicationId(e.target.value)} required>
            {apps.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}
          </select>
        </label>
        <label>
          <span>Format</span>
          <select value={type} onChange={(e) => setType(e.target.value as any)}>
            <option value="CARROUSEL">Carrousel · rang 1 à 10</option>
            <option value="CATEGORIE">Publicité dans une catégorie</option>
          </select>
        </label>
        {type === 'CARROUSEL' ? (
          <label>
            <span>Rang souhaité</span>
            <select value={rang} onChange={(e) => setRang(Number(e.target.value))}>
              {options.carrousel.map((c) => (
                <option key={c.rang} value={c.rang}>
                  Rang {c.rang} · {c.occupe ? `libre le ${date(c.prochaineDisponibilite)}` : 'disponible maintenant'}
                </option>
              ))}
            </select>
            <div className="aide">Début estimé : {slot ? date(slot.prochaineDisponibilite) : '—'}</div>
          </label>
        ) : (
          <label>
            <span>Catégorie</span>
            <select value={categorieId} onChange={(e) => setCategorieId(e.target.value)}>
              {options.categories.map((c) => (
                <option key={c.id} value={c.id}>{c.libelle} · libre le {date(c.prochaineDisponibilite)}</option>
              ))}
            </select>
            <div className="aide">Début estimé : {cat ? date(cat.prochaineDisponibilite) : '—'}</div>
          </label>
        )}
        <div className="full">
          <span className="etiquette-champ">Visuel publicitaire · image ou vidéo 16:9</span>
          <ChampMediaSponsoring valeur={media} onChange={setMedia} />
        </div>
        <label>
          <span>Durée souhaitée</span>
          <select value={dureeJours} onChange={(e) => setDureeJours(Number(e.target.value))}>
            {options.durees.map((d) => <option key={d} value={d}>{d} jours</option>)}
          </select>
        </label>
        <div className="full" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <button className="btn" type="submit" disabled={enCours || !applicationId}>
            {enCours ? 'Envoi…' : 'Demander le sponsoring'}
          </button>
          <span className="aide">Gratuit pendant la phase de lancement · paiements désactivés.</span>
        </div>
        {erreur && <p className="erreur full">{erreur}</p>}
        {message && <p className="sub full" style={{ color: 'var(--ok)' }}>{message}</p>}
      </form>

      <section className="panel" style={{ marginTop: 18 }}>
        <div className="panel-head"><b>Mes demandes et campagnes</b><span>{demandes.length}</span></div>
        {demandes.length === 0 ? <div className="vide">Aucune demande de sponsoring pour l’instant.</div> : (
          <table>
            <thead><tr><th>Application</th><th>Format</th><th>Début</th><th>Fin</th><th>Durée</th><th>Statut</th><th></th></tr></thead>
            <tbody>
              {demandes.map((d) => (
                <tr key={d.id}>
                  <td><AppNom nom={d.application} icone={d.iconeUrl} /></td>
                  <td>{d.type === 'CARROUSEL' ? `Carrousel · rang ${d.rang}` : `Catégorie · ${d.categorie ?? '—'}`}</td>
                  <td className="sub">{date(d.debutLe)}</td>
                  <td className="sub">{date(d.finLe)}</td>
                  <td>{d.dureeJours} j</td>
                  <td><span className={`tag ${d.statut === 'APPROUVE' || d.statut === 'ACTIF' ? 'ok' : ''}`}>{STATUTS[d.statut] ?? d.statut}</span></td>
                  <td className="r">
                    {d.statut === 'DEMANDE' && <button className="btn sm out" type="button" onClick={() => annuler(d.id)}>Annuler</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
