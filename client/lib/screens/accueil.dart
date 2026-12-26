import 'package:flutter/material.dart';

import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/barre_navigation.dart';
import '../widgets/bandeau_hors_ligne.dart';
import '../widgets/carrousel_promos.dart';
import '../widgets/marque.dart';
import '../widgets/squelette.dart';
import '../widgets/app_case.dart';
import '../widgets/image_api.dart';
import 'fiche.dart';
import '../cache_local.dart';
import '../registre_installations.dart';
import '../ota.dart';
import '../navigation.dart';
import 'categories.dart';
import 'connexion.dart';
import 'notifications.dart';
import 'profil.dart';
import 'section_liste.dart';

/// Page d'accueil : vitrine éditorialisée, organisée en sections autonomes.
class Accueil extends StatefulWidget {
  const Accueil({super.key});
  @override
  State<Accueil> createState() => _AccueilState();
}

class _AccueilState extends State<Accueil> {
  Map<String, dynamic>? _donnees;
  String? _erreur;
  int _nonLues = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _charger();
    });
    PaquetsInstalles.instance.rafraichir();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) Ota.verifier(context);
    });
  }

  Future<void> _charger() async {
    try {
      final session = SessionScope.of(context);
      final s = await session.api.accueil();
      await CacheLocal.accueil(s);
      if (mounted) setState(() { _donnees = s; _erreur = null; });
      if (session.connecte) {
        try {
          final notifications = await session.api.notifications();
          if (mounted) {
            setState(() => _nonLues = notifications.where((n) => n['lu'] == false).length);
          }
        } catch (_) {}
      }
    } on ApiException catch (e) {
      final cache = await CacheLocal.lireAccueil();
      if (!mounted) return;
      if (cache != null) {
        setState(() { _donnees = cache; _erreur = null; });
      } else {
        setState(() => _erreur = e.code == 'HORS_LIGNE'
            ? 'Catalogue indisponible hors ligne. Reconnectez-vous pour le charger.'
            : 'Catalogue indisponible : ${e.message}');
      }
    } catch (_) {
      final cache = await CacheLocal.lireAccueil();
      if (!mounted) return;
      if (cache != null) {
        setState(() { _donnees = cache; _erreur = null; });
      } else {
        setState(() => _erreur =
            'Catalogue indisponible. Vérifiez votre connexion, puis réessayez.');
      }
    }
  }

  List<Map<String, dynamic>> get _sections =>
      ((_donnees?['sections'] as List?) ?? const []).cast<Map<String, dynamic>>();

  Map<String, dynamic>? _sectionDeType(String type) {
    for (final s in _sections) {
      if (s['type'] == type) return s;
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    final session = SessionScope.of(context);
    final promotions =
        ((_donnees?['promotions'] as List?) ?? const []).cast<Map<String, dynamic>>();
    final categories =
        ((_donnees?['categories'] as List?) ?? const []).cast<Map<String, dynamic>>();
    final badgesParApp = _badgesParApp();

    return Scaffold(
      bottomNavigationBar: BarreNavigation(index: 1, onSelected: (i) => allerOnglet(context, i)),
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1200),
            child: RefreshIndicator(
              onRefresh: _charger,
              child: ListView(
                padding: EdgeInsets.zero,
                children: [
                  _entete(context, session),
                  const SizedBox(height: 6),
                  _chips(context, categories),
                  BandeauHorsLigne(onRetry: () => session.api.verifierConnexion()),
                  if (promotions.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Padding(
                      padding: const EdgeInsets.only(left: 24),
                      child: CarrouselPromos(
                          api: session.api,
                          titre: 'Sélection du moment',
                          promotions: promotions.take(5).toList()),
                    ),
                  ],
                  if (_erreur != null)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(24, 32, 24, 0),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(_erreur!, style: corps(12.5, couleur: Encre.echec)),
                        const SizedBox(height: 8),
                        TextButton(
                          onPressed: _charger,
                          style: TextButton.styleFrom(padding: EdgeInsets.zero),
                          child: Text('Réessayer', style: corps(12.5, poids: FontWeight.w500)),
                        ),
                      ]),
                    )
                  else if (_donnees == null)
                    const Padding(
                      padding: EdgeInsets.only(top: 16),
                      child: SqueletteListe(lignes: 6, padding: EdgeInsets.symmetric(horizontal: 24)),
                    )
                  else
                    ..._sections
                        .where((s) =>
                            ((s['elements'] as List?)?.isNotEmpty ?? false) &&
                            s['type'] != 'SPONSORISE')
                        .map((s) => _section(context, s, badgesParApp)),
                  const SizedBox(height: 28),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  // ------------------------------------------------------------------ en-tête
  Widget _entete(BuildContext context, dynamic session) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final connecte = session.connecte as bool;
    final nom = (session.utilisateur?['nom'] as String?) ?? '';
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 8, 16, 0),
      child: Row(
        children: [
          const Marque('motema', taille: 30, rayon: 15),
          const SizedBox(width: 8),
          Text('Motema Store', style: titre(17, couleur: texte, poids: FontWeight.w600)),
          const Spacer(),
          IconButton(
            tooltip: 'Notifications',
            icon: Stack(clipBehavior: Clip.none, children: [
              const Icon(Icons.notifications_none_rounded, size: 23),
              if (_nonLues > 0)
                Positioned(
                  right: -3, top: -2,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    constraints: const BoxConstraints(minWidth: 15, minHeight: 15),
                    decoration: BoxDecoration(
                      color: const Color(0xFFE5484D),
                      borderRadius: BorderRadius.circular(9),
                      border: Border.all(
                          color: sombre ? const Color(0xFF0C1424) : Colors.white, width: 1.5),
                    ),
                    alignment: Alignment.center,
                    child: Text(_nonLues > 9 ? '9+' : '$_nonLues',
                        style: const TextStyle(
                            fontFamily: 'Archivo', fontSize: 8.5,
                            fontWeight: FontWeight.w700, color: Colors.white, height: 1)),
                  ),
                ),
            ]),
            onPressed: () async {
              await Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const Notifications()));
              if (mounted) _charger();
            },
          ),
          InkWell(
            customBorder: const CircleBorder(),
            onTap: () {
              if (!connecte) {
                Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const Connexion()));
              } else {
                Navigator.of(context)
                    .push(MaterialPageRoute(builder: (_) => const Profil()));
              }
            },
            child: CircleAvatar(
              radius: 16,
              backgroundColor: sombre ? const Color(0xFF1B2940) : const Color(0xFFE3EAF7),
              child: connecte && nom.isNotEmpty
                  ? Text(nom.characters.first.toUpperCase(),
                      style: corps(13, poids: FontWeight.w600, couleur: texte))
                  : Icon(Icons.person_outline_rounded, size: 19, color: texte),
            ),
          ),
        ],
      ),
    );
  }

  // ------------------------------------------------------------------ chips
  Widget _chips(BuildContext context, List<Map<String, dynamic>> categories) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final fond = sombre ? const Color(0xFF1B2434) : const Color(0xFFF0F3F8);

    Widget chip(String libelle, IconData icone, VoidCallback onTap) => Padding(
          padding: const EdgeInsets.only(right: 8),
          child: Material(
            color: fond,
            borderRadius: BorderRadius.circular(22),
            child: InkWell(
              borderRadius: BorderRadius.circular(22),
              onTap: onTap,
              child: Container(
                height: 40,
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Icon(icone, size: 17, color: texte),
                  const SizedBox(width: 8),
                  Text(libelle, style: corps(12.5, poids: FontWeight.w500, couleur: texte)),
                ]),
              ),
            ),
          ),
        );

    final classement = _sectionDeType('CLASSEMENT');
    final nouveautes = _sectionDeType('NOUVEAU');

    return SizedBox(
      height: 46,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.only(left: 24, right: 16, top: 3, bottom: 3),
        children: [
          if (classement != null)
            chip('Meilleurs classements', Icons.emoji_events_outlined, () {
              Navigator.of(context).push(MaterialPageRoute(
                builder: (_) => SectionListe(
                  titre: 'Meilleurs classements',
                  elements: (classement['elements'] as List).cast<Map<String, dynamic>>(),
                  avecRang: true,
                ),
              ));
            }),
          chip('Catégories', Icons.category_outlined, () {
            Navigator.of(context).push(MaterialPageRoute(
                builder: (_) => CategoriesPage(categories: categories)));
          }),
          if (nouveautes != null)
            chip('Nouveautés', Icons.auto_awesome_outlined, () {
              Navigator.of(context).push(MaterialPageRoute(
                builder: (_) => SectionListe(
                  titre: 'Nouveautés',
                  elements: (nouveautes['elements'] as List).cast<Map<String, dynamic>>(),
                ),
              ));
            }),
        ],
      ),
    );
  }

  /// Badges dérivés des sections éditoriales en cours (événement, offre).
  Map<String, List<String>> _badgesParApp() {
    final map = <String, List<String>>{};
    for (final s in _sections) {
      final type = s['type'];
      final badge = type == 'EVENEMENT'
          ? 'Événement'
          : (type == 'OFFRE' ? 'Offre' : null);
      if (badge == null) continue;
      for (final e in (s['elements'] as List?) ?? const []) {
        final app = (e as Map?)?['application'] as Map?;
        final id = app?['id'] as String?;
        if (id == null) continue;
        final liste = map.putIfAbsent(id, () => <String>[]);
        if (!liste.contains(badge)) liste.add(badge);
      }
    }
    return map;
  }

  // ------------------------------------------------------------------ sections
  Widget _section(BuildContext context, Map<String, dynamic> s, Map<String, List<String>> badges) {
    final elements = (s['elements'] as List).cast<Map<String, dynamic>>();
    final type = s['type'] as String? ?? '';
    switch (type) {
      case 'CATEGORIES':
        return _BlocCategories(categories: elements);
      case 'CLASSEMENT':
        return _SectionClassement(titre: s['titre'] as String? ?? '', elements: elements);
      case 'EVENEMENT':
      case 'OFFRE':
        return _SectionBandeaux(
            titre: s['titre'] as String? ?? '', type: type, elements: elements);
      default:
        return _SectionGrille(
          titre: s['titre'] as String? ?? '',
          elements: elements,
          sponsorise: type == 'SPONSORISE',
          badges: badges,
        );
    }
  }
}

// -------------------------------------------------------------- section grille
class _SectionGrille extends StatelessWidget {
  const _SectionGrille({
    required this.titre,
    required this.elements,
    this.sponsorise = false,
    this.badges = const {},
  });

  final String titre;
  final List<Map<String, dynamic>> elements;
  final bool sponsorise;
  final Map<String, List<String>> badges;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _TeteSection(
          libelle: titre,
          badge: sponsorise ? 'Sponsorisé' : null,
          onVoirTout: () => Navigator.of(context).push(MaterialPageRoute(
            builder: (_) => SectionListe(titre: titre, elements: elements, sponsorise: sponsorise),
          )),
        ),
        Padding(
          padding: const EdgeInsets.only(left: 24),
          child: _CarrouselApps(elements: elements, sponsorise: sponsorise, badges: badges),
        ),
      ],
    );
  }
}

// ----------------------------------------------------------- section classement
class _SectionClassement extends StatefulWidget {
  const _SectionClassement({required this.titre, required this.elements});
  final String titre;
  final List<Map<String, dynamic>> elements;

  @override
  State<_SectionClassement> createState() => _SectionClassementState();
}

class _SectionClassementState extends State<_SectionClassement> {
  bool _nouveautes = false;
  String? _categorie;

  List<String> get _categories {
    final vues = <String>{};
    for (final e in widget.elements) {
      final l = (e['categorie'] as Map?)?['libelle'] as String?;
      if (l != null) vues.add(l);
    }
    final liste = vues.toList()..sort();
    return liste;
  }

  List<Map<String, dynamic>> get _tries {
    var liste = [...widget.elements];
    if (_categorie != null) {
      liste = liste.where((e) => (e['categorie'] as Map?)?['libelle'] == _categorie).toList();
    }
    if (_nouveautes) {
      liste.sort((a, b) => ((b['misAJourLe'] ?? '') as String)
          .compareTo((a['misAJourLe'] ?? '') as String));
    }
    return liste;
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _TeteSection(
          libelle: widget.titre,
          onVoirTout: () => Navigator.of(context).push(MaterialPageRoute(
            builder: (_) => SectionListe(
                titre: widget.titre, elements: widget.elements, avecRang: true),
          )),
        ),
        Padding(
          padding: const EdgeInsets.only(left: 24, bottom: 6),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.only(right: 24),
            child: Row(children: [
              _Filtre(
                libelle: 'Top gratuit',
                actif: !_nouveautes,
                onTap: () => setState(() => _nouveautes = false),
                texte: texte,
              ),
              const SizedBox(width: 8),
              _Filtre(
                libelle: 'Top nouveautés',
                actif: _nouveautes,
                onTap: () => setState(() => _nouveautes = true),
                texte: texte,
              ),
              const SizedBox(width: 16),
              _Filtre(
                libelle: 'Toutes catégories',
                actif: _categorie == null,
                onTap: () => setState(() => _categorie = null),
                texte: texte,
              ),
              for (final c in _categories) ...[
                const SizedBox(width: 8),
                _Filtre(
                  libelle: c,
                  actif: _categorie == c,
                  onTap: () => setState(() => _categorie = c),
                  texte: texte,
                ),
              ],
            ]),
          ),
        ),
        Padding(
          padding: const EdgeInsets.only(left: 24),
          child: _CarrouselApps(elements: _tries, avecRang: true),
        ),
      ],
    );
  }
}

class _Filtre extends StatelessWidget {
  const _Filtre({required this.libelle, required this.actif, required this.onTap, required this.texte});
  final String libelle;
  final bool actif;
  final VoidCallback onTap;
  final Color texte;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    return Material(
      color: actif
          ? (sombre ? const Color(0xFFEAF1FF) : Encre.nuit)
          : (sombre ? const Color(0xFF1B2434) : const Color(0xFFF0F3F8)),
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
          child: Text(libelle,
              style: corps(11.5,
                  poids: FontWeight.w500,
                  couleur: actif ? (sombre ? Encre.nuit : Colors.white) : texte)),
        ),
      ),
    );
  }
}

// ------------------------------------------------------------------ titre section
class _TeteSection extends StatelessWidget {
  const _TeteSection({required this.libelle, this.onVoirTout, this.badge});
  final String libelle;
  final VoidCallback? onVoirTout;
  final String? badge;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 18, 12, 8),
      child: Row(children: [
        Expanded(
          child: Text(libelle,
              maxLines: 1, overflow: TextOverflow.ellipsis, style: titre(20, couleur: texte)),
        ),
        if (badge != null) ...[
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: sombre ? const Color(0xFF1B2434) : const Color(0xFFF0F3F8),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(badge!, style: corps(10.5, couleur: Encre.gris, poids: FontWeight.w500)),
          ),
        ],
        if (onVoirTout != null)
          IconButton(
            tooltip: 'Tout voir',
            visualDensity: VisualDensity.compact,
            icon: const Icon(Icons.arrow_forward_rounded, size: 19),
            onPressed: onVoirTout,
          ),
      ]),
    );
  }
}

// -------------------------------------------------------- carrousel deux colonnes
class _CarrouselApps extends StatefulWidget {
  const _CarrouselApps({required this.elements, this.avecRang = false, this.sponsorise = false, this.badges = const {}});
  final List<Map<String, dynamic>> elements;
  final bool avecRang;
  final bool sponsorise;
  final Map<String, List<String>> badges;

  @override
  State<_CarrouselApps> createState() => _CarrouselAppsState();
}

class _CarrouselAppsState extends State<_CarrouselApps> {
  final PageController _controleur = PageController(viewportFraction: .96);

  @override
  void dispose() {
    _controleur.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, c) {
      final large = c.maxWidth >= 880;
      final colonnes = large ? 4 : 2;
      final lignes = large ? 2 : 3;
      final parPage = colonnes * lignes;
      final total = widget.elements.length;
      final pages = (total + parPage - 1) ~/ parPage;
      // Une section courte ne garde pas de rangées vides : la hauteur suit
      // le nombre réellement nécessaire.
      final rangeesUtiles = (total / colonnes).ceil();
      final lignesEffectives = rangeesUtiles < lignes ? rangeesUtiles : lignes;
      final hauteur = lignesEffectives * 86.0;

      return SizedBox(
        height: hauteur,
        child: PageView.builder(
          controller: _controleur,
          padEnds: false,
          physics: pages > 1
              ? const BouncingScrollPhysics()
              : const NeverScrollableScrollPhysics(),
          itemCount: pages,
          itemBuilder: (context, page) {
            final debut = page * parPage;
            return Padding(
              padding: const EdgeInsets.only(right: 10),
              child: Column(
                children: [
                  for (var l = 0; l < lignesEffectives; l++)
                    Expanded(
                      child: Row(
                        children: [
                          for (var k = 0; k < colonnes; k++)
                            Expanded(
                              child: Builder(builder: (_) {
                                final i = debut + l * colonnes + k;
                                if (i >= total) return const SizedBox.shrink();
                                final app = widget.elements[i];
                                return Padding(
                                  padding: EdgeInsets.only(right: k == colonnes - 1 ? 0 : 14),
                                  child: AppCase(
                                    app: app,
                                    rang: widget.avecRang
                                        ? ((app['rang'] ?? i + 1) as num?)?.toInt()
                                        : null,
                                    sponsorise: widget.sponsorise,
                                    badges: widget.badges[app['id']] ?? const [],
                                  ),
                                );
                              }),
                            ),
                        ],
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      );
    });
  }
}

// -------------------------------------------------------------- bloc catégories
class _BlocCategories extends StatelessWidget {
  const _BlocCategories({required this.categories});
  final List<Map<String, dynamic>> categories;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final visibles = categories.take(8).toList();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _TeteSection(
          libelle: "Catégories d'applications",
          onVoirTout: () => Navigator.of(context).push(MaterialPageRoute(
              builder: (_) => CategoriesPage(categories: categories))),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24),
          child: GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            itemCount: visibles.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisExtent: 66,
              crossAxisSpacing: 12,
              mainAxisSpacing: 10,
            ),
            itemBuilder: (context, i) =>
                CelluleCategorie(categorie: visibles[i], texte: texte),
          ),
        ),
      ],
    );
  }
}


// ------------------------------------------------------- bandeaux événements/offres
class _SectionBandeaux extends StatefulWidget {
  const _SectionBandeaux({required this.titre, required this.type, required this.elements});
  final String titre;
  final String type;
  final List<Map<String, dynamic>> elements;

  @override
  State<_SectionBandeaux> createState() => _SectionBandeauxState();
}

class _SectionBandeauxState extends State<_SectionBandeaux> {
  PageController _controleur = PageController(viewportFraction: .88);

  @override
  void dispose() {
    _controleur.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final large = MediaQuery.sizeOf(context).width >= 840;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        _TeteSection(libelle: widget.titre),
        Padding(
          padding: const EdgeInsets.only(left: 24),
          child: SizedBox(
            height: 250,
            child: LayoutBuilder(builder: (context, c) {
              final fraction = large ? .46 : .88;
              if ((_controleur.viewportFraction - fraction).abs() > .01) {
                final ancien = _controleur;
                _controleur = PageController(viewportFraction: fraction);
                WidgetsBinding.instance.addPostFrameCallback((_) => ancien.dispose());
              }
              return PageView.builder(
                controller: _controleur,
                padEnds: false,
                itemCount: widget.elements.length,
                itemBuilder: (context, i) => Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: _BandeauEditorial(element: widget.elements[i], type: widget.type),
                ),
              );
            }),
          ),
        ),
      ],
    );
  }
}

class _BandeauEditorial extends StatelessWidget {
  const _BandeauEditorial({required this.element, required this.type});
  final Map<String, dynamic> element;
  final String type;

  static String _date(dynamic iso) {
    final d = DateTime.tryParse(iso as String? ?? '')?.toLocal();
    if (d == null) return '';
    String p(int n) => n.toString().padLeft(2, '0');
    return '${p(d.day)}/${p(d.month)}/${d.year}';
  }

  @override
  Widget build(BuildContext context) {
    final api = SessionScope.of(context).api;
    final app = element['application'] as Map<String, dynamic>?;
    final media = element['mediaUrl'] as String?;
    final estOffre = type == 'OFFRE';
    final reduction = element['reduction'] as String?;
    final libelle = estOffre ? (reduction ?? 'Offre') : 'Événement';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(20),
            child: Stack(fit: StackFit.expand, children: [
              if (media != null && media.isNotEmpty)
                ImageApi(api: api, chemin: media, fit: BoxFit.cover,
                    repli: const ColoredBox(color: Color(0xFF17368F)))
              else
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft, end: Alignment.bottomRight,
                      colors: [Color(0xFF1B3F9E), Color(0xFF0A1220)],
                    ),
                  ),
                ),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter, end: Alignment.bottomCenter,
                    colors: [Colors.transparent, Color(0xCC000000)],
                    stops: [.45, 1],
                  ),
                ),
              ),
              Positioned(
                left: 16, right: 16, bottom: 14,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: const Color(0x33FFFFFF),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Text(libelle.toUpperCase(),
                        style: const TextStyle(
                            fontFamily: 'Archivo', fontSize: 10, fontWeight: FontWeight.w700,
                            color: Colors.white, letterSpacing: .6)),
                  ),
                  const SizedBox(height: 8),
                  Text(element['titre'] as String? ?? '',
                      maxLines: 1, overflow: TextOverflow.ellipsis,
                      style: titre(20, couleur: Colors.white, poids: FontWeight.w600)),
                  if (element['description'] != null) ...[
                    const SizedBox(height: 2),
                    Text(element['description'] as String,
                        maxLines: 2, overflow: TextOverflow.ellipsis,
                        style: corps(12, couleur: const Color(0xDDEAF1FF))),
                  ],
                  const SizedBox(height: 6),
                  Text('Expire le ${_date(element['finLe'])}',
                      style: corps(10.5, couleur: const Color(0xCCEAF1FF))),
                ]),
              ),
            ]),
          ),
        ),
        const SizedBox(height: 8),
        if (app != null)
          Row(children: [
            LogoApp(
              api: api,
              nom: app['nom'] as String? ?? '',
              url: app['iconeUrl'] as String?,
              taille: 44,
              rayon: 11,
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(app['nom'] as String? ?? '',
                    maxLines: 1, overflow: TextOverflow.ellipsis,
                    style: corps(12.5, poids: FontWeight.w600)),
                Text((app['editeur'] as Map?)?['nomPublic'] as String? ?? '',
                    maxLines: 1, overflow: TextOverflow.ellipsis,
                    style: corps(10.5, couleur: Encre.gris)),
              ]),
            ),
            const SizedBox(width: 8),
            FilledButton(
              style: FilledButton.styleFrom(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                minimumSize: const Size(0, 32),
                visualDensity: VisualDensity.compact,
              ),
              onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                  builder: (_) => Fiche(slug: app['slug'] as String))),
              child: Text('Consulter', style: corps(11.5, poids: FontWeight.w600)),
            ),
          ]),
      ],
    );
  }
}
