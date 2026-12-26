import 'dart:ui' show ImageFilter;

import 'package:flutter/material.dart';

import '../theme.dart';
import '../telechargements.dart';

class _Item {
  const _Item(this.label, this.icone, this.iconePlein);
  final String label;
  final IconData icone;
  final IconData iconePlein;
}

const _items = [
  _Item('Jeux', Icons.sports_esports_outlined, Icons.sports_esports_rounded),
  _Item('Applis', Icons.apps_outlined, Icons.apps_rounded),
  _Item('Rechercher', Icons.search_outlined, Icons.search_rounded),
  _Item('Vous', Icons.person_outline_rounded, Icons.person_rounded),
  _Item('Enfants', Icons.child_care_outlined, Icons.child_care_rounded),
];

/// Barre de navigation flottante : capsule sombre, pastille sur l’onglet actif.
class BarreNavigation extends StatelessWidget {
  const BarreNavigation({super.key, required this.index, required this.onSelected});

  final int index;
  final ValueChanged<int> onSelected;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Telechargements.instance,
      builder: (context, _) => SafeArea(
      top: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
        child: Center(
          heightFactor: 1,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 440),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(34),
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
                child: Container(
          height: 68,
          padding: const EdgeInsets.symmetric(horizontal: 6),
          decoration: BoxDecoration(
            color: const Color(0x8C0A1220),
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
                    telechargements: 0,
                    onTap: () => onSelected(i),
                  ),
                ),
            ],
          ),
          ),
          ),
          ),
        ),
      ),
      ),
      ),
    );
  }
}

class _Bouton extends StatelessWidget {
  const _Bouton({
    required this.item, required this.actif, required this.onTap, this.telechargements = 0,
  });

  final _Item item;
  final bool actif;
  final VoidCallback onTap;
  final int telechargements;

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
                    child: _IconeNav(
                      item: item, actif: actif, count: telechargements, bleu: bleu, clair: clair,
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


class _IconeNav extends StatefulWidget {
  const _IconeNav({
    required this.item, required this.actif, required this.count,
    required this.bleu, required this.clair,
  });
  final _Item item;
  final bool actif;
  final int count;
  final Color bleu;
  final Color clair;

  @override
  State<_IconeNav> createState() => _IconeNavState();
}

class _IconeNavState extends State<_IconeNav> with SingleTickerProviderStateMixin {
  late final AnimationController _pulse = AnimationController(
    vsync: this, duration: const Duration(milliseconds: 720),
  );

  @override
  void initState() {
    super.initState();
    if (widget.count > 0) _pulse.repeat(reverse: true);
  }

  @override
  void didUpdateWidget(covariant _IconeNav old) {
    super.didUpdateWidget(old);
    if (widget.count > 0 && !_pulse.isAnimating) {
      _pulse.repeat(reverse: true);
    } else if (widget.count == 0 && _pulse.isAnimating) {
      _pulse.stop();
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final icone = Icon(
      widget.actif ? widget.item.iconePlein : widget.item.icone,
      size: 24,
      color: widget.actif ? widget.bleu : widget.clair,
    );
    if (widget.count <= 0) return icone;
    return AnimatedBuilder(
      animation: _pulse,
      builder: (context, enfant) => Transform.scale(
        scale: .92 + .1 * Curves.easeInOut.transform(_pulse.value),
        child: enfant,
      ),
      child: Stack(clipBehavior: Clip.none, children: [
        icone,
        Positioned(
          right: -10, top: -7,
          child: Container(
            constraints: const BoxConstraints(minWidth: 17, minHeight: 17),
            padding: const EdgeInsets.symmetric(horizontal: 4),
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: const Color(0xFFE5484D),
              borderRadius: BorderRadius.circular(99),
              border: Border.all(color: const Color(0xFF0A1220), width: 1.5),
            ),
            child: Text(
              widget.count > 9 ? '9+' : '${widget.count}',
              style: const TextStyle(
                fontFamily: 'Archivo', fontSize: 8.5, fontWeight: FontWeight.w700,
                color: Colors.white, height: 1,
              ),
            ),
          ),
        ),
      ]),
    );
  }
}
