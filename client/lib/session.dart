import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'api.dart';

/// État de session : le jeton et le compte. Rien d'autre.
class Session extends ChangeNotifier {
  Session(this.api);

  final Api api;
  Map<String, dynamic>? utilisateur;
  String? appareilId;
  bool pret = false;

  bool get connecte => api.jeton != null && utilisateur != null;

  Future<void> restaurer() async {
    final prefs = await SharedPreferences.getInstance();
    final jeton = prefs.getString('motema.jeton');
    if (jeton != null) {
      api.jeton = jeton;
      try {
        utilisateur = await api.moi();
      } on ApiException {
        api.jeton = null;
        await prefs.remove('motema.jeton');
      }
    }
    pret = true;
    notifyListeners();
  }

  Future<void> ouvrir(Map<String, dynamic> reponse) async {
    api.jeton = reponse['accessToken'] as String;
    utilisateur = (reponse['utilisateur'] as Map).cast<String, dynamic>();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('motema.jeton', api.jeton!);
    appareilId = prefs.getString('motema.appareil');
    notifyListeners();
  }

  void majUtilisateur(Map<String, dynamic>? u) {
    utilisateur = u;
    notifyListeners();
  }

  Future<void> fermer() async {
    try {
      await api.post('/auth/logout');
    } catch (_) {}
    api.jeton = null;
    utilisateur = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('motema.jeton');
    notifyListeners();
  }

  /// Identifiant d'appareil, créé une fois et conservé.
  Future<String> appareil() async {
    if (appareilId != null) return appareilId!;
    final prefs = await SharedPreferences.getInstance();
    final connu = prefs.getString('motema.appareil');
    if (connu != null) {
      appareilId = connu;
      return connu;
    }
    final id = await api.declarerAppareil();
    appareilId = id;
    await prefs.setString('motema.appareil', id);
    return id;
  }

  Future<bool> profilRenseigne() async {
    try {
      final p = await api.profil();
      return p['secteurId'] != null;
    } catch (_) {
      return true;
    }
  }
}
