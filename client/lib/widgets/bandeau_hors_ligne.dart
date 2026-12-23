import 'package:flutter/material.dart';

import '../reseau.dart';
import '../theme.dart';

/// Bandeau discret affiché dès que le serveur n'est plus joignable.
class BandeauHorsLigne extends StatefulWidget {
  const BandeauHorsLigne({super.key, required this.onRetry});

  final Future<void> Function() onRetry;

  @override
  State<BandeauHorsLigne> createState() => _BandeauHorsLigneState();
}

class _BandeauHorsLigneState extends State<BandeauHorsLigne>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse = AnimationController(
    vsync: this, duration: const Duration(milliseconds: 1400),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.of(context).disableAnimations) {
      _pulse.stop();
    } else if (!_pulse.isAnimating) {
      _pulse.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  bool _verification = false;

  Future<void> _reessayer() async {
    if (_verification) return;
    setState(() => _verification = true);
    await widget.onRetry();
    if (mounted) setState(() => _verification = false);
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return ValueListenableBuilder<bool>(
      valueListenable: Reseau.enLigne,
      builder: (context, enLigne, _) {
        if (enLigne) return const SizedBox.shrink();
        return Container(
          margin: const EdgeInsets.fromLTRB(16, 8, 16, 0),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: sombre ? const Color(0xFF241D10) : const Color(0xFFFBF6EA),
            border: Border.all(color: sombre ? const Color(0xFF5B4A28) : const Color(0xFFE5D6B6)),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Row(children: [
            ScaleTransition(
              scale: Tween(begin: .88, end: 1.08).animate(
                  CurvedAnimation(parent: _pulse, curve: Curves.easeInOut)),
              child: Icon(Icons.cloud_off_rounded, size: 18,
                  color: sombre ? const Color(0xFFD8A656) : const Color(0xFF7D540F)),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text('Mode hors ligne — vérifiez votre connexion.',
                  style: corps(11.5, couleur: sombre ? const Color(0xFFE0C792) : const Color(0xFF7D540F))),
            ),
            TextButton(
              onPressed: _verification ? null : _reessayer,
              style: TextButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                minimumSize: const Size(0, 30),
              ),
              child: Text(_verification ? '…' : 'Réessayer',
                  style: corps(11, poids: FontWeight.w600)),
            ),
          ]),
        );
      },
    );
  }
}
