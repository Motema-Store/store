import 'package:flutter/material.dart';

import 'main.dart';
import 'screens/fiche.dart';
import 'theme.dart';
import 'version.dart';

/// Mise à jour de l'application elle-même, sans passer par un magasin tiers :
/// le client demande au serveur la dernière version publiée de son propre
/// paquet, la compare à la sienne et propose l'installation.
class Ota {
  static const String paquet = 'cd.motema.motema_client';
  static bool _dejaVerifie = false;

  static Future<void> verifier(BuildContext context) async {
    if (_dejaVerifie) return;
    _dejaVerifie = true;
    try {
      final api = SessionScope.of(context).api;
      final info = await api.versionMobile(paquet);
      if (info['disponible'] != true) return;
      final code = (info['versionCode'] as num?)?.toInt() ?? 0;
      if (code <= kVersionCode) return;
      if (!context.mounted) return;

      final installer = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Mise à jour disponible'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Version ${info['versionNom']} · ${poids((info['tailleOctets'] as num?)?.toInt())}',
                  style: corps(12.5, couleur: Encre.gris)),
              const SizedBox(height: 8),
              Text(info['notes'] as String? ?? 'Une nouvelle version de Motema Store est disponible.',
                  style: corps(13)),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: const Text('Plus tard'),
            ),
            FilledButton(
              onPressed: () => Navigator.of(ctx).pop(true),
              child: const Text('Mettre à jour'),
            ),
          ],
        ),
      );
      if (installer == true && context.mounted) {
        Navigator.of(context).push(MaterialPageRoute(
            builder: (_) => Fiche(slug: info['slug'] as String)));
      }
    } catch (_) {
      // Le contrôle de mise à jour ne doit jamais bloquer le démarrage.
    }
  }
}
