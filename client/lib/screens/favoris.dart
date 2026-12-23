import 'package:flutter/material.dart';
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/marque.dart';
import 'fiche.dart';
import '../widgets/squelette.dart';

class Favoris extends StatefulWidget {
  const Favoris({super.key});
  @override
  State<Favoris> createState() => _FavorisState();
}

class _FavorisState extends State<Favoris> {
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
      final l = await SessionScope.of(context).api.favoris();
      setState(() => _liste = l);
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Favoris indisponibles.');
    }
  }

  Future<void> _retirer(Map<String, dynamic> a) async {
    final api = SessionScope.of(context).api;
    try {
      await api.poserFavori(a['id'] as String, false);
      setState(() => _liste = _liste?.where((x) => x['id'] != a['id']).toList());
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;

    return Scaffold(
      appBar: AppBar(title: const Text('Favoris')),
      body: _erreur != null
          ? Center(child: Text(_erreur!, style: corps(12.5, couleur: Encre.echec)))
          : _liste == null
              ? const SqueletteListe(lignes: 6)
              : _liste!.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(32),
                        child: Column(mainAxisSize: MainAxisSize.min, children: [
                          Text('Rien ici pour l’instant', style: titre(20, couleur: texte)),
                          const SizedBox(height: 8),
                          Text(
                            'Les applications que vous gardez apparaissent ici, '
                            'et suivent votre compte, pas ce téléphone.',
                            textAlign: TextAlign.center,
                            style: corps(12.5, couleur: Encre.gris, h: 1.55),
                          ),
                        ]),
                      ),
                    )
                  : ListView.separated(
                      padding: const EdgeInsets.symmetric(horizontal: 24),
                      itemCount: _liste!.length,
                      separatorBuilder: (_, __) => const Divider(height: 1),
                      itemBuilder: (context, i) {
                        final a = _liste![i];
                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: Marque(a['nom'] as String, taille: 44, rayon: 11),
                          title: Text(a['nom'] as String,
                              style: corps(13.5, poids: FontWeight.w500, couleur: texte)),
                          subtitle: Text(a['resume'] as String? ?? '',
                              maxLines: 1, overflow: TextOverflow.ellipsis,
                              style: corps(11.5, couleur: Encre.gris)),
                          trailing: IconButton(
                            icon: const Icon(Icons.favorite, size: 18),
                            color: Encre.nuit,
                            tooltip: 'Retirer des favoris',
                            onPressed: () => _retirer(a),
                          ),
                          onTap: () => Navigator.of(context).push(MaterialPageRoute(
                            builder: (_) => Fiche(slug: a['slug'] as String),
                          )).then((_) => _charger()),
                        );
                      },
                    ),
    );
  }
}
