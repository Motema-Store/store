import 'package:flutter/material.dart';

import '../theme.dart';
import 'motema_loader.dart';

/// État de chargement : le M Motema fixe et le cœur qui pendule.
class CoeurChargement extends StatelessWidget {
  const CoeurChargement({super.key, this.message = 'Chargement…', this.taille = 42});

  final String message;
  final double taille;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return Center(
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        MotemaLoader(taille: taille * 1.35),
        const SizedBox(height: 12),
        Text(message,
            textAlign: TextAlign.center,
            style: corps(12, couleur: sombre ? Encre.grisSombre : Encre.gris)),
      ]),
    );
  }
}
