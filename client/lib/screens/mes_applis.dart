import 'package:flutter/material.dart';

import '../installation.dart';
import '../installation_model.dart';
import '../cache_local.dart';
import '../registre_installations.dart';
import '../telechargements.dart';
import '../reseau.dart';
import '../widgets/bandeau_hors_ligne.dart';
import '../main.dart';
import '../widgets/barre_navigation.dart';
import 'accueil.dart';
import 'jeux.dart';
import 'profil.dart';
import 'connexion.dart';
import '../theme.dart';
import '../widgets/image_api.dart';
import 'fiche.dart';
import '../widgets/squelette.dart';

class MesApplis extends StatefulWidget {
  const MesApplis({super.key});
  @override
  State<MesApplis> createState() => _MesApplisState();
}

class _MesApplisState extends State<MesApplis> {
  List<Map<String, dynamic>>? _store;
  List<AppInstallee>? _installees;
  List<Map<String, dynamic>>? _historique;
  bool _android = false;
  String? _erreur;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _charger();
    });
  }

  Future<void> _charger() async {
    final session = SessionScope.of(context);
    List<Map<String, dynamic>> store = const [];
    List<Map<String, dynamic>> histo = const [];
    try {
      store = await session.api.applications();
    } catch (_) {
      // Hors ligne : les applications du catalogue ne sont pas connues.
    }
    try {
      histo = await session.api.telechargements();
      await CacheLocal.telechargements(histo);
    } catch (_) {
      histo = await CacheLocal.lireTelechargements();
    }
    final toutes = await Installation.installed();
    final inscrites = await RegistreInstallations.paquets();
    final installees = toutes.where((i) => inscrites.contains(i.packageName)).toList();
    final dispo = await Installation.disponible();
    if (!mounted) return;
    setState(() {
      _store = store;
      _historique = histo;
      _installees = installees;
      _android = dispo;
      _erreur = null;
    });
  }

  List<Map<String, dynamic>> get _liees {
    final parPaquet = {
      for (final a in _store ?? const <Map<String, dynamic>>[])
        a['packageName'] as String?: a
    };
    final liste = <Map<String, dynamic>>[];
    for (final i in _installees ?? const <AppInstallee>[]) {
      final app = parPaquet[i.packageName];
      if (app != null) liste.add({'app': app, 'installee': i});
    }
    liste.sort((a, b) => (a['app']['nom'] as String).compareTo(b['app']['nom'] as String));
    return liste;
  }

  bool _maj(Map<String, dynamic> e) {
    final app = e['app'] as Map<String, dynamic>;
    final inst = e['installee'] as AppInstallee;
    return (app['versionCode'] as num? ?? 0) > inst.versionCode;
  }

  Future<void> _desinstaller(Map<String, dynamic> e) async {
    final app = e['app'] as Map<String, dynamic>;
    final nom = app['nom'] as String? ?? 'cette application';
    final confirme = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Désinstaller ?'),
        content: Text('$nom sera retirée de cet appareil.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Annuler')),
          FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Désinstaller')),
        ],
      ),
    );
    if (confirme != true) return;
    final paquet = (e['installee'] as AppInstallee).packageName;
    await Installation.uninstall(paquet);
    await RegistreInstallations.supprimer(paquet);
    await Future<void>.delayed(const Duration(seconds: 1));
    await _charger();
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
    final liees = _liees;
    final misesAJour = liees.where(_maj).toList();
    final installees = liees.where((e) => !_maj(e)).toList();

    return Scaffold(
      extendBody: true,
      bottomNavigationBar: BarreNavigation(index: 2, onSelected: _aller),
      appBar: AppBar(title: const Text('Mes applications')),
      body: Column(children: [
        BandeauHorsLigne(onRetry: () => SessionScope.of(context).api.verifierConnexion()),
        Expanded(child: _erreur != null
          ? Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                Text(_erreur!, style: corps(12.5, couleur: Encre.echec)),
                TextButton(onPressed: _charger, child: const Text('Réessayer')),
              ]),
            )
          : _store == null
              ? const SqueletteListe(lignes: 6)
              : RefreshIndicator(
                  onRefresh: _charger,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(24, 12, 24, 110),
                    children: [
                      AnimatedBuilder(
                        animation: Telechargements.instance,
                        builder: (context, _) {
                          final actifs = Telechargements.instance.actifs;
                          if (actifs.isEmpty) return const SizedBox.shrink();
                          return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            _Titre(texte: 'Téléchargements en cours', nombre: actifs.length),
                            for (final t in actifs) _carteTelechargement(t, texte, sombre),
                            const SizedBox(height: 12),
                          ]);
                        },
                      ),
                      if (!_android)
                        Container(
                          padding: const EdgeInsets.all(14),
                          margin: const EdgeInsets.only(bottom: 20),
                          decoration: BoxDecoration(
                            color: Encre.fond,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Row(children: [
                            const Icon(Icons.phone_android_rounded, size: 20),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                'La gestion des applications installées est disponible sur Android. '
                                'Sur le web, l’historique des téléchargements reste visible.',
                                style: corps(12, couleur: Encre.gris),
                              ),
                            ),
                          ]),
                        ),
                      if (misesAJour.isNotEmpty) ...[
                        _Titre(texte: 'Mises à jour', nombre: misesAJour.length),
                        for (final e in misesAJour) _carte(e, texte, sombre, maj: true),
                        const SizedBox(height: 16),
                      ],
                      _Titre(texte: 'Installées', nombre: installees.length),
                      if (installees.isEmpty)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          child: Text('Aucune application Motema installée pour l’instant.',
                              style: corps(12, couleur: Encre.gris)),
                        )
                      else
                        for (final e in installees) _carte(e, texte, sombre),
                      if (!Reseau.enLigne.value && (_installees ?? const []).isNotEmpty) ...[
                        const SizedBox(height: 24),
                        _Titre(texte: 'Sur cet appareil', nombre: _installees!.length),
                        for (final i in _installees!)
                          Container(
                            margin: const EdgeInsets.only(bottom: 8),
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: sombre ? Encre.papierSombre : Colors.white,
                              border: Border.all(color: Encre.trait),
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Row(children: [
                              const Icon(Icons.android_rounded, size: 22),
                              const SizedBox(width: 10),
                              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Text(i.label, style: corps(13, poids: FontWeight.w600, couleur: texte)),
                                Text('${i.packageName} · v${i.versionName}',
                                    style: corps(10.5, couleur: Encre.gris)),
                              ])),
                              IconButton(
                                tooltip: 'Ouvrir',
                                icon: const Icon(Icons.open_in_new_rounded, size: 19),
                                onPressed: () => Installation.open(i.packageName),
                              ),
                            ]),
                          ),
                      ],
                      const SizedBox(height: 24),
                      _Titre(texte: 'Téléchargements', nombre: _historique?.length ?? 0),
                      if ((_historique ?? const []).isEmpty)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          child: Text('Aucun téléchargement enregistré.',
                              style: corps(12, couleur: Encre.gris)),
                        )
                      else
                        for (final t in _historique!) _ligneHistorique(t, texte),
                    ],
                  ),
                ),
        ),
      ]),
    );
  }

  Widget _carteTelechargement(TelechargementActif t, Color texte, bool sombre) {
    return GestureDetector(
      onTap: () => Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => Fiche(slug: t.slug),
      )),
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: sombre ? Encre.papierSombre : Colors.white,
          border: Border.all(color: Encre.trait),
          boxShadow: sombre ? null : Encre.ombreDouce,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            const Icon(Icons.download_rounded, size: 18, color: Encre.bleu),
            const SizedBox(width: 8),
            Expanded(child: Text(t.nom, style: corps(13, poids: FontWeight.w600, couleur: texte))),
            Text('${t.pourcent} %', style: corps(11, couleur: Encre.gris)),
          ]),
          const SizedBox(height: 8),
          ClipRRect(
            borderRadius: BorderRadius.circular(3),
            child: LinearProgressIndicator(
              value: t.total == 0 ? null : t.recus / t.total,
              minHeight: 3,
              backgroundColor: Encre.trait,
              color: Encre.bleu,
            ),
          ),
          const SizedBox(height: 4),
          Text(t.statut, style: corps(10, couleur: Encre.gris)),
        ]),
      ),
    );
  }

  Widget _carte(Map<String, dynamic> e, Color texte, bool sombre, {bool maj = false}) {
    final app = e['app'] as Map<String, dynamic>;
    final inst = e['installee'] as AppInstallee;
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: sombre ? Encre.papierSombre : Colors.white,
        border: Border.all(color: maj ? Encre.traitFort : Encre.trait),
        boxShadow: sombre ? null : Encre.ombreDouce,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(children: [
        LogoApp(
          api: SessionScope.of(context).api,
          nom: app['nom'] as String? ?? '',
          url: app['iconeUrl'] as String?,
          taille: 48,
          rayon: 11,
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(app['nom'] as String? ?? '',
                style: corps(13.5, poids: FontWeight.w600, couleur: texte)),
            const SizedBox(height: 2),
            Text(
              maj
                  ? 'Version ${inst.versionName} · ${app['versionNom']} disponible'
                  : 'Version ${inst.versionName}',
              style: corps(11, couleur: maj ? Encre.bleu : Encre.gris),
            ),
          ]),
        ),
        IconButton(
          tooltip: 'Ouvrir',
          icon: const Icon(Icons.open_in_new_rounded, size: 19),
          onPressed: () => Installation.open(inst.packageName),
        ),
        if (maj)
          IconButton(
            tooltip: 'Mettre à jour',
            icon: const Icon(Icons.system_update_alt_rounded, size: 20),
            onPressed: () => Navigator.of(context).push(MaterialPageRoute(
                builder: (_) => Fiche(slug: app['slug'] as String))),
          ),
        IconButton(
          tooltip: 'Désinstaller',
          icon: const Icon(Icons.delete_outline_rounded, size: 20),
          onPressed: () => _desinstaller(e),
        ),
      ]),
    );
  }

  Widget _ligneHistorique(Map<String, dynamic> t, Color texte) {
    final app = (t['application'] as Map?)?.cast<String, dynamic>() ?? {};
    final quand = DateTime.tryParse(t['horodatage'] as String? ?? '')?.toLocal();
    final date = quand == null
        ? ''
        : '${quand.day.toString().padLeft(2, '0')}/'
            '${quand.month.toString().padLeft(2, '0')}/${quand.year}';
    return ListTile(
      contentPadding: EdgeInsets.zero,
      leading: const Icon(Icons.history_rounded, size: 20),
      title: Text(app['nom'] as String? ?? '',
          style: corps(13, couleur: texte)),
      subtitle: Text(
        '$date · ${poids(t['octets'] as num?)}',
        style: corps(11, couleur: Encre.gris),
      ),
      trailing: app['slug'] == null
          ? null
          : const Icon(Icons.chevron_right_rounded, size: 18),
      onTap: app['slug'] == null
          ? null
          : () => Navigator.of(context).push(MaterialPageRoute(
                builder: (_) => Fiche(slug: app['slug'] as String),
              )),
    );
  }
}

class _Titre extends StatelessWidget {
  const _Titre({required this.texte, required this.nombre});
  final String texte;
  final int nombre;

  @override
  Widget build(BuildContext context) {
    final texteCouleur =
        Theme.of(context).brightness == Brightness.dark ? Encre.texteSombre : Encre.nuit;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(children: [
        Text(texte, style: titre(20, couleur: texteCouleur)),
        const SizedBox(width: 8),
        Text('$nombre', style: corps(11, couleur: Encre.gris)),
      ]),
    );
  }
}
