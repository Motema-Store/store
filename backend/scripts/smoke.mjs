// Recette de fumée du socle : dix contrôles, sur une instance locale.
const BASE = process.env.BASE ?? 'http://127.0.0.1:3210/v1';
let ok = 0, ko = 0;
const lignes = [];

async function appel(methode, chemin, corps, jeton) {
  const r = await fetch(BASE + chemin, {
    method: methode,
    headers: {
      'content-type': 'application/json',
      ...(jeton ? { authorization: `Bearer ${jeton}` } : {}),
    },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const type = r.headers.get('content-type') ?? '';
  const data = type.includes('json') ? await r.json() : null;
  return { status: r.status, data, type };
}

function verifier(nom, condition, detail = '') {
  const reussi = Boolean(condition);
  reussi ? ok++ : ko++;
  lignes.push(`${reussi ? 'OK ' : 'ÉCHEC'} ${nom}${detail ? ' — ' + detail : ''}`);
}

const t0 = Date.now();

const sante = await appel('GET', '/health');
verifier('santé de l’API', sante.status === 200 && sante.data?.base === 'ok', `status ${sante.status}`);

const numero = `+2438${String(Date.now()).slice(-8)}`;
const demande = await appel('POST', '/auth/otp/request', { telephone: numero });
verifier('demande de code', demande.status === 202 && demande.data?.challengeId, `status ${demande.status}`);
const code = demande.data?._devCode;

const mauvais = await appel('POST', '/auth/otp/verify', {
  challengeId: demande.data.challengeId, code: '000000',
  appareil: { modele: 'Tecno Spark 20', niveauApi: 33, abi: 'arm64-v8a' },
});
verifier('code erroné refusé', mauvais.status === 401, `status ${mauvais.status}, ${mauvais.data?.detail ?? ''}`);

const bon = await appel('POST', '/auth/otp/verify', {
  challengeId: demande.data.challengeId, code,
  appareil: { modele: 'Tecno Spark 20', niveauApi: 33, abi: 'arm64-v8a', densite: 'xxhdpi', langue: 'fr' },
});
verifier('vérification du code', bon.status === 200 && bon.data?.accessToken, `status ${bon.status}`);
verifier('compte créé signalé', bon.data?.nouveau === true);

const jeton = bon.data.accessToken;
const moi = await appel('GET', '/me', null, jeton);
verifier('compte courant', moi.status === 200 && moi.data?.telephone === numero);

const apps = await appel('GET', '/apps?limit=3');
verifier('catalogue paginé', apps.status === 200 && apps.data?.data?.length === 3 && apps.data?.page?.hasMore === true,
  `${apps.data?.data?.length ?? 0} éléments, hasMore ${apps.data?.page?.hasMore}`);

const suivante = await appel('GET', `/apps?limit=3&cursor=${apps.data.page.nextCursor}`);
verifier('curseur suivant', suivante.status === 200 && suivante.data.data.length > 0 &&
  suivante.data.data[0].id !== apps.data.data[0].id);

const fiche = await appel('GET', '/apps/lipa');
verifier('fiche application', fiche.status === 200 && fiche.data?.packageName === 'cd.motema.lipa' &&
  Array.isArray(fiche.data?.captures));

const jeux = await appel('GET', '/apps?rubrique=JEU');
verifier('filtre par rubrique', jeux.status === 200 && jeux.data.data.every((a) => a.rubrique === 'JEU'),
  `${jeux.data?.data?.length ?? 0} jeux`);

const accueil = await appel('GET', '/home');
verifier('accueil et sections', accueil.status === 200 && accueil.data?.sections?.length === 3 &&
  accueil.data.sections.every((s) => s.elements.length > 0));

const renouvele = await appel('POST', '/auth/refresh', { refreshToken: bon.data.refreshToken });
verifier('renouvellement de session', renouvele.status === 200 && renouvele.data.accessToken);

const rejoue = await appel('POST', '/auth/refresh', { refreshToken: bon.data.refreshToken });
verifier('ancien refresh révoqué', rejoue.status === 401, `status ${rejoue.status}`);

const erreur = await appel('GET', '/apps?limit=500');
verifier('validation en problem+json', erreur.status === 422 &&
  (erreur.type.includes('problem+json')) && erreur.data?.code === 'VALIDATION_FAILED');

const sansJeton = await appel('GET', '/me');
verifier('route protégée', sansJeton.status === 401 && sansJeton.data?.code === 'UNAUTHENTICATED');

console.log(lignes.join('\n'));
console.log(`\n${ok} réussis, ${ko} échoués, ${Date.now() - t0} ms`);
process.exit(ko === 0 ? 0 : 1);
