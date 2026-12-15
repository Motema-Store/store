import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api.dart';

/// État de session : le jeton et le compte. Rien d'autre.
class Session extends ChangeNotifier {
  Session(this.api) {
    api.renouveler = renouvelerSession;
  }

  final Api api;
  Map<String, dynamic>? utilisateur;
  String? appareilId;
  bool pret = false;

  String? _jetonRafraichissement;
  Future<bool>? _renouvellementEnCours;

  bool get connecte => api.jeton != null && utilisateur != null;

  Future<void> restaurer() async {
    final prefs = await SharedPreferences.getInstance();
    api.jeton = prefs.getString('motema.jeton');
    _jetonRafraichissement = prefs.getString('motema.rafraichissement');
    final cache = prefs.getString('motema.utilisateur');

    if (api.jeton != null || _jetonRafraichissement != null) {
      try {
        if (api.jeton == null) {
          final ok = await renouvelerSession();
          if (!ok) throw ApiException(401, 'Session expirée.');
        }
        utilisateur = await api.moi();
        await _sauverUtilisateur(utilisateur);
      } on ApiException catch (e) {
        if (e.code == 'HORS_LIGNE' && cache != null) {
          // Hors ligne au démarrage : on garde la session et le dernier profil.
          utilisateur = (jsonDecode(cache) as Map).cast<String, dynamic>();
        } else if (e.statut == 401 || e.statut == 403) {
          await _effacer();
        } else if (cache != null) {
          utilisateur = (jsonDecode(cache) as Map).cast<String, dynamic>();
        } else {
          await _effacer();
        }
      } catch (_) {
        if (cache != null) {
          utilisateur = (jsonDecode(cache) as Map).cast<String, dynamic>();
        }
      }
    }
    pret = true;
    notifyListeners();
  }

  Future<void> ouvrir(Map<String, dynamic> reponse) async {
    api.jeton = reponse['accessToken'] as String;
    _jetonRafraichissement = reponse['refreshToken'] as String?;
    utilisateur = (reponse['utilisateur'] as Map).cast<String, dynamic>();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('motema.jeton', api.jeton!);
    if (_jetonRafraichissement != null) {
      await prefs.setString('motema.rafraichissement', _jetonRafraichissement!);
    }
    await _sauverUtilisateur(utilisateur);
    appareilId = prefs.getString('motema.appareil');
    notifyListeners();
  }

  /// Renouvelle le jeton d'accès, une seule fois à la fois.
  /// Les requêtes 401 simultanées attendent le même renouvellement.
  Future<bool> renouvelerSession() {
    final enCours = _renouvellementEnCours;
    if (enCours != null) return enCours;
    final operation = _renouveler();
    _renouvellementEnCours = operation;
    operation.whenComplete(() {
      if (identical(_renouvellementEnCours, operation)) {
        _renouvellementEnCours = null;
      }
    });
    return operation;
  }

  Future<bool> _renouveler() async {
    final jeton = _jetonRafraichissement;
    if (jeton == null) return false;
    try {
      final reponse = (await api.post('/auth/refresh', {'refreshToken': jeton}))
          as Map<String, dynamic>;
      api.jeton = reponse['accessToken'] as String;
      _jetonRafraichissement = reponse['refreshToken'] as String;
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('motema.jeton', api.jeton!);
      await prefs.setString('motema.rafraichissement', _jetonRafraichissement!);
      if (reponse['utilisateur'] is Map) {
        utilisateur = (reponse['utilisateur'] as Map).cast<String, dynamic>();
        await _sauverUtilisateur(utilisateur);
      }
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      if (e.statut == 401 || e.statut == 403) await _effacer();
      return false;
    } catch (_) {
      return false;
    }
  }

  Future<void> _sauverUtilisateur(Map<String, dynamic>? u) async {
    if (u == null) return;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('motema.utilisateur', jsonEncode(u));
  }

  Future<void> _effacer() async {
    api.jeton = null;
    _jetonRafraichissement = null;
    utilisateur = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('motema.jeton');
    await prefs.remove('motema.rafraichissement');
    await prefs.remove('motema.utilisateur');
  }

  void majUtilisateur(Map<String, dynamic>? u) {
    utilisateur = u;
    _sauverUtilisateur(u);
    notifyListeners();
  }

  Future<void> fermer() async {
    try {
      await api.post('/auth/logout');
    } catch (_) {}
    await _effacer();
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
