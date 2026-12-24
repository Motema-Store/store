import 'package:flutter/material.dart';

import '../main.dart';
import '../navigation.dart';
import '../theme.dart';
import '../widgets/app_case.dart';
import '../widgets/barre_navigation.dart';
import '../widgets/squelette.dart';

/// Onglet Enfants : jeux et applications d'apprentissage.
class Enfants extends StatefulWidget {
  const Enfants({super.key});
  @override
  State<Enfants> createState() => _EnfantsState();
}

class _EnfantsState extends State<Enfants> {
  List<Map<String, dynamic>>? _apps;
  String? _erreur;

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
      final accueil = await api.accueil();
      final categories = ((accueil['categories'] as List?) ?? const [])
          .cast<Map<String, dynamic>>();
      String? idEducation;
      for (final c in categories) {
        if ((c['libelle'] as String? ?? '').toLowerCase().startsWith('éducation')) {
          idEducation = c['id'] as String?;
        }
      }
      final jeux = await api.applications(rubrique: 'JEU');
      final edu = idEducation == null
          ? <Map<String, dynamic>>[]
          : await api.applications(categorie: idEducation);
      final vus = <String>{};
      final fusion = <Map<String, dynamic>>[];
      for (final a in [...edu, ...jeux]) {
        final id = a['id'] as String?;
        if (id != null && vus.add(id)) fusion.add(a);
      }
      if (mounted) setState(() { _apps = fusion.take(30).toList(); _erreur = null; });
    } catch (_) {
      if (mounted) setState(() => _erreur = 'Sélection indisponible pour le moment.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return Scaffold(
      bottomNavigationBar: BarreNavigation(index: 4, onSelected: (i) => allerOnglet(context, i)),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1200),
            child: ListView(
              padding: const EdgeInsets.fromLTRB(24, 16, 24, 24),
              children: [
                Text('Enfants', style: titre(26, couleur: texte)),
                const SizedBox(height: 4),
                Text('Jeux et applications d’apprentissage pour les plus jeunes.',
                    style: corps(12.5, couleur: Encre.gris)),
                const SizedBox(height: 16),
                if (_erreur != null)
                  Text(_erreur!, style: corps(12.5, couleur: Encre.echec))
                else if (_apps == null)
                  const SqueletteListe(lignes: 5)
                else if (_apps!.isEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 24),
                    child: Text('Aucune application disponible pour le moment.',
                        style: corps(12.5, couleur: Encre.gris)),
                  )
                else
                  LayoutBuilder(builder: (context, c) {
                    final colonnes = c.maxWidth >= 900 ? 4 : (c.maxWidth >= 600 ? 3 : 2);
                    return GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      itemCount: _apps!.length,
                      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: colonnes,
                        mainAxisExtent: 86,
                        crossAxisSpacing: 16,
                        mainAxisSpacing: 2,
                      ),
                      itemBuilder: (context, i) => AppCase(app: _apps![i]),
                    );
                  }),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
