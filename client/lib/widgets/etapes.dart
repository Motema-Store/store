import 'package:flutter/material.dart';

import '../theme.dart';

/// Indicateur d’étape horizontal : passé, courant, à venir.
class Etapes extends StatelessWidget {
  const Etapes({super.key, required this.etapes, required this.courante});

  final List<String> etapes;
  final int courante;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return Row(children: [
      for (var i = 0; i < etapes.length; i++) ...[
        Container(
          width: 26,
          height: 26,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: i == courante
                ? texte
                : i < courante
                    ? (sombre ? const Color(0xFF0E2721) : const Color(0xFFE4F1EC))
                    : Colors.transparent,
            border: Border.all(
              color: i <= courante
                  ? (i < courante ? Encre.ok : texte)
                  : Encre.traitFort,
            ),
            shape: BoxShape.circle,
          ),
          child: i < courante
              ? Icon(Icons.check, size: 13, color: sombre ? const Color(0xFF57BB99) : Encre.ok)
              : Text('${i + 1}',
                  style: corps(11, poids: FontWeight.w600,
                      couleur: i == courante
                          ? (sombre ? Encre.nuitSombre : Colors.white)
                          : Encre.gris)),
        ),
        const SizedBox(width: 8),
        Text(etapes[i],
            style: corps(12,
                poids: i == courante ? FontWeight.w600 : FontWeight.w400,
                couleur: i <= courante ? texte : Encre.gris)),
        if (i < etapes.length - 1) ...[
          const SizedBox(width: 10),
          Expanded(child: Container(height: 1, color: Encre.trait)),
          const SizedBox(width: 10),
        ],
      ],
    ]);
  }
}

/// Variante compacte : six segments pour l’onboarding.
class Segments extends StatelessWidget {
  const Segments({super.key, required this.nombre, required this.courante});

  final int nombre;
  final int courante;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final actif = sombre ? Encre.texteSombre : Encre.nuit;
    return Row(children: [
      for (var i = 0; i < nombre; i++)
        Expanded(
          child: Container(
            height: 4,
            margin: EdgeInsets.only(right: i == nombre - 1 ? 0 : 6),
            decoration: BoxDecoration(
              color: i <= courante ? actif : Encre.trait,
              borderRadius: BorderRadius.circular(4),
            ),
          ),
        ),
    ]);
  }
}
