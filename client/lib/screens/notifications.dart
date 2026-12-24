import 'package:flutter/material.dart';
import '../api.dart';
import '../main.dart';
import '../widgets/barre_navigation.dart';
import 'accueil.dart';
import 'jeux.dart';
import 'mes_applis.dart';
import 'profil.dart';
import 'connexion.dart';
import '../theme.dart';
import '../widgets/squelette.dart';
import '../widgets/etat_vide.dart';

class Notifications extends StatefulWidget {
  const Notifications({super.key});
  @override
  State<Notifications> createState() => _NotificationsState();
}

class _NotificationsState extends State<Notifications> {
  List<Map<String, dynamic>>? _liste;
  String? _erreur;

  @override
  void initState() {
    super.initState();
    // Après la première image : dependOnInheritedWidget est interdit avant.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _charger();
    });
  }

  Future<void> _charger() async {
    try {
      final l = await SessionScope.of(context).api.notifications();
      setState(() => _liste = l);
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Notifications indisponibles.');
    }
  }

  String _quand(String? iso) {
    if (iso == null) return '';
    final d = DateTime.tryParse(iso)?.toLocal();
    if (d == null) return '';
    final ecart = DateTime.now().difference(d);
    if (ecart.inMinutes < 60) return 'il y a ${ecart.inMinutes} min';
    if (ecart.inHours < 24) return 'il y a ${ecart.inHours} h';
    if (ecart.inDays < 7) return 'il y a ${ecart.inDays} j';
    return '${d.day.toString().padLeft(2, '0')}/${d.month.toString().padLeft(2, '0')}';
  }

  IconData _icone(String type) => switch (type) {
        'MISE_A_JOUR' => Icons.system_update_alt,
        'NOUVEAUTE' => Icons.new_releases_outlined,
        'SIGNALEMENT' => Icons.flag_outlined,
        _ => Icons.notifications_none,
      };

  void _aller(int i) {
    final session = SessionScope.of(context);
    if (i == 1) {
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const Jeux()), (r) => true);
    } else if (i == 2) {
      if (!session.connecte) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Connexion()));
        return;
      }
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const MesApplis()), (r) => true);
    } else if (i == 3) {
      if (!session.connecte) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Connexion()));
        return;
      }
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const Profil()), (r) => true);
    } else {
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const Accueil()), (r) => true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;

    return Scaffold(
      extendBody: true,
      bottomNavigationBar: BarreNavigation(index: 2, onSelected: _aller),
      appBar: AppBar(title: const Text('Notifications')),
      body: _erreur != null
          ? Center(child: Text(_erreur!, style: corps(12.5, couleur: Encre.echec)))
          : _liste == null
              ? const SqueletteListe(lignes: 6)
              : _liste!.isEmpty
                  ? const EtatVide(
                      icone: Icons.notifications_none_rounded,
                      titre: 'Aucune notification',
                      texte: 'Vous serez prévenu des mises à jour des applications '
                          'que vous suivez, et du traitement de vos signalements.',
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 24),
                      itemCount: _liste!.length,
                      separatorBuilder: (_, __) => const Divider(height: 1),
                      itemBuilder: (context, i) {
                        final n = _liste![i];
                        final lu = n['lu'] == true;
                        return Padding(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Icon(_icone(n['type'] as String? ?? ''), size: 18,
                                color: lu ? Encre.gris : texte),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Text(n['titre'] as String? ?? '',
                                    style: corps(13, poids: lu ? FontWeight.w400 : FontWeight.w500,
                                        couleur: lu ? Encre.gris : texte)),
                                if ((n['corps'] as String?)?.isNotEmpty == true)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 4),
                                    child: Text(n['corps'] as String,
                                        style: corps(11.5, couleur: Encre.gris, h: 1.45)),
                                  ),
                                Padding(
                                  padding: const EdgeInsets.only(top: 4),
                                  child: Text(_quand(n['creeLe'] as String?),
                                      style: corps(10.5, couleur: Encre.gris)),
                                ),
                              ]),
                            ),
                            if (!lu)
                              Container(width: 6, height: 6, margin: const EdgeInsets.only(top: 8),
                                  decoration: const BoxDecoration(color: Encre.nuit, shape: BoxShape.circle)),
                          ]),
                        );
                      },
                    ),
    );
  }
}
