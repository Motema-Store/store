import 'package:flutter/foundation.dart';

/// Un téléchargement ou une installation en cours, visible dans toute l’app.
class TelechargementActif {
  TelechargementActif({
    required this.applicationId,
    required this.nom,
    required this.slug,
    required this.total,
  });

  final String applicationId;
  final String nom;
  final String slug;
  int recus = 0;
  int total;
  String statut = 'Téléchargement';
  String? erreur;

  int get pourcent => total <= 0 ? 0 : (recus * 100 ~/ total).clamp(0, 100);
}

/// État global des téléchargements en cours.
class Telechargements extends ChangeNotifier {
  Telechargements._();
  static final Telechargements instance = Telechargements._();

  final Map<String, TelechargementActif> _actifs = {};

  List<TelechargementActif> get actifs => _actifs.values.toList(growable: false);
  int get nombre => _actifs.length;

  void demarrer({required String applicationId, required String nom, required String slug, int total = 0}) {
    _actifs[applicationId] = TelechargementActif(
      applicationId: applicationId, nom: nom, slug: slug, total: total,
    );
    notifyListeners();
  }

  void progresser(String applicationId, int recus, int total) {
    final t = _actifs[applicationId];
    if (t == null) return;
    t.recus = recus;
    if (total > 0) t.total = total;
    notifyListeners();
  }

  void changerStatut(String applicationId, String statut) {
    final t = _actifs[applicationId];
    if (t == null) return;
    t.statut = statut;
    notifyListeners();
  }

  void terminer(String applicationId) {
    if (_actifs.remove(applicationId) != null) notifyListeners();
  }
}
