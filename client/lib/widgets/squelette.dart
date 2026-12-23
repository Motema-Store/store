import 'package:flutter/material.dart';

import '../theme.dart';

/// Bloc gris qui respire doucement pendant un chargement.
/// Le mouvement est coupé quand le système demande moins d'animations.
class Squelette extends StatefulWidget {
  const Squelette({super.key, this.largeur, this.hauteur = 14, this.rayon = 8});

  final double? largeur;
  final double hauteur;
  final double rayon;

  @override
  State<Squelette> createState() => _SqueletteState();
}

class _SqueletteState extends State<Squelette> with SingleTickerProviderStateMixin {
  late final _controle = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1100),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.of(context).disableAnimations) {
      _controle.stop();
    } else if (!_controle.isAnimating) {
      _controle.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _controle.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final base = sombre ? Encre.traitSombre : Encre.trait;
    final clair = sombre ? const Color(0xFF25436F) : const Color(0xFFEEF4FD);
    return AnimatedBuilder(
      animation: _controle,
      builder: (context, _) {
        final t = _controle.isAnimating ? Curves.easeInOut.transform(_controle.value) : 0.0;
        return Container(
          width: widget.largeur ?? double.infinity,
          height: widget.hauteur,
          decoration: BoxDecoration(
            color: Color.lerp(base, clair, t),
            borderRadius: BorderRadius.circular(widget.rayon),
          ),
        );
      },
    );
  }
}

/// Liste de cartes en attente : logo carré + deux lignes.
class SqueletteListe extends StatelessWidget {
  const SqueletteListe({super.key, this.lignes = 6, this.padding = const EdgeInsets.all(16)});
  final int lignes;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: padding,
      child: Column(
        children: List.generate(
          lignes,
          (_) => const Padding(
            padding: EdgeInsets.symmetric(vertical: 8),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                Squelette(largeur: 52, hauteur: 52, rayon: 12),
                SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Squelette(largeur: 150, hauteur: 12, rayon: 5),
                      SizedBox(height: 8),
                      Squelette(largeur: 96, hauteur: 9, rayon: 4),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class SqueletteFiche extends StatelessWidget {
  const SqueletteFiche({super.key});

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Row(
            children: [
              Squelette(largeur: 64, hauteur: 64, rayon: 14),
              SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Squelette(largeur: 180, hauteur: 17, rayon: 6),
                    SizedBox(height: 8),
                    Squelette(largeur: 120, hauteur: 10, rayon: 4),
                    SizedBox(height: 8),
                    Squelette(largeur: 210, hauteur: 9, rayon: 4),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),
          const Squelette(largeur: 110, hauteur: 13, rayon: 5),
          const SizedBox(height: 10),
          SizedBox(
            height: 300,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: 3,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (_, __) => const Squelette(largeur: 170, hauteur: 300, rayon: 10),
            ),
          ),
          const SizedBox(height: 20),
          const Squelette(largeur: 210, hauteur: 200, rayon: 10),
          const SizedBox(height: 20),
          const Squelette(largeur: 120, hauteur: 13, rayon: 5),
          const SizedBox(height: 9),
          const Squelette(hauteur: 10, rayon: 4),
          const SizedBox(height: 7),
          const Squelette(hauteur: 10, rayon: 4),
          const SizedBox(height: 7),
          const Squelette(largeur: 240, hauteur: 10, rayon: 4),
        ],
      ),
    );
  }
}
