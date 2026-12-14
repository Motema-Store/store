import 'package:flutter/material.dart';

import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/etapes.dart';
import '../widgets/coeur_chargement.dart';
import 'accueil.dart';

class InfosPersonnelles extends StatefulWidget {
  const InfosPersonnelles({super.key, this.nouveau = false});

  final bool nouveau;

  @override
  State<InfosPersonnelles> createState() => _InfosPersonnellesState();
}

class _InfosPersonnellesState extends State<InfosPersonnelles> {
  final _nom = TextEditingController();
  final _email = TextEditingController();
  final _ville = TextEditingController();
  final _pays = TextEditingController(text: 'RDC');
  final _profession = TextEditingController();
  final _adresse = TextEditingController();
  bool _charge = true;
  bool _envoi = false;
  String? _erreur;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _charger();
    });
  }

  @override
  void dispose() {
    _nom.dispose();
    _email.dispose();
    _ville.dispose();
    _pays.dispose();
    _profession.dispose();
    _adresse.dispose();
    super.dispose();
  }

  Future<void> _charger() async {
    final session = SessionScope.of(context);
    final u = session.utilisateur ?? {};
    _nom.text = (u['nom'] as String?) ?? '';
    try {
      final p = await session.api.profil();
      _nom.text = (p['nom'] as String?) ?? _nom.text;
      _email.text = p['email'] as String? ?? '';
      _ville.text = p['ville'] as String? ?? '';
      _pays.text = (p['pays'] as String?) ?? 'RDC';
      _profession.text = p['profession'] as String? ?? '';
      _adresse.text = p['adresse'] as String? ?? '';
    } catch (_) {}
    if (mounted) setState(() => _charge = false);
  }

  Future<void> _terminer() async {
    if (_envoi) return;
    final session = SessionScope.of(context);
    setState(() { _envoi = true; _erreur = null; });
    try {
      final nom = _nom.text.trim();
      if (nom.length >= 2 && nom != session.utilisateur?['nom']) {
        await session.api.modifierNom(nom);
      }
      await session.api.majProfil({
        'email': _email.text.trim().isEmpty ? null : _email.text.trim(),
        'ville': _ville.text.trim().isEmpty ? null : _ville.text.trim(),
        'pays': _pays.text.trim().isEmpty ? null : _pays.text.trim(),
        'profession': _profession.text.trim().isEmpty ? null : _profession.text.trim(),
        'adresse': _adresse.text.trim().isEmpty ? null : _adresse.text.trim(),
      });
      if (nom.length >= 2 && session.utilisateur != null) {
        session.majUtilisateur({...session.utilisateur!, 'nom': nom});
      }
      if (!mounted) return;
      if (widget.nouveau) {
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const Accueil()),
          (_) => false,
        );
      } else {
        Navigator.of(context).pop();
      }
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Enregistrement impossible. Vérifiez la connexion.');
    } finally {
      if (mounted) setState(() => _envoi = false);
    }
  }

  void _passer() {
    if (widget.nouveau) {
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const Accueil()),
        (_) => false,
      );
    } else {
      Navigator.of(context).pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.nouveau ? 'Votre profil' : 'Informations personnelles'),
        actions: [
          if (widget.nouveau)
            TextButton(onPressed: _passer, child: const Text('Passer')),
        ],
      ),
      body: _charge
          ? const CoeurChargement(message: 'Chargement du profil…')
          : SafeArea(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(24, 8, 24, 32),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  if (widget.nouveau) ...[
                    Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                      Text('ÉTAPE 3 SUR 3', style: etichete.copyWith(color: Encre.gris)),
                      Text('Facultatif', style: corps(11, couleur: Encre.gris)),
                    ]),
                    const SizedBox(height: 8),
                    const Segments(nombre: 3, courante: 2),
                    const SizedBox(height: 24),
                  ],
                  Text('Quelques informations sur vous.', style: titre(26, couleur: texte)),
                  const SizedBox(height: 8),
                  Text(
                    'Tout est facultatif. Ces informations restent dans votre profil '
                    'et ne sont jamais publiées dans le catalogue.',
                    style: corps(12.5, couleur: Encre.gris, h: 1.5),
                  ),
                  const SizedBox(height: 24),
                  TextField(
                    controller: _nom,
                    textInputAction: TextInputAction.next,
                    style: corps(14, couleur: texte),
                    decoration: const InputDecoration(
                      labelText: 'Nom ou pseudo',
                      prefixIcon: Icon(Icons.badge_outlined, size: 18),
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: _email,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    style: corps(14, couleur: texte),
                    decoration: const InputDecoration(
                      labelText: 'Adresse e-mail',
                      hintText: 'vous@exemple.cd',
                      prefixIcon: Icon(Icons.alternate_email_rounded, size: 18),
                    ),
                  ),
                  const SizedBox(height: 14),
                  Row(children: [
                    Expanded(
                      child: TextField(
                        controller: _ville,
                        textInputAction: TextInputAction.next,
                        style: corps(14, couleur: texte),
                        decoration: const InputDecoration(
                          labelText: 'Ville',
                          hintText: 'Kinshasa',
                          prefixIcon: Icon(Icons.location_city_rounded, size: 18),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: TextField(
                        controller: _pays,
                        textInputAction: TextInputAction.next,
                        style: corps(14, couleur: texte),
                        decoration: const InputDecoration(
                          labelText: 'Pays',
                          prefixIcon: Icon(Icons.public_rounded, size: 18),
                        ),
                      ),
                    ),
                  ]),
                  const SizedBox(height: 14),
                  TextField(
                    controller: _profession,
                    textInputAction: TextInputAction.next,
                    style: corps(14, couleur: texte),
                    decoration: const InputDecoration(
                      labelText: 'Profession',
                      hintText: 'Commerçant, étudiant, développeur…',
                      prefixIcon: Icon(Icons.work_outline_rounded, size: 18),
                    ),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: _adresse,
                    textInputAction: TextInputAction.done,
                    onSubmitted: (_) => _terminer(),
                    style: corps(14, couleur: texte),
                    decoration: const InputDecoration(
                      labelText: 'Adresse ou quartier',
                      prefixIcon: Icon(Icons.home_outlined, size: 18),
                    ),
                  ),
                  if (_erreur != null) ...[
                    const SizedBox(height: 10),
                    Text(_erreur!, style: corps(12, couleur: Encre.echec)),
                  ],
                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      onPressed: _envoi ? null : _terminer,
                      style: FilledButton.styleFrom(
                        backgroundColor: texte,
                        padding: const EdgeInsets.symmetric(vertical: 16),
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      icon: Icon(Icons.check_circle_outline_rounded, size: 19,
                          color: sombre ? Encre.nuit : Colors.white),
                      label: Text(_envoi ? 'Enregistrement…' : (widget.nouveau ? 'Terminer' : 'Enregistrer'),
                          style: corps(13.5, poids: FontWeight.w500,
                              couleur: sombre ? Encre.nuit : Colors.white)),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Center(
                    child: TextButton(
                      onPressed: _envoi ? null : _passer,
                      child: Text(widget.nouveau ? 'Plus tard' : 'Annuler',
                          style: corps(12, couleur: Encre.gris)),
                    ),
                  ),
                ]),
              ),
            ),
    );
  }
}
