import 'package:flutter/material.dart';
import '../navigation.dart';

import '../main.dart';
import '../theme.dart';
import '../widgets/app_case.dart';
import '../widgets/barre_navigation.dart';
import '../widgets/cartes_annonces.dart';
import '../widgets/squelette.dart';

/// Onglet Jeux : mêmes cellules compactes que l'accueil, regroupées par genre.
class Jeux extends StatefulWidget {
  const Jeux({super.key});

  @override
  State<Jeux> createState() => _JeuxState();
}

class _JeuxState extends State<Jeux> {
  List<Map<String, dynamic>>? _jeux;
  String? _erreur;
  List<Map<String, dynamic>> _promos = [];
  List<Map<String, dynamic>> _annonces = [];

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
      List<Map<String, dynamic>> annonces = const [];
      try {
        // Bandeaux des jeux : campagnes et événements de la rubrique JEU uniquement.
        final h = await api.accueil(rubrique: 'JEU');
        final all = ((h['promotions'] as List?) ?? const []).cast<Map<String, dynamic>>();
        promos = all.where((p) => p['rubrique'] == 'JEU').toList();
        annonces = ((h['sections'] as List?) ?? const [])
            .cast<Map<String, dynamic>>()
            .where((x) => x['type'] == 'EVENEMENT' || x['type'] == 'OFFRE')
            .toList();
      } catch (_) {}
      if (mounted) {
        setState(() { _jeux = r; _promos = promos; _annonces = annonces; _erreur = null; });
      }
    } catch (_) {
      if (mounted) setState(() => _erreur = 'Les jeux sont indisponibles.');
    }
  }

  /// Un genre n'a de section propre que s'il réunit au moins deux jeux ;
  /// les jeux isolés sont regroupés dans « Autres jeux » pour éviter une
  /// rangée à moitié vide par genre.
  Map<String, List<Map<String, dynamic>>> get _parGenre {
    final groupes = <String, List<Map<String, dynamic>>>{};
    final isoles = <Map<String, dynamic>>[];
    final parGenre = <String, List<Map<String, dynamic>>>{};
    for (final j in _jeux ?? const <Map<String, dynamic>>[]) {
      final genre = (j['categorie'] as Map?)?['libelle'] as String? ?? 'Jeux';
      parGenre.putIfAbsent(genre, () => <Map<String, dynamic>>[]).add(j);
    }
    parGenre.forEach((genre, liste) {
      if (liste.length >= 2) {
        groupes[genre] = liste;
      } else {
        isoles.addAll(liste);
      }
    });
    if (isoles.isNotEmpty) groupes['Autres jeux'] = isoles;
    return groupes;
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;

    return Scaffold(
      bottomNavigationBar: BarreNavigation(index: 0, onSelected: (i) => allerOnglet(context, i)),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1200),
            child: _erreur != null
                ? Center(
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      Text(_erreur!, style: corps(12.5, couleur: Encre.echec)),
                      TextButton(onPressed: _charger, child: const Text('Réessayer')),
                    ]),
                  )
                : _jeux == null
                    ? const SqueletteListe(lignes: 6, padding: EdgeInsets.all(24))
                    : RefreshIndicator(
                        onRefresh: _charger,
                        child: LayoutBuilder(builder: (context, c) {
                          final large = c.maxWidth >= 880;
                          final colonnes = large ? 4 : 2;
                          final groupes = _parGenre.entries.toList();
                          return ListView(
                            padding: EdgeInsets.zero,
                            children: [
                              Padding(
                                padding: const EdgeInsets.fromLTRB(24, 16, 24, 4),
                                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                  Text('Jeux', style: titre(26, couleur: texte)),
                                  const SizedBox(height: 2),
                                  Text('Des jeux pensés pour le Congo, jouables hors connexion.',
                                      style: corps(12.5, couleur: Encre.gris)),
                                ]),
                              ),
                              if (_promos.isNotEmpty)
                                Padding(
                                  padding: const EdgeInsets.only(left: 24, top: 8),
                                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                    Text('Sélection du moment', style: titre(20, couleur: texte)),
                                    const SizedBox(height: 8),
                                    RangeeAnnonces(cartes: [
                                      for (final p in _promos.take(5))
                                        {
                                          'badge': 'À la une',
                                          'titre': ((p['resume'] as String?) ?? '').trim().isNotEmpty
                                              ? p['resume']
                                              : p['nom'],
                                          'sousTitre': 'Sponsorisé · ${(p['editeur'] as Map?)?['nomPublic'] ?? ''}',
                                          'image': p['mediaUrl'],
                          'logo': p['mediaUrl'] == null,
                                          'application': p,
                                        },
                                    ]),
                                  ]),
                                ),
                              for (final a in _annonces)
                                Padding(
                                  padding: const EdgeInsets.only(left: 24, top: 8),
                                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                    Text(a['titre'] as String? ?? '', style: titre(20, couleur: texte)),
                                    const SizedBox(height: 8),
                                    RangeeAnnonces(cartes: [
                                      for (final e in (a['elements'] as List).cast<Map<String, dynamic>>())
                                        {
                                          'badge': a['type'] == 'OFFRE'
                                              ? ((e['reduction'] as String?) ?? 'Offre')
                                              : 'Événement',
                                          'titre': e['titre'],
                                          'sousTitre': a['type'] == 'OFFRE'
                                              ? 'Offre en cours'
                                              : 'Événement en cours',
                                          'image': e['mediaUrl'] ??
                                              (e['application'] as Map?)?['banniereUrl'] ??
                                              (e['application'] as Map?)?['iconeUrl'],
                                          'application': e['application'],
                                        },
                                    ]),
                                  ]),
                                ),
                              for (final groupe in groupes) ...[
                                Padding(
                                  padding: const EdgeInsets.fromLTRB(24, 18, 24, 6),
                                  child: Text('${groupe.key} · ${groupe.value.length}',
                                      style: titre(20, couleur: texte)),
                                ),
                                Padding(
                                  padding: const EdgeInsets.symmetric(horizontal: 24),
                                  child: GridView.builder(
                                    shrinkWrap: true,
                                    physics: const NeverScrollableScrollPhysics(),
                                    itemCount: groupe.value.length,
                                    gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                                      crossAxisCount: colonnes,
                                      mainAxisExtent: 86,
                                      crossAxisSpacing: 16,
                                      mainAxisSpacing: 2,
                                    ),
                                    itemBuilder: (context, i) => AppCase(app: groupe.value[i]),
                                  ),
                                ),
                              ],
                              const SizedBox(height: 24),
                            ],
                          );
                        }),
                      ),
          ),
        ),
      ),
    );
  }
}
