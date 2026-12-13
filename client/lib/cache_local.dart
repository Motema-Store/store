import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// Petites caches locales pour que le store reste lisible hors connexion.
class CacheLocal {
  static Future<void> accueil(Map<String, dynamic> data) async {
    final p = await SharedPreferences.getInstance();
    await p.setString('motema.cache.accueil', jsonEncode(data));
  }

  static Future<Map<String, dynamic>?> lireAccueil() async {
    final p = await SharedPreferences.getInstance();
    final brut = p.getString('motema.cache.accueil');
    if (brut == null) return null;
    try {
      return (jsonDecode(brut) as Map).cast<String, dynamic>();
    } catch (_) {
      return null;
    }
  }

  static Future<void> fiche(String slug, Map<String, dynamic> data) async {
    final p = await SharedPreferences.getInstance();
    await p.setString('motema.cache.fiche.$slug', jsonEncode(data));
  }

  static Future<Map<String, dynamic>?> lireFiche(String slug) async {
    final p = await SharedPreferences.getInstance();
    final brut = p.getString('motema.cache.fiche.$slug');
    if (brut == null) return null;
    try {
      return (jsonDecode(brut) as Map).cast<String, dynamic>();
    } catch (_) {
      return null;
    }
  }

  static Future<void> telechargements(List data) async {
    final p = await SharedPreferences.getInstance();
    await p.setString('motema.cache.telechargements', jsonEncode(data));
  }

  static Future<List<Map<String, dynamic>>> lireTelechargements() async {
    final p = await SharedPreferences.getInstance();
    final brut = p.getString('motema.cache.telechargements');
    if (brut == null) return const [];
    try {
      return (jsonDecode(brut) as List).cast<Map<String, dynamic>>();
    } catch (_) {
      return const [];
    }
  }
}
