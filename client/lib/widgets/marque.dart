import 'package:flutter/material.dart';
import '../theme.dart';

/// Tuile monochrome : un glyphe différent par application, jamais au hasard
/// d'un appel — c'est le nom qui choisit.
class Marque extends StatelessWidget {
  const Marque(this.nom, {super.key, this.taille = 48, this.rayon = 12});

  final String nom;
  final double taille;
  final double rayon;

  @override
  Widget build(BuildContext context) {
    if (nom == 'motema') {
      return ClipRRect(
        borderRadius: BorderRadius.circular(rayon),
        child: Image.asset(
          'assets/logo-motema.png',
          width: taille,
          height: taille,
          fit: BoxFit.cover,
          semanticLabel: 'Motema Store',
        ),
      );
    }
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return Container(
      width: taille,
      height: taille,
      decoration: BoxDecoration(
        color: sombre ? const Color(0xFF1B2940) : Encre.nuit,
        borderRadius: BorderRadius.circular(rayon),
      ),
      child: CustomPaint(painter: _Glyphe(_indice(nom), nom: nom)),
    );
  }

  static int _indice(String nom) {
    var h = 0;
    for (final c in nom.codeUnits) {
      h = (h * 31 + c) & 0x7fffffff;
    }
    return h % 6;
  }
}

class _Glyphe extends CustomPainter {
  _Glyphe(this.forme, {this.nom = ''});
  final int forme;
  final String nom;

  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * 0.075
      ..strokeCap = StrokeCap.round;
    final c = Offset(size.width / 2, size.height / 2);
    final r = size.width * 0.26;

    switch (forme) {
      case 0:
        canvas.drawCircle(c, r, p);
        canvas.drawCircle(c, r * 0.28, p..style = PaintingStyle.fill);
        break;
      case 1:
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromCircle(center: c, radius: r),
            Radius.circular(r * 0.28),
          ),
          p,
        );
        break;
      case 2:
        final path = Path()
          ..moveTo(c.dx, c.dy - r)
          ..lineTo(c.dx + r * 0.9, c.dy + r * 0.8)
          ..lineTo(c.dx - r * 0.9, c.dy + r * 0.8)
          ..close();
        canvas.drawPath(path, p);
        break;
      case 3:
        for (var i = -1; i <= 1; i++) {
          canvas.drawLine(
            Offset(c.dx - r + i * r, c.dy - r),
            Offset(c.dx - r + i * r, c.dy + r),
            p,
          );
        }
        break;
      case 4:
        canvas.drawCircle(c, r, p);
        canvas.drawCircle(c, r * 0.55, p);
        break;
      default:
        if (nom == 'motema') {
          final coeur = Path()
            ..moveTo(c.dx, c.dy + r)
            ..cubicTo(c.dx - r * 1.7, c.dy - r * 0.3, c.dx - r * 0.7, c.dy - r * 1.5,
                c.dx, c.dy - r * 0.5)
            ..cubicTo(c.dx + r * 0.7, c.dy - r * 1.5, c.dx + r * 1.7, c.dy - r * 0.3,
                c.dx, c.dy + r);
          canvas.drawPath(coeur, Paint()..color = Colors.white);
        } else {
          canvas.drawLine(Offset(c.dx - r, c.dy), Offset(c.dx + r, c.dy), p);
          canvas.drawLine(Offset(c.dx, c.dy - r), Offset(c.dx, c.dy + r), p);
        }
    }
  }

  @override
  bool shouldRepaint(covariant _Glyphe old) => old.forme != forme || old.nom != nom;
}

/// Pastille de statut : point + libellé.
class Statut extends StatelessWidget {
  const Statut(this.texte, this.couleur, {super.key});
  final String texte;
  final Color couleur;

  @override
  Widget build(BuildContext context) {
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Container(width: 6, height: 6, decoration: BoxDecoration(color: couleur, shape: BoxShape.circle)),
      const SizedBox(width: 8),
      Text(texte, style: corps(11.5, couleur: couleur)),
    ]);
  }
}
