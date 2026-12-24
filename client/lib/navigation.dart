import 'package:flutter/material.dart';

import 'screens/accueil.dart';
import 'screens/connexion.dart';
import 'screens/enfants.dart';
import 'screens/jeux.dart';
import 'screens/profil.dart';
import 'screens/recherche.dart';
import 'main.dart';

/// Barre inférieure à cinq onglets.
/// 0 Jeux · 1 Applis · 2 Rechercher · 3 Vous · 4 Enfants
void allerOnglet(BuildContext context, int i) {
  final session = SessionScope.of(context);
  Widget? page;
  switch (i) {
    case 0:
      page = const Jeux();
    case 1:
      page = const Accueil();
    case 2:
      page = const Recherche();
    case 3:
      if (!session.connecte) {
        Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const Connexion()));
        return;
      }
      page = const Profil();
    case 4:
      page = const Enfants();
    default:
      return;
  }
  Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => page!), (r) => true);
}
