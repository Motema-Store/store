import Link from 'next/link';
import { redirect } from 'next/navigation';
import { apiServeur, dateCourte, libelleStatut, tonStatut } from '@/lib/api';
import { Coquille } from '@/components/coquille';
import { Reponse } from '@/components/reponse';

export const dynamic = 'force-dynamic';

export default async function Soumission({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const compte = await apiServeur<any>('/dev/me');
  if (compte.statut === 401) redirect('/login');

  const r = await apiServeur<any>(`/dev/submissions/${id}`);
  if (r.statut === 404) redirect('/');
  const s = r.data;

  const close = ['PUBLIEE', 'REJETEE', 'ARCHIVEE'].includes(s.statut);
  const auto = (s.controles ?? []).find((c: any) => c.type === 'AUTO');
  const securite = (s.controles ?? []).find((c: any) => c.type === 'SECURITE');

  return (
    <Coquille compte={{ nom: compte.data?.nomPublic ?? 'Éditeur', role: 'Éditeur', editeurId: compte.data?.id ?? null }} actif="soumissions">
      <div className="head">
        <div>
          <h1>{s.reference}</h1>
          <p>Statut : <span className={`st ${tonStatut(s.statut)}`}><i />{libelleStatut(s.statut)}</span> ·
            soumise le {dateCourte(s.soumiseLe)}</p>
        </div>
        <div className="actions">
          <Link className="btn out" href={`/apps/${s.applicationId}`}>Voir l’application</Link>
        </div>
      </div>

      <div className="detail">
        <div>
          <section className="panel">
            <div className="panel-head"><b>Contrôles</b><span>{s.controles?.length ?? 0}</span></div>
            <div className="panel-body">
              {!auto && <div className="vide">Aucun contrôle enregistré.</div>}
              {auto && (
                <div className="controles" style={{ marginTop: 0, borderTop: 0 }}>
                  {(auto.details?.erreurs ?? []).length > 0 ? (
                    auto.details.erreurs.map((e: string, i: number) => (
                      <div className="controle bad" key={i}><span>{e}</span><b>échec</b></div>
                    ))
                  ) : (
                    <>
                      <div className="controle ok"><span>Archive lisible · {auto.details?.archive?.entrees} entrées</span><b>conforme</b></div>
                      <div className="controle ok"><span>Manifeste et code présents</span><b>conforme</b></div>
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
              {securite && (
                <p className="aide" style={{ marginTop: 12 }}>
                  Analyse antivirus : {securite.details?.verdict === 'NON_EXECUTE'
                    ? 'non exécutée (aucun moteur configuré) — la décision reste humaine.'
                    : securite.details?.verdict?.toLowerCase()}.
                </p>
              )}
              {auto?.rapportUrl && (
                <p style={{ marginTop: 12 }}>
                  <a className="lien" href={auto.rapportUrl} target="_blank" rel="noreferrer">Télécharger le rapport d’analyse</a>
                </p>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head"><b>Observations</b><span>{s.messages?.length ?? 0}</span></div>
            <div className="panel-body">
              {(s.messages?.length ?? 0) === 0 && <div className="vide">Aucune observation pour l’instant.</div>}
              {s.messages?.map((m: any) => (
                <div className="message" key={m.id}>
                  <div className="meta">{m.auteur === 'SYSTEME' ? 'Analyse automatique' : m.auteur === 'VALIDATEUR' ? 'Validateur' : 'Vous'} · {dateCourte(m.creeLe)}</div>
                  <p>{m.corps}</p>
                </div>
              ))}
              <Reponse soumissionId={s.id} desactive={close} />
            </div>
          </section>
        </div>

        <aside className="aside-info">
          <b>Décision</b>
          {s.decision ? (
            <>
              <p><span className={`st ${s.decision.resultat === 'APPROUVER' ? 'ok' : s.decision.resultat === 'CORRECTION' ? 'bad' : 'mut'}`}>
                <i />{s.decision.resultat === 'APPROUVER' ? 'Approuvée' : s.decision.resultat === 'CORRECTION' ? 'Correction demandée' : 'Rejetée'}</span></p>
              <p>{s.decision.commentaire}</p>
              <p className="sub">Décidée le {dateCourte(s.decision.decideeLe)}</p>
            </>
          ) : (
            <p>En attente. Le délai annoncé est de 48 heures ouvrées après la soumission complète.</p>
          )}

          <b>Points annoncés</b>
          {(s.pointsDeTest ?? []).length === 0 ? <p>Aucun point précisé.</p> : (
            <ol style={{ paddingLeft: 16, fontSize: 12, lineHeight: 1.7 }}>
              {s.pointsDeTest.map((p: string, i: number) => <li key={i}>{p}</li>)}
            </ol>
          )}

          <b>Ce qui se passe ensuite</b>
          <p>Un validateur affecté exécute les tests en environnement isolé, contrôle les points
            annoncés, puis enregistre une décision motivée.</p>
        </aside>
      </div>
    </Coquille>
  );
}
