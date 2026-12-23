import 'dart:typed_data';

import 'package:crypto/crypto.dart' as crypto;
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/coeur_chargement.dart';
import '../widgets/image_api.dart';
import '../widgets/avis_app.dart';
import '../widgets/icone_ecran.dart';
import '../widgets/video_inline.dart';
import '../widgets/bandeau_hors_ligne.dart';
import '../cache_local.dart';
import '../reseau.dart';
import '../installation.dart';
import 'connexion.dart';

class Fiche extends StatefulWidget {
  const Fiche({super.key, required this.slug});
  final String slug;

  @override
  State<Fiche> createState() => _FicheState();
}

class _FicheState extends State<Fiche> with WidgetsBindingObserver {
  Map<String, dynamic>? _app;
  List<Map<String, dynamic>> _versions = [];
  String? _erreur;
  bool _favori = false;
  bool _telechargement = false;
  int _recus = 0;
  int _total = 0;
  bool _installee = false;
  bool _installationLancee = false;
  bool _autorisationRequise = false;
  String? _cheminPaquet;
  String? _packageInstalle;
  int _versionAttendue = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    // Après la première image : dependOnInheritedWidget est interdit avant.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _charger();
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState etat) {
    if (etat != AppLifecycleState.resumed) return;
    if (_autorisationRequise) {
      _verifierAutorisation();
    }
    if (_installationLancee) {
      _verifierInstallation();
    }
  }

  Future<void> _charger() async {
    final api = SessionScope.of(context).api;
    try {
      final a = await api.fiche(widget.slug);
      final v = await api.versions(a['id'] as String);
      await CacheLocal.fiche(widget.slug, {'app': a, 'versions': v});
      var favori = false;
      try {
        final favs = await api.favoris();
        favori = favs.any((x) => x['id'] == a['id']);
      } catch (_) {}
      setState(() {
        _app = a;
        _versions = v;
        _favori = favori;
      });
      final pkg = a['packageName'] as String? ?? '';
      final attendu = (v.isNotEmpty ? v.first['versionCode'] as num? : a['versionCode'] as num?)?.toInt() ?? 0;
      final installe = await Installation.versionInstallee(pkg);
      if (mounted && installe > 0 && attendu > 0 && installe >= attendu) {
        setState(() => _installee = true);
      }
    } on ApiException catch (e) {
      final cache = await CacheLocal.lireFiche(widget.slug);
      if (cache != null) {
        setState(() {
          _app = (cache['app'] as Map).cast<String, dynamic>();
          _versions = (cache['versions'] as List).cast<Map<String, dynamic>>();
        });
      } else {
        setState(() => _erreur = e.code == 'HORS_LIGNE'
            ? 'Fiche non disponible hors ligne. Reconnectez-vous.'
            : e.message);
      }
    } catch (_) {
      final cache = await CacheLocal.lireFiche(widget.slug);
      if (cache != null) {
        setState(() {
          _app = (cache['app'] as Map).cast<String, dynamic>();
          _versions = (cache['versions'] as List).cast<Map<String, dynamic>>();
        });
      } else {
        setState(() => _erreur = 'Fiche indisponible.');
      }
    }
  }

  Future<void> _basculerFavori() async {
    if (!Reseau.enLigne.value) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Les favoris nécessitent une connexion.'),
        ));
      }
      return;
    }
    final api = SessionScope.of(context).api;
    final a = _app!;
    final voulu = !_favori;
    setState(() => _favori = voulu);
    try {
      await api.poserFavori(a['id'] as String, voulu);
    } on ApiException catch (e) {
      setState(() => _favori = !voulu);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
      }
    }
  }


  int get _pourcent => _total == 0 ? 0 : (_recus * 100 ~/ _total);

  Future<void> _proposerInstallation() async {
    final session = SessionScope.of(context);
    final a = _app;
    if (a == null || _telechargement) return;
    if (!session.connecte) {
      Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Connexion()));
      return;
    }
    if (!Reseau.enLigne.value) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Connexion requise pour installer.'),
      ));
      return;
    }
    final confirme = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Text('Installer ${a['nom']} ?', style: titre(19, poids: FontWeight.w700)),
        content: Text(
          'Voulez-vous confirmer l’installation de ${a['nom']} ? Le téléchargement et l’installation se feront automatiquement.',
          style: corps(13.5, couleur: Encre.gris),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: FilledButton.styleFrom(backgroundColor: Encre.nuit),
            child: const Text('Oui, je confirme'),
          ),
        ],
      ),
    );
    if (confirme != true || !mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      duration: const Duration(seconds: 2),
      content: Text('Téléchargement de ${a['nom']}…'),
    ));
    await _telechargerEtInstaller(a);
  }

  Future<void> _telechargerEtInstaller(Map<String, dynamic> a) async {
    final session = SessionScope.of(context);
    final version = _versions.first;
    final versionId = version['id'] as String;
    setState(() {
      _telechargement = true;
      _recus = 0;
      _total = (a['tailleOctets'] as num?)?.toInt() ?? 0;
    });
    final morceaux = <Uint8List>[];
    var recus = 0;
    try {
      final billet = await session.api.billet(a['id'] as String, versionId);
      final paquet = (billet['paquets'] as List?)?.firstOrNull as Map?;
      if (paquet == null) throw ApiException(404, 'Aucun paquet pour cette version.');
      _total = (paquet['tailleOctets'] as num?)?.toInt() ?? _total;
      final reponse = await session.api.envoyer(
        http.Request('GET', Uri.parse(paquet['url'] as String)),
      );
      if (reponse.statusCode != 200) {
        throw ApiException(reponse.statusCode, 'Le paquet n’a pas pu être téléchargé.');
      }
      var dernier = -1;
      await for (final morceau in reponse.stream) {
        morceaux.add(morceau is Uint8List ? morceau : Uint8List.fromList(morceau));
        recus += morceau.length;
        final p = _total == 0 ? 0 : (recus * 100 ~/ _total);
        if (p != dernier && mounted) {
          dernier = p;
          setState(() => _recus = recus);
        }
      }
      final octets = Uint8List(recus);
      var pos = 0;
      for (final m in morceaux) {
        octets.setRange(pos, pos + m.length, m);
        pos += m.length;
      }
      final empreinte = crypto.sha256.convert(octets).toString();
      if (empreinte != paquet['sha256']) {
        throw ApiException(422, 'L’empreinte du paquet ne correspond pas.');
      }
      final chemin = await Installation.sauver('${a['nom']}-$versionId', octets);
      try {
        final appareil = await session.appareil();
        await session.api.enregistrerTelechargement(versionId, appareil, octets.length);
      } catch (_) {}
      if (!mounted) return;
      if (chemin == null) {
        setState(() {
          _telechargement = false;
          _recus = octets.length;
        });
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(kIsWeb
              ? 'Paquet vérifié. L’installation est disponible sur Android.'
              : 'Impossible d’enregistrer le paquet sur l’appareil.'),
        ));
        return;
      }
      _cheminPaquet = chemin;
      _packageInstalle = a['packageName'] as String?;
      _versionAttendue = (version['versionCode'] as num?)?.toInt() ?? 0;
      setState(() { _telechargement = false; _recus = octets.length; });
      await _lancerInstallateur();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _telechargement = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } catch (e) {
      if (!mounted) return;
      setState(() => _telechargement = false);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Téléchargement interrompu. Réessayez.'),
      ));
    }
  }

  Future<void> _lancerInstallateur() async {
    final chemin = _cheminPaquet;
    if (chemin == null) return;
    if (kIsWeb) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('L’installation est disponible sur Android.'),
      ));
      return;
    }
    final peut = await Installation.peutInstaller();
    if (!mounted) return;
    if (!peut) {
      setState(() => _autorisationRequise = true);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Autorisez Motema Store à installer des applications.'),
      ));
      await Installation.autoriserInstallation();
      return;
    }
    final ok = await Installation.install(chemin);
    if (!mounted) return;
    setState(() {
      _autorisationRequise = false;
      _installationLancee = ok;
    });
    if (ok) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Ouverture du programme d’installation Android…'),
      ));
    } else {
      final detail = Installation.derniereErreur;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(detail == null || detail.isEmpty
            ? 'L’installation n’a pas pu démarrer. Réessayez.'
            : 'L’installation n’a pas pu démarrer : $detail'),
      ));
    }
  }

  Future<void> _verifierAutorisation() async {
    final peut = await Installation.peutInstaller();
    if (peut && _autorisationRequise) {
      setState(() => _autorisationRequise = false);
      await _lancerInstallateur();
    }
  }

  Future<void> _verifierInstallation() async {
    final pkg = _packageInstalle;
    if (pkg == null || pkg.isEmpty) return;
    await Future<void>.delayed(const Duration(milliseconds: 900));
    final version = await Installation.versionInstallee(pkg);
    if (!mounted) return;
    if (version > 0 && (_versionAttendue == 0 || version >= _versionAttendue)) {
      setState(() {
        _installationLancee = false;
        _installee = true;
      });
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        duration: const Duration(seconds: 8),
        content: const Text('Application installée.'),
        action: SnackBarAction(
          label: 'Ouvrir',
          onPressed: () async {
            final ouvert = await Installation.open(pkg);
            if (!ouvert && mounted) {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                content: Text('Impossible d’ouvrir l’application.'),
              ));
            }
          },
        ),
      ));
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final a = _app;
    final api = SessionScope.of(context).api;

    return Scaffold(
      appBar: AppBar(
        actions: [
          if (a != null)
            IconButton(
              tooltip: _favori ? 'Retirer des favoris' : 'Ajouter aux favoris',
              icon: Icon(_favori ? Icons.favorite : Icons.favorite_border, size: 20),
              onPressed: !Reseau.enLigne.value
                  ? null
                  : () {
                if (!SessionScope.of(context).connecte) {
                  Navigator.of(context).push(
                      MaterialPageRoute(builder: (_) => const Connexion()));
                  return;
                }
                _basculerFavori();
              },
            ),
        ],
      ),
      body: _erreur != null
          ? Center(child: Padding(padding: const EdgeInsets.all(24),
              child: Text(_erreur!, style: corps(13, couleur: Encre.echec))))
          : a == null
              ? const CoeurChargement()
              : LayoutBuilder(builder: (context, contraintes) {
                  final large = contraintes.maxWidth >= 840;
                  final tablette = large && ((a['capturesTablette'] as List?)?.isNotEmpty ?? false);
                  final captures = ((tablette ? a['capturesTablette'] : a['captures']) as List?)
                          ?.cast<String>() ?? const <String>[];
                  final urlVideo = tablette
                      ? (a['videoUrlTablette'] as String? ?? a['videoUrl'] as String?)
                      : a['videoUrl'] as String?;

                  final gauche = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      LogoApp(
                        api: api,
                        nom: a['nom'] as String,
                        url: a['iconeUrl'] as String?,
                        taille: 76,
                        rayon: 18,
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(a['nom'] as String, style: titre(25, couleur: texte)),
                          const SizedBox(height: 4),
                          Row(children: [
                            Flexible(
                              child: Text(
                                '${(a['editeur'] as Map?)?['nomPublic'] ?? ''}',
                                style: corps(11.5, couleur: sombre ? const Color(0xFF93AEF5) : const Color(0xFF17368F)),
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            if ((a['editeur'] as Map?)?['verifie'] == true)
                              Padding(
                                padding: const EdgeInsets.only(left: 6),
                                child: Tooltip(
                                  message: 'Éditeur vérifié',
                                  child: Icon(Icons.verified, size: 16,
                                      color: sombre ? const Color(0xFF93AEF5) : const Color(0xFF17368F)),
                                ),
                              ),
                          ]),
                          const SizedBox(height: 6),
                          CoeursNote(
                            note: (a['note'] as num?)?.toDouble() ?? 0,
                            nombre: (a['nombreAvis'] as num?)?.toInt() ?? 0,
                            taille: 13,
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${a['versionNom']} · ${poids(a['tailleOctets'] as num?)} · '
                            '${a['installations']} installations',
                            style: corps(11, couleur: Encre.gris),
                          ),
                        ]),
                      ),
                    ]),
                    const SizedBox(height: 24),
                    Align(
                      alignment: Alignment.centerLeft,
                      child: ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 420),
                        child: SizedBox(
                          width: double.infinity,
                          child: FilledButton.icon(
                            onPressed: _versions.isEmpty || !Reseau.enLigne.value || _telechargement || _installee
                                ? null
                                : _proposerInstallation,
                            style: FilledButton.styleFrom(
                              backgroundColor: texte,
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                            ),
                            icon: Icon(
                              _installee
                                  ? Icons.check_circle_rounded
                                  : _telechargement
                                      ? Icons.hourglass_top_rounded
                                      : Icons.download_rounded,
                              size: 18,
                              color: sombre ? Encre.nuit : Colors.white,
                            ),
                            label: Text(
                              _installee
                                  ? 'Installée'
                                  : _telechargement
                                      ? 'Téléchargement $_pourcent %'
                                      : 'Installer',
                              style: corps(13.5, poids: FontWeight.w500,
                                  couleur: sombre ? Encre.nuit : Colors.white),
                            ),
                          ),
                        ),
                      ),
                    ),
                    if (_telechargement) ...[
                      const SizedBox(height: 10),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: LinearProgressIndicator(
                          value: _total == 0 ? null : _recus / _total,
                          minHeight: 4,
                          backgroundColor: Encre.trait,
                          color: texte,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        _total == 0
                            ? '$_recus octets reçus'
                            : '${(_recus / 1048576).toStringAsFixed(1)} sur ${(_total / 1048576).toStringAsFixed(1)} Mo · $_pourcent %',
                        style: corps(10.5, couleur: Encre.gris),
                      ),
                    ],
                    const SizedBox(height: 24),
                    const Divider(),
                    _ligne('Version', a['versionNom'] as String? ?? '—'),
                    _ligne('Android minimum', 'API ${a['versionMinAndroid'] ?? '—'}'),
                    _ligne('RAM minimale', '${a['ramMinMo'] ?? '—'} Mo'),
                    _ligneWidget(
                      'Type d’écran',
                      IconeEcran(type: a['typeEcran'] as String?, sombre: sombre),
                    ),
                    _ligne('Permissions', _permissions(a)),
                    _ligne('Éditeur', (a['editeur'] as Map?)?['nomPublic'] ?? '—'),
                    _ligne('Catégorie', (a['categorie'] as Map?)?['libelle'] ?? '—'),
                    if ((a['secteurs'] as List?)?.isNotEmpty == true)
                      _ligne('Secteurs',
                          (a['secteurs'] as List).map((s) => (s as Map)['libelle']).join(', ')),
                    _ligne('Taille', poids(a['tailleOctets'] as num?)),
                    _ligne('Langues', 'Français'),
                    _ligne('Mise à jour', _date(a['misAJourLe'] as String?)),
                  ]);

                  final droite = Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('Description', style: titre(20, couleur: texte)),
                    const SizedBox(height: 8),
                    ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 680),
                      child: Text(a['descriptionLongue'] as String? ?? '',
                          style: corps(14, couleur: Encre.encre2, h: 1.6)),
                    ),
                    if ((a['tags'] as List?)?.isNotEmpty == true) ...[
                      const SizedBox(height: 14),
                      Wrap(spacing: 6, runSpacing: 6, children: [
                        for (final t in (a['tags'] as List).take(8))
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                            decoration: BoxDecoration(
                              color: sombre ? Encre.papierSombre : Encre.fond,
                              border: Border.all(color: Encre.trait),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Text('#$t', style: corps(10.5, couleur: Encre.gris)),
                          ),
                      ]),
                    ],
                    if (urlVideo != null) ...[
                      const SizedBox(height: 24),
                      if (Reseau.enLigne.value)
                        ConstrainedBox(
                          constraints: const BoxConstraints(maxWidth: 680),
                          child: VideoInline(url: urlVideo),
                        )
                      else
                        Container(
                          padding: const EdgeInsets.all(14),
                          decoration: BoxDecoration(
                            color: sombre ? Encre.papierSombre : Encre.fond,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(children: [
                            const Icon(Icons.cloud_off_rounded, size: 18),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text('Vidéo de présentation disponible en ligne.',
                                  style: corps(12, couleur: Encre.gris)),
                            ),
                          ]),
                        ),
                    ],
                    if (captures.isNotEmpty) ...[
                      const SizedBox(height: 28),
                      Text('Aperçus', style: titre(20, couleur: texte)),
                      const SizedBox(height: 12),
                      SizedBox(
                        height: tablette ? 225 : 356,
                        child: ListView.separated(
                          scrollDirection: Axis.horizontal,
                          itemCount: captures.length,
                          separatorBuilder: (_, __) => const SizedBox(width: 12),
                          itemBuilder: (context, i) {
                            final url = captures[i];
                            return GestureDetector(
                              onTap: () => _ouvrirApercu(context, api, captures, i),
                              child: ImageApi(
                                api: api,
                                chemin: url,
                                width: tablette ? 300 : 200,
                                height: tablette ? 225 : 356,
                                rayon: 12,
                                repli: Container(color: Encre.fond),
                              ),
                            );
                          },
                        ),
                      ),
                    ],
                    const SizedBox(height: 32),
                    Text('Versions', style: titre(20, couleur: texte)),
                    const SizedBox(height: 8),
                    if (_versions.isEmpty)
                      Text('Aucune version publiée.', style: corps(12, couleur: Encre.gris))
                    else
                      ..._versions.map((v) => Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            child: Row(children: [
                              Expanded(
                                child: Text(v['versionNom'] as String? ?? '—',
                                    style: corps(14, poids: FontWeight.w500, couleur: texte)),
                              ),
                              Text(
                                poids(v['tailleOctets'] as num?),
                                style: corps(12, couleur: Encre.gris),
                              ),
                            ]),
                          )),                  ]);

                  return Align(
                    alignment: Alignment.topCenter,
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 1100),
                      child: SingleChildScrollView(
                        padding: const EdgeInsets.fromLTRB(24, 4, 24, 32),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          BandeauHorsLigne(onRetry: () => api.verifierConnexion()),
                          const SizedBox(height: 4),
                          if (large)
                            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Expanded(flex: 4, child: gauche),
                              const SizedBox(width: 40),
                              Expanded(flex: 6, child: droite),
                            ])
                          else
                            Column(crossAxisAlignment: CrossAxisAlignment.start,
                                children: [gauche, const SizedBox(height: 28), droite]),
                          const SizedBox(height: 40),
                          Center(
                            child: ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 900),
                              child: AvisApp(
                              api: api,
                              appId: a['id'] as String,
                              connecte: SessionScope.of(context).connecte,
                                onConnexion: () => Navigator.of(context).push(
                                    MaterialPageRoute(builder: (_) => const Connexion())),
                              ),
                            ),
                          ),
                          if ((a['similaires'] as List?)?.isNotEmpty == true) ...[
                            const SizedBox(height: 40),
                            const Divider(),
                            const SizedBox(height: 20),
                            Text('Applications similaires', style: titre(20, couleur: texte)),
                            const SizedBox(height: 12),
                            SizedBox(
                              height: 130,
                              child: ListView.separated(
                                scrollDirection: Axis.horizontal,
                                itemCount: (a['similaires'] as List).length,
                                separatorBuilder: (_, __) => const SizedBox(width: 12),
                                itemBuilder: (context, i) {
                                  final sim = (a['similaires'] as List)[i] as Map<String, dynamic>;
                                  return _CarteSimilaire(api: api, app: sim, sombre: sombre);
                                },
                              ),
                            ),
                          ],
                        ]),
                      ),
                    ),
                  );
                }));
  }


  void _ouvrirApercu(BuildContext context, Api api, List<String> urls, int depart) {
    showDialog<void>(
      context: context,
      barrierColor: Colors.black.withValues(alpha: .92),
      builder: (c) {
        final taille = MediaQuery.sizeOf(c);
        return Dialog(
          backgroundColor: Colors.transparent,
          insetPadding: const EdgeInsets.all(12),
          child: Stack(children: [
            SizedBox(
              height: taille.height - 80,
              child: PageView.builder(
                controller: PageController(initialPage: depart),
                itemCount: urls.length,
                itemBuilder: (_, i) => Center(
                  child: ImageApi(
                    api: api,
                    chemin: urls[i],
                    width: taille.width - 48,
                    height: taille.height - 140,
                    fit: BoxFit.contain,
                    repli: Container(color: Encre.fond),
                  ),
                ),
              ),
            ),
            Positioned(
              top: 0,
              right: 0,
              child: IconButton(
                tooltip: 'Fermer',
                onPressed: () => Navigator.of(c).pop(),
                icon: const Icon(Icons.close, color: Colors.white),
              ),
            ),
          ]),
        );
      },
    );
  }

  Widget _ligneWidget(String libelle, Widget valeur) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(width: 130, child: Text(libelle, style: corps(12, couleur: Encre.gris))),
          Expanded(child: Align(alignment: Alignment.centerRight, child: valeur)),
        ]),
      );

  String _date(String? iso) {
    final d = DateTime.tryParse(iso ?? '');
    if (d == null) return '—';
    const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin',
      'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    return '${d.day} ${mois[d.month - 1]} ${d.year}';
  }

  String _permissions(Map<String, dynamic> a) {
    final p = (a['permissions'] as List?) ?? [];
    if (p.isEmpty) return 'aucune déclarée';
    return p.map((e) => (e as Map)['libelle'] ?? e['nom']).join(', ');
  }

  Widget _ligne(String libelle, String valeur) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(width: 130, child: Text(libelle, style: corps(12, couleur: Encre.gris))),
          Expanded(
            child: Text(valeur, textAlign: TextAlign.right,
                style: corps(12, couleur: Encre.encre2)),
          ),
        ]),
      );
}


class _CarteSimilaire extends StatelessWidget {
  const _CarteSimilaire({required this.api, required this.app, required this.sombre});

  final Api api;
  final Map<String, dynamic> app;
  final bool sombre;

  @override
  Widget build(BuildContext context) {
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return GestureDetector(
      onTap: () => Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => Fiche(slug: app['slug'] as String),
      )),
      child: SizedBox(
        width: 104,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          LogoApp(
            api: api,
            nom: app['nom'] as String? ?? '',
            url: app['iconeUrl'] as String?,
            taille: 64,
            rayon: 14,
          ),
          const SizedBox(height: 8),
          Row(mainAxisSize: MainAxisSize.min, children: [
            Flexible(
              child: Text(app['nom'] as String? ?? '',
                  maxLines: 1, overflow: TextOverflow.ellipsis,
                  style: corps(12, poids: FontWeight.w500, couleur: texte)),
            ),
            if ((app['editeur'] as Map?)?['verifie'] == true) ...[
              const SizedBox(width: 4),
              Icon(Icons.verified, size: 13,
                  color: sombre ? const Color(0xFF93AEF5) : const Color(0xFF17368F)),
            ],
          ]),
          Row(children: [
            if (((app['note'] as num?) ?? 0) > 0) ...[
              const Icon(Icons.favorite, size: 11, color: Color(0xFFB83A3A)),
              const SizedBox(width: 3),
              Text((app['note'] as num).toStringAsFixed(1).replaceAll('.', ','),
                  style: corps(10.5, poids: FontWeight.w600, couleur: Encre.gris)),
              const SizedBox(width: 8),
            ],
            Text(poids(app['tailleOctets'] as num?),
                style: corps(10.5, couleur: Encre.gris)),
          ]),
        ]),
      ),
    );
  }
}
