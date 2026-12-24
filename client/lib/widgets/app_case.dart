import 'package:flutter/material.dart';

import '../main.dart';
import '../theme.dart';
import '../registre_installations.dart';
import '../screens/fiche.dart';
import 'image_api.dart';

/// Cellule d'application : icône carrée à gauche, informations à droite.
/// Sert dans les grilles de l'accueil, les classements et les listes complètes.
class AppCase extends StatelessWidget {
  const AppCase({super.key, required this.app, this.rang, this.sponsorise = false, this.badges = const []});

  final Map<String, dynamic> app;
  final int? rang;
  final bool sponsorise;
  final List<String> badges;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final nom = app['nom'] as String? ?? '';
    final categorie = (app['categorie'] as Map?)?['libelle'] as String? ?? '';
    final note = (app['note'] as num?)?.toDouble() ?? 0;
    final taille = (app['tailleOctets'] as num?)?.toInt() ?? 0;
    final api = SessionScope.of(context).api;

    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: app['slug'] == null
          ? null
          : () => Navigator.of(context).push(MaterialPageRoute(
                builder: (_) => Fiche(slug: app['slug'] as String),
              )),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            if (rang != null)
              SizedBox(
                width: 26,
                child: Text('$rang',
                    style: titre(18, couleur: texte, poids: FontWeight.w600)),
              ),
            LogoApp(
              api: api,
              nom: nom,
              url: app['iconeUrl'] as String?,
              taille: 68,
              rayon: 16,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(nom,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: corps(13.5, poids: FontWeight.w600, couleur: texte)),
                  const SizedBox(height: 2),
                  Text(categorie,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: corps(11.5, couleur: Encre.gris)),
                  const SizedBox(height: 5),
                  Row(
                    children: [
                      if (note > 0) ...[
                        const Icon(Icons.star_rounded, size: 13, color: Color(0xFFF0A020)),
                        const SizedBox(width: 2),
                        Text(note.toStringAsFixed(1).replaceAll('.', ','),
                            style: corps(11, poids: FontWeight.w600, couleur: Encre.gris)),
                        const SizedBox(width: 8),
                      ],
                      if (taille > 0)
                        Text(poids(taille), style: corps(11, couleur: Encre.gris)),
                      if (badges.isNotEmpty) ...[
                        const SizedBox(width: 8),
                        _Badge(libelle: badges.first),
                      ],
                      ValueListenableBuilder<Set<String>>(
                        valueListenable: PaquetsInstalles.instance,
                        builder: (_, installes, __) {
                          final nomPaquet = app['packageName'] as String?;
                          if (nomPaquet == null || !installes.contains(nomPaquet)) {
                            return const SizedBox.shrink();
                          }
                          return const Padding(
                            padding: EdgeInsets.only(left: 8),
                            child: _Badge(libelle: 'Installée'),
                          );
                        },
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}


class _Badge extends StatelessWidget {
  const _Badge({required this.libelle});
  final String libelle;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: sombre ? const Color(0xFF1B2940) : const Color(0xFFEAF1FF),
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(libelle,
          style: corps(9.5, poids: FontWeight.w600, couleur: sombre ? Encre.azur : Encre.bleu)),
    );
  }
}
