import 'package:flutter/material.dart';

import '../theme.dart';

class _Item {
  const _Item(this.label, this.icone, this.iconePlein);
  final String label;
  final IconData icone;
  final IconData iconePlein;
}

const _items = [
  _Item('Accueil', Icons.home_outlined, Icons.home_rounded),
  _Item('Jeux', Icons.sports_esports_outlined, Icons.sports_esports_rounded),
  _Item('À moi', Icons.download_outlined, Icons.download_rounded),
  _Item('Profil', Icons.person_outline_rounded, Icons.person_rounded),
];

/// Barre de navigation basse : pastille animée, icônes pleines et relief doux.
class BarreNavigation extends StatelessWidget {
  const BarreNavigation({super.key, required this.index, required this.onSelected});

  final int index;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final fond = sombre ? Encre.papierSombre : Colors.white;
    final encre = sombre ? Encre.texteSombre : Encre.nuit;
    final inactif = sombre ? Encre.grisSombre : Encre.gris;
    return Container(
      decoration: BoxDecoration(
        color: fond,
        border: Border(top: BorderSide(color: Encre.trait)),
        boxShadow: sombre
            ? null
            : const [
                BoxShadow(color: Color(0x120A1020), blurRadius: 18, offset: Offset(0, -4)),
              ],
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 68,
          child: Row(
            children: [
              for (var i = 0; i < _items.length; i++)
                Expanded(
                  child: _Bouton(
                    item: _items[i],
                    actif: i == index,
                    encre: encre,
                    inactif: inactif,
                    onTap: () => onSelected(i),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Bouton extends StatelessWidget {
  const _Bouton({
    required this.item,
    required this.actif,
    required this.encre,
    required this.inactif,
    required this.onTap,
  });

  final _Item item;
  final bool actif;
  final Color encre;
  final Color inactif;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return Semantics(
      button: true,
      selected: actif,
      label: item.label,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeOutCubic,
            width: actif ? 48 : 36,
            height: 32,
            decoration: BoxDecoration(
              color: actif
                  ? (sombre ? const Color(0xFF1B2940) : Encre.fond)
                  : Colors.transparent,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Center(
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: .9, end: actif ? 1.06 : 1),
                duration: const Duration(milliseconds: 220),
                curve: Curves.easeOutBack,
                builder: (context, echelle, enfant) =>
                    Transform.scale(scale: echelle, child: enfant),
                child: Icon(
                  actif ? item.iconePlein : item.icone,
                  size: 23,
                  color: actif ? encre : inactif,
                  shadows: actif
                      ? [
                          Shadow(
                              color: encre.withValues(alpha: .22),
                              offset: const Offset(0, 3),
                              blurRadius: 5),
                        ]
                      : null,
                ),
              ),
            ),
          ),
          const SizedBox(height: 2),
          Text(item.label,
              style: corps(10,
                  poids: actif ? FontWeight.w600 : FontWeight.w400,
                  couleur: actif ? encre : inactif)),
        ]),
      ),
    );
  }
}
