import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../api.dart';
import 'marque.dart';

/// Image servie par l’API (logo, capture, bannière) avec repli immédiat.
/// Passe par le client HTTP de l’application, donc par le certificat épinglé.
class ImageApi extends StatelessWidget {
  const ImageApi({
    super.key,
    required this.api,
    required this.chemin,
    this.width,
    this.height,
    this.fit = BoxFit.cover,
    this.rayon = 0,
    this.repli,
  });

  final Api api;
  final String? chemin;
  final double? width;
  final double? height;
  final BoxFit fit;
  final double rayon;
  final Widget? repli;

  @override
  Widget build(BuildContext context) {
    final future = (chemin == null || chemin!.isEmpty) ? null : api.image(chemin!);
    final contenu = future == null
        ? repli
        : FutureBuilder<Uint8List>(
            future: future,
            builder: (context, snapshot) {
              if (snapshot.hasData) {
                return Image.memory(
                  snapshot.data!,
                  width: width,
                  height: height,
                  fit: fit,
                  gaplessPlayback: true,
                );
              }
              return repli ?? const SizedBox.shrink();
            },
          );
    return ClipRRect(
      borderRadius: BorderRadius.circular(rayon),
      child: SizedBox(width: width, height: height, child: contenu ?? const SizedBox.shrink()),
    );
  }
}

/// Logo d’application : image distante si elle existe, glyphe sinon.
class LogoApp extends StatelessWidget {
  const LogoApp({
    super.key,
    required this.api,
    required this.nom,
    this.url,
    this.taille = 48,
    this.rayon = 12,
  });

  final Api api;
  final String nom;
  final String? url;
  final double taille;
  final double rayon;

  @override
  Widget build(BuildContext context) {
    return ImageApi(
      api: api,
      chemin: url,
      width: taille,
      height: taille,
      rayon: rayon,
      repli: Marque(nom, taille: taille, rayon: 0),
    );
  }
}
