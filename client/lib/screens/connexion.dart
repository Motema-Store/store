import 'package:flutter/material.dart';
import '../api.dart';
import '../main.dart';
import '../theme.dart';
import '../widgets/marque.dart';
import '../widgets/etapes.dart';
import '../widgets/bandeau_hors_ligne.dart';
import '../reseau.dart';
import 'code.dart';

class Connexion extends StatefulWidget {
  const Connexion({super.key});
  @override
  State<Connexion> createState() => _ConnexionState();
}

class _ConnexionState extends State<Connexion> {
  final _numero = TextEditingController();
  String? _erreur;
  bool _enCours = false;

  @override
  void dispose() {
    _numero.dispose();
    super.dispose();
  }

  Future<void> _envoyer() async {
    final chiffres = _numero.text.replaceAll(RegExp(r'\D'), '');
    if (!Reseau.enLigne.value) {
      setState(() => _erreur = 'Connexion requise pour recevoir un code.');
      return;
    }
    if (chiffres.length < 9) {
      setState(() => _erreur = 'Entrez un numéro complet, neuf chiffres après +243.');
      return;
    }
    final telephone = '+243${chiffres.substring(chiffres.length - 9)}';
    setState(() {
      _enCours = true;
      _erreur = null;
    });
    try {
      final reponse = await SessionScope.of(context).api.demanderCode(telephone);
      if (!mounted) return;
      Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => Code(
          challengeId: reponse['challengeId'] as String,
          telephone: telephone,
          codeDev: reponse['_devCode'] as String?,
        ),
      ));
    } on ApiException catch (e) {
      setState(() => _erreur = e.message);
    } catch (_) {
      setState(() => _erreur = 'Réseau indisponible. Réessayez.');
    } finally {
      if (mounted) setState(() => _enCours = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final sombre = Theme.of(context).brightness == Brightness.dark;
    final texte = sombre ? Encre.texteSombre : Encre.nuit;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: SingleChildScrollView(
              child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 28, 24, 24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              BandeauHorsLigne(onRetry: () => SessionScope.of(context).api.verifierConnexion()),
              Row(children: [
                if (Navigator.canPop(context)) ...[
                  IconButton(
                    tooltip: 'Retour',
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.arrow_back, size: 20),
                  ),
                  const SizedBox(width: 4),
                ],
                const Marque('motema', taille: 32, rayon: 9),
                const SizedBox(width: 8),
                Text('Motema Store', style: titre(16, couleur: texte)),
              ]),
              const SizedBox(height: 24),
              const Etapes(etapes: ['Numéro', 'Code'], courante: 0),
              const SizedBox(height: 24),
              Text('INSCRIPTION', style: etichete.copyWith(color: Encre.gris)),
              const SizedBox(height: 8),
              Text('Votre numéro\nsuffit.', style: titre(30, couleur: texte)),
              const SizedBox(height: 12),
              Text(
                'Un code arrive par SMS. Pas de mot de passe à retenir, rien à '
                'récupérer si vous changez de téléphone.',
                style: corps(13.5, couleur: Encre.gris, h: 1.55),
              ),
              const SizedBox(height: 32),
              TextField(
                controller: _numero,
                keyboardType: TextInputType.phone,
                style: corps(20, couleur: texte),
                decoration: const InputDecoration(
                  hintText: '+243 81 234 56 78',
                  labelText: 'Numéro de téléphone',
                  prefixIcon: Icon(Icons.phone_iphone, size: 18),
                ),
              ),
              const SizedBox(height: 8),
              Text('Aucun autre message ne sera envoyé.',
                  style: corps(10.5, couleur: Encre.gris)),
              const SizedBox(height: 32),
              SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: _enCours ? null : _envoyer,
                  style: FilledButton.styleFrom(
                    backgroundColor: texte,
                    foregroundColor: sombre ? Encre.nuitSombre : Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(9)),
                  ),
                  child: Text(_enCours ? 'Envoi…' : 'Recevoir le code',
                      style: corps(13.5, poids: FontWeight.w500,
                          couleur: sombre ? Encre.nuit : Colors.white)),
                ),
              ),
              if (_erreur != null) ...[
                const SizedBox(height: 12),
                Text(_erreur!, style: corps(12, couleur: Encre.echec)),
              ],
              const SizedBox(height: 16),
              Text(
                'En continuant, vous acceptez les conditions d’utilisation et la '
                'politique de confidentialité.',
                style: corps(11, couleur: Encre.gris, h: 1.5),
              ),
            ],
          ),
        ),
            ),
          ),
        ),
      ),
    );
  }
}
