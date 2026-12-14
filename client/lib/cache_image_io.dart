import 'dart:io';
import 'dart:typed_data';

import 'package:crypto/crypto.dart';

class CacheImage {
  static Future<File> _fichier(String url) async {
    final dossier = Directory('${Directory.systemTemp.path}/motema-images');
    await dossier.create(recursive: true);
    final nom = sha256.convert(url.codeUnits).toString();
    return File('${dossier.path}/$nom');
  }

  static Future<Uint8List?> lire(String url) async {
    try {
      final f = await _fichier(url);
      if (!await f.exists()) return null;
      return await f.readAsBytes();
    } catch (_) {
      return null;
    }
  }

  static Future<void> sauver(String url, Uint8List octets) async {
    try {
      final f = await _fichier(url);
      await f.writeAsBytes(octets, flush: false);
    } catch (_) {}
  }
}
