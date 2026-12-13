import { query } from '../db/pool';

export type Acteur = { id: string; nom: string; type: 'CONSOLE' | 'SYSTEME' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function journaliser(
  acteur: Acteur,
  action: string,
  cibleType: string,
  cibleId: string,
  avant: unknown = null,
  apres: unknown = null,
): Promise<void> {
  // Une action système n'a pas de compte : l'identifiant reste vide, jamais
  // une chaîne qui casserait la colonne uuid.
  const acteurId = UUID.test(acteur.id) ? acteur.id : null;
  await query(
    `insert into journal_audit (acteur_id, acteur_nom, acteur_type, action, cible_type, cible_id, avant, apres)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [acteurId, acteur.nom, acteur.type, action, cibleType, cibleId,
     avant ? JSON.stringify(avant) : null, apres ? JSON.stringify(apres) : null],
  );
}
