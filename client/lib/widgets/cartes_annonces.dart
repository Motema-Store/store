import 'package:flutter/material.dart';

import '../main.dart';
import '../screens/fiche.dart';
import '../theme.dart';
import 'image_api.dart';

/// Rangée de cartes éditoriales, à défilement manuel : chaque carte est fixe,
/// l'utilisateur fait glisser pour voir les suivantes. Aucun défilement
/// automatique.
class RangeeAnnonces extends StatelessWidget {
  const RangeeAnnonces({super.key, required this.cartes});

  /// Chaque carte : { badge, titre, sousTitre, image, application }
  final List<Map<String, dynamic>> cartes;

  @override
  Widget build(BuildContext context) {
    if (cartes.isEmpty) return const SizedBox.shrink();
    final large = MediaQuery.sizeOf(context).width >= 840;
    final largeurCarte = large ? 380.0 : (MediaQuery.sizeOf(context).width * .82).clamp(250.0, 420.0);
    return SizedBox(
      height: 262,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.only(left: 24, right: 12),
        itemCount: cartes.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (context, i) => _CarteAnnonce(carte: cartes[i], largeur: largeurCarte),
      ),
    );
  }
}

class _CarteAnnonce extends StatelessWidget {
  const _CarteAnnonce({required this.carte, required this.largeur});
  final Map<String, dynamic> carte;
  final double largeur;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final api = SessionScope.of(context).api;
    final app = carte['application'] as Map<String, dynamic>?;
    final image = carte['image'] as String?;

    void ouvrir() {
      final slug = app?['slug'] as String?;
      if (slug != null) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => Fiche(slug: slug)));
      }
    }

    return Container(
      width: largeur,
      decoration: BoxDecoration(
        color: sombre ? Encre.papierSombre : Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: Encre.trait),
        boxShadow: sombre
            ? null
            : const [BoxShadow(color: Color(0x0F0A1020), blurRadius: 16, offset: Offset(0, 4))],
      ),
      clipBehavior: Clip.antiAlias,
      child: column(context, texte, api, app, image, ouvrir, sombre),
    );
  }

  Widget column(BuildContext context, Color texte, dynamic api, Map<String, dynamic>? app,
      String? image, VoidCallback ouvrir, bool sombre) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        GestureDetector(
          onTap: ouvrir,
          child: SizedBox(
            height: 176,
            child: Stack(fit: StackFit.expand, children: [
              if (carte['logo'] == true && app != null)
                DecoratedBox(
                  decoration: const BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft, end: Alignment.bottomRight,
                      colors: [Color(0xFF3B2A86), Color(0xFF120E2E)],
                    ),
                  ),
                  child: Center(
                    child: LogoApp(
                      api: api,
                      nom: app['nom'] as String? ?? '',
                      url: app['iconeUrl'] as String?,
                      taille: 92,
                      rayon: 22,
                    ),
                  ),
                )
              else if (image != null && image.isNotEmpty)
                ImageApi(api: api, chemin: image, fit: BoxFit.cover,
                    repli: const ColoredBox(color: Color(0xFF3A1E9E)))
              else
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft, end: Alignment.bottomRight,
                      colors: [Color(0xFF7B3FF2), Color(0xFF3A1E9E)],
                    ),
                  ),
                ),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter, end: Alignment.bottomCenter,
                    colors: [Colors.transparent, Color(0x66000000), Color(0xCC000000)],
                    stops: [.35, .7, 1],
                  ),
                ),
              ),
              if ((carte['badge'] as String? ?? '').isNotEmpty)
                Positioned(
                  left: 12, top: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: const Color(0xFFEDE4FF),
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Text(carte['badge'] as String,
                        style: corps(11.5, poids: FontWeight.w600, couleur: const Color(0xFF2E1668))),
                  ),
                ),
              Positioned(
                left: 14, right: 14, bottom: 10,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(carte['titre'] as String? ?? '',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: titre(16.5, couleur: Colors.white, poids: FontWeight.w700)),
                  const SizedBox(height: 3),
                  Text(carte['sousTitre'] as String? ?? '',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: corps(11.5, couleur: const Color(0xE6FFFFFF))),
                ]),
              ),
            ]),
          ),
        ),
        if (app != null)
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
            child: Row(children: [
              LogoApp(
                api: api,
                nom: app['nom'] as String? ?? '',
                url: app['iconeUrl'] as String?,
                taille: 42,
                rayon: 11,
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(app['nom'] as String? ?? '',
                      maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: corps(13, poids: FontWeight.w600, couleur: texte)),
                  const SizedBox(height: 2),
                  Row(children: [
                    Flexible(
                      child: Text((app['editeur'] as Map?)?['nomPublic'] as String? ?? '',
                          maxLines: 1, overflow: TextOverflow.ellipsis,
                          style: corps(11, couleur: Encre.gris)),
                    ),
                    if (((app['note'] as num?) ?? 0) > 0) ...[
                      const SizedBox(width: 6),
                      const Icon(Icons.star_rounded, size: 12, color: Color(0xFFF0A020)),
                      const SizedBox(width: 2),
                      Text(((app['note'] as num).toDouble()).toStringAsFixed(1).replaceAll('.', ','),
                          style: corps(11, poids: FontWeight.w600, couleur: Encre.gris)),
                    ],
                  ]),
                ]),
              ),
              const SizedBox(width: 8),
              FilledButton(
                style: FilledButton.styleFrom(
                  backgroundColor: const Color(0xFF1A56DB),
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  minimumSize: const Size(0, 34),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
                  visualDensity: VisualDensity.compact,
                ),
                onPressed: ouvrir,
                child: Text('Installer', style: corps(12, poids: FontWeight.w600, couleur: Colors.white)),
              ),
            ]),
          ),
      ],
    );
  }
}
