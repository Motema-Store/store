import 'package:flutter/material.dart';
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/marque.dart';
import '../widgets/image_api.dart';
import '../widgets/carrousel_promos.dart';
import '../widgets/barre_navigation.dart';
import '../widgets/bandeau_hors_ligne.dart';
import '../cache_local.dart';
import '../reseau.dart';
import 'jeux.dart';
import 'recherche.dart';
import 'connexion.dart';
import 'fiche.dart';
import 'profil.dart';
import 'mes_applis.dart';
import 'notifications.dart';
import '../widgets/squelette.dart';

class Accueil extends StatefulWidget {
  const Accueil({super.key});
  @override
  State<Accueil> createState() => _AccueilState();
}

class _AccueilState extends State<Accueil> {
  List<Map<String, dynamic>>? _sections;
  List<Map<String, dynamic>> _promotions = [];
  List<Map<String, dynamic>> _recommandes = [];
  String _raisonRecommandation = 'D’après vos favoris';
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
      final session = SessionScope.of(context);
      final s = await session.api.accueil();
      await CacheLocal.accueil(s);
      setState(() {
        _sections = (s['sections'] as List).cast<Map<String, dynamic>>();
        _promotions = ((s['promotions'] as List?) ?? const []).cast<Map<String, dynamic>>();
        _erreur = null;
      });
      if (session.connecte) _chargerRecommandations(session.api);
    } on ApiException catch (e) {
      final cache = await CacheLocal.lireAccueil();
      if (cache != null) {
        setState(() {
          _sections = (cache['sections'] as List).cast<Map<String, dynamic>>();
          _promotions = ((cache['promotions'] as List?) ?? const []).cast<Map<String, dynamic>>();
          _erreur = null;
        });
      } else {
        setState(() => _erreur = e.code == 'HORS_LIGNE'
            ? 'Catalogue indisponible hors ligne. Reconnectez-vous pour le charger.'
            : 'Catalogue indisponible : ${e.message}');
      }
    } catch (_) {
      final cache = await CacheLocal.lireAccueil();
      if (cache != null) {
        setState(() {
          _sections = (cache['sections'] as List).cast<Map<String, dynamic>>();
          _promotions = ((cache['promotions'] as List?) ?? const []).cast<Map<String, dynamic>>();
          _erreur = null;
        });
      } else {
        setState(() => _erreur =
            'Catalogue indisponible. Vérifiez votre connexion, puis réessayez.');
      }
    }
  }

  Future<void> _chargerRecommandations(Api api) async {
    try {
      final favoris = await api.favoris();
      if (favoris.isEmpty) return;
      final tags = (favoris.first['tags'] as List?) ?? const [];
      final rubrique = favoris.first['rubrique'] as String?;
      final apps = tags.isNotEmpty
          ? await api.rechercher(tags.first as String)
          : (rubrique == null ? <Map<String, dynamic>>[] : await api.applications(rubrique: rubrique));
      if (apps.isEmpty) return;
      final ids = favoris.map((f) => f['id']).toSet();
      final liste = apps.where((a) => !ids.contains(a['id'])).take(6).toList();
      final reference = favoris.first['nom'] as String? ?? 'vos favoris';
      final raison = tags.isNotEmpty
          ? 'Parce que « $reference » parle de #${tags.first}'
          : 'Parce que vous avez ajouté « $reference » aux favoris';
      if (mounted) {
        setState(() {
          _recommandes = liste;
          _raisonRecommandation = raison;
        });
      }
    } catch (_) {
      // Les recommandations sont un confort : jamais bloquantes.
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final session = SessionScope.of(context);
    final nom = (session.utilisateur?['nom'] as String?)?.split(' ').first;
    final heure = DateTime.now().hour;
    final moment = heure < 12 ? 'Bonjour' : (heure < 18 ? 'Bon après-midi' : 'Bonsoir');

    void connexion() {
      Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const Connexion()));
    }

    void aller(int i) {
      if (i == 2 || i == 3) {
        if (!session.connecte) { connexion(); return; }
      }
      if (i == 3 && !Reseau.enLigne.value) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Le profil nécessite une connexion.'),
        ));
        return;
      }
      if (i == 1) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Jeux()));
      } else if (i == 2) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => const MesApplis()));
      } else if (i == 3) {
        Navigator.of(context).push(MaterialPageRoute(builder: (_) => const Profil()));
      }
    }

    return LayoutBuilder(builder: (context, contraintes) {
      // Les rangées occupent toute la largeur utile : sur grand écran, les
      // cartes s'élargissent au lieu de laisser un vide à droite.
      final largeurUtile =
          (contraintes.maxWidth > 1200 ? 1200.0 : contraintes.maxWidth) - 48;

      final entete = Padding(
        padding: const EdgeInsets.only(right: 24),
        child: Row(
          children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(moment.toUpperCase(), style: etichete.copyWith(color: Encre.gris)),
                const SizedBox(height: 4),
                Text(nom == null ? moment : '$moment, $nom',
                    style: titre(26, couleur: texte)),
              ]),
            ),
            if (session.connecte)
              IconButton(
                tooltip: 'Notifications',
                icon: const Icon(Icons.notifications_none, size: 22),
                onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const Notifications())),
              )
            else
              TextButton(
                onPressed: connexion,
                child: Text('Se connecter',
                    style: corps(12, poids: FontWeight.w500, couleur: texte)),
              ),
            const SizedBox(width: 4),
            const Marque('motema', taille: 34, rayon: 17),
          ],
        ),
      );

      final recherche = Padding(
        padding: const EdgeInsets.only(right: 24),
        child: GestureDetector(
          onTap: () {
            if (!Reseau.enLigne.value) {
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                content: Text('La recherche nécessite une connexion.'),
              ));
              return;
            }
            Navigator.of(context)
                .push(MaterialPageRoute(builder: (_) => const Recherche()));
          },
          child: Container(
            height: 38,
            padding: const EdgeInsets.symmetric(horizontal: 10),
            decoration: BoxDecoration(
              color: sombre ? Encre.papierSombre : Colors.white,
              border: Border.all(color: Encre.trait),
              borderRadius: BorderRadius.circular(19),
              boxShadow: sombre ? null : Encre.ombreDouce,
            ),
            child: Row(children: [
              const Icon(Icons.search, size: 16, color: Encre.gris),
              const SizedBox(width: 8),
              Expanded(
                child: Text('Rechercher une application, un jeu',
                    maxLines: 1, overflow: TextOverflow.ellipsis,
                    style: corps(12.5, couleur: Encre.gris)),
              ),
            ]),
          ),
        ),
      );

      final liste = RefreshIndicator(
        onRefresh: _charger,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 0, 0, 24),
          children: [
            if (_promotions.isNotEmpty) ...[
              CarrouselPromos(api: session.api, promotions: _promotions.take(5).toList()),
              const SizedBox(height: 12),
            ],
            if (_erreur != null)
              Padding(
                padding: const EdgeInsets.only(top: 40, right: 24),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(_erreur!, style: corps(12.5, couleur: Encre.echec)),
                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: () => _charger(),
                    style: TextButton.styleFrom(padding: EdgeInsets.zero),
                    child: Text('Réessayer', style: corps(12.5, poids: FontWeight.w500)),
                  ),
                ]),
              )
            else if (_sections == null)
              const Padding(
                padding: EdgeInsets.only(top: 16),
                child: SqueletteListe(lignes: 6, padding: EdgeInsets.symmetric(horizontal: 24)),
              )
            else ...[
              if (_recommandes.isNotEmpty) ...[
                Padding(
                  padding: const EdgeInsets.only(top: 14, bottom: 6, right: 24),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text('Recommandé pour vous', style: titre(20, couleur: texte)),
                      Flexible(
                        child: Text(_raisonRecommandation,
                            maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.right,
                            style: corps(11, couleur: Encre.gris)),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.only(right: 24),
                  child: SizedBox(
                    height: 132,
                    child: _Rangee(
                      nombre: _recommandes.length,
                      largeurUtile: largeurUtile,
                      constructeur: (i, largeur) =>
                          _Carte(app: _recommandes[i], largeur: largeur),
                    ),
                  ),
                ),
              ],
              ..._sections!.asMap().entries.expand((entree) {
                final i = entree.key;
                final section = entree.value;
                final reste = _promotions.skip(5).toList();
                final debut = i * 2;
                final paquet = debut < reste.length ? reste.sublist(debut, (debut + 2).clamp(0, reste.length)) : <Map<String, dynamic>>[];
                return [
                    if (i > 0 && i % 2 == 0 && paquet.isNotEmpty) ...[
                      const SizedBox(height: 8),
                      CarrouselPromos(
                        api: session.api, promotions: paquet, titre: 'Sponsorisé · À découvrir',
                      ),
                      const SizedBox(height: 8),
                    ],
                    Padding(
                      padding: const EdgeInsets.only(top: 14, bottom: 6, right: 24),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text(section['titre'] as String, style: titre(20, couleur: texte)),
                          if (section['explication'] != null)
                            Text(section['explication'] as String,
                                style: corps(11, couleur: Encre.gris)),
                        ],
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(right: 24),
                      child: SizedBox(
                        height: 132,
                        child: _Rangee(
                          nombre: (section['elements'] as List).length +
                              (section['publicite'] != null ? 1 : 0),
                          largeurUtile: largeurUtile,
                          constructeur: (i, largeur) {
                            final elements = section['elements'] as List;
                            if (i < elements.length) {
                              return _Carte(
                                  app: elements[i] as Map<String, dynamic>, largeur: largeur);
                            }
                            return _CartePub(
                              app: section['publicite'] as Map<String, dynamic>,
                              largeur: largeur,
                            );
                          },
                        ),
                      ),
                    ),
                  ];
                }),
            ],
          ],
        ),
      );

      final contenu = Column(children: [
        entete,
        const SizedBox(height: 12),
        recherche,
        BandeauHorsLigne(onRetry: () => session.api.verifierConnexion()),
        const SizedBox(height: 10),
        Expanded(child: liste),
      ]);

      final centre = Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 1200),
          child: contenu,
        ),
      );

      return Scaffold(
        extendBody: true,
        bottomNavigationBar: BarreNavigation(index: 0, onSelected: aller),
        body: SafeArea(child: centre),
      );
    });
  }
}

/// Rangée de cartes : si tout tient, les cartes s'élargissent pour occuper la
/// largeur ; sinon la rangée défile horizontalement.
class _Rangee extends StatelessWidget {
  const _Rangee({
    required this.nombre,
    required this.largeurUtile,
    required this.constructeur,
  });

  final int nombre;
  final double largeurUtile;
  final Widget Function(int index, double largeur) constructeur;

  @override
  Widget build(BuildContext context) {
    const ecart = 14.0;
    if (nombre == 0) return const SizedBox.shrink();
    final colonnes = ((largeurUtile + ecart) / (132 + ecart)).floor().clamp(1, 8);
    if (nombre <= colonnes) {
      final largeur =
          ((largeurUtile - ecart * (nombre - 1)) / nombre).clamp(110.0, 172.0);
      return Row(
        children: [
          for (var i = 0; i < nombre; i++)
            Padding(
              padding: EdgeInsets.only(left: i == 0 ? 0 : ecart),
              child: SizedBox(width: largeur, child: constructeur(i, largeur)),
            ),
        ],
      );
    }
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (var i = 0; i < nombre; i++)
            Padding(
              padding: EdgeInsets.only(left: i == 0 ? 0 : ecart),
              child: SizedBox(width: 146, child: constructeur(i, 146)),
            ),
        ],
      ),
    );
  }
}

class _CartePub extends StatelessWidget {
  const _CartePub({required this.app, this.largeur = 124});
  final Map<String, dynamic> app;
  final double largeur;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return GestureDetector(
      onTap: () => Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => Fiche(slug: app['slug'] as String),
      )),
      child: SizedBox(
        width: largeur,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(
            width: largeur,
            height: 112,
            child: Stack(fit: StackFit.expand, children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: ImageApi(
                  api: SessionScope.of(context).api,
                  chemin: (app['banniereUrl'] as String?) ?? (app['iconeUrl'] as String?),
                  fit: BoxFit.cover,
                  repli: ColoredBox(color: Encre.nuit),
                ),
              ),
              Positioned(
                left: 6, top: 6,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: const Color(0xCC0A1220),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Text('SPONSORISÉ',
                      style: TextStyle(fontFamily: 'Archivo', fontSize: 8,
                          fontWeight: FontWeight.w600, color: Colors.white, letterSpacing: .4)),
                ),
              ),
            ]),
          ),
          const SizedBox(height: 6),
          Text(app['nom'] as String? ?? '',
              maxLines: 1, overflow: TextOverflow.ellipsis,
              style: corps(11.5, poids: FontWeight.w600, couleur: texte)),
          Text((app['editeur'] as Map?)?['nomPublic'] as String? ?? '',
              maxLines: 1, overflow: TextOverflow.ellipsis,
              style: corps(10, couleur: Encre.gris)),
        ]),
      ),
    );
  }
}

class _Carte extends StatefulWidget {
  const _Carte({required this.app, this.largeur = 124});
  final Map<String, dynamic> app;
  final double largeur;

  @override
  State<_Carte> createState() => _CarteState();
}

class _CarteState extends State<_Carte> {
  bool _presse = false;

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final app = widget.app;
    return AnimatedScale(
      scale: _presse ? .97 : 1,
      duration: Mouvement.rapide,
      curve: Curves.easeOutCubic,
      child: GestureDetector(
        onTapDown: (_) => setState(() => _presse = true),
        onTapUp: (_) => setState(() => _presse = false),
        onTapCancel: () => setState(() => _presse = false),
        onTap: () => Navigator.of(context).push(MaterialPageRoute(
          builder: (_) => Fiche(slug: app['slug'] as String),
        )),
        child: SizedBox(
          width: widget.largeur,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            LogoApp(
              api: SessionScope.of(context).api,
              nom: app['nom'] as String,
              url: app['iconeUrl'] as String?,
              taille: 72,
              rayon: 16,
            ),
            const SizedBox(height: 8),
            Row(mainAxisSize: MainAxisSize.min, children: [
              Flexible(
                child: Text(app['nom'] as String,
                    maxLines: 1, overflow: TextOverflow.ellipsis,
                    style: corps(12, poids: FontWeight.w500,
                        couleur: sombre ? Encre.texteSombre : Encre.nuit)),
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
              Flexible(
                child: Text(
                    (app['categorie'] as Map?)?['libelle'] as String? ?? '',
                    maxLines: 1, overflow: TextOverflow.ellipsis,
                    style: corps(10.5, couleur: Encre.gris)),
              ),
            ]),
          ]),
        ),
      ),
    );
  }
}
