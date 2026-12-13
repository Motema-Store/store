import 'package:flutter/material.dart';

import '../theme.dart';

/// État de chargement : un cœur bleu qui bat, dans la palette Motema.
class CoeurChargement extends StatefulWidget {
  const CoeurChargement({super.key, this.message = 'Chargement…', this.taille = 42});

  final String message;
  final double taille;

  @override
  State<CoeurChargement> createState() => _CoeurChargementState();
}

class _CoeurChargementState extends State<CoeurChargement>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controle = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
  )..repeat(reverse: true);

  @override
  void dispose() {
    _controle.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return Center(
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        AnimatedBuilder(
          animation: _controle,
          builder: (context, _) {
            final t = Curves.easeInOut.transform(_controle.value);
            final couleur = Color.lerp(
                const Color(0xFF17368F), const Color(0xFF93AEF5), t)!;
            return Transform.scale(
              scale: .88 + .18 * t,
              child: Icon(Icons.favorite,
                  size: widget.taille,
                  color: couleur,
                  shadows: [
                    Shadow(color: couleur.withValues(alpha: .35), blurRadius: 16),
                    Shadow(
                        color: (sombre ? Colors.black : const Color(0xFF17368F))
                            .withValues(alpha: .18),
                        offset: const Offset(0, 5),
                        blurRadius: 8),
                  ]),
            );
          },
        ),
        const SizedBox(height: 12),
        Text(widget.message,
            textAlign: TextAlign.center,
            style: corps(12, couleur: Encre.gris)),
      ]),
    );
  }
}
