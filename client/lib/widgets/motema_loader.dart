import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme.dart';

/// Chargeur Motema : le M fixe, le cœur pendule entre les deux arches.
class MotemaLoader extends StatefulWidget {
  const MotemaLoader({super.key, this.taille = 48, this.couleurFond});

  final double taille;

  /// Si fourni, le M et le cœur prennent cette couleur (fond clair).
  final Color? couleurFond;

  @override
  State<MotemaLoader> createState() => _MotemaLoaderState();
}

class _MotemaLoaderState extends State<MotemaLoader>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controle = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 1800),
  );
  bool _reduit = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reduit = MediaQuery.of(context).disableAnimations;
    if (reduit != _reduit) {
      _reduit = reduit;
      if (reduit) {
        _controle.stop();
      } else if (!_controle.isAnimating) {
        _controle.repeat();
      }
    }
  }

  @override
  void dispose() {
    _controle.dispose();
    super.dispose();
  }

  static double _angle(double t) {
    if (t < .22) return -12.9 * Curves.easeOutCubic.transform(t / .22);
    if (t < .28) return -12.9;
    if (t < .50) {
      return -12.9 * (1 - Curves.easeOutCubic.transform((t - .28) / .22));
    }
    if (t < .72) return 14.4 * Curves.easeOutCubic.transform((t - .50) / .22);
    if (t < .78) return 14.4;
    return 14.4 * (1 - Curves.easeInCubic.transform((t - .78) / .22));
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final principal = widget.couleurFond ?? (sombre ? Colors.white : Encre.nuit);
    return Semantics(
      label: 'Chargement',
      child: SizedBox(
        width: widget.taille,
        height: widget.taille,
        child: AnimatedBuilder(
          animation: _controle,
          builder: (context, _) => CustomPaint(
            painter: _PeintreMotema(
              angle: _angle(_controle.value),
              principal: principal,
              azur: Encre.azur,
            ),
          ),
        ),
      ),
    );
  }
}

class _PeintreMotema extends CustomPainter {
  _PeintreMotema({required this.angle, required this.principal, required this.azur});

  final double angle;
  final Color principal;
  final Color azur;

  static final Path _gauche = _chemin(r'''M56.5 433.3C45.3 431.7 32.7 425.8 27.4 419.6C17.3 407.8 14.8 376.6 21.5 346.5C26.4 324.8 41.1 280.1 51.1 256.7C81.6 185.4 117.4 147.1 158.3 142.1C197.7 137.3 241.3 166.1 273.5 218.0C276.6 223.1 279.4 227.8 279.6 228.5C280.0 229.3 275.8 228.4 267.8 225.9C250.6 220.4 242.9 218.8 232.5 218.8C208.4 218.7 187.9 230.5 168.6 255.5C150.4 278.9 139.0 303.8 120.6 359.8C106.9 401.6 98.1 417.8 84.3 426.9C77.2 431.6 64.7 434.5 56.5 433.3Z''');
  static final Path _droite = _chemin(r'''M569.1 497.6C568.4 496.8 566.5 495.8 564.9 495.5C557.3 493.8 541.2 478.0 530.1 461.5C514.5 438.1 506.6 419.0 488.3 360.1C470.4 302.2 471.2 304.8 467.2 290.5C460.7 267.7 453.3 254.1 439.5 240.5C427.5 228.6 412.1 220.7 395.7 218.0C387.4 216.7 368.9 216.7 359.5 218.1C355.3 218.7 351.7 219.0 351.4 218.7C350.6 217.9 359.9 201.7 369.2 187.8C389.3 157.7 412.9 135.8 435.1 126.9C443.3 123.6 443.8 123.5 458.5 123.5C473.1 123.5 473.7 123.6 481.6 126.8C491.6 130.8 505.0 139.5 511.2 146.1C529.2 165.0 548.6 210.2 563.3 267.0C568.8 288.3 581.6 340.3 583.0 347.0C583.4 348.9 585.1 356.6 586.8 364.0C595.2 400.8 600.0 427.6 603.0 454.0C604.1 463.2 604.0 465.3 602.5 470.9C599.3 483.2 594.1 490.5 585.3 494.9C583.0 496.0 580.9 497.4 580.5 498.0C579.5 499.6 570.4 499.2 569.1 497.6Z''');
  static final Path _coeur = _chemin(r'''M299.3 424.7C276.9 391.3 258.3 372.5 227.5 352.2C207.4 339.0 197.2 327.9 191.7 313.4C188.5 304.6 188.5 286.2 191.9 277.0C198.4 259.1 213.3 245.0 230.5 240.5C238.0 238.6 253.6 238.6 261.8 240.5C275.4 243.7 288.6 251.5 303.2 264.9C308.9 270.0 311.5 271.8 312.7 271.3C313.7 270.9 318.3 267.3 323.0 263.2C343.5 245.3 359.6 237.5 378.5 236.3C405.4 234.6 428.0 252.6 432.0 278.8C435.3 300.1 421.0 333.6 396.0 363.0C384.9 376.0 361.0 400.1 346.7 412.7C332.5 425.2 312.6 440.1 310.3 440.0C309.9 439.9 304.9 433.1 299.3 424.7Z''');

  @override
  void paint(Canvas canvas, Size size) {
    final echelle = size.width / 620;
    canvas.save();
    canvas.scale(echelle);
    canvas.drawPath(_gauche, Paint()..color = principal);
    canvas.drawPath(_droite, Paint()..color = azur);
    canvas.save();
    canvas.translate(315, 222.5);
    canvas.rotate(angle * math.pi / 180);
    canvas.translate(-315, -222.5);
    canvas.drawPath(_coeur, Paint()..color = principal);
    canvas.restore();
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _PeintreMotema old) =>
      old.angle != angle || old.principal != principal || old.azur != azur;

  /// Les tracés du pack SVG n'utilisent que M, C et Z.
  static Path _chemin(String d) {
    final path = Path();
    final jetons = RegExp(r'[MCZ]|-?\d*\.?\d+(?:[eE][-+]?\d+)?')
        .allMatches(d)
        .map((m) => m.group(0)!)
        .toList();
    var i = 0;
    var commande = '';
    double lire() => double.parse(jetons[i++]);
    while (i < jetons.length) {
      final t = jetons[i];
      if (t == 'M' || t == 'C' || t == 'Z') {
        commande = t;
        i++;
        if (commande == 'Z') {
          path.close();
          continue;
        }
      }
      if (commande == 'M') {
        path.moveTo(lire(), lire());
        commande = 'M';
      } else if (commande == 'C') {
        final x1 = lire(), y1 = lire(), x2 = lire(), y2 = lire();
        final x = lire(), y = lire();
        path.cubicTo(x1, y1, x2, y2, x, y);
      } else {
        i++;
      }
    }
    return path;
  }
}
