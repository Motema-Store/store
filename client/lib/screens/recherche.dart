import 'dart:async';
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api.dart';
import '../main.dart';
import '../widgets/barre_navigation.dart';
import 'accueil.dart';
import 'jeux.dart';
import 'mes_applis.dart';
import 'profil.dart';
import 'connexion.dart';
import '../theme.dart';
import '../widgets/image_api.dart';
import '../widgets/bandeau_hors_ligne.dart';
import '../reseau.dart';
import 'fiche.dart';
import '../widgets/squelette.dart';

class Recherche extends StatefulWidget {
  const Recherche({super.key});
  @override
  State<Recherche> createState() => _RechercheState();
}

class _RechercheState extends State<Recherche> {
  final _champ = TextEditingController();
  Timer? _minuteur;
  List<Map<String, dynamic>>? _resultats;
  List<String> _recentes = [];
  String? _erreur;
  bool _enCours = false;
  bool _plus = false;
  String? _curseur;
  String _filtre = 'TOUT';

  @override
  void initState() {
    super.initState();
    _lireRecentes();
    Reseau.enLigne.addListener(_majReseau);
  }

  void _majReseau() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    Reseau.enLigne.removeListener(_majReseau);
    _minuteur?.cancel();
    _champ.dispose();
    super.dispose();
  }

  Future<void> _lireRecentes() async {
    final prefs = await SharedPreferences.getInstance();
    final brut = prefs.getString('motema.recherches');
    if (brut == null) return;
    try {
      final liste = (jsonDecode(brut) as List).cast<String>();
      if (mounted) setState(() => _recentes = liste);
    } catch (_) {}
  }

  Future<void> _enregistrer(String q) async {
    final terme = q.trim();
    if (terme.length < 2) return;
    final liste = [terme, ..._recentes.where((x) => x.toLowerCase() != terme.toLowerCase())]
        .take(6)
        .toList();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('motema.recherches', jsonEncode(liste));
    if (mounted) setState(() => _recentes = liste);
  }

  void _saisir(String q) {
    _minuteur?.cancel();
    if (q.trim().isEmpty) {
      setState(() { _resultats = null; _erreur = null; });
      return;
    }
    _minuteur = Timer(const Duration(milliseconds: 320), () => _chercher(q));
  }

  Future<void> _chercher(String q) async {
    final terme = q.trim();
    if (terme.isEmpty) return;
    if (!Reseau.enLigne.value) {
      setState(() => _erreur = 'Recherche indisponible hors ligne.');
      return;
    }
    setState(() { _enCours = true; _erreur = null; });
    try {
      final r = await SessionScope.of(context).api.rechercherPage(
            terme,
            rubrique: _filtre == 'TOUT' ? null : _filtre,
          );
      if (!mounted) return;
      setState(() {
        _resultats = (r['data'] as List).cast<Map<String, dynamic>>();
        _curseur = (r['page'] as Map?)?['nextCursor'] as String?;
      });
      _enregistrer(terme);
    } on ApiException catch (e) {
      if (mounted) setState(() => _erreur = e.message);
    } catch (_) {
      if (mounted) setState(() => _erreur = 'Recherche indisponible.');
    } finally {
      if (mounted) setState(() => _enCours = false);
    }
  }

  Future<void> _chargerPlus() async {
    final curseur = _curseur;
    final terme = _champ.text.trim();
    if (curseur == null || terme.isEmpty || _plus) return;
    setState(() => _plus = true);
    try {
      final r = await SessionScope.of(context).api.rechercherPage(
            terme,
            rubrique: _filtre == 'TOUT' ? null : _filtre,
            cursor: curseur,
          );
      if (!mounted) return;
      setState(() {
        _resultats = [...?_resultats, ...(r['data'] as List).cast<Map<String, dynamic>>()];
        _curseur = (r['page'] as Map?)?['nextCursor'] as String?;
      });
    } catch (_) {
    } finally {
      if (mounted) setState(() => _plus = false);
    }
  }

  void _lancer(String terme) {
    _champ.text = terme;
    _champ.selection = TextSelection.collapsed(offset: terme.length);
    _chercher(terme);
  }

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
      body: SafeArea(
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(8, 8, 16, 4),
            child: Row(children: [
              IconButton(
                tooltip: 'Retour',
                icon: const Icon(Icons.arrow_back_rounded),
                onPressed: () => Navigator.of(context).pop(),
              ),
              Expanded(
                child: TextField(
                  controller: _champ,
                  autofocus: true,
                  enabled: Reseau.enLigne.value,
                  onChanged: _saisir,
                  textInputAction: TextInputAction.search,
                  onSubmitted: (q) { _minuteur?.cancel(); _chercher(q); },
                  style: corps(14, couleur: texte),
                  decoration: InputDecoration(
                    hintText: 'Nom, éditeur, mot-clé…',
                    prefixIcon: const Icon(Icons.search_rounded, size: 20),
                    suffixIcon: _champ.text.isEmpty
                        ? null
                        : IconButton(
                            tooltip: 'Effacer',
                            icon: const Icon(Icons.close_rounded, size: 18),
                            onPressed: () {
                              _champ.clear();
                              setState(() { _resultats = null; _erreur = null; });
                            },
                          ),
                  ),
                ),
              ),
            ]),
          ),
          BandeauHorsLigne(onRetry: () => SessionScope.of(context).api.verifierConnexion()),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 6),
            child: Row(children: [
              for (final f in const [['TOUT', 'Tout'], ['APPLICATION', 'Applications'], ['JEU', 'Jeux']])
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    label: Text(f[1], style: corps(11.5)),
                    selected: _filtre == f[0],
                    onSelected: (_) {
                      setState(() => _filtre = f[0]);
                      if (_champ.text.trim().isNotEmpty) _chercher(_champ.text);
                    },
                    showCheckmark: false,
                    selectedColor: sombre ? const Color(0xFF1B2940) : Encre.nuit,
                    backgroundColor: Colors.transparent,
                    side: BorderSide(color: Encre.traitFort),
                    labelStyle: corps(11.5,
                        poids: _filtre == f[0] ? FontWeight.w600 : FontWeight.w400,
                        couleur: _filtre == f[0] ? Colors.white : Encre.gris),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
                  ),
                ),
            ]),
          ),
          Expanded(child: _corps(texte, sombre)),
        ]),
      ),
    );
  }

  Widget _corps(Color texte, bool sombre) {
    if (_erreur != null) {
      return Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Text(_erreur!, style: corps(12.5, couleur: Encre.echec)),
          TextButton(onPressed: () => _chercher(_champ.text), child: const Text('Réessayer')),
        ]),
      );
    }
    if (_enCours) return const SqueletteListe(lignes: 6);
    if (_resultats == null) {
      return ListView(
        padding: const EdgeInsets.fromLTRB(24, 12, 24, 110),
        children: [
          Text('Cherchez une application, un jeu, un éditeur.',
              style: corps(13, couleur: Encre.gris)),
          if (_recentes.isNotEmpty) ...[
            const SizedBox(height: 24),
            Text('RECHERCHES RÉCENTES', style: etichete.copyWith(color: Encre.gris)),
            const SizedBox(height: 10),
            Wrap(spacing: 8, runSpacing: 8, children: [
              for (final r in _recentes)
                ActionChip(
                  avatar: const Icon(Icons.history_rounded, size: 15),
                  label: Text(r, style: corps(12)),
                  onPressed: () => _lancer(r),
                ),
            ]),
          ],
          const SizedBox(height: 24),
          Text('SUGGESTIONS', style: etichete.copyWith(color: Encre.gris)),
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final s in const ['Lipa', 'Facturation', 'Jeux', 'Éducation', 'Stock'])
              ActionChip(
                label: Text(s, style: corps(12)),
                onPressed: () => _lancer(s),
              ),
          ]),
        ],
      );
    }
    if (_resultats!.isEmpty) {
      return Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.search_off_rounded, size: 44, color: Encre.traitFort),
          const SizedBox(height: 10),
          Text('Aucun résultat pour « ${_champ.text} ».',
              style: corps(13, couleur: Encre.gris)),
          const SizedBox(height: 6),
          Text('Essayez un autre mot ou changez de filtre.',
              style: corps(11.5, couleur: Encre.gris)),
        ]),
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(24, 8, 24, 32),
      itemCount: _resultats!.length + 1 + (_curseur != null ? 1 : 0),
      separatorBuilder: (_, __) => const SizedBox(height: 8),
      itemBuilder: (context, i) {
        if (i == 0) {
          return Padding(
            padding: const EdgeInsets.only(bottom: 6),
            child: Text('${_resultats!.length} résultat${_resultats!.length > 1 ? 's' : ''}',
                style: corps(11, couleur: Encre.gris)),
          );
        }
        if (i == _resultats!.length + 1) {
          return Center(
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: TextButton(
                onPressed: _plus ? null : _chargerPlus,
                child: Text(_plus ? 'Chargement…' : 'Charger plus',
                    style: corps(12, poids: FontWeight.w500)),
              ),
            ),
          );
        }
        final a = _resultats![i - 1];
        final note = (a['note'] as num?)?.toDouble() ?? 0;
        return GestureDetector(
          onTap: () => Navigator.of(context).push(MaterialPageRoute(
              builder: (_) => Fiche(slug: a['slug'] as String))),
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: sombre ? Encre.papierSombre : Colors.white,
              border: Border.all(color: Encre.trait),
              borderRadius: BorderRadius.circular(12),
              boxShadow: sombre ? null : Encre.ombreDouce,
            ),
            child: Row(children: [
              LogoApp(
                api: SessionScope.of(context).api,
                nom: a['nom'] as String? ?? '',
                url: a['iconeUrl'] as String?,
                taille: 52,
                rayon: 12,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [
                    Flexible(
                      child: Text(a['nom'] as String? ?? '',
                          maxLines: 1, overflow: TextOverflow.ellipsis,
                          style: corps(13.5, poids: FontWeight.w600, couleur: texte)),
                    ),
                    if ((a['editeur'] as Map?)?['verifie'] == true) ...[
                      const SizedBox(width: 4),
                      Icon(Icons.verified, size: 14,
                          color: sombre ? Encre.azur : Encre.bleu),
                    ],
                  ]),
                  const SizedBox(height: 3),
                  Row(children: [
                    if (note > 0) ...[
                      const Icon(Icons.favorite, size: 12, color: Color(0xFFB83A3A)),
                      const SizedBox(width: 3),
                      Text(note.toStringAsFixed(1).replaceAll('.', ','),
                          style: corps(10.5, poids: FontWeight.w600, couleur: Encre.gris)),
                      const SizedBox(width: 8),
                    ],
                    Expanded(
                      child: Text(
                          '${(a['categorie'] as Map?)?['libelle'] ?? ''} · ${poids(a['tailleOctets'] as num?)}',
                          maxLines: 1, overflow: TextOverflow.ellipsis,
                          style: corps(10.5, couleur: Encre.gris)),
                    ),
                  ]),
                ]),
              ),
              const Icon(Icons.chevron_right_rounded, size: 20),
            ]),
          ),
        );
      },
    );
  }
}
