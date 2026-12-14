import 'package:flutter/material.dart';
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/coeur_chargement.dart';
import '../widgets/etapes.dart';
import 'infos_personnelles.dart';

class Secteur extends StatefulWidget {
  const Secteur({super.key, this.nouveau = false});
  final bool nouveau;

  @override
  State<Secteur> createState() => _SecteurState();
}

class _SecteurState extends State<Secteur> {
  List<Map<String, dynamic>> _secteurs = [];
  final Set<String> _choisis = {};
  bool _charge = true;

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
      final s = await SessionScope.of(context).api.secteurs();
      setState(() {
        _secteurs = s;
        _charge = false;
      });
    } catch (_) {
      setState(() => _charge = false);
    }
  }

  Future<void> _continuer({bool passer = false}) async {
    final session = SessionScope.of(context);
    if (!passer && _choisis.isNotEmpty) {
      try {
        await session.api.majProfil({
          'secteurId': _choisis.first,
          'profession': null,
          'jeux': null,
        });
      } on ApiException catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
        }
      }
    }
    if (!mounted) return;
    if (widget.nouveau) {
      Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => const InfosPersonnelles(nouveau: true),
      ));
    } else {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;

    return Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 20, 24, 4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                Text('ÉTAPE 2 SUR 3', style: etichete.copyWith(color: Encre.gris)),
                TextButton(
                  onPressed: () => _continuer(passer: true),
                  child: Text('Passer', style: corps(12, couleur: Encre.gris)),
                ),
              ]),
              const SizedBox(height: 8),
              Segments(nombre: 6, courante: 1),
              const SizedBox(height: 24),
              Text('Dans quel secteur\ntravaillez-vous ?', style: titre(24, couleur: texte)),
              const SizedBox(height: 8),
              Text('Deux choix suffisent. L’accueil s’en sert pour classer les applications.',
                  style: corps(12.5, couleur: Encre.gris)),
              const SizedBox(height: 16),
              Expanded(
                child: _charge
                    ? const CoeurChargement()
                    : ListView.separated(
                        itemCount: _secteurs.length,
                        separatorBuilder: (_, __) => const Divider(height: 1),
                        itemBuilder: (context, i) {
                          final s = _secteurs[i];
                          final choisi = _choisis.contains(s['id']);
                          return InkWell(
                            onTap: () => setState(() {
                              if (choisi) {
                                _choisis.remove(s['id']);
                              } else if (_choisis.length < 2) {
                                _choisis.add(s['id'] as String);
                              }
                            }),
                            child: Padding(
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              child: Row(children: [
                                Container(
                                  width: 18, height: 18,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: choisi ? texte : Encre.traitFort, width: 1.5),
                                  ),
                                  child: choisi
                                      ? Center(child: Container(width: 8, height: 8,
                                          decoration: BoxDecoration(color: texte, shape: BoxShape.circle)))
                                      : null,
                                ),
                                const SizedBox(width: 12),
                                Text(s['libelle'] as String,
                                    style: corps(13.5, couleur: texte)),
                              ]),
                            ),
                          );
                        },
                      ),
              ),
              Padding(
                padding: const EdgeInsets.only(top: 8, bottom: 16),
                child: SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () => _continuer(),
                    style: FilledButton.styleFrom(
                      backgroundColor: texte,
                      padding: const EdgeInsets.symmetric(vertical: 16),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9)),
                    ),
                    child: Text('Continuer · ${_choisis.length} choisi${_choisis.length > 1 ? 's' : ''}',
                        style: corps(13.5, poids: FontWeight.w500,
                            couleur: sombre ? Encre.nuit : Colors.white)),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
