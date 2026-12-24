import 'package:flutter/material.dart';

import '../main.dart';
import '../theme.dart';
import '../widgets/image_api.dart';
import 'fiche.dart';
import '../widgets/squelette.dart';
import '../widgets/carrousel_promos.dart';
import '../widgets/barre_navigation.dart';
import 'accueil.dart';
import 'mes_applis.dart';
import 'profil.dart';
import 'connexion.dart';

class Jeux extends StatefulWidget {
  const Jeux({super.key});

  @override
  State<Jeux> createState() => _JeuxState();
}

class _JeuxState extends State<Jeux> {
  List<Map<String, dynamic>>? _jeux;
  String? _erreur;
  List<Map<String, dynamic>> _promos = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _charger();
    });
  }

  Future<void> _charger() async {
    try {
      final api = SessionScope.of(context).api;
      final r = await api.applications(rubrique: 'JEU');
      List<Map<String, dynamic>> promos = const [];
      try {
        final h = await api.accueil();
        final all = ((h['promotions'] as List?) ?? const []).cast<Map<String, dynamic>>();
        promos = all.where((p) => p['rubrique'] == 'JEU').toList();
      } catch (_) {}
      if (mounted) setState(() { _jeux = r; _promos = promos; _erreur = null; });
    } catch (_) {
      if (mounted) setState(() => _erreur = 'Les jeux sont indisponibles.');
    }
  }

  void _aller(int i) {
    final session = SessionScope.of(context);
    if (i == 0) {
      Navigator.of(context).pushAndRemoveUntil(MaterialPageRoute(builder: (_) => const Accueil()), (r) => true);
    } else if (i == 2) {
      if (!session.connecte) { Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Connexion())); return; }
      Navigator.of(context).pushAndRemoveUntil(MaterialPageRoute(builder: (_) => const MesApplis()), (r) => true);
    } else if (i == 3) {
      if (!session.connecte) { Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Connexion())); return; }
      Navigator.of(context).pushAndRemoveUntil(MaterialPageRoute(builder: (_) => const Profil()), (r) => true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return Scaffold(
      extendBody: true,
      bottomNavigationBar: BarreNavigation(index: 1, onSelected: _aller),
      appBar: AppBar(title: const Text('Jeux')),
      body: _erreur != null
          ? Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                Text(_erreur!, style: corps(12.5, couleur: Encre.echec)),
                TextButton(onPressed: _charger, child: const Text('Réessayer')),
              ]),
            )
          : _jeux == null
              ? const SqueletteListe(lignes: 6)
              : RefreshIndicator(
                  onRefresh: _charger,
                  child: LayoutBuilder(builder: (context, c) {
                    final colonnes = c.maxWidth >= 1100
                        ? 5
                        : c.maxWidth >= 840
                            ? 4
                            : c.maxWidth >= 600
                                ? 3
                                : 2;
                    return CustomScrollView(slivers: [
                      if (_promos.isNotEmpty)
                        SliverToBoxAdapter(
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(24, 14, 0, 4),
                            child: CarrouselPromos(
                              api: SessionScope.of(context).api,
                              promotions: _promos,
                              titre: 'Jeux sponsorisés',
                            ),
                          ),
                        ),
                      SliverToBoxAdapter(
                        child: Padding(
                          padding: const EdgeInsets.fromLTRB(24, 12, 24, 8),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text('À jouer maintenant', style: titre(26, couleur: texte)),
                            const SizedBox(height: 4),
                            Text('Des jeux pensés pour le Congo, jouables hors connexion.',
                                style: corps(12.5, couleur: Encre.gris)),
                          ]),
                        ),
                      ),
                      SliverPadding(
                        padding: const EdgeInsets.fromLTRB(24, 12, 24, 110),
                        sliver: SliverGrid(
                          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                            crossAxisCount: colonnes,
                            mainAxisSpacing: 16,
                            crossAxisSpacing: 16,
                            childAspectRatio: .95,
                          ),
                          delegate: SliverChildBuilderDelegate((context, i) {
                            final a = _jeux![i];
                            return _CarteJeu(app: a, sombre: sombre, texte: texte);
                          }, childCount: _jeux!.length),
                        ),
                      ),
                    ]);
                  }),
                ),
    );
  }
}

class _CarteJeu extends StatelessWidget {
  const _CarteJeu({required this.app, required this.sombre, required this.texte});

  final Map<String, dynamic> app;
  final bool sombre;
  final Color texte;

  @override
  Widget build(BuildContext context) {
    final note = (app['note'] as num?)?.toDouble() ?? 0;
    return GestureDetector(
      onTap: () => Navigator.of(context).push(MaterialPageRoute(
          builder: (_) => Fiche(slug: app['slug'] as String))),
      child: Container(
        decoration: BoxDecoration(
          color: sombre ? Encre.papierSombre : Colors.white,
          border: Border.all(color: Encre.trait),
          borderRadius: BorderRadius.circular(14),
          boxShadow: sombre
              ? null
              : const [BoxShadow(color: Color(0x0A0A1020), blurRadius: 14, offset: Offset(0, 4))],
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: Container(
              width: double.infinity,
              color: Encre.nuit,
              child: Center(
                child: LogoApp(
                  api: SessionScope.of(context).api,
                  nom: app['nom'] as String? ?? '',
                  url: app['iconeUrl'] as String?,
                  taille: 64,
                  rayon: 16,
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(
                  child: Text(app['nom'] as String? ?? '',
                      maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: corps(13, poids: FontWeight.w600, couleur: texte)),
                ),
                if ((app['editeur'] as Map?)?['verifie'] == true)
                  Icon(Icons.verified, size: 14,
                      color: sombre ? Encre.azur : Encre.bleu),
              ]),
              const SizedBox(height: 4),
              Row(children: [
                if (note > 0) ...[
                  const Icon(Icons.favorite, size: 12, color: Color(0xFFB83A3A)),
                  const SizedBox(width: 3),
                  Text(note.toStringAsFixed(1).replaceAll('.', ','),
                      style: corps(10.5, poids: FontWeight.w600, couleur: Encre.gris)),
                ] else
                  Text((app['categorie'] as Map?)?['libelle'] as String? ?? '',
                      style: corps(10.5, couleur: Encre.gris)),
              ]),
            ]),
          ),
        ]),
      ),
    );
  }
}
