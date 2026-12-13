/** Lecture minimale d'une archive ZIP : noms et tailles, sans extraction. */

export type EntreeZip = { nom: string; taille: number };

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;

export function listerZip(buf: Buffer): EntreeZip[] {
  if (buf.length < 22) throw new Error('Fichier trop court pour être une archive.');
  const debut = Math.max(0, buf.length - 66 * 1024);
  let eocd = -1;
  for (let i = buf.length - 22; i >= debut; i--) {
    if (buf.readUInt32LE(i) === EOCD) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Fin d’archive introuvable : ce n’est pas un ZIP.');

  const total = buf.readUInt16LE(eocd + 10);
  let offset = buf.readUInt32LE(eocd + 16);
  const entrees: EntreeZip[] = [];

  for (let n = 0; n < total; n++) {
    if (offset + 46 > buf.length || buf.readUInt32LE(offset) !== CENTRAL) break;
    const taille = buf.readUInt32LE(offset + 24);
    const nomLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commLen = buf.readUInt16LE(offset + 32);
    const nom = buf.toString('utf8', offset + 46, offset + 46 + nomLen);
    entrees.push({ nom, taille });
    offset += 46 + nomLen + extraLen + commLen;
  }
  return entrees;
}

/** Bloc de signature APK (schémas v2 et v3), détecté par sa signature ASCII. */
export function aBlocSignature(buf: Buffer): boolean {
  return buf.includes(Buffer.from('APK Sig Block 42', 'ascii'));
}
