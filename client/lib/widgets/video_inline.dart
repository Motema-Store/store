import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

import '../api.dart';
import '../theme.dart';
import 'coeur_chargement.dart';

/// Lit la vidéo de présentation dans la fiche, sans téléchargement ni onglet externe.
class VideoInline extends StatefulWidget {
  const VideoInline({super.key, required this.url});

  final String url;

  @override
  State<VideoInline> createState() => _VideoInlineState();
}

class _VideoInlineState extends State<VideoInline> {
  VideoPlayerController? _controleur;
  bool _pret = false;
  bool _muet = true;
  String? _erreur;

  @override
  void initState() {
    super.initState();
    _ouvrir();
  }

  Future<void> _ouvrir() async {
    final cible = Api.assetUrl(widget.url);
    if (cible == null) {
      setState(() => _erreur = 'Vidéo indisponible.');
      return;
    }
    final controleur = VideoPlayerController.networkUrl(
      Uri.parse(cible),
      videoPlayerOptions: VideoPlayerOptions(mixWithOthers: true),
    );
    setState(() { _controleur = controleur; _erreur = null; _pret = false; });
    try {
      await controleur.initialize();
      await controleur.setLooping(false);
      await controleur.setVolume(0);
      try { await controleur.play(); } catch (_) {}
      if (!mounted) return;
      setState(() => _pret = true);
    } catch (_) {
      if (mounted) setState(() => _erreur = 'Impossible de lire la vidéo pour le moment.');
    }
  }

  @override
  void dispose() {
    _controleur?.dispose();
    super.dispose();
  }

  Future<void> _basculer() async {
    final c = _controleur;
    if (c == null || !_pret) return;
    if (c.value.isPlaying) {
      await c.pause();
    } else {
      await c.play();
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final c = _controleur;

    if (_erreur != null) {
      return Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: sombre ? Encre.papierSombre : Encre.fond,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(children: [
          const Icon(Icons.videocam_off_outlined, size: 22),
          const SizedBox(width: 10),
          Expanded(child: Text(_erreur!, style: corps(12, couleur: Encre.gris))),
          TextButton(onPressed: _ouvrir, child: const Text('Réessayer')),
        ]),
      );
    }

    if (!_pret || c == null) {
      return Container(
        height: 220,
        decoration: BoxDecoration(
          color: sombre ? Encre.papierSombre : Encre.fond,
          borderRadius: BorderRadius.circular(12),
        ),
        child: const CoeurChargement(message: 'Préparation de la vidéo…'),
      );
    }

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Text('Vidéo de présentation', style: corps(13, poids: FontWeight.w600, couleur: texte)),
      const SizedBox(height: 8),
      ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: AspectRatio(
          aspectRatio: c.value.aspectRatio == 0 ? 16 / 9 : c.value.aspectRatio,
          child: Stack(fit: StackFit.expand, children: [
            ColoredBox(
              color: Colors.black,
              child: VideoPlayer(c),
            ),
            GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: _basculer,
              child: AnimatedOpacity(
                opacity: c.value.isPlaying ? 0 : 1,
                duration: const Duration(milliseconds: 200),
                child: Container(
                  color: Colors.black26,
                  alignment: Alignment.center,
                  child: Container(
                    width: 64,
                    height: 64,
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: .94),
                      shape: BoxShape.circle,
                      boxShadow: const [
                        BoxShadow(color: Colors.black38, blurRadius: 16, offset: Offset(0, 4)),
                      ],
                    ),
                    child: const Icon(Icons.play_arrow_rounded, size: 36, color: Encre.nuit),
                  ),
                ),
              ),
            ),
            if (c.value.isPlaying)
              Positioned(
                left: 0,
                right: 0,
                bottom: 0,
                child: VideoProgressIndicator(
                  c,
                  allowScrubbing: true,
                  colors: const VideoProgressColors(
                    playedColor: Colors.white,
                    bufferedColor: Colors.white38,
                    backgroundColor: Colors.white24,
                  ),
                ),
              ),
            Positioned(
              right: 8,
              top: 8,
              child: IconButton(
                tooltip: _muet ? 'Activer le son' : 'Couper le son',
                icon: Icon(_muet ? Icons.volume_off_rounded : Icons.volume_up_rounded,
                    color: Colors.white, size: 20),
                onPressed: () async {
                  await c.setVolume(_muet ? 1 : 0);
                  setState(() => _muet = !_muet);
                },
              ),
            ),
          ]),
        ),
      ),
      const SizedBox(height: 6),
      Text('Lecture dans la fiche · ${_duree(c.value.duration)}',
          style: corps(10.5, couleur: Encre.gris)),
    ]);
  }

  String _duree(Duration d) {
    final s = d.inSeconds;
    return '${s ~/ 60}:${(s % 60).toString().padLeft(2, '0')}';
  }
}
