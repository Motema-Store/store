import 'dart:typed_data';

import 'package:crypto/crypto.dart' as crypto;
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../installation.dart';
import '../widgets/coeur_chargement.dart';
import '../widgets/marque.dart';

class Telechargements extends StatefulWidget {
  const Telechargements({
    super.key,
    required this.applicationId,
    required this.versionId,
    required this.nom,
  });

  final String applicationId;
  final String versionId;
  final String nom;

  @override
  State<Telechargements> createState() => _TelechargementsState();
}

class _TelechargementsState extends State<Telechargements> with WidgetsBindingObserver {
  Map<String, dynamic>? _billet;
  String? _erreur;

  bool _enCours = false;
  int _recus = 0;
  int _total = 0;
  bool? _verifie;
  bool _enregistre = false;
  String? _chemin;
  bool _autorisationRequise = false;
  bool _installLance = false;
  String? _messageInstall;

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
    if (etat == AppLifecycleState.resumed && _autorisationRequise) {
      _installerAuto();
    }
  }

  Future<void> _charger() async {
    try {
      final b = await SessionScope.of(context).api.billet(
            widget.applicationId,
            widget.versionId,
          );
      debugPrint('BILLET: ${(b['paquets'] as List?)?.length} paquets, clés ${b.keys.toList()}');
      setState(() => _billet = b);
      final paquet = (b['paquets'] as List?)?.firstOrNull as Map?;
      if (mounted && paquet != null) {
        await _telecharger(paquet.cast<String, dynamic>());
      }
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Billet indisponible.');
    }
  }

  Future<void> _telecharger(Map<String, dynamic> paquet) async {
    final session = SessionScope.of(context);
    setState(() {
      _enCours = true;
      _erreur = null;
      _recus = 0;
      _total = (paquet['tailleOctets'] as num?)?.toInt() ?? 0;
      _verifie = null;
    });

    final morceaux = <Uint8List>[];
    var recus = 0;
    debugPrint('DL: début ${paquet['url']}');
    try {
      final reponse = await session.api.envoyer(
        http.Request('GET', Uri.parse(paquet['url'] as String)),
      );
      if (reponse.statusCode != 200) {
        throw ApiException(reponse.statusCode, 'Le paquet n’a pas pu être téléchargé.');
      }
      var dernierPourcent = -1;
      await for (final morceau in reponse.stream) {
        morceaux.add(morceau is Uint8List ? morceau : Uint8List.fromList(morceau));
        recus += morceau.length;
        final pourcent = _total == 0 ? 0 : (recus * 100 ~/ _total);
        if (pourcent != dernierPourcent && mounted) {
          dernierPourcent = pourcent;
          setState(() => _recus = recus);
        }
      }

      final octets = Uint8List(recus);
      var position = 0;
      for (final morceau in morceaux) {
        octets.setRange(position, position + morceau.length, morceau);
        position += morceau.length;
      }
      debugPrint('DL: reçu $recus octets');
      final empreinte = crypto.sha256.convert(octets).toString();
      final attendue = paquet['sha256'] as String?;
      final bon = empreinte == attendue;
      debugPrint('DL: sha $empreinte attendu $attendue');
      setState(() {
        _verifie = bon;
        _recus = octets.length;
      });

      if (bon) {
        final chemin = await Installation.sauver(
            '${widget.nom}-${widget.versionId}', octets);
        final appareil = await session.appareil();
        await session.api.enregistrerTelechargement(
          widget.versionId, appareil, octets.length,
        );
        if (mounted) {
          setState(() { _enregistre = true; _chemin = chemin; });
        }
        if (chemin == null) {
          if (!kIsWeb) {
            setState(() => _erreur = 'Impossible d’enregistrer le paquet sur l’appareil.');
          } else {
            setState(() => _messageInstall =
                'Paquet vérifié. L’installation est disponible sur Android.');
          }
        } else {
          await _installerAuto();
        }
      }
    } on ApiException catch (e) {
      debugPrint('DL: erreur API ${e.message}');
      setState(() => _erreur = e.message);
    } catch (e) {
      debugPrint('DL: erreur $e');
      setState(() => _erreur = 'Téléchargement interrompu : ${e.runtimeType}');
    } finally {
      setState(() => _enCours = false);
    }
  }

  Future<void> _installerAuto() async {
    if (kIsWeb) return;
    final chemin = _chemin;
    if (chemin == null) return;
    final peut = await Installation.peutInstaller();
    if (!mounted) return;
    if (!peut) {
      setState(() {
        _autorisationRequise = true;
        _messageInstall = 'Autorisez Motema Store à installer des applications, puis revenez ici.';
      });
      return;
    }
    final ok = await Installation.install(chemin);
    if (!mounted) return;
    setState(() {
      _autorisationRequise = false;
      _installLance = ok;
      _messageInstall = ok
          ? 'Le programme d’installation Android s’ouvre. Confirmez l’installation.'
          : 'L’installation n’a pas pu démarrer. Réessayez.';
    });
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    final b = _billet;
    final paquet = (b?['paquets'] as List?)?.firstOrNull as Map?;

    return Scaffold(
      appBar: AppBar(title: const Text('Installation')),
      body: Padding(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
        child: _erreur != null
            ? Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(_erreur!, style: corps(13, couleur: Encre.echec)),
                const SizedBox(height: 12),
                TextButton(onPressed: _charger, child: const Text('Réessayer')),
              ])
            : b == null
                ? const CoeurChargement()
                : ListView(children: [
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Marque(widget.nom, taille: 56, rayon: 14),
                    ),
                    const SizedBox(height: 20),
                    Text(
                      _verifie == true ? 'Paquet vérifié' : 'Prêt à télécharger',
                      style: titre(24, couleur: texte),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      _verifie == true
                          ? 'L’empreinte correspond à celle publiée par l’éditeur. '
                              'Sur Android, l’installation prendrait le relais.'
                          : 'Le paquet est servi par un lien signé, valable quinze minutes. '
                              'L’empreinte est vérifiée après réception.',
                      style: corps(12.5, couleur: Encre.gris, h: 1.55),
                    ),
                    const SizedBox(height: 24),
                    if (_enCours || _recus > 0) ...[
                      LinearProgressIndicator(
                        value: _total == 0 ? null : _recus / _total,
                        minHeight: 3,
                        backgroundColor: Encre.trait,
                        color: texte,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        _total == 0
                            ? '$_recus octets reçus'
                            : '${(_recus / 1048576).toStringAsFixed(1)} sur '
                                '${(_total / 1048576).toStringAsFixed(1)} Mo',
                        style: corps(10.5, couleur: Encre.gris),
                      ),
                      const SizedBox(height: 16),
                    ],
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        border: Border.all(color: Encre.trait),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Column(children: [
                        _ligne('Paquet', paquet?['nom'] as String? ?? '—'),
                        const Divider(height: 1),
                        _ligne('Taille',
                            '${((paquet?['tailleOctets'] as num?) ?? 0) ~/ (1024 * 1024)} Mo'),
                        const Divider(height: 1),
                        _ligne('Empreinte SHA-256',
                            '${(paquet?['sha256'] as String? ?? '').substring(0, 16)}…'),
                        const Divider(height: 1),
                        _ligne('Certificat', b['empreinteCertificat'] as String? ?? '—'),
                      ]),
                    ),
                    const SizedBox(height: 16),
                    if (_autorisationRequise) ...[
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFBF6EA),
                          border: Border.all(color: const Color(0xFFE5D6B6)),
                          borderRadius: BorderRadius.circular(10),
                        ),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text('Autorisation requise',
                              style: corps(12.5, poids: FontWeight.w600, couleur: Encre.nuit)),
                          const SizedBox(height: 4),
                          Text(_messageInstall ?? '', style: corps(11.5, couleur: Encre.gris)),
                          const SizedBox(height: 8),
                          SizedBox(
                            width: double.infinity,
                            child: FilledButton.icon(
                              onPressed: () => Installation.autoriserInstallation(),
                              icon: const Icon(Icons.settings_rounded, size: 18),
                              label: const Text('Autoriser l’installation'),
                            ),
                          ),
                        ]),
                      ),
                    ],
                    if (_verifie == true) ...[
                      Row(children: [
                        const Icon(Icons.check_circle_outline, size: 18, color: Encre.ok),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _enregistre
                                ? 'Vérifié et enregistré dans vos téléchargements.'
                                : 'Vérifié.',
                            style: corps(12, couleur: Encre.ok),
                          ),
                        ),
                      ]),
                      if (_chemin != null) ...[
                        const SizedBox(height: 16),
                        SizedBox(
                          width: double.infinity,
                          child: FilledButton.icon(
                            onPressed: () async {
                              final ok = await Installation.install(_chemin!);
                              if (!ok && context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                                  content: Text('Installation disponible sur Android uniquement.'),
                                ));
                              }
                            },
                            style: FilledButton.styleFrom(
                              backgroundColor: texte,
                              padding: const EdgeInsets.symmetric(vertical: 16),
                              shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(8)),
                            ),
                            icon: Icon(Icons.install_mobile_rounded, size: 20,
                                color: sombre ? Encre.nuit : Colors.white),
                            label: Text('Installer maintenant',
                                style: corps(13.5, poids: FontWeight.w500,
                                    couleur: sombre ? Encre.nuit : Colors.white)),
                          ),
                        ),
                      ],
                    ] else
                      SizedBox(
                        width: double.infinity,
                        child: FilledButton(
                          onPressed: _enCours || paquet == null
                              ? null
                              : () => _telecharger(paquet.cast<String, dynamic>()),
                          style: FilledButton.styleFrom(
                            backgroundColor: texte,
                            padding: const EdgeInsets.symmetric(vertical: 16),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9)),
                          ),
                          child: Text(_enCours ? 'Réception…' : 'Télécharger et vérifier',
                              style: corps(13.5, poids: FontWeight.w500,
                                  couleur: sombre ? Encre.nuit : Colors.white)),
                        ),
                      ),
                    if (_messageInstall != null && !_autorisationRequise) ...[
                      const SizedBox(height: 10),
                      Text(_messageInstall!, style: corps(11.5, couleur: _installLance ? Encre.ok : Encre.echec)),
                    ],
                    const SizedBox(height: 16),
                    Text(
                      'L’installation ouvre le programme Android. Autorisez les applications '
                      'inconnues pour Motema Store si le système le demande.',
                      style: corps(11.5, couleur: Encre.gris, h: 1.5),
                    ),
                  ]),
      ),
    );
  }

  Widget _ligne(String libelle, String valeur) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(children: [
          SizedBox(width: 130, child: Text(libelle, style: corps(11.5, couleur: Encre.gris))),
          Expanded(
            child: Text(valeur, textAlign: TextAlign.right, maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: corps(11.5, couleur: Encre.encre2)),
          ),
        ]),
      );
}
