import 'package:flutter/foundation.dart';

/// État réseau global, alimenté par chaque appel API réussi ou échoué.
class Reseau {
  static final ValueNotifier<bool> enLigne = ValueNotifier<bool>(true);
  static String? derniereErreur;

  static void marquerEnLigne() {
    derniereErreur = null;
    if (!enLigne.value) enLigne.value = true;
  }

  static void marquerHorsLigne([String? message]) {
    derniereErreur = message;
    if (enLigne.value) enLigne.value = false;
  }
}
