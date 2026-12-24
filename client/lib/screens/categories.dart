import 'package:flutter/material.dart';

import '../navigation.dart';
import '../theme.dart';
import '../widgets/barre_navigation.dart';
import 'recherche.dart';

IconData iconeCategorie(String libelle) {
  final l = libelle.toLowerCase();
  if (l.contains('communication')) return Icons.chat_bubble_outline_rounded;
  if (l.contains('réseaux') || l.contains('reseaux')) return Icons.people_outline_rounded;
  if (l.contains('divertissement')) return Icons.movie_outlined;
  if (l.contains('musique')) return Icons.music_note_rounded;
  if (l.contains('navigation')) return Icons.map_outlined;
  if (l.contains('transport')) return Icons.directions_car_outlined;
  if (l.contains('livraison')) return Icons.delivery_dining_outlined;
  if (l.contains('voyage')) return Icons.flight_outlined;
  if (l.contains('commerce')) return Icons.shopping_bag_outlined;
  if (l.contains('finance') || l.contains('comptab')) return Icons.account_balance_outlined;
  if (l.contains('éducation') || l.contains('education')) return Icons.school_outlined;
  if (l.contains('productivité') || l.contains('productivite')) return Icons.work_outline_rounded;
  if (l.contains('photo')) return Icons.photo_camera_outlined;
  if (l.contains('outils')) return Icons.build_outlined;
  if (l.contains('santé') || l.contains('sante')) return Icons.health_and_safety_outlined;
  if (l.contains('actualité') || l.contains('actualite')) return Icons.newspaper_outlined;
  if (l.contains('réflexion') || l.contains('reflexion')) return Icons.extension_outlined;
  if (l.contains('action')) return Icons.sports_esports_outlined;
  if (l.contains('course')) return Icons.directions_car_filled_outlined;
  if (l.contains('aventure')) return Icons.explore_outlined;
  if (l.contains('arcade')) return Icons.rocket_launch_outlined;
  if (l.contains('jeu')) return Icons.videogame_asset_outlined;
  return Icons.apps_rounded;
}

/// Cellule de catégorie : icône, libellé, nombre d'applications.
class CelluleCategorie extends StatelessWidget {
  const CelluleCategorie({super.key, required this.categorie, required this.texte});

  final Map<String, dynamic> categorie;
  final Color texte;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final n = (categorie['nombreApplications'] as num?)?.toInt() ?? 0;
    final libelle = categorie['libelle'] as String? ?? '';
    return Container(
      decoration: BoxDecoration(
        color: sombre ? const Color(0xFF121C2E) : Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Encre.trait),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () => Navigator.of(context).push(MaterialPageRoute(
            builder: (_) => Recherche(texteInitial: libelle))),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: Row(children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: sombre ? const Color(0xFF1B2434) : const Color(0xFFF0F3F8),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(iconeCategorie(libelle),
                  size: 19, color: sombre ? Encre.azur : Encre.bleu),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(libelle,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: corps(12.5, poids: FontWeight.w500, couleur: texte)),
                  Text('$n application${n > 1 ? 's' : ''}',
                      style: corps(10.5, couleur: Encre.gris)),
                ],
              ),
            ),
          ]),
        ),
      ),
    );
  }
}

/// Toutes les catégories, en grille.
class CategoriesPage extends StatelessWidget {
  const CategoriesPage({super.key, required this.categories});
  final List<Map<String, dynamic>> categories;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return Scaffold(
      bottomNavigationBar: BarreNavigation(index: 1, onSelected: (i) => allerOnglet(context, i)),
      appBar: AppBar(title: Text('Catégories', style: titre(18, couleur: texte))),
      body: LayoutBuilder(builder: (context, c) {
        final colonnes = c.maxWidth >= 1000 ? 4 : (c.maxWidth >= 640 ? 3 : 2);
        return GridView.builder(
          padding: const EdgeInsets.all(20),
          itemCount: categories.length,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: colonnes,
            mainAxisExtent: 70,
            crossAxisSpacing: 12,
            mainAxisSpacing: 10,
          ),
          itemBuilder: (context, i) => CelluleCategorie(categorie: categories[i], texte: texte),
        );
      }),
    );
  }
}
