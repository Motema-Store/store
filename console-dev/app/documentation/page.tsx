import { redirect } from 'next/navigation';
import { apiServeur } from '@/lib/api';
import { Coquille } from '@/components/coquille';

export const dynamic = 'force-dynamic';

const FICHIERS = [
  {
    href: '/docs/MOT-SPEC-001_Prerequis_et_specifications.pdf',
    titre: 'Fiche de prérequis et spécifications',
    detail: 'PDF · 2 pages · référence MOT-SPEC-001',
    description:
      'Ce qu’il faut livrer pour publier : paquet signé, code de version, visuels, règles de contenu, parcours de validation et checklist avant soumission.',
  },
  {
    href: '/docs/MOT-SPEC-001_Prerequis_et_specifications.docx',
    titre: 'La même fiche, en Word',
    detail: 'DOCX · modifiable',
    description: 'Version éditable, à partager en interne ou à annoter.',
  },
];

export default async function Documentation() {
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');

  return (
    <Coquille
      compte={{
        nom: compte.data?.nomPublic ?? 'Éditeur',
        role: 'Éditeur',
        editeurId: compte.data?.id ?? null,
      }}
      actif="documentation"
    >
      <div className="head">
        <div>
          <h1>Documentation</h1>
          <p>Prérequis et spécifications pour déployer une application sur Motema Store</p>
        </div>
      </div>

      <section className="panel" style={{ padding: 0, marginBottom: 16 }}>
        {FICHIERS.map((f) => (
          <div
            key={f.href}
            style={{
              display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'space-between',
              padding: '18px 20px', borderBottom: '1px solid var(--line)',
            }}
          >
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
                style={{ flex: 'none', marginTop: 2, color: 'var(--accent)' }}>
                <path d="M6.5 3h7l4.5 4.5V21h-11.5z" />
                <path d="M13.5 3v4.5H18" />
              </svg>
              <div>
                <b style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 17, display: 'block' }}>
                  {f.titre}
                </b>
                <span className="mono sub" style={{ fontSize: 11 }}>{f.detail}</span>
                <p className="aide" style={{ marginTop: 6, maxWidth: 620 }}>{f.description}</p>
              </div>
            </div>
            <a className="btn" href={f.href} download>
              Télécharger
            </a>
          </div>
        ))}
      </section>

      <section className="panel" style={{ padding: 18 }}>
        <b style={{ fontFamily: 'var(--serif)', fontWeight: 500, fontSize: 17 }}>
          En résumé
        </b>
        <ol style={{ margin: '10px 0 0 18px', fontSize: 13.5, lineHeight: 1.6 }}>
          <li>Créez la fiche dans <b>Applications</b> (nom, catégorie, description, visuels).</li>
          <li>Déposez le paquet APK ou AAB — l’empreinte SHA-256 est vérifiée par le serveur.</li>
          <li>La fiche part en <b>validation</b> ; vous suivez son état dans Soumissions.</li>
          <li>Une fois publiée, l’application apparaît dans le store ; les mises à jour suivent le même parcours.</li>
        </ol>
        <p className="aide" style={{ marginTop: 12 }}>
          Cette fiche est la référence pour éviter un refus : paquet signé avec la clé de production
          (jamais la clé de débogage), logo carré 512 × 512, au moins deux captures 1080 × 1920,
          description courte de 80 caractères maximum, et politique de confidentialité si l’application
          collecte des données.
        </p>
      </section>
    </Coquille>
  );
}
