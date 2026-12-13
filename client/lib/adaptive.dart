import 'package:flutter/widgets.dart';

/// Trois paliers utiles, alignés sur les classes de fenêtre Material 3.
/// compact < 600 · medium 600–839 · expanded ≥ 840 · large ≥ 1200.
abstract class Paliers {
  static const double compact = 600;
  static const double medium = 840;
  static const double expanded = 1200;

  static bool rail(BuildContext context) =>
      MediaQuery.sizeOf(context).width >= compact;

  static bool deuxVolets(BuildContext context) =>
      MediaQuery.sizeOf(context).width >= medium;

  /// Largeur de lecture : jamais plus de 680 px pour un paragraphe.
  static double lecture(BuildContext context) =>
      MediaQuery.sizeOf(context).width.clamp(320, 680).toDouble();
}

/// Borne et centre un contenu : la largeur maximale protège la lecture
/// et empêche un bouton de devenir une bande sur un écran large.
class LargeurMax extends StatelessWidget {
  const LargeurMax({super.key, required this.child, this.max = 1200});

  final Widget child;
  final double max;

  @override
  Widget build(BuildContext context) => Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: max),
          child: child,
        ),
      );
}
