import 'package:flutter/material.dart';
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/etapes.dart';
import '../reseau.dart';
import 'secteur.dart';
import 'accueil.dart';

class Code extends StatefulWidget {
  const Code({super.key, required this.challengeId, required this.telephone, this.codeDev});

  final String challengeId;
  final String telephone;
  final String? codeDev;

  @override
  State<Code> createState() => _CodeState();
}

class _CodeState extends State<Code> {
  final _code = TextEditingController();
  String? _erreur;
  bool _enCours = false;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  Future<void> _verifier() async {
    if (!Reseau.enLigne.value) {
      setState(() => _erreur = 'Connexion requise pour vérifier le code.');
      return;
    }
    if (_code.text.length != 6) {
      setState(() => _erreur = 'Six chiffres exactement.');
      return;
    }
    setState(() {
      _enCours = true;
      _erreur = null;
    });
    final session = SessionScope.of(context);
    try {
      final r = await session.api.verifierCode(widget.challengeId, _code.text);
      await session.ouvrir(r);
      if (!mounted) return;
      final renseigne = await session.profilRenseigne();
      if (!mounted) return;
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) =>
            renseigne ? const Accueil() : Secteur(nouveau: true)),
        (_) => false,
      );
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Réseau indisponible.');
    } finally {
      if (mounted) setState(() => _enCours = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;

    return Scaffold(
      appBar: AppBar(),
      body: Padding(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Etapes(etapes: ['Numéro', 'Code'], courante: 1),
            const SizedBox(height: 24),
            Text('Six chiffres', style: titre(26, couleur: texte)),
            const SizedBox(height: 8),
            Text('Envoyés au ${widget.telephone}. Valables cinq minutes.',
                style: corps(12.5, couleur: Encre.gris)),
            const SizedBox(height: 24),
            TextField(
              controller: _code,
              keyboardType: TextInputType.number,
              maxLength: 6,
              autofocus: true,
              textAlign: TextAlign.center,
              style: titre(26, couleur: texte).copyWith(letterSpacing: 14),
              decoration: const InputDecoration(counterText: '', hintText: '••••••'),
            ),
            if (widget.codeDev != null) ...[
              const SizedBox(height: 8),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: sombre ? const Color(0xFF111B2D) : Encre.fond,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: Text('Démonstration : le code est ${widget.codeDev} '
                    '(en production, il part uniquement par SMS).',
                    style: corps(11.5, couleur: Encre.gris)),
              ),
            ],
            if (_erreur != null) ...[
              const SizedBox(height: 8),
              Text(_erreur!, style: corps(12, couleur: Encre.echec)),
            ],
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: _enCours ? null : _verifier,
                style: FilledButton.styleFrom(
                  backgroundColor: texte,
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9)),
                ),
                child: Text(_enCours ? 'Vérification…' : 'Vérifier',
                    style: corps(13.5, poids: FontWeight.w500,
                        couleur: sombre ? Encre.nuit : Colors.white)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
