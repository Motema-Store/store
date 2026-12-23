import 'package:flutter/material.dart';

import '../api.dart';
import '../screens/fiche.dart';
import '../theme.dart';
import 'image_api.dart';

/// Rangée sponsorisée : cartes larges avec visuel, légende et bouton
/// d’installation, façon store moderne. Plus de défilement automatique.
class CarrouselPromos extends StatelessWidget {
  const CarrouselPromos({super.key, required this.api, required this.promotions});

  final Api api;
  final List<Map<String, dynamic>> promotions;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final large = MediaQuery.sizeOf(context).width >= 840;
    final largeur = large ? 360.0 : 286.0;
    final hauteur = large ? 222.0 : 208.0;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(
        padding: const EdgeInsets.only(right: 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text('Sponsorisé · Recommandations', style: titre(18, couleur: texte)),
          Text('À la une', style: corps(11, couleur: Encre.gris)),
        ]),
      ),
      const SizedBox(height: 10),
      SizedBox(
        height: hauteur,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.only(right: 24),
          physics: const BouncingScrollPhysics(),
          itemCount: promotions.length,
          separatorBuilder: (_, __) => const SizedBox(width: 12),
          itemBuilder: (context, i) => SizedBox(
            width: largeur,
            child: _CartePromo(api: api, p: promotions[i], large: large),
          ),
        ),
      ),
    ]);
  }
}

class _CartePromo extends StatelessWidget {
  const _CartePromo({required this.api, required this.p, required this.large});

  final Api api;
  final Map<String, dynamic> p;
  final bool large;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final nom = p['nom'] as String? ?? '';
    final editeur = (p['editeur'] as Map?)?['nomPublic'] as String? ?? '';
    final note = (p['note'] as num?)?.toDouble() ?? 0;
    final visuel = (p['banniereUrl'] as String?) ?? (p['iconeUrl'] as String?);
    final hauteurImage = large ? 162.0 : 148.0;
    return GestureDetector(
      onTap: p['slug'] == null
          ? null
          : () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => Fiche(slug: p['slug'] as String))),
      child: Container(
        decoration: BoxDecoration(
          color: sombre ? Encre.papierSombre : Colors.white,
          border: Border.all(color: Encre.trait),
          borderRadius: BorderRadius.circular(14),
          boxShadow: sombre ? null : Encre.ombreDouce,
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(
            height: hauteurImage,
            width: double.infinity,
            child: Stack(fit: StackFit.expand, children: [
              if (visuel != null)
                ImageApi(
                  api: api,
                  chemin: visuel,
                  fit: BoxFit.cover,
                  repli: const ColoredBox(color: Encre.nuit),
                )
              else
                const ColoredBox(color: Encre.nuit),
              DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [
                      Colors.transparent,
                      const Color(0xCC000000),
                    ],
                    stops: const [.45, 1],
                  ),
                ),
              ),
              Positioned(
                left: 10, right: 10, bottom: 8,
                child: Text(
                  nom,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: titre(14, couleur: Colors.white, poids: FontWeight.w600),
                ),
              ),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
            child: Row(children: [
              LogoApp(
                api: api,
                nom: nom,
                url: p['iconeUrl'] as String?,
                taille: 40,
                rayon: 10,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(editeur,
                      maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: corps(10.5, couleur: Encre.gris)),
                  const SizedBox(height: 2),
                  Row(children: [
                    if (note > 0) ...[
                      const Icon(Icons.favorite, size: 11, color: Color(0xFFB83A3A)),
                      const SizedBox(width: 3),
                      Text(note.toStringAsFixed(1).replaceAll('.', ','),
                          style: corps(10.5, poids: FontWeight.w600, couleur: Encre.gris)),
                    ] else
                      Text('Nouveau', style: corps(10, couleur: Encre.gris)),
                  ]),
                ]),
              ),
              const SizedBox(width: 6),
              _BoutonInstaller(slug: p['slug'] as String?),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _BoutonInstaller extends StatelessWidget {
  const _BoutonInstaller({required this.slug});
  final String? slug;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Encre.bleu,
      borderRadius: BorderRadius.circular(99),
      child: InkWell(
        borderRadius: BorderRadius.circular(99),
        onTap: slug == null
            ? null
            : () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => Fiche(slug: slug!, demarrerInstallation: true))),
        child: const Padding(
          padding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.download_rounded, size: 13, color: Colors.white),
            SizedBox(width: 4),
            Text('Installer',
                style: TextStyle(
                    fontFamily: 'Archivo', fontSize: 11, fontWeight: FontWeight.w600,
                    color: Colors.white)),
          ]),
        ),
      ),
    );
  }
}
