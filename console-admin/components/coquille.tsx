'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ROLES } from '@/lib/format';

type Compte = { nom: string; role: string; email?: string };

const ICONES: Record<string, React.ReactNode> = {
  accueil: <><path d="M4 11 12 4l8 7" /><path d="M6.5 9.5V20h11V9.5" /></>,
  tableau: <><rect x="4" y="4" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" /></>,
  file: <><path d="M4 6h16M4 12h16M4 18h10" /></>,
  editeurs: <><circle cx="9" cy="8.4" r="3.6" /><path d="M2.8 20c1-3.6 3.4-5.2 6.2-5.2s5.2 1.6 6.2 5.2" /><path d="M16 5.4a3.6 3.6 0 0 1 0 7" /></>,
  catalogue: <><path d="M3.5 12.5V4h8.5L20.5 12.5 12.5 20.5z" /><circle cx="7.6" cy="8" r="1.1" /></>,
  signalements: <><path d="M6 21V3.8" /><path d="M6 4h11.4l-1.6 4 1.6 4H6" /></>,
  utilisateurs: <><circle cx="12" cy="8" r="4.2" /><path d="M4.6 21c1.2-4 3.9-6 7.4-6s6.2 2 7.4 6" /></>,
  equipe: <><circle cx="9" cy="8.4" r="3.6" /><path d="M2.8 20c1-3.6 3.4-5.2 6.2-5.2s5.2 1.6 6.2 5.2" /><path d="M16 5.4a3.6 3.6 0 0 1 0 7" /></>,
  journal: <><path d="M6.5 3h7l4.5 4.5V21h-11.5z" /><path d="M13.5 3v4.5H18" /></>,
  promotions: <><path d="M4 9v6h4l5 4V5L8 9H4Z" /><path d="M17 9a4 4 0 0 1 0 6" /></>,
  avis: <><path d="M4 5h16v11H9l-5 4V5Z" /><path d="M8 9h8M8 12h5" /></>,
  parametres: <><circle cx="12" cy="12" r="3" /><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" /></>,
  soleil: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" /></>,
  lune: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />,
};

function Icone({ nom }: { nom: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONES[nom]}</svg>
  );
}

const LIENS: Array<[string, string, string]> = [
  ['/', 'tableau', 'Tableau de bord'],
  ['/accueil', 'accueil', 'Accueil'],
  ['/file', 'file', 'File de validation'],
  ['/editeurs', 'editeurs', 'Éditeurs'],
  ['/catalogue', 'catalogue', 'Catalogue'],
  ['/sponsoring', 'promotions', 'Sponsoring'],
  ['/signalements', 'signalements', 'Signalements'],
  ['/utilisateurs', 'utilisateurs', 'Utilisateurs'],
  ['/equipe', 'equipe', 'Administrateurs'],
  ['/journal', 'journal', 'Journal d’audit'],
  ['/avis', 'avis', 'Avis'],
  ['/parametres', 'parametres', 'Paramètres'],
];

export function Coquille({ compte, actif, children }: {
  compte: Compte; actif: string; children: React.ReactNode;
}) {
  const router = useRouter();
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [menuOuvert, setMenuOuvert] = useState(false);

  useEffect(() => {
    setTheme((document.documentElement.dataset.theme as 'light' | 'dark') || 'light');
  }, []);

  function basculer() {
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
    <div className="shell">
      <button
        className="menu-bouton"
        onClick={() => setMenuOuvert((v) => !v)}
        aria-expanded={menuOuvert}
        aria-controls="nav-principal"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        Menu
      </button>
      <div className={menuOuvert ? 'voile visible' : 'voile'} onClick={() => setMenuOuvert(false)} aria-hidden="true" />
      <aside id="nav-principal" className={menuOuvert ? 'side ouvert' : 'side'}>
        <button className="fermer-menu" onClick={() => setMenuOuvert(false)} aria-label="Fermer le menu">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
        <div className="brand">
          <img className="glyph" src="/logo-motema.png" alt="Motema Store" />
          <div><b>Motema Store</b><span>Administration</span></div>
        </div>
        <nav>
          {LIENS.map(([href, icone, titre]) => (
            <Link key={href} href={href} className={actif === icone ? 'on' : ''}
              onClick={() => setMenuOuvert(false)}>
              <Icone nom={icone} />{titre}
            </Link>
          ))}
        </nav>
        <div className="foot">
          <div className="compte">
            <span className="avatar">{initiales}</span>
            <div><b>{compte.nom}</b><span>{ROLES[compte.role] ?? compte.role}</span></div>
          </div>
          <div className="foot-actions">
            <button onClick={basculer} aria-label="Changer de thème"
              style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {ICONES[theme === 'dark' ? 'soleil' : 'lune']}
              </svg>
              {theme === 'dark' ? 'Clair' : 'Sombre'}
            </button>
            <button onClick={deconnecter}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></svg>Déconnexion</button>
          </div>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
