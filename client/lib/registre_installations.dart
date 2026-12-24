import 'dart:convert';

import 'package:flutter/foundation.dart' show ValueNotifier;

import 'package:shared_preferences/shared_preferences.dart';

/// Mémoire locale des applications réellement installées depuis Motema Store.
/// Elle permet de distinguer nos applications des autres APK du téléphone.
class RegistreInstallations {
  static const _cle = 'motema.installees';

  static Future<Map<String, Map<String, dynamic>>> _lireTout() async {
    final prefs = await SharedPreferences.getInstance();
    final brut = prefs.getString(_cle);
    if (brut == null || brut.isEmpty) return {};
    try {
      final map = (jsonDecode(brut) as Map).cast<String, dynamic>();
      return map.map((k, v) => MapEntry(k, (v as Map).cast<String, dynamic>()));
    } catch (_) {
      return {};
    }
  }

  static Future<Set<String>> paquets() async => (await _lireTout()).keys.toSet();

  static Future<Map<String, Map<String, dynamic>>> tout() => _lireTout();

  static Future<void> enregistrer({
    required String packageName,
    required String nom,
    required String slug,
    required String versionNom,
    required int versionCode,
  }) async {
    final tout = await _lireTout();
    tout[packageName] = {
      'nom': nom,
      'slug': slug,
      'versionNom': versionNom,
      'versionCode': versionCode,
      'installeLe': DateTime.now().toIso8601String(),
    };
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_cle, jsonEncode(tout));
  }

  static Future<void> supprimer(String packageName) async {
    final tout = await _lireTout();
    if (tout.remove(packageName) == null) return;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_cle, jsonEncode(tout));
  }
}


/// Paquets installés, exposés pour les badges « Installée ».
class PaquetsInstalles extends ValueNotifier<Set<String>> {
  PaquetsInstalles._() : super(<String>{});
  static final PaquetsInstalles instance = PaquetsInstalles._();

  Future<void> rafraichir() async {
    value = await RegistreInstallations.paquets();
  }
}
