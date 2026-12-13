import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, profil, tonStatut, MOTIFS } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { Affectation, ActionMotif, FormulaireDecision } from '@/components/actions';

export const dynamic = 'force-dynamic';

export default async function Soumission({ params }: { params: Promise<{ id: string }> }) {
  const p = await profil();
  if (!p) redirect('/login');
  const { id } = await params;
  const r = await apiServeur<any>(`/admin/submissions/${id}`);
  if (r.statut === 404) notFound();
  const s = r.data;
  let file: any[] = [];
  try {
    const f = await apiServeur<any>('/admin/submissions');
    file = f.data?.data ?? [];
  } catch {}

  const auto = (s.controles ?? []).find((c: any) => c.type === 'AUTO');
  const securite = (s.controles ?? []).find((c: any) => c.type === 'SECURITE');
  const decidable = ['EN_ATTENTE', 'EN_TEST', 'SOUMISE', 'VERIFICATION'].includes(s.statut);

  return (
    <Coquille compte={p} actif="file">
      <div className="head">
        <div>
          <h1>{s.reference}</h1>
          <p>{s.applicationNom} · <span className="mono">{s.packageName}</span> · version {s.versionNom} (code {s.versionCode})</p>
        </div>
        <div className="actions">
          <span className={`st ${tonStatut(s.statut)}`} style={{ alignSelf: 'center' }}><i />{libelleStatut(s.statut)}</span>
          <Link className="btn out" href="/file">Retour à la file</Link>
        </div>
      </div>

      <div className={`detail-large${file.length > 1 ? ' avec-file' : ''}`}>
        {file.length > 1 && (
          <aside className="file-cote">
            <div className="panel-head"><b>File</b><span>{file.length}</span></div>
            <div className="file-liste">
              {file.map((f: any) => (
                <Link key={f.id} href={`/soumissions/${f.id}`} className={f.id === s.id ? 'on' : ''}>
                  <b>{f.applicationNom}</b>
                  <span className="mono">{f.reference}</span>
                  <span className={`st ${tonStatut(f.statut)}`}><i />{libelleStatut(f.statut)}</span>
                </Link>
              ))}
            </div>
          </aside>
        )}
      <div className="detail">
        <div>
          <section className="panel">
            <div className="panel-head"><b>Contrôles automatiques</b>
              <span>{auto ? auto.verdict === 'CONFORME' ? 'conforme' : 'échec' : 'absent'}</span></div>
            <div className="panel-body">
              {!auto && <div className="vide">Aucun contrôle automatique enregistré.</div>}
              {auto && (
                <div className="controles" style={{ marginTop: 0, borderTop: 0 }}>
                  {(auto.details?.erreurs ?? []).length > 0
                    ? auto.details.erreurs.map((e: string, i: number) => (
                      <div className="controle bad" key={i}><span>{e}</span><b>échec</b></div>))
                    : (
                      <>
                        <div className="controle ok"><span>Archive lisible · {auto.details?.archive?.entrees} entrées · {(auto.details?.tailleOctets / 1024).toFixed(0)} Ko</span><b>conforme</b></div>
                        <div className="controle ok"><span>Manifeste {auto.details?.android?.manifeste ? 'présent' : 'absent'} · code {auto.details?.android?.dex ? 'présent' : 'absent'}</span><b>conforme</b></div>
                        <div className={`controle ${auto.details?.signature?.v2ouV3 ? 'ok' : 'warn'}`}>
                          <span>Signature · v1 {auto.details?.signature?.v1 ? 'oui' : 'non'} · v2/v3 {auto.details?.signature?.v2ouV3 ? 'oui' : 'non'}</span>
                          <b>{auto.details?.signature?.v2ouV3 ? 'conforme' : 'à vérifier'}</b></div>
                      </>
                    )}
                  {(auto.details?.avertissements ?? []).map((a: string, i: number) => (
                    <div className="controle warn" key={`a${i}`}><span>{a}</span><b>avertissement</b></div>
                  ))}
                </div>
              )}
              {auto?.rapportUrl && (
                <p style={{ marginTop: 12 }}>
                  <a className="lien" href={auto.rapportUrl} target="_blank" rel="noreferrer">Rapport d’analyse complet</a>
                </p>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><b>Analyse de sécurité</b>
              <span>{securite ? securite.details?.verdict : 'absente'}</span></div>
            <div className="panel-body">
              <p className="sub">
                {securite?.details?.verdict === 'NON_EXECUTE'
                  ? `${securite.details.detail} La décision reste humaine.`
                  : securite ? securite.details?.detail : 'Aucun contrôle de sécurité enregistré.'}
              </p>
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><b>Points annoncés par l’éditeur</b>
              <span>{(s.pointsDeTest ?? []).length}</span></div>
            <div className="panel-body">
              {(s.pointsDeTest ?? []).length === 0
                ? <div className="vide">Aucun point précisé.</div>
                : <ol style={{ paddingLeft: 18, lineHeight: 1.8, fontSize: 13 }}>{s.pointsDeTest.map((t: string, i: number) => <li key={i}>{t}</li>)}</ol>}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><b>Échanges</b><span>{s.messages?.length ?? 0}</span></div>
            <div className="panel-body">
              {(s.messages?.length ?? 0) === 0 && <div className="vide">Aucun message.</div>}
              {s.messages?.map((m: any) => (
                <div className="message" key={m.id}>
                  <div className="meta">{m.auteur === 'SYSTEME' ? 'Analyse automatique' : m.auteur === 'VALIDATEUR' ? 'Validateur' : 'Éditeur'} · {dateCourte(m.creeLe)}</div>
                  <p>{m.corps}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="aside-info">
          <b>Affectation</b>
          {s.affecteA && <p>Actuellement : {s.affecteA.nom}</p>}
          <Affectation soumissionId={s.id} equipe={s.equipe ?? []} actuel={s.affecteA?.id ?? null} />

          <b style={{ marginTop: 20 }}>Décision</b>
          {s.decision ? (
            <>
              <p><span className={`st ${s.decision.resultat === 'APPROUVER' ? 'ok' : s.decision.resultat === 'CORRECTION' ? 'bad' : 'mut'}`}>
                <i />{s.decision.resultat === 'APPROUVER' ? 'Approuvée' : s.decision.resultat === 'CORRECTION' ? 'Correction demandée' : 'Rejetée'}</span></p>
              <p>{s.decision.commentaire}</p>
              <p className="sub">Motif : {MOTIFS[s.decision.motifCode] ?? s.decision.motifCode} · {dateCourte(s.decision.decideeLe)}</p>
            </>
          ) : decidable ? (
            <FormulaireDecision soumissionId={s.id} />
          ) : (
            <p>Aucune décision possible dans cet état.</p>
          )}

          <b style={{ marginTop: 20 }}>Application</b>
          <p className="sub">{s.editeurNom}<br />{s.applicationNom} · {s.versionNom}</p>
          <ActionMotif url={`/api/proxy/admin/apps/${s.applicationId}/suspend`}
            label="Suspendre l’application" placeholder="Motif de la suspension, notifié à l’éditeur."
            corpsExtra={{ suspendue: true }} ton="danger" />
        </aside>
      </div>
      </div>
    </Coquille>
  );
}
