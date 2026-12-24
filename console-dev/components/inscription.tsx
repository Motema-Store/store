'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function Inscription() {
  const router = useRouter();
  const [type, setType] = useState<'INDIVIDUEL' | 'ENTREPRISE'>('INDIVIDUEL');
  const [nom, setNom] = useState('');
  const [nomPublic, setNomPublic] = useState('');
  const [pays, setPays] = useState('CD');
  const [ville, setVille] = useState('Kinshasa');
  const [telephone, setTelephone] = useState('+243');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [description, setDescription] = useState('');
  const [siteInternet, setSiteInternet] = useState('');
  const [erreur, setErreur] = useState('');
  const [enCours, setEnCours] = useState(false);

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur(''); setEnCours(true);
    const r = await fetch('/api/proxy/dev/accounts', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        type, nom, nomPublic, pays: pays.toUpperCase(), ville, telephone, email, motDePasse,
        description: description || undefined,
        siteInternet: siteInternet || undefined,
      }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      setEnCours(false);
      setErreur(d?.detail ?? d?.title ?? 'Inscription refusée.');
      return;
    }
    // Ouverture automatique de la session du nouveau développeur.
    const session = await fetch('/api/session', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, motDePasse }),
    });
    setEnCours(false);
    if (!session.ok) { router.push('/login'); return; }
    router.push('/');
    router.refresh();
  }

  return (
    <div className="connexion">
      <div className="carte-connexion" style={{ maxWidth: 620 }}>
        <div className="brand">
          <img className="glyph" src="/logo-motema.png" alt="Motema Store" />
          <div><b>Motema Store</b><span>Espace développeur</span></div>
        </div>
        <h1>Créer un compte développeur</h1>
        <p className="lede">Inscrivez votre studio ou votre entreprise, puis publiez vos applications
          et proposez-les au sponsoring. Aucune validation préalable n’est demandée pour créer le compte.</p>
        <form onSubmit={envoyer} className="form">
          <label>
            <span>Type de compte</span>
            <select value={type} onChange={(e) => setType(e.target.value as any)}>
              <option value="INDIVIDUEL">Développeur individuel</option>
              <option value="ENTREPRISE">Entreprise / studio</option>
            </select>
          </label>
          <label>
            <span>Nom légal</span>
            <input value={nom} onChange={(e) => setNom(e.target.value)} required minLength={2} maxLength={120} />
          </label>
          <label>
            <span>Nom public</span>
            <input value={nomPublic} onChange={(e) => setNomPublic(e.target.value)} required minLength={2} maxLength={80}
              placeholder="La Vitrine Labs" />
          </label>
          <label>
            <span>Courriel</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email"
              placeholder="vous@exemple.cd" />
          </label>
          <label>
            <span>Mot de passe · 10 caractères minimum</span>
            <input type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} required minLength={10}
              autoComplete="new-password" />
          </label>
          <label>
            <span>Téléphone</span>
            <input value={telephone} onChange={(e) => setTelephone(e.target.value)} required placeholder="+243811234567" />
          </label>
          <label>
            <span>Pays · code 2 lettres</span>
            <input value={pays} onChange={(e) => setPays(e.target.value.toUpperCase().slice(0, 2))} required maxLength={2} />
          </label>
          <label>
            <span>Ville</span>
            <input value={ville} onChange={(e) => setVille(e.target.value)} required maxLength={60} />
          </label>
          <label className="full">
            <span>Site ou page publique · facultatif</span>
            <input type="url" value={siteInternet} onChange={(e) => setSiteInternet(e.target.value)}
              placeholder="https://mon-studio.cd" />
          </label>
          <label className="full">
            <span>Présentation · facultatif</span>
            <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={600}
              placeholder="Quelques mots sur votre studio et vos applications." />
          </label>
          {erreur && <p className="erreur full">{erreur}</p>}
          <div className="full" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button className="btn" type="submit" disabled={enCours}>
              {enCours ? 'Création du compte…' : 'Créer mon espace développeur'}
            </button>
            <Link href="/login" className="btn out">J’ai déjà un compte</Link>
          </div>
        </form>
        <p className="pied">Tout développeur peut s’inscrire et soumettre ses applications à validation.</p>
      </div>
    </div>
  );
}
