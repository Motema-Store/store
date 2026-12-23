import 'package:flutter/material.dart';

import '../api.dart';
import '../screens/fiche.dart';
import '../theme.dart';
import 'image_api.dart';

/// Haut de l’accueil : les 10 places publicitaires réparties en deux colonnes.
/// Sur téléphone, la seconde colonne se poursuit simplement à droite.
class PromotionsColonnes extends StatelessWidget {
  const PromotionsColonnes({super.key, required this.api, required this.colonnes});

  final Api api;
  final List<List<Map<String, dynamic>>> colonnes;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(
        padding: const EdgeInsets.only(right: 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text('Sponsorisé', style: titre(18, couleur: texte)),
          Text('À la une', style: corps(11, couleur: Encre.gris)),
        ]),
      ),
      const SizedBox(height: 10),
      SizedBox(
        height: 268,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.only(right: 24),
          physics: const BouncingScrollPhysics(),
          itemCount: colonnes.length,
          separatorBuilder: (_, __) => const SizedBox(width: 12),
          itemBuilder: (context, c) => SizedBox(
            width: 292,
            child: Column(children: [
              for (var i = 0; i < colonnes[c].length; i++) ...[
                if (i > 0) const SizedBox(height: 10),
                Expanded(
                  child: _LignePub(api: api, p: colonnes[c][i]),
                ),
              ],
            ]),
          ),
        ),
      ),
    ]);
  }
}

class _LignePub extends StatelessWidget {
  const _LignePub({required this.api, required this.p});
  final Api api;
  final Map<String, dynamic> p;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final nom = p['nom'] as String? ?? '';
    final editeur = (p['editeur'] as Map?)?['nomPublic'] as String? ?? '';
    return GestureDetector(
      onTap: p['slug'] == null
          ? null
          : () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => Fiche(slug: p['slug'] as String))),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
        decoration: BoxDecoration(
          color: sombre ? Encre.papierSombre : Colors.white,
          border: Border.all(color: Encre.trait),
          borderRadius: BorderRadius.circular(12),
          boxShadow: sombre ? null : Encre.ombreDouce,
        ),
        child: Row(children: [
          LogoApp(
            api: api,
            nom: nom,
            url: p['iconeUrl'] as String?,
            taille: 36,
            rayon: 9,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
              Text(nom, maxLines: 1, overflow: TextOverflow.ellipsis,
                  style: corps(12, poids: FontWeight.w600, couleur: texte)),
              Text(editeur, maxLines: 1, overflow: TextOverflow.ellipsis,
                  style: corps(10, couleur: Encre.gris)),
            ]),
          ),
          const SizedBox(width: 4),
          Material(
            color: Encre.bleu,
            borderRadius: BorderRadius.circular(99),
            child: InkWell(
              borderRadius: BorderRadius.circular(99),
              onTap: p['slug'] == null
                  ? null
                  : () => Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => Fiche(slug: p['slug'] as String, demarrerInstallation: true))),
              child: const Padding(
                padding: EdgeInsets.symmetric(horizontal: 9, vertical: 6),
                child: Icon(Icons.download_rounded, size: 15, color: Colors.white),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}
