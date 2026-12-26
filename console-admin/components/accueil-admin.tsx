'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppNom } from '@/components/identite';

type Section = { titre: string; ordre: number; visible: boolean };
type Element = {
  id: string; titre: string; description: string | null;
  applicationId: string | null; applicationNom: string | null; applicationIcone?: string | null;
  reduction: string | null; debutLe: string; finLe: string; actif: boolean; expire: boolean;
};
type App = { id: string; nom: string };

function dateLocale(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function BlocEditorial({
  type, titre, elements, apps,
}: { type: 'evenement' | 'offre'; titre: string; elements: Element[]; apps: App[] }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [form, setForm] = useState({
    titre: '', description: '', applicationId: '', reduction: '',
    debutLe: '', finLe: '',
  });
  const [etat, setEtat] = useState<'idle' | 'envoi' | 'erreur'>('idle');
  const [message, setMessage] = useState('');

  async function creer() {
    setEtat('envoi'); setMessage('');
    const corps = {
      titre: form.titre,
      description: form.description || null,
      applicationId: form.applicationId || null,
      reduction: type === 'offre' ? (form.reduction || null) : null,
      debutLe: new Date(form.debutLe).toISOString(),
      finLe: new Date(form.finLe).toISOString(),
      actif: true,
    };
    const r = await fetch(`/api/proxy/admin/editorial/${type}`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(corps),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      setEtat('erreur');
      setMessage(j?.detail ?? j?.message ?? 'Création refusée.');
      return;
    }
    setEtat('idle');
    setOuvert(false);
    setForm({ titre: '', description: '', applicationId: '', reduction: '', debutLe: '', finLe: '' });
    router.refresh();
  }

  async function supprimer(id: string) {
    const r = await fetch(`/api/proxy/admin/editorial/${type}/${id}`, { method: 'DELETE' });
    if (r.ok) router.refresh();
  }

  async function basculer(e: Element) {
    const r = await fetch(`/api/proxy/admin/editorial/${type}/${e.id}`, {
      method: 'PUT', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        titre: e.titre, description: e.description,
        applicationId: e.applicationId, reduction: e.reduction,
        debutLe: e.debutLe, finLe: e.finLe, actif: !e.actif,
      }),
    });
    if (r.ok) router.refresh();
  }

  return (
    <section className="panel" style={{ marginBottom: 16 }}>
      <div className="panel-head">
        <b>{titre}</b>
        <button className="btn sm" onClick={() => setOuvert((v) => !v)}>
          {ouvert ? 'Fermer' : 'Nouveau'}
        </button>
      </div>

      {ouvert && (
        <div style={{ padding: 14, borderBottom: '1px solid var(--line)' }}>
          <div className="form">
            <label className="full">
              <span>Titre</span>
              <input value={form.titre} onChange={(e) => setForm({ ...form, titre: e.target.value })}
                placeholder={type === 'offre' ? 'Lipa à moitié prix' : 'Semaine du jeu Motema'} />
            </label>
            <label className="full">
              <span>Description</span>
              <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Une phrase courte affichée sur le bandeau." />
            </label>
            <label>
              <span>Application associée</span>
              <select value={form.applicationId} onChange={(e) => setForm({ ...form, applicationId: e.target.value })}>
                <option value="">Aucune</option>
                {apps.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}
              </select>
            </label>
            {type === 'offre' && (
              <label>
                <span>Réduction affichée</span>
                <input value={form.reduction} onChange={(e) => setForm({ ...form, reduction: e.target.value })}
                  placeholder="-50 %" />
              </label>
            )}
            <label>
              <span>Début</span>
              <input type="datetime-local" value={form.debutLe}
                onChange={(e) => setForm({ ...form, debutLe: e.target.value })} />
            </label>
            <label>
              <span>Fin</span>
              <input type="datetime-local" value={form.finLe}
                onChange={(e) => setForm({ ...form, finLe: e.target.value })} />
            </label>
          </div>
          {etat === 'erreur' && <p className="erreur">{message}</p>}
          <div style={{ marginTop: 10 }}>
            <button className="btn" disabled={etat === 'envoi' || !form.titre || !form.debutLe || !form.finLe}
              onClick={creer}>
              {etat === 'envoi' ? 'Envoi…' : 'Publier'}
            </button>
          </div>
        </div>
      )}

      {elements.length === 0 ? (
        <div className="vide">Aucun contenu. Le bandeau n’apparaît pas tant qu’il n’y a rien.</div>
      ) : (
        <table>
          <thead>
            <tr><th>Titre</th><th>Application</th><th>Période</th><th>Statut</th><th></th></tr>
          </thead>
          <tbody>
            {elements.map((e) => (
              <tr key={e.id}>
                <td><b>{e.titre}</b>{e.reduction ? <span className="tag" style={{ marginLeft: 6 }}>{e.reduction}</span> : null}</td>
                <td className="sub">{e.applicationNom ? <AppNom nom={e.applicationNom} icone={e.applicationIcone} /> : '—'}</td>
                <td className="sub">{dateLocale(e.debutLe)} → {dateLocale(e.finLe)}</td>
                <td>
                  <span className={`st ${e.actif && !e.expire ? 'ok' : 'neutre'}`}>
                    <i />{e.expire ? 'Expiré' : (e.actif ? 'Actif' : 'Inactif')}
                  </span>
                </td>
                <td className="r" style={{ whiteSpace: 'nowrap' }}>
                  <button className="lien" onClick={() => basculer(e)}>
                    {e.actif ? 'Désactiver' : 'Activer'}
                  </button>
                  {' · '}
                  <button className="lien" onClick={() => supprimer(e.id)}>Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function AccueilAdmin({
  sections, evenements, offres, apps,
}: { sections: Section[]; evenements: Element[]; offres: Element[]; apps: App[] }) {
  const router = useRouter();
  const [lignes, setLignes] = useState(sections);
  const [etat, setEtat] = useState<'idle' | 'envoi' | 'ok' | 'erreur'>('idle');

  function modifier(i: number, champ: 'ordre' | 'visible', valeur: number | boolean) {
    setLignes((l) => l.map((s, j) => (j === i ? { ...s, [champ]: valeur } : s)));
    setEtat('idle');
  }

  async function enregistrer() {
    setEtat('envoi');
    const r = await fetch('/api/proxy/admin/accueil/sections', {
      method: 'PUT', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sections: lignes }),
    });
    setEtat(r.ok ? 'ok' : 'erreur');
    if (r.ok) router.refresh();
  }

  return (
    <>
      <section className="panel" style={{ marginBottom: 16 }}>
        <div className="panel-head">
          <b>Ordre et visibilité des sections</b>
          <button className="btn sm" onClick={enregistrer} disabled={etat === 'envoi'}>
            {etat === 'envoi' ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
        <table>
          <thead>
            <tr><th>Section</th><th>Ordre</th><th>Visible</th></tr>
          </thead>
          <tbody>
            {lignes.map((s, i) => (
              <tr key={s.titre}>
                <td><b>{s.titre}</b></td>
                <td style={{ width: 110 }}>
                  <input type="number" min={0} max={999} value={s.ordre}
                    onChange={(e) => modifier(i, 'ordre', Number(e.target.value))} />
                </td>
                <td style={{ width: 90 }}>
                  <input type="checkbox" checked={s.visible} style={{ width: 18, height: 18, minHeight: 0 }}
                    onChange={(e) => modifier(i, 'visible', e.target.checked)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="aide" style={{ padding: '10px 14px' }}>
          Les numéros les plus faibles passent en premier. Une section masquée disparaît de l’accueil sans laisser de trou.
          {etat === 'ok' && ' Enregistré.'}
          {etat === 'erreur' && ' Enregistrement refusé.'}
        </p>
      </section>

      <BlocEditorial type="evenement" titre="Événements" elements={evenements} apps={apps} />
      <BlocEditorial type="offre" titre="Offres" elements={offres} apps={apps} />
    </>
  );
}
