// Paquet de recette synthétique : une archive ZIP valide, avec manifeste,
// code et signature v1, plus le bloc v2/v3. Il sert à éprouver l'atelier,
// pas à installer quoi que ce soit.

function crc32(buf) {
  let crc = ~0 >>> 0;
  for (const octet of buf) {
    crc ^= octet;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (~crc) >>> 0;
}

function entree(nom, contenu) {
  return { nom: Buffer.from(nom, 'utf8'), contenu, crc: crc32(contenu) };
}

export function fabriquerApk({ avecSignature = true, avecManifeste = true } = {}) {
  const fichiers = [];
  if (avecManifeste) fichiers.push(entree('AndroidManifest.xml', Buffer.from('manifeste binaire factice')));
  fichiers.push(entree('classes.dex', Buffer.from('dex\n035\0'.padEnd(256, '\0'))));
  if (avecSignature) fichiers.push(entree('META-INF/CERT.RSA', Buffer.from('certificat factice'.padEnd(128, '.'))));

  const locaux = [];
  const centraux = [];
  let offset = 0;

  for (const f of fichiers) {
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);          // méthode : stocké
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(f.crc, 14);
    local.writeUInt32LE(f.contenu.length, 18);
    local.writeUInt32LE(f.contenu.length, 22);
    local.writeUInt16LE(f.nom.length, 26);
    local.writeUInt16LE(0, 28);
    locaux.push(local, f.nom, f.contenu);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(f.crc, 16);
    central.writeUInt32LE(f.contenu.length, 20);
    central.writeUInt32LE(f.contenu.length, 24);
    central.writeUInt16LE(f.nom.length, 28);
    central.writeUInt32LE(offset, 42);
    centraux.push(central, f.nom);

    offset += local.length + f.nom.length + f.contenu.length;
  }

  const tailleCentrale = centraux.reduce((n, b) => n + b.length, 0);
  const fin = Buffer.alloc(22);
  fin.writeUInt32LE(0x06054b50, 0);
  fin.writeUInt16LE(fichiers.length, 8);
  fin.writeUInt16LE(fichiers.length, 10);
  fin.writeUInt32LE(tailleCentrale, 12);
  fin.writeUInt32LE(offset, 16);

  const zip = Buffer.concat([...locaux, ...centraux, fin]);
  // Bloc de signature v2/v3 : sa signature ASCII suffit à la détection.
  return avecSignature ? Buffer.concat([zip, Buffer.from('APK Sig Block 42')]) : zip;
}
