import 'package:flutter/material.dart';

import '../navigation.dart';
import '../theme.dart' as th;
import '../widgets/app_case.dart';
import '../widgets/barre_navigation.dart';

/// Liste complète d'une section de l'accueil (classement, nouveautés, etc.).
class SectionListe extends StatelessWidget {
  const SectionListe({
    super.key,
    required this.titre,
    required this.elements,
    this.avecRang = false,
    this.sponsorise = false,
  });

  final String titre;
  final List<Map<String, dynamic>> elements;
  final bool avecRang;
  final bool sponsorise;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? th.Encre.texteSombre : th.Encre.nuit;
    return Scaffold(
      bottomNavigationBar: BarreNavigation(index: 1, onSelected: (i) => allerOnglet(context, i)),
      appBar: AppBar(title: Text(titre, style: th.titre(18, couleur: texte))),
      body: LayoutBuilder(builder: (context, c) {
        final colonnes = c.maxWidth >= 1000 ? 4 : (c.maxWidth >= 640 ? 3 : 2);
        return GridView.builder(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
          itemCount: elements.length,
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: colonnes,
            mainAxisExtent: 86,
            crossAxisSpacing: 16,
            mainAxisSpacing: 2,
          ),
          itemBuilder: (context, i) => AppCase(
            app: elements[i],
            rang: avecRang
                ? ((elements[i]['rang'] ?? i + 1) as num?)?.toInt()
                : null,
            sponsorise: sponsorise,
          ),
        );
      }),
    );
  }
}
