import 'package:flutter/material.dart';

import '../theme.dart';

/// Icône et libellé du type d'écran : téléphone, tablette, ou les deux.
class IconeEcran extends StatelessWidget {
  const IconeEcran({
    super.key,
    required this.type,
    this.avecTexte = true,
    this.compact = false,
    this.sombre = false,
  });

  final String? type;
  final bool avecTexte;
  final bool compact;
  final bool sombre;

  String get _type => switch (type) {
        'TELEPHONE' => 'TELEPHONE',
        'TABLETTE' => 'TABLETTE',
        _ => 'TOUS',
      };

  IconData get _icone => switch (_type) {
        'TELEPHONE' => Icons.smartphone_rounded,
        'TABLETTE' => Icons.tablet_mac_rounded,
        _ => Icons.devices_rounded,
      };

  String get _libelle => switch (_type) {
        'TELEPHONE' => 'Téléphone',
        'TABLETTE' => 'Tablette',
        _ => 'Téléphone et tablette',
      };

  @override
  Widget build(BuildContext context) {
    final couleurFond = sombre ? const Color(0xFF1B2940) : Encre.fond;
    final couleurTexte = sombre ? Encre.encre2Sombre : Encre.encre2;
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 7 : 10,
        vertical: compact ? 4 : 6,
      ),
      decoration: BoxDecoration(
        color: couleurFond,
        border: Border.all(color: Encre.trait),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(_icone,
            size: compact ? 12 : 15,
            color: sombre ? const Color(0xFF93AEF5) : Encre.nuit),
        if (avecTexte) ...[
          const SizedBox(width: 5),
          Text(_libelle,
              style: corps(compact ? 10 : 11, couleur: couleurTexte)),
        ],
      ]),
    );
  }
}
