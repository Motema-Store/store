import 'package:flutter/material.dart';

import '../theme.dart';

/// État vide illustré : icône dans une pastille et apparition en ressort.
class EtatVide extends StatelessWidget {
  const EtatVide({
    super.key,
    required this.icone,
    required String titre,
    required this.texte,
  }) : titreVide = titre;

  final IconData icone;
  final String titreVide;
  final String texte;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final duree = MediaQuery.of(context).disableAnimations
        ? Duration.zero
        : Mouvement.celebration;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          TweenAnimationBuilder<double>(
            tween: Tween(begin: .72, end: 1),
            duration: duree,
            curve: Curves.easeOutBack,
            builder: (_, echelle, enfant) =>
                Transform.scale(scale: echelle, child: enfant),
            child: Container(
              width: 76,
              height: 76,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: sombre
                      ? const [Color(0xFF0D2A57), Color(0xFF081B3E)]
                      : const [Color(0xFFEAF3FF), Color(0xFFD9EAFE)],
                ),
              ),
              child: Icon(icone, size: 32, color: sombre ? Encre.azur : Encre.bleu),
            ),
          ),
          const SizedBox(height: 16),
          Text(titreVide, textAlign: TextAlign.center, style: titre(20, couleur: sombre ? Encre.texteSombre : Encre.nuit)),
          const SizedBox(height: 8),
          Text(texte,
              textAlign: TextAlign.center,
              style: corps(12.5, couleur: Encre.gris, h: 1.5)),
        ]),
      ),
    );
  }
}
