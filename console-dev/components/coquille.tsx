'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

type Compte = { nom: string; email?: string; role: string; editeurId: string | null };

const ICONES: Record<string, React.ReactNode> = {
  tableau: <><rect x="4" y="4" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" /></>,
  apps: <><path d="M6.5 3h7l4.5 4.5V21H6.5z" /><path d="M13.5 3v4.5H18" /></>,
  soumissions: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
  compte: <><circle cx="12" cy="8" r="4.2" /><path d="M4.6 21c1.2-4 3.9-6 7.4-6s6.2 2 7.4 6" /></>,
  promo: <><path d="M4 9v6h4l5 4V5L8 9H4Z" /><path d="M17 9a4 4 0 0 1 0 6" /></>,
  soleil: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" /></>,
  lune: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  doc: <><path d="M6.5 3h7l4.5 4.5V21H6.5z" /><path d="M13.5 3v4.5H18" /></>,
};

function Icone({ nom }: { nom: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONES[nom]}
    </svg>
  );
}

export function Coquille({
  compte, actif, children,
}: { compte: Compte; actif: 'tableau' | 'apps' | 'soumissions' | 'compte' | 'sponsoring' | 'documentation'; children: React.ReactNode }) {
  const router = useRouter();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  // Menu latéral repliable : ouvert par défaut sur grand écran, fermé sur mobile.
  const [ouvert, setOuvert] = useState(true);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    const t = (document.documentElement.dataset.theme as 'light' | 'dark') || 'light';
    setTheme(t);
    const large = window.matchMedia('(min-width: 901px)').matches;
    const pref = localStorage.getItem('motema-menu');
    setOuvert(large ? pref !== 'ferme' : false);
    setPret(true);
  }, []);

  function basculerMenu() {
    setOuvert((v) => {
      const suivant = !v;
      if (window.matchMedia('(min-width: 901px)').matches) {
        localStorage.setItem('motema-menu', suivant ? 'ouvert' : 'ferme');
      }
      return suivant;
    });
  }

  function basculerTheme() {
    const suivant = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = suivant;
    localStorage.setItem('motema-theme', suivant);
    setTheme(suivant);
  }

  async function deconnecter() {
    await fetch('/api/session', { method: 'DELETE' });
    router.push('/login');
    router.refresh();
  }

  const initiales = compte.nom.split(' ').map((m) => m[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className={`shell${ouvert ? '' : ' ferme'}${pret ? ' pret' : ''}`}>
      <aside id="nav-principal" className={`side${ouvert ? ' ouvert' : ''}`}>
        <div className="brand">
          <img className="glyph" src="/logo-motema.png" alt="Motema Store" />
          <div><b>Motema Store</b><span>Console développeur</span></div>
          <button className="plier" onClick={basculerMenu} aria-label="Réduire le menu" title="Réduire le menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>
        </div>
        <nav>
          <Link href="/" className={actif === 'tableau' ? 'on' : ''}><Icone nom="tableau" />Tableau de bord</Link>
          <Link href="/apps" className={actif === 'apps' ? 'on' : ''}><Icone nom="apps" />Applications</Link>
          <Link href="/submissions" className={actif === 'soumissions' ? 'on' : ''}><Icone nom="soumissions" />Soumissions</Link>
          <Link href="/sponsoring" className={actif === 'sponsoring' ? 'on' : ''}><Icone nom="promo" />Sponsoring</Link>
          <Link href="/compte" className={actif === 'compte' ? 'on' : ''}><Icone nom="compte" />Profil éditeur</Link>
          <Link href="/documentation" className={actif === 'documentation' ? 'on' : ''}><Icone nom="doc" />Documentation</Link>
        </nav>
        <div className="foot">
          <div className="compte">
            <span className="avatar">{initiales}</span>
            <div><b>{compte.nom}</b><span>{compte.role}</span></div>
          </div>
          <div className="foot-actions">
            <button onClick={basculerTheme} aria-label="Changer de thème" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
                strokeLinecap="round" strokeLinejoin="round">{ICONES[theme === 'dark' ? 'soleil' : 'lune']}</svg>
              {theme === 'dark' ? 'Clair' : 'Sombre'}
            </button>
            <button onClick={deconnecter}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>Déconnexion</button>
          </div>
        </div>
      </aside>
      {ouvert && <button className="garde" onClick={basculerMenu} aria-label="Fermer le menu" tabIndex={-1} />}
      <main className="main">
        <button className="menu-bouton" onClick={basculerMenu} aria-expanded={ouvert} aria-controls="nav-principal">
          <Icone nom="menu" />
          <span>Menu</span>
        </button>
        {children}
      </main>
    </div>
  );
}
