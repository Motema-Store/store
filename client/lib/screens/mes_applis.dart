import 'package:flutter/material.dart';
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/marque.dart';
import 'fiche.dart';

class MesApplis extends StatefulWidget {
  const MesApplis({super.key});
  @override
  State<MesApplis> createState() => _MesApplisState();
}

class _MesApplisState extends State<MesApplis> {
  List<Map<String, dynamic>>? _liste;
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
      final l = await SessionScope.of(context).api.telechargements();
      setState(() => _liste = l);
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Historique indisponible.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;

    return Scaffold(
      appBar: AppBar(title: const Text('Mes téléchargements')),
      body: _erreur != null
          ? Center(child: Text(_erreur!, style: corps(12.5, couleur: Encre.echec)))
          : _liste == null
              ? const Center(child: CircularProgressIndicator())
              : _liste!.isEmpty
                  ? Center(
                      child: Padding(
                        padding: const EdgeInsets.all(32),
                        child: Column(mainAxisSize: MainAxisSize.min, children: [
                          Text('Aucun téléchargement', style: titre(20, couleur: texte)),
                          const SizedBox(height: 8),
                          Text(
                            'Les paquets que vous téléchargez apparaissent ici, '
                            'avec leur date et leur taille.',
                            textAlign: TextAlign.center,
                            style: corps(12.5, couleur: Encre.gris, h: 1.55),
                          ),
                        ]),
                      ),
                    )
                  : RefreshIndicator(
                      onRefresh: _charger,
                      child: ListView.separated(
                        padding: const EdgeInsets.symmetric(horizontal: 24),
                        itemCount: _liste!.length,
                        separatorBuilder: (_, __) => const Divider(height: 1),
                        itemBuilder: (context, i) {
                          final t = _liste![i];
                          final app = (t['application'] as Map?)?.cast<String, dynamic>() ?? {};
                          final quand = DateTime.tryParse(t['horodatage'] as String? ?? '')?.toLocal();
                          final date = quand == null ? '' : '${quand.day.toString().padLeft(2, '0')}/'
                              '${quand.month.toString().padLeft(2, '0')}/${quand.year}';
                          return ListTile(
                            contentPadding: EdgeInsets.zero,
                            leading: Marque(app['nom'] as String? ?? '?', taille: 44, rayon: 11),
                            title: Text(app['nom'] as String? ?? '',
                                style: corps(13.5, poids: FontWeight.w500, couleur: texte)),
                            subtitle: Text(
                              '$date · ${((t['octets'] as num?) ?? 0) ~/ (1024 * 1024)} Mo',
                              style: corps(11.5, couleur: Encre.gris),
                            ),
                            trailing: const Icon(Icons.chevron_right, size: 18),
                            onTap: app['slug'] == null
                                ? null
                                : () => Navigator.of(context).push(MaterialPageRoute(
                                      builder: (_) => Fiche(slug: app['slug'] as String),
                                    )),
                          );
                        },
                      ),
                    ),
    );
  }
}
