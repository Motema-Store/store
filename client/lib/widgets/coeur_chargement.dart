import 'package:flutter/material.dart';

import '../theme.dart';

/// État de chargement : le logo Motema qui bat, dans la charte du store.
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
            final halo = Color.lerp(
                const Color(0xFF016BC1), const Color(0xFF00A5FF), t)!;
            return Transform.scale(
              scale: .9 + .12 * t,
              child: Container(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(widget.taille * .55),
                  boxShadow: [
                    BoxShadow(
                        color: halo.withValues(alpha: .34),
                        blurRadius: 22,
                        spreadRadius: 1),
                    if (!sombre)
                      BoxShadow(
                          color: const Color(0xFF07256B).withValues(alpha: .16),
                          offset: const Offset(0, 6),
                          blurRadius: 12),
                  ],
                ),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(widget.taille * .26),
                  child: Image.asset(
                    'assets/logo-motema.png',
                    width: widget.taille * 1.4,
                    height: widget.taille * 1.4,
                    fit: BoxFit.cover,
                  ),
                ),
              ),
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
