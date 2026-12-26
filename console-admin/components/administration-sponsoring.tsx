'use client';

import { useRouter } from 'next/navigation';
import { AppNom } from '@/components/identite';
import { useState } from 'react';

type Sp = {
  id: string; application: string; applicationId: string; editeur: string; type: string;
  iconeUrl?: string | null;
  rang: number | null; categorieId: string | null; categorie: string | null; dureeJours: number; statut: string;
  debutLe: string | null; finLe: string | null; gratuit: boolean; prixCentimes: number;
  mediaUrl: string | null; mediaType: string | null; mediaLargeur: number | null; mediaHauteur: number | null;
  motif: string | null; creeLe: string;
};

const STATUTS: Record<string, string> = {
  DEMANDE: 'En attente', APPROUVE: 'Approuvée', ACTIF: 'Active', TERMINE: 'Terminée',
  REFUSE: 'Refusée', ANNULE: 'Annulée',
};
const FILTRES = ['', 'DEMANDE', 'APPROUVE', 'ACTIF', 'TERMINE', 'REFUSE', 'ANNULE'];

function court(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export function AdministrationSponsoring({ campaigns, categories }: { campaigns: Sp[]; categories: { id: string; libelle: string }[] }) {
  const router = useRouter();
  const [filtre, setFiltre] = useState('');
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState<string | null>(null);
  const listes = filtre === '' ? campaigns : campaigns.filter((c) => c.statut === filtre);

  async function modifier(id: string, corps: any) {
    setErreur(''); setEnCours(id);
    const r = await fetch(`/api/proxy/admin/sponsorings/${id}`, {
      method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps),
    });
    const d = await r.json().catch(() => ({}));
    setEnCours(null);
    if (!r.ok) { setErreur(d?.detail ?? 'Modification refusée.'); return; }
    setOuvert(null); router.refresh();
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {FILTRES.map((f) => (
          <button key={f || 'tous'} type="button"
            className={`btn sm ${filtre === f ? '' : 'out'}`}
            onClick={() => setFiltre(f)}>
            {f === '' ? 'Toutes' : STATUTS[f]}
            <span style={{ opacity: .65 }}>{f === '' ? campaigns.length : campaigns.filter((c) => c.statut === f).length}</span>
          </button>
        ))}
      </div>
      {erreur && <p className="erreur" style={{ marginBottom: 10 }}>{erreur}</p>}
      <section className="panel">
        <div className="panel-head"><b>Demandes et campagnes</b><span>{listes.length}</span></div>
        {listes.length === 0 ? <div className="vide">Aucune campagne pour ce filtre.</div> : (
          <table>
            <thead><tr><th>Application</th><th>Format</th><th>Début</th><th>Fin</th><th>Statut</th><th></th></tr></thead>
            <tbody>
              {listes.map((c) => {
                const modifiable = ['DEMANDE', 'APPROUVE', 'ACTIF'].includes(c.statut);
                const details = (
                  <tr>
                    <td colSpan={6} style={{ background: 'var(--tint)' }}>
                      <div className="form" style={{ padding: '4px 0' }}>
                        <label><span>Début</span>
                          <input type="datetime-local" defaultValue={c.debutLe ? c.debutLe.slice(0, 16) : ''}
                            id={`debut-${c.id}`} /></label>
                        <label><span>Fin</span>
                          <input type="datetime-local" defaultValue={c.finLe ? c.finLe.slice(0, 16) : ''}
                            id={`fin-${c.id}`} /></label>
                        {c.type === 'CARROUSEL' && (
                          <label><span>Rang</span>
                            <input type="number" min={1} max={10} defaultValue={c.rang ?? 1} id={`rang-${c.id}`} /></label>
                        )}
                        {c.type === 'CATEGORIE' && (
                          <label><span>Catégorie</span>
                            <select defaultValue={c.categorieId ?? ''} id={`cat-${c.id}`}>
                              {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.libelle}</option>)}
                            </select></label>
                        )}
                        <label><span>Durée · jours</span>
                          <input type="number" min={1} max={365} defaultValue={c.dureeJours} id={`duree-${c.id}`} /></label>
                        {c.mediaUrl && (
                          <div className="full">
                            <span>Visuel publicitaire · {c.mediaType} {c.mediaLargeur}×{c.mediaHauteur}</span>
                            <div style={{ aspectRatio: '16 / 9', maxWidth: 360, overflow: 'hidden', borderRadius: 10, background: '#07256B' }}>
                              {c.mediaType === 'VIDEO' ? (
                                <video src={c.mediaUrl} controls muted style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                              ) : (
                                <img src={c.mediaUrl} alt="Visuel sponsoring" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                              )}
                            </div>
                          </div>
                        )}
                        <div className="full" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button className="btn sm" type="button" disabled={enCours === c.id}
                            onClick={() => {
                              const debut = (document.getElementById(`debut-${c.id}`) as HTMLInputElement)?.value;
                              const fin = (document.getElementById(`fin-${c.id}`) as HTMLInputElement)?.value;
                              const rang = (document.getElementById(`rang-${c.id}`) as HTMLInputElement)?.value;
                              const duree = (document.getElementById(`duree-${c.id}`) as HTMLInputElement)?.value;
                              const cat = (document.getElementById(`cat-${c.id}`) as HTMLInputElement)?.value;
                              modifier(c.id, {
                                debutLe: debut ? new Date(debut).toISOString() : null,
                                finLe: fin ? new Date(fin).toISOString() : null,
                                rang: c.type === 'CARROUSEL' && rang ? Number(rang) : undefined,
                                categorieId: c.type === 'CATEGORIE' && cat ? cat : undefined,
                                dureeJours: duree ? Number(duree) : undefined,
                              });
                            }}>Enregistrer</button>
                          {c.statut === 'DEMANDE' && (
                            <>
                              <button className="btn sm" type="button" disabled={enCours === c.id}
                                onClick={() => modifier(c.id, { statut: 'APPROUVE' })}>Approuver</button>
                              <button className="btn sm out" type="button" disabled={enCours === c.id}
                                onClick={() => modifier(c.id, { statut: 'REFUSE', motif: 'Refusée par l’administration' })}>Refuser</button>
                            </>
                          )}
                          {c.statut === 'APPROUVE' && (
                            <button className="btn sm out" type="button" disabled={enCours === c.id}
                              onClick={() => modifier(c.id, { statut: 'ACTIF' })}>Démarrer</button>
                          )}
                          {['APPROUVE', 'ACTIF'].includes(c.statut) && (
                            <button className="btn sm danger" type="button" disabled={enCours === c.id}
                              onClick={() => modifier(c.id, { statut: 'TERMINE', motif: 'Coupée par l’administration' })}>
                              Couper maintenant
                            </button>
                          )}
                          <button className="btn sm out" type="button" onClick={() => setOuvert(null)}>Fermer</button>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
                return (
                  <>
                    <tr key={c.id}>
                      <td><AppNom nom={c.application} icone={c.iconeUrl} sous={c.editeur} /></td>
                      <td>{c.type === 'CARROUSEL' ? `Carrousel · rang ${c.rang ?? '—'}` : `Catégorie · ${c.categorie ?? '—'}`}</td>
                      <td className="sub">{court(c.debutLe)}</td>
                      <td className="sub">{court(c.finLe)}</td>
                      <td><span className={`tag ${c.statut === 'APPROUVE' || c.statut === 'ACTIF' ? 'ok' : c.statut === 'REFUSE' ? 'bad' : ''}`}>{STATUTS[c.statut] ?? c.statut}</span>
                        <div className="sub">{c.gratuit ? 'Gratuit' : `${(c.prixCentimes / 100).toFixed(2)} CDF`}</div></td>
                      <td className="r">
                        {modifiable && <button className="btn sm out" type="button" onClick={() => setOuvert(ouvert === c.id ? null : c.id)}>
                          {ouvert === c.id ? 'Fermer' : 'Gérer'}
                        </button>}
                      </td>
                    </tr>
                    {ouvert === c.id && details}
                  </>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
      <p className="aide" style={{ marginTop: 8 }}>
        Les places actives apparaissent dans le carrousel (rangs 1 à 10) et dans la section de leur catégorie.
        Couper une campagne la termine immédiatement ; l’administration peut déplacer les dates et les rangs.
      </p>
    </div>
  );
}
