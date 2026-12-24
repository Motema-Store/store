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
import '../cache_local.dart';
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

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _charger();
    });
  }

  Future<void> _charger() async {
    try {
      final session = SessionScope.of(context);
      final s = await session.api.accueil();
      await CacheLocal.accueil(s);
      if (mounted) setState(() { _donnees = s; _erreur = null; });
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
                        .map((s) => _section(context, s)),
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
            icon: const Icon(Icons.notifications_none_rounded, size: 23),
            onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const Notifications())),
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

  // ------------------------------------------------------------------ sections
  Widget _section(BuildContext context, Map<String, dynamic> s) {
    final elements = (s['elements'] as List).cast<Map<String, dynamic>>();
    final type = s['type'] as String? ?? '';
    switch (type) {
      case 'CATEGORIES':
        return _BlocCategories(categories: elements);
      case 'CLASSEMENT':
        return _SectionClassement(titre: s['titre'] as String? ?? '', elements: elements);
      default:
        return _SectionGrille(
          titre: s['titre'] as String? ?? '',
          elements: elements,
          sponsorise: type == 'SPONSORISE',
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
  });

  final String titre;
  final List<Map<String, dynamic>> elements;
  final bool sponsorise;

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
          child: _CarrouselApps(elements: elements, sponsorise: sponsorise),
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

  List<Map<String, dynamic>> get _tries {
    final liste = [...widget.elements];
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
          ]),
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
  const _CarrouselApps({required this.elements, this.avecRang = false, this.sponsorise = false});
  final List<Map<String, dynamic>> elements;
  final bool avecRang;
  final bool sponsorise;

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
