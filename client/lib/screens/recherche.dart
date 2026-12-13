import 'dart:async';
import 'package:flutter/material.dart';
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/marque.dart';
import 'fiche.dart';

class Recherche extends StatefulWidget {
  const Recherche({super.key});
  @override
  State<Recherche> createState() => _RechercheState();
}

class _RechercheState extends State<Recherche> {
  final _champ = TextEditingController();
  Timer? _minuteur;
  List<Map<String, dynamic>>? _resultats;
  String? _erreur;
  bool _enCours = false;

  @override
  void dispose() {
    _minuteur?.cancel();
    _champ.dispose();
    super.dispose();
  }

  void _saisir(String q) {
    _minuteur?.cancel();
    if (q.trim().isEmpty) {
      setState(() => _resultats = null);
      return;
    }
    _minuteur = Timer(const Duration(milliseconds: 350), () => _chercher(q));
  }

  Future<void> _chercher(String q) async {
    setState(() {
      _enCours = true;
      _erreur = null;
    });
    try {
      final r = await SessionScope.of(context).api.rechercher(q.trim());
      if (!mounted) return;
      setState(() => _resultats = r);
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Recherche indisponible.');
    } finally {
      if (mounted) setState(() => _enCours = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;

    return Scaffold(
      appBar: AppBar(title: const Text('Recherche')),
      body: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24),
        child: Column(
          children: [
            TextField(
              controller: _champ,
              autofocus: true,
              onChanged: _saisir,
              style: corps(14, couleur: texte),
              decoration: const InputDecoration(
                hintText: 'Nom, éditeur, mot-clé',
                prefixIcon: Icon(Icons.search, size: 18),
              ),
            ),
            const SizedBox(height: 8),
            if (_enCours) const LinearProgressIndicator(minHeight: 2),
            Expanded(
              child: _erreur != null
                  ? Center(child: Text(_erreur!, style: corps(12.5, couleur: Encre.echec)))
                  : _resultats == null
                      ? Center(
                          child: Text('Tapez au moins une lettre.',
                              style: corps(12.5, couleur: Encre.gris)))
                      : _resultats!.isEmpty
                          ? Center(
                              child: Text('Rien pour « ${_champ.text} ».',
                                  style: corps(13, couleur: Encre.gris)))
                          : ListView.separated(
                              itemCount: _resultats!.length,
                              separatorBuilder: (_, __) => const Divider(height: 1),
                              itemBuilder: (context, i) {
                                final a = _resultats![i];
                                return ListTile(
                                  contentPadding: EdgeInsets.zero,
                                  leading: Marque(a['nom'] as String, taille: 44, rayon: 11),
                                  title: Text(a['nom'] as String,
                                      style: corps(13.5, poids: FontWeight.w500, couleur: texte)),
                                  subtitle: Text(
                                    '${(a['categorie'] as Map?)?['libelle'] ?? ''} · '
                                    '${(a['tailleOctets'] as num) ~/ (1024 * 1024)} Mo',
                                    style: corps(11.5, couleur: Encre.gris),
                                  ),
                                  trailing: const Icon(Icons.chevron_right, size: 18),
                                  onTap: () => Navigator.of(context).push(MaterialPageRoute(
                                    builder: (_) => Fiche(slug: a['slug'] as String),
                                  )),
                                );
                              },
                            ),
            ),
          ],
        ),
      ),
    );
  }
}
