// Recette de bout en bout : édition → soumission → décision → publication.
import { createHash, createHmac } from 'node:crypto';
import { fabriquerApk } from './fixture-apk.mjs';

const BASE = process.env.BASE ?? 'http://127.0.0.1:3210/v1';
const TESTEUR_ID = 'c0000000-0000-4000-8000-000000000002';

let ok = 0, ko = 0;
const lignes = [];
const verifier = (nom, cond, detail = '') => {
  cond ? ok++ : ko++;
  const ligne = `${cond ? 'OK ' : 'ÉCHEC'} ${nom}${detail ? ' — ' + detail : ''}`;
  lignes.push(ligne);
  if (!cond) console.log(ligne);
};

async function appel(methode, chemin, corps, jeton, brut = false) {
  const r = await fetch(chemin.startsWith('http') ? chemin : BASE + chemin, {
    method: methode,
    headers: {
      ...(corps && !brut ? { 'content-type': 'application/json' } : {}),
      ...(brut ? { 'content-type': 'application/octet-stream' } : {}),
      ...(jeton ? { authorization: `Bearer ${jeton}` } : {}),
    },
    body: corps ? (brut ? corps : JSON.stringify(corps)) : undefined,
  });
  const type = r.headers.get('content-type') ?? '';
  const data = type.includes('json') ? await r.json() : null;
  return { status: r.status, data, type };
}

const t0 = Date.now();

// 1. Console — connexion administrateur
const admin = await appel('POST', '/console/sessions', { email: 'admin@motema.cd', motDePasse: 'Motema#2026' });
verifier('connexion console administrateur', admin.status === 200 && admin.data?.accessToken, `status ${admin.status}`);
const A = admin.data?.accessToken;

const editeurJeton = await appel('POST', '/console/sessions', { email: 'dev@motema.cd', motDePasse: 'Motema#2026' });
verifier('connexion console éditeur', editeurJeton.status === 200);

const refus = await appel('POST', '/console/sessions', { email: 'admin@motema.cd', motDePasse: 'mauvais-mot-de-passe' });
verifier('mot de passe refusé', refus.status === 401 && refus.data?.code === 'UNAUTHENTICATED');

// 2. Nouveau compte éditeur
const suffixe = Date.now().toString().slice(-6);
const emailEditeur = `studio${suffixe}@example.cd`;
const creation = await appel('POST', '/dev/accounts', {
  type: 'ENTREPRISE', nom: 'Studio Test', nomPublic: `Studio Test ${suffixe}`,
  pays: 'CD', ville: 'Kinshasa', telephone: `+2438${suffixe}` , email: emailEditeur,
  motDePasse: 'Studio#2026x',
});
verifier('création du compte éditeur', creation.status === 201 && creation.data?.statutVerification === 'EN_ATTENTE',
  `status ${creation.status}`);

const dev = await appel('POST', '/console/sessions', { email: emailEditeur, motDePasse: 'Studio#2026x' });
verifier('connexion du nouvel éditeur', dev.status === 200);
const D = dev.data?.accessToken;

// 3. Application et version
const cats = await appel('GET', '/categories');
const catId = cats.data?.data?.[0]?.id;
verifier('catégories disponibles', Boolean(catId), `${cats.data?.data?.length ?? 0} catégories`);

const pkg = `cd.studiotest.app${suffixe}`;
const app = await appel('POST', '/dev/apps', {
  nom: `Studio Notes ${suffixe}`, packageName: pkg, rubrique: 'APPLICATION', categorieId: catId,
  descriptionCourte: 'Notes et tâches hors connexion.',
}, D);
verifier('création de l’application', app.status === 201 && app.data?.statut === 'BROUILLON', `status ${app.status}`);
const appId = app.data?.id;

const dup = await appel('POST', '/dev/apps', {
  nom: 'Doublon', packageName: pkg, rubrique: 'APPLICATION', categorieId: catId,
}, D);
verifier('identifiant de paquet unique', dup.status === 409 && dup.data?.code === 'PKG_TAKEN');

const version = await appel('POST', `/dev/apps/${appId}/versions`, {
  versionName: '1.0.0', versionCode: 100, minSdk: 26, notes: 'Version initiale.',
}, D);
verifier('ouverture de version', version.status === 201 && version.data?.versionCode === 100, `status ${version.status}`);
const versionId = version.data?.id;

const basse = await appel('POST', `/dev/apps/${appId}/versions`, {
  versionName: '0.9.0', versionCode: 99, minSdk: 26,
}, D);
verifier('code de version croissant', basse.status === 409 && basse.data?.code === 'VERSION_CONFLICT');

// 4. Téléversement signé
const contenu = fabriquerApk();
const sha = createHash('sha256').update(contenu).digest('hex');
const url = await appel('POST', `/dev/versions/${versionId}/upload-url`, {
  sha256: sha, tailleOctets: contenu.length, contentType: 'application/vnd.android.package-archive',
}, D);
verifier('URL de téléversement signée', url.status === 201 && url.data?.url?.startsWith('http'), `status ${url.status}`);

const envoi = await appel('PUT', url.data.url, contenu, null, true);
verifier('réception du paquet', envoi.status === 200 && envoi.data?.octets === contenu.length,
  `status ${envoi.status}, ${envoi.data?.octets ?? 0} octets`);

const complete = await appel('POST', `/dev/versions/${versionId}/upload-complete`, {
  uploadId: url.data.uploadId,
}, D);
verifier('empreinte vérifiée, artefact enregistré', complete.status === 200 && complete.data?.sha256 === sha,
  `status ${complete.status}`);

// 4 bis. Empreinte fausse : refus attendu
const faux = await appel('POST', `/dev/versions/${versionId}/upload-url`, {
  sha256: 'b'.repeat(64), tailleOctets: 10, contentType: 'application/octet-stream',
}, D);
await appel('PUT', faux.data.url, Buffer.from('pas la bonne empreinte'), null, true);
const fauxComplete = await appel('POST', `/dev/versions/${versionId}/upload-complete`, {
  uploadId: faux.data.uploadId,
}, D);
verifier('empreinte différente refusée', fauxComplete.status === 422 && fauxComplete.data?.code === 'SIG_MISMATCH',
  `status ${fauxComplete.status}`);

// 5. Soumission
const soumise = await appel('POST', `/dev/versions/${versionId}/submit`, {
  declarationDroits: true, pointsDeTest: ['créer une note', 'mode hors connexion'],
}, D);
verifier('soumission acceptée', soumise.status === 202 && soumise.data?.statut === 'EN_ATTENTE',
  `${soumise.data?.reference ?? ''} ${soumise.data?.statut ?? ''}`);
const soumissionId = soumise.data?.id;

const reSoumise = await appel('POST', `/dev/versions/${versionId}/submit`, { declarationDroits: true }, D);
verifier('double soumission refusée', reSoumise.status === 409);

const detail = await appel('GET', `/dev/submissions/${soumissionId}`, null, D);
verifier('détail avec contrôles automatiques',
  detail.status === 200 && detail.data?.controles?.[0]?.verdict === 'CONFORME', `status ${detail.status}`);

// 6. File de validation et décision
const file = await appel('GET', '/admin/submissions?statut=EN_ATTENTE', null, A);
const trouvee = file.data?.data?.find((s) => s.id === soumissionId);
verifier('présente dans la file', Boolean(trouvee), `${file.data?.data?.length ?? 0} en attente`);

const affect = await appel('PUT', `/admin/submissions/${soumissionId}/assign`, { testeurId: TESTEUR_ID }, A);
verifier('affectation au testeur', affect.status === 204, `status ${affect.status}`);

const decision = await appel('POST', `/admin/submissions/${soumissionId}/decision`, {
  resultat: 'APPROUVER', motifCode: 'CONFORME',
  commentaire: 'Parcours vérifiés, paquet conforme, publication acceptée.',
}, A);
verifier('décision d’approbation', decision.status === 201 && decision.data?.resultat === 'APPROUVER',
  `status ${decision.status}`);

const encore = await appel('POST', `/admin/submissions/${soumissionId}/decision`, {
  resultat: 'REJETER', motifCode: 'CONTENU', commentaire: 'Seconde décision, doit être refusée.',
}, A);
verifier('décision unique', encore.status === 409 && encore.data?.code === 'TRANSITION_FORBIDDEN');

// 7. Publication effective
const slug = app.data?.slug;
const fiche = await appel('GET', `/apps/${slug}`);
verifier('application publiée', fiche.status === 200 && fiche.data?.statut === 'PUBLIEE' &&
  fiche.data?.versionNom === '1.0.0', `statut ${fiche.data?.statut}, version ${fiche.data?.versionNom}`);

const liste = await appel('GET', '/apps?limit=50');
verifier('visible dans le catalogue', liste.data?.data?.some((a) => a.slug === slug));

// 8. Suspension et effet
const susp = await appel('POST', `/admin/apps/${appId}/suspend`, { suspendue: true, motif: 'Test de retrait.' }, A);
verifier('suspension', susp.status === 204);
const retiree = await appel('GET', `/apps/${slug}`);
verifier('fiche retirée (410)', retiree.status === 410 && retiree.data?.code === 'APP_SUSPENDED');
const absente = await appel('GET', '/apps?limit=50');
verifier('absente du catalogue', !absente.data?.data?.some((a) => a.slug === slug));

// 9. Garde-fous
const sansConsole = await appel('GET', '/admin/submissions', null, editeurJeton.data?.accessToken);
verifier('jeton éditeur refusé sur /admin', sansConsole.status === 403 && sansConsole.data?.code === 'FORBIDDEN',
  `status ${sansConsole.status}`);

const numeroTest = `+2439${String(Date.now()).slice(-8)}`;
const jetonUtilisateur = await appel('POST', '/auth/otp/request', { telephone: numeroTest });
const code = jetonUtilisateur.data?._devCode;
verifier('code renvoyé en développement', Boolean(code), jetonUtilisateur.data?._devCode ? 'SMS simulé' : 'absent');

const session = await appel('POST', '/auth/otp/verify', {
  challengeId: jetonUtilisateur.data.challengeId, code,
  appareil: { modele: 'Pixel 7', niveauApi: 34, abi: 'arm64-v8a' },
});
const surAdmin = await appel('GET', '/admin/stats', null, session.data?.accessToken);
verifier('jeton d’application refusé sur /admin', surAdmin.status === 403 && surAdmin.data?.code === 'FORBIDDEN');

// 10. Journal et statistiques
const audit = await appel('GET', '/admin/audit?limit=10', null, A);
const actions = (audit.data?.data ?? []).map((e) => e.action);
verifier('journal d’audit alimenté', actions.includes('decision.approuver') && actions.includes('publication'),
  actions.slice(0, 4).join(', '));

const stats = await appel('GET', '/admin/stats', null, A);
verifier('statistiques', stats.status === 200 && typeof stats.data?.applicationsPubliees === 'number',
  `${stats.data?.applicationsPubliees} applications publiées`);

const interne = await appel('POST', '/internal/publish', { soumissionId }, null);
verifier('route interne protégée', interne.status === 401, `status ${interne.status}`);


// 10 bis. Recherche et limitation de débit
const recherche = await appel('GET', '/search?q=stock');
verifier('recherche par mot', recherche.status === 200 && recherche.data?.data?.some((a) => a.nom === 'EasyStock'),
  `${recherche.data?.data?.length ?? 0} résultat(s)`);
const rechercheVide = await appel('GET', '/search?q=');
verifier('recherche vide refusée', rechercheVide.status === 422);

const trop = await appel('POST', '/auth/otp/request', { telephone: numeroTest });
verifier('renvoi immédiat refusé', trop.status === 429 && trop.data?.code === 'RATE_LIMITED',
  `status ${trop.status}`);

// 11. Parcours utilisateur complet
const UA = session.data?.accessToken;
const lipa = await appel('GET', '/apps/lipa');
const appIdLipa = lipa.data?.id;

const modif = await appel('PATCH', '/me', { nom: 'Mandi Stone' }, UA);
verifier('modification du nom', modif.status === 200 && modif.data?.nom === 'Mandi Stone');

const profil = await appel('PUT', '/me/profile', {
  profession: 'Commerçante', centresInteret: ['gestion', 'comptabilité'], jeux: false,
}, UA);
verifier('profil déclaré', profil.status === 200 && profil.data?.profession === 'Commerçante');

const prefs = await appel('PUT', '/me/preferences', {
  notifications: { nouveautes: false, misesAJour: true, signalements: true },
  wifiSeulementAuDela: 30, personnalisation: true,
}, UA);
verifier('préférences', prefs.status === 200 && prefs.data?.wifiSeulementAuDela === 30 &&
  prefs.data?.notifications?.nouveautes === false);

const fav = await appel('PUT', '/me/favorites', { applicationId: appIdLipa, favori: true }, UA);
verifier('ajout d’un favori', fav.status === 204);
const favs = await appel('GET', '/me/favorites', null, UA);
verifier('favoris listés', favs.data?.data?.some((a) => a.id === appIdLipa));
const defav = await appel('PUT', '/me/favorites', { applicationId: appIdLipa, favori: false }, UA);
verifier('retrait d’un favori', defav.status === 204);

const versions = await appel('GET', `/apps/${appIdLipa}/versions`);
verifier('versions publiées', versions.status === 200 && versions.data?.data?.length >= 1);
const versionLipa = versions.data?.data?.[0];

const billets = await appel('GET', `/apps/${appIdLipa}/versions/${versionLipa.id}/artifact?abi=arm64-v8a`);
verifier('billet de téléchargement', billets.status === 200 && billets.data?.paquets?.length === 1 &&
  billets.data.paquets[0].url.startsWith('http'));

const fichier = await fetch(billets.data.paquets[0].url);
const octets = (await fichier.arrayBuffer()).byteLength;
verifier('paquet réellement servi', fichier.status === 200 && octets === billets.data.paquets[0].tailleOctets,
  `${octets} octets`);

const maj = await appel('GET', `/apps/${appIdLipa}/updates?versions=cd.motema.lipa:99`, null, UA);
verifier('mise à jour proposée', maj.status === 200 && maj.data?.data?.[0]?.versionDisponible > 99);

const appLat = await appel('POST', '/auth/device', {
  appareil: { modele: 'Pixel 7', niveauApi: 34, abi: 'arm64-v8a' },
}, UA);
verifier('appareil déclaré', appLat.status === 201 && appLat.data?.appareilId);

const dl1 = await appel('POST', '/downloads', {
  versionId: versionLipa.id, appareilId: appLat.data.appareilId, octets,
}, UA);
verifier('téléchargement enregistré', dl1.status === 201 && dl1.data?.compte === true, `status ${dl1.status}`);
const dl2 = await appel('POST', '/downloads', {
  versionId: versionLipa.id, appareilId: appLat.data.appareilId, octets,
}, UA);
verifier('déduplication sur 24 h', dl2.data?.compte === false);

const historique = await appel('GET', '/me/downloads', null, UA);
verifier('historique des téléchargements', historique.data?.data?.length >= 1);

const notifs = await appel('GET', '/me/notifications', null, UA);
verifier('notifications (liste vide acceptée)', notifs.status === 200 && Array.isArray(notifs.data?.data));

const signal = await appel('POST', '/me/reports', {
  applicationId: appIdLipa, motif: 'DYSFONCTIONNEMENT', message: 'Le reçu ne s’imprime pas.',
}, UA);
verifier('signalement déposé', signal.status === 201 && signal.data?.statut === 'OUVERT');
const suivi = await appel('GET', `/me/reports/${signal.data.id}`, null, UA);
verifier('suivi du signalement', suivi.status === 200 && suivi.data?.motif === 'DYSFONCTIONNEMENT');

const editeurPublic = await appel('GET', `/publishers/${lipa.data.editeur.id}`);
verifier('page éditeur', editeurPublic.status === 200 && editeurPublic.data?.applications?.length >= 1);

const deconnexion = await appel('POST', '/auth/logout', null, UA);
verifier('déconnexion', deconnexion.status === 204);


// 12. Publication différée, signature interne, signalement traité
const app2 = await appel('POST', '/dev/apps', {
  nom: `Studio Agenda ${suffixe}`, packageName: `cd.studiotest.agenda${suffixe}`,
  rubrique: 'APPLICATION', categorieId: catId, descriptionCourte: 'Agenda et rappels.',
}, D);
const v2 = await appel('POST', `/dev/apps/${app2.data.id}/versions`, {
  versionName: '2.0.0', versionCode: 200, minSdk: 26,
}, D);
const paquet2 = fabriquerApk();
const sha2 = createHash('sha256').update(paquet2).digest('hex');
const url2 = await appel('POST', `/dev/versions/${v2.data.id}/upload-url`, {
  sha256: sha2, tailleOctets: paquet2.length, contentType: 'application/vnd.android.package-archive',
}, D);
await appel('PUT', url2.data.url, paquet2, null, true);
await appel('POST', `/dev/versions/${v2.data.id}/upload-complete`, { uploadId: url2.data.uploadId }, D);
const s2 = await appel('POST', `/dev/versions/${v2.data.id}/submit`, { declarationDroits: true }, D);
verifier('seconde soumission conforme', s2.status === 202 && s2.data?.statut === 'EN_ATTENTE',
  s2.data?.statut ?? '');

const planifiee = new Date(Date.now() + 3600_000).toISOString();
const d2 = await appel('POST', `/admin/submissions/${s2.data.id}/decision`, {
  resultat: 'APPROUVER', motifCode: 'CONFORME',
  commentaire: 'Conforme ; publication planifiée pour la prochaine fenêtre.',
  publicationPlanifiee: planifiee,
}, A);
verifier('approbation différée', d2.status === 201 && d2.data?.publicationPlanifiee === planifiee);

const avant = await appel('GET', `/apps/${app2.data.slug}`);
verifier('rien n’est publié avant l’heure', avant.status === 404 || avant.data?.versionNom !== '2.0.0',
  `status ${avant.status}`);

const corpsInterne = JSON.stringify({ soumissionId: s2.data.id });
const ts = String(Date.now());
const sig = createHmac('sha256', 'dev-internal-secret-a-changer').update(`${ts}.${corpsInterne}`).digest('hex');
const publicationForcée = await fetch(`${BASE}/internal/publish`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-motema-timestamp': ts, 'x-motema-signature': sig },
  body: corpsInterne,
});
const corpsPublie = await publicationForcée.text();
verifier('publication par le service interne', publicationForcée.status === 200,
  `status ${publicationForcée.status} · ${corpsPublie.slice(0, 120)}`);
const apres = await appel('GET', `/apps/${app2.data.slug}`);
verifier('version publiée par le service interne', apres.data?.versionNom === '2.0.0');

// signalement : dépôt puis traitement par la modération
const lapin = await appel('POST', '/me/reports', {
  applicationId: app2.data.id, motif: 'CONTENU', message: 'Description trompeuse.',
}, UA);
const traitement = await appel('POST', `/admin/reports/${lapin.data.id}/resolve`, {
  statut: 'TRAITE', motif: 'Signalement fondé, éditeur prévenu.',
}, A);
verifier('signalement traité', traitement.status === 204, `status ${traitement.status}`);
const notifs2 = await appel('GET', '/me/notifications', null, UA);
verifier('auteur notifié', notifs2.data?.data?.some((n) => n.type === 'SIGNALEMENT'));


// 13. Atelier : un paquet non signé doit être refusé
const v3 = await appel('POST', `/dev/apps/${app2.data.id}/versions`, {
  versionName: '2.0.1', versionCode: 201, minSdk: 26,
}, D);
const paquetNu = fabriquerApk({ avecSignature: false });
const shaNu = createHash('sha256').update(paquetNu).digest('hex');
const urlNu = await appel('POST', `/dev/versions/${v3.data.id}/upload-url`, {
  sha256: shaNu, tailleOctets: paquetNu.length, contentType: 'application/vnd.android.package-archive',
}, D);
await appel('PUT', urlNu.data.url, paquetNu, null, true);
await appel('POST', `/dev/versions/${v3.data.id}/upload-complete`, { uploadId: urlNu.data.uploadId }, D);
const soumiseNu = await appel('POST', `/dev/versions/${v3.data.id}/submit`, { declarationDroits: true }, D);
verifier('paquet non signé arrêté en analyse', soumiseNu.data?.statut === 'CORRECTION',
  `${soumiseNu.status} ${soumiseNu.data?.statut ?? ''}`);

const detailNu = await appel('GET', `/dev/submissions/${soumiseNu.data.id}`, null, D);
const controlesNu = detailNu.data?.controles ?? [];
const autoNu = controlesNu.find((c) => c.type === 'AUTO');
verifier('rapport d’analyse joint', Boolean(autoNu?.details?.signature) &&
  autoNu.verdict === 'ECHEC' && Boolean(autoNu.rapportUrl), `verdict ${autoNu?.verdict}`);
verifier('message système explicite', (detailNu.data?.messages ?? []).some((m) =>
  m.auteur === 'SYSTEME' && /signature/i.test(m.corps)));

console.log(lignes.join('\n'));
console.log(`\n${ok} réussis, ${ko} échoués, ${Date.now() - t0} ms`);
process.exit(ko === 0 ? 0 : 1);
