
import 'package:crypto/crypto.dart' as crypto;
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/image_api.dart';
import '../widgets/avis_app.dart';
import '../widgets/icone_ecran.dart';
import '../widgets/video_inline.dart';
import '../widgets/bandeau_hors_ligne.dart';
import '../widgets/barre_navigation.dart';
import '../cache_local.dart';
import '../reseau.dart';
import '../installation.dart';
import '../registre_installations.dart';
import '../telechargements.dart';
import 'connexion.dart';
import 'accueil.dart';
import 'jeux.dart';
import 'mes_applis.dart';
import 'profil.dart';
import '../widgets/squelette.dart';

class Fiche extends StatefulWidget {
  const Fiche({super.key, required this.slug, this.demarrerInstallation = false});
  final String slug;
  final bool demarrerInstallation;

  @override
  State<Fiche> createState() => _FicheState();
}

class _FicheState extends State<Fiche> with WidgetsBindingObserver {
  Map<String, dynamic>? _app;
  List<Map<String, dynamic>> _versions = [];
  String? _erreur;
  bool _favori = false;
  bool _infosOuvertes = false;
  bool _descriptionOuverte = false;
  bool _telechargement = false;
  int _recus = 0;
  int _total = 0;
  bool _installee = false;
  bool _installationLancee = false;
  bool _autorisationRequise = false;
  String? _cheminPaquet;
  String? _packageInstalle;
  String? _appIdInstalle;
  String? _nomInstalle;
  String? _versionNomInstalle;
  int _versionAttendue = 0;
  List<Uint8List>? _repriseMorceaux;
  int _repriseRecus = 0;
  String? _repriseUrl;
  String? _repriseVersion;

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
      if (widget.demarrerInstallation && mounted && !_installee) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (mounted && !_installee) _proposerInstallation();
        });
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
    _appIdInstalle = a['id'] as String;
    _nomInstalle = a['nom'] as String;
    _versionNomInstalle = version['versionNom'] as String?;
    Telechargements.instance.demarrer(
      applicationId: _appIdInstalle!,
      nom: _nomInstalle!,
      slug: widget.slug,
      total: (a['tailleOctets'] as num?)?.toInt() ?? 0,
    );
    setState(() {
      _telechargement = true;
      _recus = 0;
      _total = (a['tailleOctets'] as num?)?.toInt() ?? 0;
    });
    final reprend = _repriseVersion == versionId &&
        _repriseUrl != null &&
        _repriseRecus > 0;
    final morceaux = reprend
        ? List<Uint8List>.from(_repriseMorceaux ?? const <Uint8List>[])
        : <Uint8List>[];
    final chrono = Stopwatch()..start();
    var recus = reprend ? _repriseRecus : 0;
    String? urlPaquet;
    try {
      final billet = await session.api.billet(a['id'] as String, versionId);
      final paquet = (billet['paquets'] as List?)?.firstOrNull as Map?;
      if (paquet == null) throw ApiException(404, 'Aucun paquet pour cette version.');
      _total = (paquet['tailleOctets'] as num?)?.toInt() ?? _total;
      urlPaquet = paquet['url'] as String;
      final requete = http.Request('GET', Uri.parse(urlPaquet));
      if (reprend) requete.headers['range'] = 'bytes=$recus-';
      final reponse = await session.api.envoyer(requete);
      if (reponse.statusCode == 200 && reprend) {
        // Le serveur ignore la reprise : on repart du début.
        morceaux.clear();
        recus = 0;
      } else if (reponse.statusCode != 200 && reponse.statusCode != 206) {
        throw ApiException(reponse.statusCode, 'Le paquet n’a pas pu être téléchargé.');
      }
      var dernier = -1;
      await for (final morceau in reponse.stream) {
        morceaux.add(morceau is Uint8List ? morceau : Uint8List.fromList(morceau));
        recus += morceau.length;
        final p = _total == 0 ? 0 : (recus * 100 ~/ _total);
        if (p != dernier) {
          dernier = p;
          Telechargements.instance.progresser(_appIdInstalle!, recus, _total);
          if (mounted) setState(() => _recus = recus);
        }
      }
      final octets = Uint8List(recus);
      var pos = 0;
      for (final m in morceaux) {
        octets.setRange(pos, pos + m.length, m);
        pos += m.length;
      }
      debugPrint('motema.perf telechargement_ms=${chrono.elapsedMilliseconds} octets=${octets.length}');
      final empreinte = crypto.sha256.convert(octets).toString();
      if (empreinte != paquet['sha256']) {
        _repriseMorceaux = null;
        _repriseRecus = 0;
        throw ApiException(422, 'L’empreinte du paquet ne correspond pas.');
      }
      Telechargements.instance.changerStatut(_appIdInstalle!, 'Vérification');
      final chemin = await Installation.sauver('${a['nom']}-$versionId', octets);
      try {
        final appareil = await session.appareil();
        await session.api.enregistrerTelechargement(versionId, appareil, octets.length);
      } catch (_) {}
      if (!mounted) {
        if (_appIdInstalle != null) Telechargements.instance.terminer(_appIdInstalle!);
        return;
      }
      if (chemin == null) {
        Telechargements.instance.terminer(_appIdInstalle!);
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
      _repriseMorceaux = null;
      _repriseRecus = 0;
      _repriseUrl = null;
      _repriseVersion = null;
      _cheminPaquet = chemin;
      _packageInstalle = a['packageName'] as String?;
      _versionAttendue = (version['versionCode'] as num?)?.toInt() ?? 0;
      setState(() { _telechargement = false; _recus = octets.length; });
      await _lancerInstallateur();
    } on ApiException catch (e) {
      if (recus > 0 && urlPaquet != null) {
        _repriseMorceaux = List<Uint8List>.from(morceaux);
        _repriseRecus = recus;
        _repriseUrl = urlPaquet;
        _repriseVersion = versionId;
      }
      if (_appIdInstalle != null) Telechargements.instance.terminer(_appIdInstalle!);
      if (!mounted) return;
      setState(() => _telechargement = false);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } catch (e) {
      if (recus > 0 && urlPaquet != null) {
        _repriseMorceaux = List<Uint8List>.from(morceaux);
        _repriseRecus = recus;
        _repriseUrl = urlPaquet;
        _repriseVersion = versionId;
      }
      if (_appIdInstalle != null) Telechargements.instance.terminer(_appIdInstalle!);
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
      if (_appIdInstalle != null) Telechargements.instance.changerStatut(_appIdInstalle!, 'Autorisation');
      setState(() => _autorisationRequise = true);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Autorisez Motema Store à installer des applications.'),
      ));
      await Installation.autoriserInstallation();
      return;
    }
    if (_appIdInstalle != null) Telechargements.instance.changerStatut(_appIdInstalle!, 'Installation');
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
      if (_appIdInstalle != null) Telechargements.instance.terminer(_appIdInstalle!);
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
      HapticFeedback.mediumImpact();
      if (_packageInstalle != null) {
        await RegistreInstallations.enregistrer(
          packageName: _packageInstalle!,
          nom: _nomInstalle ?? widget.slug,
          slug: widget.slug,
          versionNom: _versionNomInstalle ?? '',
          versionCode: version,
        );
      }
      if (_appIdInstalle != null) Telechargements.instance.terminer(_appIdInstalle!);
      if (!mounted) return;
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
    } else {
      if (_appIdInstalle != null) Telechargements.instance.terminer(_appIdInstalle!);
      if (mounted) setState(() => _installationLancee = false);
    }
  }

  void _aller(int i) {
    final session = SessionScope.of(context);
    if (i == 1) {
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const Jeux()), (r) => true);
    } else if (i == 2) {
      if (!session.connecte) {
        Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const Connexion()));
        return;
      }
      Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const MesApplis()), (r) => true);
    } else if (i == 3) {
      if (!session.connecte) {
        Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const Connexion()));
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
    final a = _app;
    final api = SessionScope.of(context).api;

    return Scaffold(
      extendBody: true,
      bottomNavigationBar: BarreNavigation(index: 0, onSelected: _aller),
      appBar: AppBar(),
      body: _erreur != null
          ? Center(child: Padding(padding: const EdgeInsets.all(24),
              child: Text(_erreur!, style: corps(13, couleur: Encre.echec))))
          : a == null
              ? const SqueletteFiche()
              : LayoutBuilder(builder: (context, contraintes) {
                  final large = contraintes.maxWidth >= 840;
                  final tablette = large && ((a['capturesTablette'] as List?)?.isNotEmpty ?? false);
                  final captures = ((tablette ? a['capturesTablette'] : a['captures']) as List?)
                          ?.cast<String>() ?? const <String>[];
                  final urlVideo = tablette
                      ? (a['videoUrlTablette'] as String? ?? a['videoUrl'] as String?)
                      : a['videoUrl'] as String?;

                  return Align(
                    alignment: Alignment.topCenter,
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 920),
                      child: SingleChildScrollView(
                        padding: EdgeInsets.fromLTRB(large ? 28 : 16, 0, large ? 28 : 16, 28),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          BandeauHorsLigne(onRetry: () => api.verifierConnexion()),
                          _entete(a, api, sombre, texte),
                          if (_telechargement) ...[
                            const SizedBox(height: 8),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(3),
                              child: LinearProgressIndicator(
                                value: _total == 0 ? null : _recus / _total,
                                minHeight: 3,
                                backgroundColor: Encre.trait,
                                color: Encre.bleu,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              _total == 0
                                  ? '$_recus octets reçus'
                                  : '${(_recus / 1048576).toStringAsFixed(1)} sur ${(_total / 1048576).toStringAsFixed(1)} Mo · $_pourcent %',
                              style: corps(10, couleur: Encre.gris),
                            ),
                          ],
                          if (captures.isNotEmpty) ...[
                            const SizedBox(height: 18),
                            _titreSection('Aperçus', texte),
                            const SizedBox(height: 8),
                            SizedBox(
                              height: tablette ? 205 : 330,
                              child: ListView.separated(
                                scrollDirection: Axis.horizontal,
                                itemCount: captures.length,
                                separatorBuilder: (_, __) => const SizedBox(width: 10),
                                itemBuilder: (context, i) {
                                  final url = captures[i];
                                  return GestureDetector(
                                    onTap: () => _ouvrirApercu(context, api, a['id'] as String, captures, i),
                                    child: Hero(
                                      tag: 'capture-${a['id']}-$i',
                                      child: ImageApi(
                                        api: api,
                                        chemin: url,
                                        width: tablette ? 274 : 186,
                                        height: tablette ? 205 : 330,
                                        rayon: 10,
                                        repli: Container(color: Encre.fond),
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
                          ],
                          if (urlVideo != null) ...[
                            const SizedBox(height: 18),
                            if (Reseau.enLigne.value)
                              ConstrainedBox(
                                constraints: const BoxConstraints(maxWidth: 640),
                                child: VideoInline(url: urlVideo),
                              )
                            else
                              Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: sombre ? Encre.papierSombre : Encre.fond,
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Row(children: [
                                  const Icon(Icons.cloud_off_rounded, size: 16),
                                  const SizedBox(width: 8),
                                  Expanded(
                                    child: Text('Vidéo de présentation disponible en ligne.',
                                        style: corps(11.5, couleur: Encre.gris)),
                                  ),
                                ]),
                              ),
                          ],
                          const SizedBox(height: 20),
                          _titreSection('Description', texte),
                          const SizedBox(height: 6),
                          _description(a, texte),
                          if ((a['tags'] as List?)?.isNotEmpty == true) ...[
                            const SizedBox(height: 10),
                            Wrap(spacing: 5, runSpacing: 5, children: [
                              for (final t in (a['tags'] as List).take(8))
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: sombre ? Encre.papierSombre : Encre.fond,
                                    border: Border.all(color: Encre.trait),
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text('#$t', style: corps(10, couleur: Encre.gris)),
                                ),
                            ]),
                          ],
                          const SizedBox(height: 20),
                          _titreSection('Versions', texte),
                          const SizedBox(height: 4),
                          if (_versions.isEmpty)
                            Text('Aucune version publiée.', style: corps(11.5, couleur: Encre.gris))
                          else
                            ..._versions.map((v) => Padding(
                                  padding: const EdgeInsets.symmetric(vertical: 4),
                                  child: Row(children: [
                                    Expanded(
                                      child: Text(v['versionNom'] as String? ?? '—',
                                          style: corps(12.5, poids: FontWeight.w500, couleur: texte)),
                                    ),
                                    Text(poids(v['tailleOctets'] as num?),
                                        style: corps(10.5, couleur: Encre.gris)),
                                  ]),
                                )),
                          const SizedBox(height: 14),
                          _infosTechniques(a, sombre, texte),
                          const SizedBox(height: 24),
                          Center(
                            child: ConstrainedBox(
                              constraints: const BoxConstraints(maxWidth: 760),
                              child: AvisApp(
                                api: api,
                                appId: a['id'] as String,
                                connecte: SessionScope.of(context).connecte,
                                onConnexion: () => Navigator.of(context).push(
                                    MaterialPageRoute(builder: (_) => const Connexion())),
                              ),
                            ),
                          ),
                          if ((a['similaires'] as List?)?.isNotEmpty == true) ... [
                            const SizedBox(height: 28),
                            const Divider(),
                            const SizedBox(height: 16),
                            _titreSection('Applications similaires', texte),
                            const SizedBox(height: 10),
                            SizedBox(
                              height: 126,
                              child: ListView.separated(
                                scrollDirection: Axis.horizontal,
                                itemCount: (a['similaires'] as List).length,
                                separatorBuilder: (_, __) => const SizedBox(width: 10),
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

  Widget _entete(Map<String, dynamic> a, Api api, bool sombre, Color texte) {
    return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
      LogoApp(
        api: api,
        nom: a['nom'] as String,
        url: a['iconeUrl'] as String?,
        taille: 64,
        rayon: 14,
      ),
      const SizedBox(width: 12),
      Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(a['nom'] as String, style: titre(22, couleur: texte)),
          const SizedBox(height: 2),
          Row(children: [
            Flexible(
              child: Text(
                '${(a['editeur'] as Map?)?['nomPublic'] ?? ''}',
                style: corps(11, couleur: Encre.bleu),
                overflow: TextOverflow.ellipsis,
              ),
            ),
            if ((a['editeur'] as Map?)?['verifie'] == true)
              const Padding(
                padding: EdgeInsets.only(left: 5),
                child: Icon(Icons.verified, size: 14, color: Encre.bleu),
              ),
          ]),
          const SizedBox(height: 4),
          Row(children: [
            CoeursNote(
              note: (a['note'] as num?)?.toDouble() ?? 0,
              nombre: (a['nombreAvis'] as num?)?.toInt() ?? 0,
              taille: 12,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                '${a['versionNom']} · ${poids(a['tailleOctets'] as num?)} · ${a['installations']} installations',
                style: corps(10.5, couleur: Encre.gris),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ]),
        ]),
      ),
      const SizedBox(width: 6),
      Column(mainAxisSize: MainAxisSize.min, children: [
        IconButton(
          tooltip: _favori ? 'Retirer des favoris' : 'Ajouter aux favoris',
          visualDensity: VisualDensity.compact,
          constraints: const BoxConstraints(minWidth: 38, minHeight: 38),
          padding: EdgeInsets.zero,
          iconSize: 20,
          color: _favori ? const Color(0xFFB83A3A) : texte,
          icon: TweenAnimationBuilder<double>(
            key: ValueKey(_favori),
            tween: Tween(begin: .78, end: 1),
            duration: Mouvement.celebration,
            curve: Curves.easeOutBack,
            builder: (_, echelle, enfant) =>
                Transform.scale(scale: echelle, child: enfant),
            child: Icon(_favori ? Icons.favorite : Icons.favorite_border),
          ),
          onPressed: !Reseau.enLigne.value
              ? null
              : () {
                  if (!SessionScope.of(context).connecte) {
                    Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => const Connexion()));
                    return;
                  }
                  HapticFeedback.lightImpact();
                  _basculerFavori();
                },
        ),
        const SizedBox(height: 4),
        _boutonInstaller(),
      ]),
    ]);
  }

  Widget _boutonInstaller() {
    final actif = _versions.isNotEmpty && Reseau.enLigne.value && !_telechargement && !_installee;
    final fond = _installee
        ? Encre.ok
        : _telechargement
            ? Encre.bleu
            : actif
                ? Encre.bleu
                : Encre.trait;
    final icone = _installee ? Icons.check_rounded : Icons.download_rounded;
    return Tooltip(
      message: _installee
          ? 'Installée'
          : _telechargement
              ? 'Téléchargement $_pourcent %'
              : 'Installer',
      child: SizedBox(
        width: 48,
        height: 48,
        child: Material(
          color: fond,
          shape: const CircleBorder(),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: actif ? _proposerInstallation : null,
            child: Center(
              child: AnimatedSwitcher(
                duration: Mouvement.standard,
                switchInCurve: Curves.easeOutBack,
                switchOutCurve: Curves.easeIn,
                child: _telechargement
                    ? SizedBox(
                        key: const ValueKey('progression'),
                        width: 34,
                        height: 34,
                        child: Stack(alignment: Alignment.center, children: [
                          CircularProgressIndicator(
                            value: _total == 0 ? null : _recus / _total,
                            strokeWidth: 3,
                            backgroundColor: Colors.white.withValues(alpha: .25),
                            color: Colors.white,
                          ),
                          Text('$_pourcent',
                              style: corps(9, poids: FontWeight.w600, couleur: Colors.white)),
                        ]),
                      )
                    : Icon(icone,
                        key: ValueKey(_installee ? 'installee' : 'installer'),
                        size: 22,
                        color: actif || _installee ? Colors.white : Encre.gris),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _description(Map<String, dynamic> a, Color texte) {
    final longue = (a['descriptionLongue'] as String? ?? '').trim();
    final texteComplet = longue.isNotEmpty ? longue : (a['resume'] as String? ?? '').trim();
    if (texteComplet.isEmpty) {
      return Text('Aucune description fournie pour cette application.',
          style: corps(12, couleur: Encre.gris));
    }
    final doitReplier = texteComplet.length > 160;
    return ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 760),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        AnimatedSize(
          duration: Mouvement.standard,
          curve: Curves.easeOutCubic,
          alignment: Alignment.topLeft,
          child: Text(
            texteComplet,
            maxLines: doitReplier && !_descriptionOuverte ? 3 : null,
            overflow: doitReplier && !_descriptionOuverte
                ? TextOverflow.ellipsis
                : TextOverflow.visible,
            style: corps(13.5, couleur: Encre.encre2, h: 1.5),
          ),
        ),
        if (doitReplier)
          TextButton(
            onPressed: () => setState(() => _descriptionOuverte = !_descriptionOuverte),
            style: TextButton.styleFrom(
              padding: EdgeInsets.zero,
              minimumSize: const Size(0, 30),
              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              foregroundColor: Encre.bleu,
            ),
            child: Text(_descriptionOuverte ? 'Voir moins' : 'Voir plus',
                style: corps(11.5, poids: FontWeight.w600, couleur: Encre.bleu)),
          ),
      ]),
    );
  }

  Widget _titreSection(String texte, Color couleur) =>
      Text(texte, style: titre(14.5, poids: FontWeight.w600, couleur: couleur));

  Widget _infosTechniques(Map<String, dynamic> a, bool sombre, Color texte) {
    final lignes = <Widget>[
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
    ];
    final visibles = _infosOuvertes ? lignes : lignes.take(3).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Text('Informations techniques',
            style: corps(11.5, poids: FontWeight.w600, couleur: Encre.gris)),
        const Spacer(),
        TextButton(
          onPressed: () => setState(() => _infosOuvertes = !_infosOuvertes),
          style: TextButton.styleFrom(
            padding: EdgeInsets.zero,
            minimumSize: const Size(0, 28),
            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
            foregroundColor: Encre.bleu,
          ),
          child: Text(_infosOuvertes ? 'Voir moins' : 'Voir plus',
              style: corps(10.5, poids: FontWeight.w600, couleur: Encre.bleu)),
        ),
      ]),
      ...visibles,
    ]);
  }

  void _ouvrirApercu(BuildContext context, Api api, String appId, List<String> urls, int depart) {
    showDialog<void>(
      context: context,
      barrierColor: Colors.black.withValues(alpha: .92),
      builder: (_) => _ApercuPleinEcran(
        api: api, urls: urls, depart: depart, appId: appId,
      ),
    );
  }

  Widget _ligneWidget(String libelle, Widget valeur) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(width: 108, child: Text(libelle, style: corps(10, couleur: Encre.gris))),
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
        padding: const EdgeInsets.symmetric(vertical: 3),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(width: 108, child: Text(libelle, style: corps(10, couleur: Encre.gris))),
          Expanded(
            child: Text(valeur, textAlign: TextAlign.right,
                style: corps(10.5, couleur: Encre.encre2)),
          ),
        ]),
      );
}


class _ApercuPleinEcran extends StatefulWidget {
  const _ApercuPleinEcran({
    required this.api, required this.urls, required this.depart, required this.appId,
  });
  final Api api;
  final List<String> urls;
  final int depart;
  final String appId;

  @override
  State<_ApercuPleinEcran> createState() => _ApercuPleinEcranState();
}

class _ApercuPleinEcranState extends State<_ApercuPleinEcran> {
  late final PageController _pages = PageController(initialPage: widget.depart);
  late int _index = widget.depart;
  double _glissement = 0;

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final taille = MediaQuery.sizeOf(context);
    final opacite = (1 - _glissement / 420).clamp(.35, 1.0);
    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: EdgeInsets.zero,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onVerticalDragUpdate: (d) =>
            setState(() => _glissement = (_glissement + d.delta.dy).clamp(0, 420)),
        onVerticalDragEnd: (d) {
          if (_glissement > 110 || (d.primaryVelocity ?? 0) > 700) {
            Navigator.of(context).pop();
          } else {
            setState(() => _glissement = 0);
          }
        },
        child: Transform.translate(
          offset: Offset(0, _glissement),
          child: Opacity(
            opacity: opacite.toDouble(),
            child: SizedBox(
              width: taille.width,
              height: taille.height,
              child: Stack(children: [
                PageView.builder(
                  controller: _pages,
                  itemCount: widget.urls.length,
                  onPageChanged: (i) => setState(() => _index = i),
                  itemBuilder: (_, i) => Center(
                    child: InteractiveViewer(
                      minScale: 1,
                      maxScale: 4,
                      child: Hero(
                        tag: 'capture-${widget.appId}-$i',
                        child: ImageApi(
                          api: widget.api,
                          chemin: widget.urls[i],
                          width: taille.width - 16,
                          height: taille.height - 120,
                          fit: BoxFit.contain,
                          repli: Container(color: Encre.fond),
                        ),
                      ),
                    ),
                  ),
                ),
                Positioned(
                  top: 0,
                  right: 0,
                  child: SafeArea(
                    child: IconButton(
                      tooltip: 'Fermer',
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.close, color: Colors.white),
                    ),
                  ),
                ),
                if (widget.urls.length > 1)
                  Positioned(
                    left: 0, right: 0, bottom: 18,
                    child: Center(
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                        decoration: BoxDecoration(
                          color: Colors.black.withValues(alpha: .55),
                          borderRadius: BorderRadius.circular(99),
                        ),
                        child: Text('${_index + 1} / ${widget.urls.length}',
                            style: const TextStyle(color: Colors.white, fontSize: 11.5)),
                      ),
                    ),
                  ),
              ]),
            ),
          ),
        ),
      ),
    );
  }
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
                  color: sombre ? Encre.azur : Encre.bleu),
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
