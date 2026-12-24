import 'dart:async';

import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

import '../api.dart';
import '../screens/fiche.dart';
import '../theme.dart';
import 'image_api.dart';

/// Carrousel de publicités façon Play Store : la première promotion est
/// mise en avant, les suivantes défilent à côté, avec apparition auto.
class CarrouselPromos extends StatefulWidget {
  const CarrouselPromos({
    super.key,
    required this.api,
    required this.promotions,
    this.titre = 'Sponsorisé · Recommandations',
  });

  final Api api;
  final List<Map<String, dynamic>> promotions;
  final String titre;

  @override
  State<CarrouselPromos> createState() => _CarrouselPromosState();
}

class _CarrouselPromosState extends State<CarrouselPromos> {
  late PageController _pages = PageController(viewportFraction: .9);
  Timer? _minuteur;
  int _index = 0;
  bool _touche = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final fraction = MediaQuery.sizeOf(context).width >= 840 ? .46 : .88;
    if (_pages.viewportFraction != fraction) {
      final ancien = _pages;
      _pages = PageController(viewportFraction: fraction, initialPage: _index);
      WidgetsBinding.instance.addPostFrameCallback((_) => ancien.dispose());
    }
  }

  @override
  void initState() {
    super.initState();
    if (widget.promotions.length > 1) {
      _minuteur = Timer.periodic(const Duration(milliseconds: 5200), (_) {
        if (!mounted || !_pages.hasClients || _touche) return;
        if (MediaQuery.of(context).disableAnimations) return;
        final suivant = (_index + 1) % widget.promotions.length;
        _pages.animateToPage(suivant,
            duration: const Duration(milliseconds: 480), curve: Mouvement.emphasized);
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
    final hauteur = large ? 238.0 : 208.0;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Padding(
        padding: const EdgeInsets.only(right: 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          Text(widget.titre, style: titre(18, couleur: texte)),
          Text('À la une', style: corps(11, couleur: Encre.gris)),
        ]),
      ),
      const SizedBox(height: 10),
      SizedBox(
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
              return Padding(
                padding: const EdgeInsets.only(right: 12),
                child: AnimatedBuilder(
                  animation: _pages,
                  builder: (context, enfant) {
                    final page = _pages.hasClients ? (_pages.page ?? i.toDouble()) : i.toDouble();
                    final ecart = (page - i).abs().clamp(0.0, 1.0);
                    return Transform.scale(
                      scale: 1 - .04 * ecart,
                      child: Opacity(
                        opacity: (1 - .25 * ecart).clamp(.7, 1.0),
                        child: enfant,
                      ),
                    );
                  },
                  child: _CartePromo(api: widget.api, p: p, hauteur: hauteur),
                ),
              );
            },
          ),
        ),
      ),
      if (widget.promotions.length > 1) ...[
        const SizedBox(height: 8),
        Row(children: [
          for (var i = 0; i < widget.promotions.length; i++)
            AnimatedContainer(
              duration: Mouvement.rapide,
              margin: const EdgeInsets.only(right: 5),
              width: i == _index ? 16 : 5,
              height: 5,
              decoration: BoxDecoration(
                color: i == _index ? texte : Encre.traitFort,
                borderRadius: BorderRadius.circular(5),
              ),
            ),
        ]),
      ],
    ]);
  }
}

class _CartePromo extends StatelessWidget {
  const _CartePromo({required this.api, required this.p, required this.hauteur});

  final Api api;
  final Map<String, dynamic> p;
  final double hauteur;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final nom = p['nom'] as String? ?? '';
    final editeur = (p['editeur'] as Map?)?['nomPublic'] as String? ?? '';
    final note = (p['note'] as num?)?.toDouble() ?? 0;
    final mediaUrl = p['mediaUrl'] as String?;
    final mediaType = p['mediaType'] as String?;
    final visuel = mediaUrl ?? (p['banniereUrl'] as String?) ?? (p['iconeUrl'] as String?);
    return GestureDetector(
      onTap: p['slug'] == null
          ? null
          : () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => Fiche(slug: p['slug'] as String))),
      child: Container(
        decoration: BoxDecoration(
          color: sombre ? Encre.papierSombre : Colors.white,
          border: Border.all(color: Encre.trait),
          borderRadius: BorderRadius.circular(16),
          boxShadow: sombre ? null : Encre.ombreDouce,
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          AspectRatio(
            aspectRatio: 16 / 9,
            child: Stack(fit: StackFit.expand, children: [
              if (mediaType == 'VIDEO' && mediaUrl != null)
                _VideoPub(url: mediaUrl)
              else if (visuel != null)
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
                    colors: [Colors.transparent, const Color(0xCC000000)],
                    stops: const [.45, 1],
                  ),
                ),
              ),
              Positioned(
                left: 12, right: 12, bottom: 8,
                child: Text(
                  nom,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: titre(15, couleur: Colors.white, poids: FontWeight.w600),
                ),
              ),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 7, 8, 7),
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
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(editeur,
                      maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: corps(10.5, couleur: Encre.gris)),
                  const SizedBox(height: 1),
                  Row(children: [
                    if (note > 0) ...[
                      const Icon(Icons.favorite, size: 10, color: Color(0xFFB83A3A)),
                      const SizedBox(width: 3),
                      Text(note.toStringAsFixed(1).replaceAll('.', ','),
                          style: corps(10, poids: FontWeight.w600, couleur: Encre.gris)),
                    ] else
                      Text('Nouveau', style: corps(10, couleur: Encre.gris)),
                  ]),
                ]),
              ),
              const SizedBox(width: 4),
              _BoutonInstaller(slug: p['slug'] as String?),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _VideoPub extends StatefulWidget {
  const _VideoPub({required this.url});
  final String url;

  @override
  State<_VideoPub> createState() => _VideoPubState();
}

class _VideoPubState extends State<_VideoPub> {
  VideoPlayerController? _controleur;
  bool _pret = false;

  @override
  void initState() {
    super.initState();
    _ouvrir();
  }

  Future<void> _ouvrir() async {
    final cible = Api.assetUrl(widget.url) ?? widget.url;
    final c = VideoPlayerController.networkUrl(Uri.parse(cible));
    _controleur = c;
    try {
      await c.initialize();
      await c.setLooping(true);
      await c.setVolume(0);
      if (!mounted) return;
      if (!MediaQuery.of(context).disableAnimations) await c.play();
      if (mounted) setState(() => _pret = true);
    } catch (_) {
      if (mounted) setState(() => _pret = false);
    }
  }

  @override
  void dispose() {
    _controleur?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = _controleur;
    if (!_pret || c == null) {
      return const ColoredBox(color: Encre.nuit);
    }
    return FittedBox(
      fit: BoxFit.cover,
      child: SizedBox(
        width: c.value.size.width,
        height: c.value.size.height,
        child: VideoPlayer(c),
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
            : () => Navigator.of(context).push(MaterialPageRoute(
                builder: (_) => Fiche(slug: slug!, demarrerInstallation: true))),
        child: const Padding(
          padding: EdgeInsets.symmetric(horizontal: 10, vertical: 6),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.download_rounded, size: 13, color: Colors.white),
            SizedBox(width: 4),
            Text('Installer',
                style: TextStyle(
                    fontFamily: 'Archivo', fontSize: 10.5, fontWeight: FontWeight.w600,
                    color: Colors.white)),
          ]),
        ),
      ),
    );
  }
}
