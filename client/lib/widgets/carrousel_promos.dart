import 'dart:async';

import 'package:flutter/material.dart';

import '../api.dart';
import '../screens/fiche.dart';
import '../theme.dart';
import 'image_api.dart';
import 'icone_ecran.dart';

/// Bandeau « À la une » : bannière large sur ordinateur, carte compacte sur téléphone.
class CarrouselPromos extends StatefulWidget {
  const CarrouselPromos({super.key, required this.api, required this.promotions});

  final Api api;
  final List<Map<String, dynamic>> promotions;

  @override
  State<CarrouselPromos> createState() => _CarrouselPromosState();
}

class _CarrouselPromosState extends State<CarrouselPromos> {
  late PageController _pages = PageController(viewportFraction: .94);
  Timer? _minuteur;
  int _index = 0;
  bool _touche = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final fraction = MediaQuery.sizeOf(context).width >= 840 ? .5 : .94;
    if (_pages.viewportFraction != fraction) {
      final ancien = _pages;
      _pages = PageController(viewportFraction: fraction);
      WidgetsBinding.instance.addPostFrameCallback((_) => ancien.dispose());
    }
  }

  @override
  void initState() {
    super.initState();
    if (widget.promotions.length > 1) {
      _minuteur = Timer.periodic(const Duration(milliseconds: 5600), (_) {
        if (!mounted || !_pages.hasClients || _touche) return;
        if (MediaQuery.of(context).disableAnimations) return;
        final suivant = (_index + 1) % widget.promotions.length;
        _pages.animateToPage(suivant,
            duration: const Duration(milliseconds: 440), curve: Curves.easeOutCubic);
      });
    }
  }

  @override
  void dispose() {
    _minuteur?.cancel();
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final large = MediaQuery.sizeOf(context).width >= 840;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(
        padding: const EdgeInsets.only(right: 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text('À la une', style: titre(20, couleur: texte)),
          Text('Sélection sponsorisée', style: corps(11, couleur: Encre.gris)),
        ]),
      ),
      const SizedBox(height: 12),
      LayoutBuilder(builder: (context, c) {
        final fraction = large ? .5 : .94;
        final hauteur = large ? (c.maxWidth * fraction - 12) / 2 : 190.0;
        return SizedBox(
          height: hauteur,
          child: Listener(
            onPointerDown: (_) => _touche = true,
            onPointerUp: (_) => _touche = false,
            onPointerCancel: (_) => _touche = false,
            child: PageView.builder(
              controller: _pages,
              padEnds: false,
              physics: const BouncingScrollPhysics(),
              itemCount: widget.promotions.length,
              onPageChanged: (i) => setState(() => _index = i),
              itemBuilder: (context, i) {
                final p = widget.promotions[i];
                final slug = p['slug'] as String?;
                final contenu = Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: GestureDetector(
                    onTap: slug == null
                        ? null
                        : () => Navigator.of(context).push(MaterialPageRoute(
                            builder: (_) => Fiche(slug: slug))),
                    child: large
                        ? _Banniere(api: widget.api, p: p, hauteur: hauteur)
                        : _CarteCompacte(api: widget.api, p: p, texte: texte),
                  ),
                );
                return AnimatedBuilder(
                  animation: _pages,
                  child: contenu,
                  builder: (context, enfant) {
                    final page = _pages.hasClients ? (_pages.page ?? i.toDouble()) : i.toDouble();
                    final ecart = (page - i).abs().clamp(0.0, 1.0);
                    return Transform.scale(
                      scale: 1 - .03 * ecart,
                      child: Opacity(opacity: (1 - .12 * ecart).clamp(.82, 1.0), child: enfant),
                    );
                  },
                );
              },
            ),
          ),
        );
      }),
      if (widget.promotions.length > 1) ...[
        const SizedBox(height: 10),
        Row(children: [
          for (var i = 0; i < widget.promotions.length; i++)
            AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              margin: const EdgeInsets.only(right: 6),
              width: i == _index ? 18 : 6,
              height: 6,
              decoration: BoxDecoration(
                color: i == _index ? texte : Encre.traitFort,
                borderRadius: BorderRadius.circular(6),
              ),
            ),
        ]),
      ],
    ]);
  }
}

class _Banniere extends StatelessWidget {
  const _Banniere({required this.api, required this.p, required this.hauteur});

  final Api api;
  final Map<String, dynamic> p;
  final double hauteur;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        boxShadow: sombre ? null : Encre.ombreDouce,
      ),
      clipBehavior: Clip.antiAlias,
      child: Stack(fit: StackFit.expand, children: [
        ImageApi(
          api: api,
          chemin: p['banniereUrl'] as String?,
          height: hauteur,
          fit: BoxFit.cover,
          repli: const ColoredBox(color: Encre.nuit),
        ),
        Positioned(
          right: 12,
          bottom: 12,
          child: IconeEcran(type: p['typeEcran'] as String?, compact: false),
        ),
      ]),
    );
  }
}

class _CarteCompacte extends StatelessWidget {
  const _CarteCompacte({required this.api, required this.p, required this.texte});

  final Api api;
  final Map<String, dynamic> p;
  final Color texte;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return Container(
      height: 190,
      decoration: BoxDecoration(
        color: sombre ? Encre.papierSombre : Colors.white,
        border: Border.all(color: Encre.trait),
        borderRadius: BorderRadius.circular(12),
        boxShadow: sombre ? null : Encre.ombreDouce,
      ),
      clipBehavior: Clip.antiAlias,
      child: Row(children: [
        Container(
          width: 128,
          height: 190,
          color: Encre.nuit,
          child: Center(
            child: LogoApp(
              api: api,
              nom: p['nom'] as String? ?? '',
              url: p['iconeUrl'] as String?,
              taille: 72,
              rayon: 18,
            ),
          ),
        ),
        Expanded(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Row(children: [
                  Text('SPONSORISÉ',
                      style: etichete.copyWith(fontSize: 9, color: Encre.gris)),
                  const Spacer(),
                  IconeEcran(type: p['typeEcran'] as String?, compact: true, sombre: sombre),
                ]),
                const SizedBox(height: 6),
                Text(p['nom'] as String? ?? '',
                    maxLines: 1, overflow: TextOverflow.ellipsis,
                    style: titre(20, couleur: texte)),
                const SizedBox(height: 4),
                Text(p['resume'] as String? ?? '',
                    maxLines: 2, overflow: TextOverflow.ellipsis,
                    style: corps(11.5, couleur: Encre.gris, h: 1.4)),
                const SizedBox(height: 8),
                Text('Découvrir →',
                    style: corps(11, poids: FontWeight.w600,
                        couleur: sombre ? Encre.azur : Encre.bleu)),
              ],
            ),
          ),
        ),
      ]),
    );
  }
}
