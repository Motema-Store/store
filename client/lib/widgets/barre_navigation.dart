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

/// Barre de navigation flottante : capsule sombre, pastille sur l’onglet actif.
class BarreNavigation extends StatelessWidget {
  const BarreNavigation({super.key, required this.index, required this.onSelected});

  final int index;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
        child: Container(
          height: 68,
          padding: const EdgeInsets.symmetric(horizontal: 6),
          decoration: BoxDecoration(
            color: const Color(0xF20A1220),
            borderRadius: BorderRadius.circular(34),
            border: Border.all(color: const Color(0x33FFFFFF)),
            boxShadow: const [
              BoxShadow(color: Color(0x33000000), blurRadius: 22, offset: Offset(0, 8)),
              BoxShadow(color: Color(0x1407256B), blurRadius: 8, offset: Offset(0, 2)),
            ],
          ),
          child: Row(
            children: [
              for (var i = 0; i < _items.length; i++)
                Expanded(
                  child: _Bouton(
                    item: _items[i],
                    actif: i == index,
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
  const _Bouton({required this.item, required this.actif, required this.onTap});

  final _Item item;
  final bool actif;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final bleu = Encre.azur;
    final clair = const Color(0xFFEAF1FF);
    return Semantics(
      button: true,
      selected: actif,
      label: item.label,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 3, vertical: 5),
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: onTap,
            borderRadius: BorderRadius.circular(28),
            splashColor: Colors.white.withValues(alpha: .08),
            highlightColor: Colors.white.withValues(alpha: .04),
            child: AnimatedContainer(
              duration: Mouvement.standard,
              curve: Curves.easeOutCubic,
              decoration: BoxDecoration(
                color: actif ? const Color(0xFF263650) : Colors.transparent,
                borderRadius: BorderRadius.circular(28),
              ),
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: .9, end: actif ? 1.05 : 1),
                    duration: Mouvement.standard,
                    curve: Curves.easeOutBack,
                    builder: (_, echelle, enfant) =>
                        Transform.scale(scale: echelle, child: enfant),
                    child: Icon(
                      actif ? item.iconePlein : item.icone,
                      size: 24,
                      color: actif ? bleu : clair,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    item.label,
                    maxLines: 1,
                    overflow: TextOverflow.fade,
                    softWrap: false,
                    style: corps(10,
                        poids: actif ? FontWeight.w600 : FontWeight.w500,
                        couleur: actif ? bleu : clair),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
